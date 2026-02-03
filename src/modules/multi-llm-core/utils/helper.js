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