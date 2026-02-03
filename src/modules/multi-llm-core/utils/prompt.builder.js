import {
  getUserMemory,
  getLatestConversationSnapshot,
  getSummaryMessages,
} from "../multi.llm.core.repository.js";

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

  const [userMemory, latestSnapshot, summaryMessages] = await Promise.all([
    getUserMemory(userId),
    getLatestConversationSnapshot(conversationId),
    getSummaryMessages({ conversationId }),
  ]);

  /* ---- Conversation context ---- */
  if (latestSnapshot?.summary) {
    // Highest-quality context
    promptArray.push({
      role: "system",
      content: `Conversation context summary:\n${latestSnapshot.summary}`,
    });
  }

  const summaryText = buildSummaryMessages(summaryMessages);

  if (summaryText) {
    promptArray.push({
      role: "system",
      content: `Recent conversation context:\n${summaryText}`,
    });
  }

  /* ---- User memory (long-term, stable context) ---- */
  if (userMemory?.length) {
    const memoryText = userMemory
      .map((m) => `- ${m.key}: ${m.value}`)
      .join("\n");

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

  return JSON.stringify(promptArray, null, 2);
};
