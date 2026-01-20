/**
 * Build a chronological conversation summary text
 *
 * @param {Array} summaryMessages
 * @returns {string}
 */
export function buildSummaryMessages(summaryMessages = []) {
  if (!Array.isArray(summaryMessages) || summaryMessages.length === 0) {
    return "";
  }

  return summaryMessages
    .flatMap(m => m.summary || [])
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map(s => s.summary?.trim())
    .filter(Boolean)
    .join("\n");
}
