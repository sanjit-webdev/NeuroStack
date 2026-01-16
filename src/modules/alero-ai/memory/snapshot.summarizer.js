// src/modules/alero-ai/memory/snapshot.summarizer.js

/**
 * Summarizes a set of messages into a conversation snapshot
 * @param {Array<{role: string, content: string}>} messages
 * @returns {string} summary
 */
/**
 * Summarizes a conversation into structured JSON
 *
 * @param {Object} params
 * @param {string} params.previousSummary - optional previous summary text
 * @param {Array} params.messages - array of message objects { role, content }
 * @returns {Object} structured summary ready to store in DB
 */
/**
 * Summarizes a conversation into JSON string
 *
 * @param {Object} params
 * @param {string} params.previousSummary - optional previous summary text
 * @param {Array} params.messages - array of message objects { role, content, createdAt }
 * @returns {string} JSON string of the conversation summary
 */
export default function summarizeConversation({ previousSummary = "", messages = [] }) {
  if (!Array.isArray(messages)) {
    console.warn("summarizeConversation: expected an array for messages, got", messages);
    messages = [];
  }

  const lastMessages = messages.slice(-10);

  // Convert each message into a structured object
  const structuredMessages = lastMessages.map(m => ({
    role: m.role,
    content: m.content,
    timestamp: m.createdAt || new Date().toISOString(),
  }));

  // Combine with previous summary if exists
  const summary = {
    previousSummary: previousSummary || null,
    recentMessages: structuredMessages,
  };

  // Convert object to JSON string
  return JSON.stringify(summary);
}

