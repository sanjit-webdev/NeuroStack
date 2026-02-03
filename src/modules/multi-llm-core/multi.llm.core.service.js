import { performance } from "node:perf_hooks";

import { buildPrompt } from "./utils/prompt.builder.js";
import { processMessageAndChooseModel } from "./pipeline/preprocess.pipeline.js";
import { generateResponse } from "./pipeline/generateResponse.pipeline.js";
import { logUserUsage } from "./analytics/analytics.js";
import { GenerateSummery, enqueueConversationSnapshot, handleUserMemory } from "./memory/summary.js";
import { enqueueExtractTextJob } from "./rag/rag.service.js";
import { embedText } from "./rag/embeddings.js";

import {
  existConversation,
  createConversation,
  createMessage,
  updateMessage,
  getMessagesUsingConversationId,
  createDocument
} from "./multi.llm.core.repository.js";

import { userMemoryBuild } from "./llm/userMemory.js"

import { calculateCost } from "./utils/cost.calculator.js";
import ApiError from "../../utils/ApiError.js";
import { AiProvider, FailureType, RagProcessingStatus } from "../../../prisma/generated/client/client.js";



/**
 * Handle File Upload Service
 * Aligned with Prisma Document model: filename, tempPath, conversationId, etc.
 */
export async function handleUploadFile(fileData, metadata) {
  try {
    const { userId, conversationId } = metadata;

    // 1. Prepare data for the repository
    const docData = {
      filename: fileData.originalname,
      filePath: fileData.path,        
      storageType: "LOCAL",           
      status: RagProcessingStatus.TEXT_EXTRACTION_PENDING,              
      userId: userId,
      conversationId: conversationId, 
    };

    const document = await createDocument(docData);

    // Offload extraction to background worker (non-blocking)
    enqueueExtractTextJob(document.id);
    return {
      id: document.id,
      status: document.status
    };

  } catch (error) {
    throw new Error(error.message || "Failed to record document metadata in database.");
  }
}

export async function generateResponseService({
  user,
  message,
  conversationId,
}) {
  // console.log(await embedText("98af7dec-833f-4394-a0dd-fbb885f7508c"));
  // return;
  const startedAt = performance.now();
  let userMessage;
  let assistantMessage;

  let promptTokens = 0;
  let responseTokens = 0;
  let totalTokens = 0;

  let modelUsed = "UNKNOWN";
  let provider = AiProvider.CHATGPT;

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
      suggestedProvider,
      requestTokenUsage,
    } = await processMessageAndChooseModel(message);

    if (requestTokenUsage) {
      promptTokens += requestTokenUsage.promptTokens ?? 0;
      responseTokens += (requestTokenUsage.responseTokens ?? 0);
      totalTokens += requestTokenUsage.totalTokens ?? 0;
    }

    const prompt = await buildPrompt({
      message,
      userId: user.id,
      conversationId
    });

    const providerResult = await generateResponse(
      suggestedProvider,
      prompt
    );

    provider = suggestedProvider;

    const {
      responseMessage,
      modelUsed: resolvedModel,
      responseTokenUsage,
    } = providerResult;


    modelUsed = resolvedModel;

    if (responseTokenUsage) {
      promptTokens += responseTokenUsage.promptTokens ?? 0;
      responseTokens += (responseTokenUsage.responseTokens ?? 0);
      totalTokens += responseTokenUsage.totalTokens ?? 0;
    }

    const latencyMs = Math.round(performance.now() - startedAt);

    await updateMessage(assistantMessage.id, {
      content: responseMessage,
      provider,
      modelUsed,
      latencyMs,
      success: true,
    });

    const costUsd = calculateCost({
      model: provider.toLowerCase(),
      promptTokens,
      responseTokens
    });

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

    GenerateSummery({ userId: user.id, messageId: assistantMessage.id, conversationId });
    handleUserMemory({ userId: user.id, userMessage: message, messageId: assistantMessage.id });
    enqueueConversationSnapshot(conversationId)

    return { aiResponse: responseMessage, conversationId };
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
      return { aiResponse: error.meta.userFacingMessage, conversationId };
    }

    throw error;
  }
}

export async function getChatHistoryService({
  user,
  conversationId,
}) {
  const messages = await getMessagesUsingConversationId(conversationId, user.id);
  return { messages };
}
