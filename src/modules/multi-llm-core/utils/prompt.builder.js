import {
  getUserMemory,
  getLatestConversationSnapshot,
  getSummaryMessages,
  getDocumentByConversationIdOrDocumentId,
  isEmbeddingDone
} from "../multi.llm.core.repository.js";
import { determineQueryContext } from "../rag/rag.service.js"
import { retrieveRelevantDocs } from "../rag/retriever.js"
import { buildSummaryMessages } from "../utils/helper.js";

/**
 * Build prompt messages for LLM with memory and conversation context
 *
 * Priority order:
 * 1. Conversation snapshot summary
 * 2. Rolling message summaries (fallback before snapshot exists)
 * 3. User memory
 *
 * @param {Object} params
 * @param {string} params.message
 * @param {string} params.userId
 * @param {string} params.conversationId
 * @returns {Promise<Array<{role: string, content: string}>>}
 */
export const buildPrompt = async ({ message, userId, conversationId }) => {
  const promptArray = [];

  const [userMemory, latestSnapshot, summaryMessages, determineContext] = await Promise.all([
    getUserMemory(userId),
    getLatestConversationSnapshot(conversationId),
    getSummaryMessages({ conversationId }),
    determineQueryContext(conversationId, message)
  ]);

  /* ---- RAG / Document Context ---- */
  if (determineContext.shouldSearch && determineContext.targetFileIds?.length) {
    let combinedFileContext = "";

    for (const documentId of determineContext.targetFileIds) {
      const isDone = await isEmbeddingDone(documentId);

      if (isDone) {
        const matches = await retrieveRelevantDocs(conversationId, message, documentId);
        if (matches?.length) {
          combinedFileContext += matches.map(m => `[Source: ${m.filename}]\n${m.content}`).join("\n\n");
        }
      } else {
        const conversationFiles = await getDocumentByConversationIdOrDocumentId(conversationId, documentId, message, 300 );
        const fileSummaries = conversationFiles.map(f => (
          `FILE_ID: ${f.id}\nFILENAME: ${f.filename}\nCONTENT_PREVIEW: ${f.head} ... ${f.tail}`
        )).join("\n");
        
        combinedFileContext += `\n(Note: This file is still processing, here is a preview):\n${fileSummaries}`;
      }
    }

    if (combinedFileContext) {
      promptArray.push({
        role: "system",
        content: `Relevant Document Context:\n${combinedFileContext}`,
      });
    }
  }

  /* ---- Conversation context (Snapshot) ---- */
  if (latestSnapshot?.summary) {
    promptArray.push({
      role: "system",
      content: `Conversation context summary:\n${latestSnapshot.summary}`,
    });
  }

  /* ---- Recent History (Summaries) ---- */
  const summaryText = buildSummaryMessages(summaryMessages);
  if (summaryText) {
    promptArray.push({
      role: "system",
      content: `Recent conversation context:\n${summaryText}`,
    });
  }

  /* ---- User memory (Stable context) ---- */
  if (userMemory?.length) {
    const memoryText = userMemory.map((m) => `- ${m.key}: ${m.value}`).join("\n");
    promptArray.push({
      role: "system",
      content: `Known user information:\n${memoryText}`,
    });
  }

  /* ---- Current user message ---- */
  promptArray.push({
    role: "user",
    content: message,
  });

  // Return the actual array (the LLM provider usually stringifies it)
  return promptArray; 
};
