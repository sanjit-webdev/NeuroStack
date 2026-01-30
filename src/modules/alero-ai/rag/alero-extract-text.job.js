import { aleroExtractTextFromFilesQueue } from "../infra/queues/alero-extract-text-from-files.js";

/**
 * Enqueue a background extraction job for a Document.
 * Non-blocking: never throws to the request path.
 */
export async function enqueueExtractTextJob(documentId) {
  try {
    const job = await aleroExtractTextFromFilesQueue.add(
      "extractText",
      { documentId },
      {
        removeOnComplete: true,
        removeOnFail: false,
      }
    );

    return { jobId: job.id };
  } catch (err) {
    console.error("Extract-text queue error:", err.message);
    return { jobId: null };
  }
}
