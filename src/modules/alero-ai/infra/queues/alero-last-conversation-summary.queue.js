import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const aleroLastConversationSummaryQueue = new Queue(
  "alero-last-conversation-summary",
  {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  }
);
