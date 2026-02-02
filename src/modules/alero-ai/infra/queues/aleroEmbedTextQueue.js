import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const aleroEmbedTextQueue = new Queue(
  "alero-embed-text",
  {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000, // Slightly longer delay as AI APIs often have rate limits
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  }
);