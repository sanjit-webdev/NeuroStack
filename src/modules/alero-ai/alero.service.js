import { performance } from "node:perf_hooks";

import { buildPrompt } from "./utils/prompt.builder.js";
import { processMessageAndChooseModel } from "./pipeline/preprocess.pipeline.js";
import { generateResponse } from "./pipeline/generateResponse.pipeline.js";

import {
  createConversation,
  createMessage,
  updateMessage,
  createUsageLog,
} from "./alero.repository.js";

import { calculateCost } from "./utils/cost.calculator.js";
import ApiError from "../../utils/ApiError.js";
import { AiProvider } from "../../../prisma/generated/client/client.js";

export async function generateAleroResponse({
  user,
  message,
  history = [],
}) {
  const startedAt = performance.now();

  let conversation;
  let userMessage;
  let assistantMessage;
  let tokenUsedForRequest = 0;
  let tokenUsedForResponse = 0;
  let totalTokenUsage = 0;
  let modelUsedForChat;

  try {
    conversation = await createConversation({
      userId: user.id,
      title: "untitled",
    });

    userMessage = await createMessage({
      conversationId: conversation.id,
      role: "USER",
      content: message,
    });

    assistantMessage = await createMessage({
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: "",
      success: false,
    });

    const preProcessedResult =
      await processMessageAndChooseModel(message);

    const {
      processedText,
      suggestedModel,
      requestTokenUsage,
    } = preProcessedResult;

    if (requestTokenUsage) {
      tokenUsedForRequest += requestTokenUsage.promptTokenCount || 0;
      tokenUsedForResponse +=
        (requestTokenUsage.candidatesTokenCount || 0) +
        (requestTokenUsage.thoughtsTokenCount || 0);
      totalTokenUsage += requestTokenUsage.totalTokenCount || 0;
    }

    const prompt = buildPrompt({
      message: processedText,
      history,
    });

    const providerResult = await generateResponse(
      suggestedModel,
      prompt
    );

    const {
      responseMessage,
      modelUsed,
      responseTokenUsage,
    } = providerResult;

    modelUsedForChat = modelUsed;

    if (responseTokenUsage) {
      tokenUsedForRequest += responseTokenUsage.promptTokenCount || 0;
      tokenUsedForResponse +=
        (responseTokenUsage.candidatesTokenCount || 0) +
        (responseTokenUsage.thoughtsTokenCount || 0);
      totalTokenUsage += responseTokenUsage.totalTokenCount || 0;
    }

    await updateMessage(assistantMessage.id, {
      content: responseMessage,
      provider: AiProvider.GEMINI,
      modelUsed,
      success: true,
    });

    const totalLatency = Math.round(performance.now() - startedAt);
    const totalCost = calculateCost(
      "gemini",
      tokenUsedForRequest,
      tokenUsedForResponse
    );

    await createUsageLog({
      messageId: assistantMessage.id,
      provider: AiProvider.GEMINI,
      modelUsed,
      promptTokens: tokenUsedForRequest,
      responseTokens: tokenUsedForResponse,
      providerLatency: totalLatency,
      totalTokens: totalTokenUsage,
      costUsd: totalCost,
    });

    return responseMessage;
  } catch (error) {
    console.log(error)
    const totalLatency = Math.round(performance.now() - startedAt);

    if (assistantMessage) {
      await updateMessage(assistantMessage.id, {
        success: false,
        errorMessage: error.message,
        content: "The assistant could not generate a response.",
      });

      await createUsageLog({
        messageId: assistantMessage.id,
        provider: AiProvider.GEMINI,
        modelUsed: modelUsedForChat ?? "UNKNOWN",
        providerLatency: totalLatency,
        promptTokens: 0,
        responseTokens: 0,
        totalTokens: 0,
        costUsd: 0,
        failureType: error.meta?.failureType ?? "INTERNAL",
      });
    }

    if (
      error instanceof ApiError &&
      error.meta?.failureType === "SAFETY"
    ) {
      return error.meta.userFacingMessage;
    }

    throw error;
  }
}
