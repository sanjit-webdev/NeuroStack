import { getUserMemory, getLatestConversationSnapshot } from "../alero.repository.js";

/**
 * Build prompt for LLM with user memory and conversation context
 *
 * @param {Object} params
 * @param {string} params.message - current user message
 * @param {string} params.userId - user ID
 * @param {string} params.conversationId - conversation ID
 * @returns {Promise<string>} JSON string of prompt
 */
export const buildPrompt = async ({ message, userId, conversationId }) => {
  // Fetch user memory and conversation snapshot
  const userMemory = await getUserMemory(userId);
  const latestSnapshot = await getLatestConversationSnapshot(conversationId);

  // Construct prompt array
  const promptArray = [];

  // Include previous conversation summary if exists
  if (latestSnapshot?.summary) {
    promptArray.push({
      role: "system",
      content: `Conversation summary so far: ${latestSnapshot.summary}`,
    });
  }

  // Include user memory if exists
  if (userMemory?.length) {
    const memoryText = userMemory
      .map((m) => `${m.key}: ${m.value}`)
      .join(", ");
    promptArray.push({
      role: "system",
      content: `User information: ${memoryText}`,
    });
  }

  // Include current user message
  promptArray.push({
    role: "user",
    content: message,
  });

  // Return JSON string
  return JSON.stringify(promptArray, null, 2);
};
