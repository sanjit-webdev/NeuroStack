import "dotenv/config";
import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import prisma from "../../../../../prisma/client.js";
import logger from "../../../../config/logger.js";
import { summarizeMessage } from "../../llm/summarizer.js";
import { conversationWithLastTwoMessages, createSummeryMessage } from "../../alero.repository.js"

logger.info("Alero Summary Worker starting");

const worker = new Worker(
    "alero-last-conversation-summary",
    async (job) => {
        const { userId, messageId, conversationId } = job.data;

        try {
            const lastTwoMessage = await conversationWithLastTwoMessages(conversationId, userId);
            if (!lastTwoMessage) {
                logger.warn("Message not found for summary", { conversationId });
                return;
            }

            const messageString = lastTwoMessage.messages
                .map((m) => `${m.role}: ${m.content}`)
                .join("\n\n");

            const summary = await summarizeMessage(messageString);
            const summarized  = await createSummeryMessage({messageId,summary})
            logger.info("Message summarized", summarized);
        } catch (error) {
            logger.error("Summary job failed", {
                jobId: job.id,
                messageId,
                error: error.message,
            });
            throw error;
        }
    },
    {
        connection: redis,
        concurrency: 2, // IMPORTANT: keep low
    }
);

worker.on("failed", (job, err) => {
    logger.error("Summary job permanently failed", {
        jobId: job.id,
        error: err.message,
    });
});
