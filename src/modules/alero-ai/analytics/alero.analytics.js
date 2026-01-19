import { aleroAnalyticsQueue } from "../infra/queues/alero-analytics.queue.js";
import { maskPII } from "../utils/pii.masker.js";

/**
 * Analytics logger (non-blocking, fault-tolerant)
 */
export function logUserUsage({
  messageId,
  provider,
  modelUsed,
  providerLatency = null,
  promptTokens = 0,
  responseTokens = 0,
  totalTokens = 0,
  costUsd = 0,
  wasBlocked = false,
  status, // SUCCESS | FAILURE
  failureType = null,
}) {
  try {
    aleroAnalyticsQueue.add(
      "userLog",
      {
        messageId,
        provider,
        modelUsed,
        providerLatency,
        promptTokens,
        responseTokens,
        totalTokens,
        costUsd,
        wasBlocked,
        status,
        failureType,
      },
      {
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  } catch (err) {
    // Never let analytics break the request flow
    console.error("Analytics queue error:", err.message);
  }
}
