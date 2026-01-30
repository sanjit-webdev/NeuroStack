import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const aleroExtractTextFromFilesQueue = new Queue(
  "alero-extract-text-from-files",
  {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  }
);
