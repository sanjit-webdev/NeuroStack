import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const aleroUserMemoryQueue = new Queue(
  "alero-user-memory",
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
