/**
 * Summarizes a conversation into JSON string
 *
 * @param {Object} params
 * @param {string} params.previousSummary - optional previous summary text
 * @param {Array} params.messages - array of message objects { role, content, createdAt }
 * @returns {string} JSON string of the conversation summary
 */
export default function summarizeConversation({ previousSummary = "", summaryMessages}) {
  if (!Array.isArray(summaryMessages) || summaryMessages.length === 0) {
      return "";
    }
    const structuredMessages =   summaryMessages
      .flatMap(m => m.summary || [])
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map(s => s.summary.trim())
      .join("\n");

  // Combine with previous summary if exists
  const summary = {
    previousSummary: previousSummary || null,
    recentMessages: structuredMessages,
  };

  // Convert object to JSON string
  return JSON.stringify(summary);
}

