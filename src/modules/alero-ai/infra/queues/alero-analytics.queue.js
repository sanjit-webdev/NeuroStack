import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const aleroAnalyticsQueue = new Queue(
  "alero-analytics",
  { connection: redis }
);
