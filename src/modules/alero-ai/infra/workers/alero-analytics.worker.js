import "dotenv/config";

import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import prisma from "../../../../../prisma/client.js";
import logger from "../../../../config/logger.js";

logger.info("Alero Analytics Worker starting");

const worker = new Worker(
  "alero-analytics",
  async (job) => {
    try {
      logger.info("Processing analytics job", {
        jobId: job.id,
        userId: job.data.userId,
        model: job.data.modelUsed,
      });

      await prisma.aleroChatLog.create({
        data: job.data,
      });

      logger.info("Analytics job completed", {
        jobId: job.id,
      });
    } catch (error) {
      logger.error("Analytics job failed", {
        jobId: job.id,
        error: error.message,
        stack: error.stack,
      });

      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

worker.on("failed", (job, err) => {
  logger.error("Job permanently failed", {
    jobId: job.id,
    error: err.message,
  });
});
