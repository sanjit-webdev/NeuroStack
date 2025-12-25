import { Worker } from "bullmq";
import { redis } from "../redis.client.js";
import prisma from "../../prisma/client.js";

new Worker(
  "alero-analytics",
  async (job) => {
    await prisma.aleroChatLog.create({
      data: job.data,
    });
  },
  { connection: redis }
);
