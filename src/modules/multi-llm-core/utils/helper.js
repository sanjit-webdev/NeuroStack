import os from 'os';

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



export const checkResourceSafety = () => {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedPercent = ((totalMem - freeMem) / totalMem) * 100;

    // Goal: Stop using Memory Storage if system RAM usage exceeds 50%
    return usedPercent < 50; 
};

// Inside your upload route
export const uploadHandler = (req, res, next) => {
    if (checkResourceSafety()) {
        return memoryUpload.single('file')(req, res, next);
    } else {
        return diskUpload.single('file')(req, res, next);
    }
};

export const prepareSearchPattern = (query) => {
  const stopWords = new Set([
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "in", "on", "at", "by", "for", "with", "about", "against", "between",
    "into", "through", "during", "before", "after", "above", "below", "to",
    "from", "up", "down", "of", "off", "over", "under", "again", "further",
    "then", "once", "here", "there", "when", "where", "why", "how", "all",
    "any", "both", "each", "few", "more", "most", "other", "some", "such",
    "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very",
    "can", "will", "just", "should", "now", "what", "tell", "me"
  ]);

  const cleanWords = query
    .toLowerCase()
    .replace(/[^\w\s]/gi, '') 
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word)); // Filters words like 'npi', 'date', etc.

  return cleanWords.length > 0 ? cleanWords : [];
};