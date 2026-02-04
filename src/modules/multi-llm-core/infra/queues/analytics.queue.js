import { Queue } from "bullmq";
import { redis } from "../redis.client.js";

export const analyticsQueue = new Queue(
  "analytics",
  { connection: redis }
);
