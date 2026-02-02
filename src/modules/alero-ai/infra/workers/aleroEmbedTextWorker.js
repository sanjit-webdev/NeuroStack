import "dotenv/config";
import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import logger from "../../../../config/logger.js";
import { embedText } from "../../rag/embeddings.js"; // Path to your embedText function
import { updateDocument } from "../../alero.repository.js";
import { RagProcessingStatus } from '../../../../../prisma/generated/client/index.js';



logger.info("Alero Embed-Text Worker starting");

const worker = new Worker(
  "alero-embed-text",
  async (job) => {
    const { documentId } = job.data;

    if (!documentId) {
      throw new Error("Missing documentId in job data");
    }

    try {
      logger.info("Processing embedding job", { jobId: job.id, documentId });

      await updateDocument(documentId, { status: RagProcessingStatus.EMBEDDING_PROCESSING });
      await embedText(documentId);
      await updateDocument(documentId, { status: RagProcessingStatus.EMBEDDING_COMPLETED });

      logger.info("Embedding job completed successfully", { documentId });
    } catch (error) {
      logger.error("Embedding job failed", {
        documentId,
        error: error.message,
      });

      // Update DB to reflect the failure
      await updateDocument(documentId, { status: RagProcessingStatus.EMBEDDING_FAILED });
      throw error; // Re-throw so BullMQ handles attempts/backoff
    }
  },
  {
    connection: redis,
    concurrency: 1, // Gemini/Vertex AI often have rate limits; keep this low initially
  }
);

worker.on("failed", (job, err) => {
  logger.error("Embedding job permanently failed", {
    jobId: job?.id,
    error: err.message,
  });
});