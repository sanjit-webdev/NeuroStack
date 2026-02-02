import "dotenv/config";

import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import logger from "../../../../config/logger.js";

import { updateDocument } from "../../alero.repository.js";
import { fileProcessor } from "../../rag/fileProcessor.js";
import { enqueueEmbedTextQueue } from "../../rag/rag.service.js";
import { RagProcessingStatus } from '../../../../../prisma/generated/client/index.js';



logger.info("Alero Extract-Text Worker starting");

const worker = new Worker(
  "alero-extract-text-from-files",
  async (job) => {
    const { documentId } = job.data;

    if (!documentId) {
      throw new Error("Missing required job.data.documentId");
    }

    try {
      logger.info("Processing extract-text job", {
        jobId: job.id,
        documentId,
      });

      // Mark processing
      await updateDocument(documentId, { status: RagProcessingStatus.TEXT_EXTRACTION_PROCESSING });
      await fileProcessor.extractContextFromFile(documentId);
      await updateDocument(documentId, { status: RagProcessingStatus.TEXT_EXTRACTION_COMPLETED });

      enqueueEmbedTextQueue(documentId);

      logger.info("Extract-text job completed", {
        jobId: job.id,
        documentId,
      });
    } catch (error) {
      logger.error("Extract-text job failed", {
        jobId: job.id,
        documentId,
        error: error.message,
        stack: error.stack,
      });

      // Best effort mark as failed
      try {
        await updateDocument(documentId, { status: RagProcessingStatus.TEXT_EXTRACTION_FAILED });
      } catch (dbErr) {
        logger.error("Failed to update document status to FAILED", {
          documentId,
          error: dbErr.message,
        });
      }

      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 2,
  }
);

worker.on("failed", (job, err) => {
  logger.error("Extract-text job permanently failed", {
    jobId: job?.id,
    error: err.message,
  });
});
