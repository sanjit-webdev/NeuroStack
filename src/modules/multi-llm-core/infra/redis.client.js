import { Redis } from "ioredis";

export const redis = new Redis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT) || 6379,

  // 🔴 REQUIRED for BullMQ
  maxRetriesPerRequest: null,

  // ✅ Recommended for workers
  enableReadyCheck: false,
});
