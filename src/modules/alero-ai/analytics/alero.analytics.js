import { aleroAnalyticsQueue } from "../../infra/queues/alero-analytics.queue.js";
import { maskPII } from "../utils/pii.masker.js";

export async function logSuccess({
  context,
  output,
  providerLatency,
  totalLatency,
}) {
  await aleroAnalyticsQueue.add("log", {
    userId: context.user.id,
    userEmail: context.user.email,
    userTier: context.user.tier || "free",

    requestText: maskPII(context.message),
    requestCategory: context.category,
    requestLength: context.message.length,

    modelUsed: context.model,
    providerLatencyMs: providerLatency,

    responseText: maskPII(output),
    responseLength: output.length,

    totalLatencyMs: Math.round(totalLatency),
    success: true,

    ipAddress: context.reqMeta.ip,
    userAgent: context.reqMeta.userAgent,
  });
}

export async function logFailure({
  context,
  error,
  totalLatency,
}) {
  await aleroAnalyticsQueue.add("log", {
    userId: context.user.id,
    userEmail: context.user.email,
    userTier: context.user.tier || "free",

    requestText: maskPII(context.message),
    requestCategory: context.category,
    requestLength: context.message.length,

    modelUsed: context.model,

    responseText: "",
    responseLength: 0,

    totalLatencyMs: Math.round(totalLatency),
    success: false,
    errorMessage: error.message,

    ipAddress: context.reqMeta.ip,
    userAgent: context.reqMeta.userAgent,
  });
}
