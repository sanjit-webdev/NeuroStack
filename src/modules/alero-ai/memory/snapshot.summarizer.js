import { buildSummaryMessages } from "../utils/helper.js";

/**
 * Summarizes a conversation into JSON string
 *
 * @param {Object} params
 * @param {string} params.previousSummary - optional previous summary text
 * @param {Array} params.messages - array of message objects { role, content, createdAt }
 * @returns {string} JSON string of the conversation summary
 */
export default function summarizeConversation({ previousSummary = "", summaryMessages}) {
  const summaryText = buildSummaryMessages(summaryMessages);
  
  const summary = {
    previousSummary: previousSummary || null,
    recentMessages: summaryText,
  };

  // Convert object to JSON string
  return JSON.stringify(summary);
}

