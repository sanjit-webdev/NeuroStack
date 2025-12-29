import { aleroAnalyticsQueue } from "../infra/queues/alero-analytics.queue.js";
import { maskPII } from "../utils/pii.masker.js";
import prisma from "../../../../prisma/client.js";


/**
 * SUCCESS LOG
 */
export async function logSuccess({
  context,
  output,
  providerLatency,
  totalLatency,
  tokens,
  cost,
}) {
  await aleroAnalyticsQueue.add("log", {
    userId: context.user.id,
    userEmail: context.user.email,
    userTier: context.user.tier || "free",

    requestText: maskPII(context.message),
    requestCategory: context.category,
    requestLength: context.message.length,

    modelUsed: context.model,
    providerLatencyMs: Math.round(providerLatency),

    responseText: maskPII(output),
    responseLength: output.length,

    promptTokens: tokens.promptTokens,
    responseTokens: tokens.responseTokens,
    totalTokens: tokens.totalTokens,

    requestCostUsd: Number(cost ?? 0),

    totalLatencyMs: Math.round(totalLatency),
    success: true,

    ipAddress: context.reqMeta?.ip,
    userAgent: context.reqMeta?.userAgent,
  });
}

/**
 * FAILURE LOG
 */
export async function logFailure({
  context,
  error,
  totalLatency,
  providerLatency = 0,
}) {
  const failureType =
    error?.meta?.failureType ||
    (error?.statusCode === 403 ? "SAFETY_BLOCK" : "SYSTEM_ERROR");

  const wasProviderCalled =
    error?.meta?.wasProviderCalled ??
    providerLatency > 0;

  await aleroAnalyticsQueue.add("log", {
    userId: context.user.id,
    userEmail: context.user.email,
    userTier: context.user.tier || "free",

    requestText: maskPII(context.message),
    requestCategory: context.category,
    requestLength: context?.message?.length,

    modelUsed: context.model || "unknown",
    providerLatencyMs: Math.round(providerLatency),

    responseText: "",
    responseLength: 0,

    promptTokens: 0,
    responseTokens: 0,
    totalTokens: 0,

    // ✅ Cost is ZERO if provider not called
    requestCostUsd: wasProviderCalled ? 0 : 0,

    totalLatencyMs: Math.round(totalLatency),
    success: false,

    errorMessage: error.message,

    // 🔍 Analytics signals (very important)
    failureType,                 // SAFETY_BLOCK | PROVIDER_ERROR | SYSTEM_ERROR
    wasProviderCalled,            // boolean
    blockedKeyword: error?.meta?.blockedKeyword ?? null,

    ipAddress: context.reqMeta?.ip,
    userAgent: context.reqMeta?.userAgent,
  });
}

