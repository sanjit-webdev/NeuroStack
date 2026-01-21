import "dotenv/config";
import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import logger from "../../../../config/logger.js";

import { userMemoryBuild } from "../../llm/userMemory.js";
import aiResponseParser from "../../utils/aiResponseParser.js";
import { upsertUserMemory } from "../../alero.repository.js";
import { calculateCost } from "../../utils/cost.calculator.js";
import { logUserUsage } from "../../analytics/alero.analytics.js";


logger.info("User Memory Worker started");

const worker = new Worker(
  "alero-user-memory",
  async (job) => {
    const { userId, userMessage } = job.data;

    try {
      const { text, usage, model, latency, provider } = await userMemoryBuild(userMessage);

      const { memories } = aiResponseParser.parseGeminiJson(text);
      if (!memories?.length) {
        logger.info("No user memory extracted", { userId });
        return;
      }

      for (const memory of memories) {
        await upsertUserMemory({
          userId,
          ...memory,
        });
      }

      const costUsd = calculateCost({
        model: provider.toLowerCase(),
        promptTokens: usage.promptTokens,
        responseTokens: usage.responseTokens
      });

      // logUserUsage({
      //   messageId,
      //   provider,
      //   modelUsed: model,
      //   providerLatency: latency,
      //   promptTokens: usage.promptTokens,
      //   responseTokens: usage.responseTokens,
      //   totalTokens: usage.totalTokens,
      //   costUsd,
      //   status: true,
      //   wasBlocked: false,
      // })

      logger.info("User memory successfully upserted", {
        userId,
        memoryCount: memories.length,
      });
    } catch (error) {
      logger.error("User memory processing failed", {
        userId,
        error: error.message,
        stack: error.stack,
      });

      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 1,
  }
);

worker.on("failed", (job, err) => {
  logger.error("User memory job permanently failed", {
    jobId: job.id,
    error: err.message,
  });
});
