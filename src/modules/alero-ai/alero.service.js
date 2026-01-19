import { performance } from "node:perf_hooks";

import { buildPrompt } from "./utils/prompt.builder.js";
import { processMessageAndChooseModel } from "./pipeline/preprocess.pipeline.js";
import { generateResponse } from "./pipeline/generateResponse.pipeline.js";
import { handleUserMemory } from "./memory/userMemory.service.js";
import { maybeCreateConversationSnapshot } from "./memory/conversationSnapshot.service.js";
import { logUserUsage } from "./analytics/alero.analytics.js";
import { GenerateSummery, enqueueConversationSnapshot } from "./memory/alero.summary.js";
import { getSummaryMessages } from "./alero.repository.js";





import {
  existConversation,
  createConversation,
  createMessage,
  updateMessage,
  createUsageLog,
} from "./alero.repository.js";

import { calculateCost } from "./utils/cost.calculator.js";
import ApiError from "../../utils/ApiError.js";
import { AiProvider, FailureType } from "../../../prisma/generated/client/client.js";

export async function generateAleroResponse({
  user,
  message,
  conversationId,
}) {
  const startedAt = performance.now();
  let userMessage;
  let assistantMessage;

  let promptTokens = 0;
  let responseTokens = 0;
  let totalTokens = 0;

  let modelUsed = "UNKNOWN";
  let provider = AiProvider.GEMINI;

  try {

    if (!conversationId || !(await existConversation(conversationId))) {
      let conversation = await createConversation({
        userId: user.id,
        title: "untitled",
      });
      conversationId = conversation.id;
    }

    userMessage = await createMessage({
      conversationId,
      role: "USER",
      content: message,
    });

    assistantMessage = await createMessage({
      conversationId,
      role: "ASSISTANT",
      content: "",
      success: false,
    });

    const {
      processedText,
      suggestedModel,
      requestTokenUsage,
    } = await processMessageAndChooseModel(message);

    if (requestTokenUsage) {
      promptTokens += requestTokenUsage.promptTokenCount ?? 0;
      responseTokens +=
        (requestTokenUsage.candidatesTokenCount ?? 0) +
        (requestTokenUsage.thoughtsTokenCount ?? 0);
      totalTokens += requestTokenUsage.totalTokenCount ?? 0;
    }

    const prompt = await buildPrompt({
      message: processedText,
      userId: user.id,
      conversationId
    });

    const providerResult = await generateResponse(
      suggestedModel,
      prompt
    );

    const {
      responseMessage,
      modelUsed: resolvedModel,
      responseTokenUsage,
    } = providerResult;

    modelUsed = resolvedModel;

    if (responseTokenUsage) {
      promptTokens += responseTokenUsage.promptTokenCount ?? 0;
      responseTokens +=
        (responseTokenUsage.candidatesTokenCount ?? 0) +
        (responseTokenUsage.thoughtsTokenCount ?? 0);
      totalTokens += responseTokenUsage.totalTokenCount ?? 0;
    }

    const latencyMs = Math.round(performance.now() - startedAt);

    await updateMessage(assistantMessage.id, {
      content: responseMessage,
      provider,
      modelUsed,
      latencyMs,
      success: true,
    });

    const costUsd = calculateCost(
      provider.toLowerCase(),
      promptTokens,
      responseTokens
    );

    logUserUsage({
      messageId: assistantMessage.id,
      provider,
      modelUsed,
      providerLatency: latencyMs,
      promptTokens,
      responseTokens,
      totalTokens,
      costUsd,
      status: true,
      wasBlocked: false,
    })

    GenerateSummery({userId : user.id, messageId: assistantMessage.id, conversationId});

    // below these two will be process on queue

    handleUserMemory({
      user,
      userMessage,
      assistantMessage,
    }).catch(console.error);

    enqueueConversationSnapshot(conversationId)

    return {aiResponse : responseMessage, conversationId};
  } catch (error) {
    const latencyMs = Math.round(performance.now() - startedAt);

    if (assistantMessage) {
      await updateMessage(assistantMessage.id, {
        success: false,
        latencyMs,
        errorMessage:
          error instanceof Error ? error.message : "Unknown error",
        content: "The assistant could not generate a response.",
      });

      console.log("assistantMessage.id", assistantMessage.id)

      logUserUsage({
        messageId: assistantMessage.id,
        provider,
        modelUsed,
        providerLatency: latencyMs,
        promptTokens: 0,
        responseTokens: 0,
        totalTokens: 0,
        costUsd: 0,
        status: false,
        wasBlocked: true,
        failureType:
          error instanceof ApiError
            ? error.meta?.failureType ?? FailureType.INTERNAL
            : FailureType.INTERNAL,
      })
    }

    if (
      error instanceof ApiError &&
      error.meta?.failureType === FailureType.SAFETY
    ) {
      return error.meta.userFacingMessage;
    }

    throw error;
  }
}
