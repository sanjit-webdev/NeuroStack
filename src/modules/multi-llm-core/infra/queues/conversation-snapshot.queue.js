import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const conversationSnapshotQueue = new Queue(
  "conversation-snapshot",
  {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: false,
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
    },
  }
);
