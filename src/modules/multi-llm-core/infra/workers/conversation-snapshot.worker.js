import "dotenv/config";
import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import logger from "../../../../config/logger.js";
import { buildSummaryMessages } from "../../utils/helper.js";


import {
  countMessages,
  getSummaryMessages,
  getLatestConversationSnapshot,
  createConversationContextSnapshot,
} from "../../multi.llm.core.repository.js";

import summarizeConversation from "../../memory/snapshot.summarizer.js";

logger.info("Conversation Snapshot Worker started");

const worker = new Worker(
  "conversation-snapshot",
  async (job) => {
    const { conversationId } = job.data;

    try {
      const messageCount = await countMessages(conversationId);

      logger.info("Conversation Snapshot messageCount", messageCount);

      // Guard: snapshot every 10 messages
      if (messageCount % 10 !== 0) {
        logger.info("Snapshot skipped", { conversationId, messageCount });
        return;
      }

      const summaryMessages = await getSummaryMessages({ conversationId });
      // const previousSnapshot =
      //   await getLatestConversationSnapshot(conversationId);

      // const summary = summarizeConversation({
      //   previousSummary: previousSnapshot?.summary,
      //   summaryMessages,
      // });

      const summary = buildSummaryMessages(summaryMessages);

      await createConversationContextSnapshot({
        conversationId,
        fromMessageNo: messageCount - 9,
        toMessageNo: messageCount,
        summary,
      });

      logger.info("Conversation snapshot created", {
        conversationId,
        range: `${messageCount - 9}-${messageCount}`,
      });
    } catch (error) {
      logger.error("Conversation snapshot failed", {
        conversationId,
        error: error.message,
        stack: error.stack,
      });
      throw error; // allow retry
    }
  },
  {
    connection: redis,
    concurrency: 1, // IMPORTANT: summaries are expensive
  }
);

worker.on("failed", (job, err) => {
  logger.error("Snapshot job permanently failed", {
    jobId: job.id,
    error: err.message,
  });
});
