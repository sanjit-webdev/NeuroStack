import { lastConversationSummaryQueue } from "../infra/queues/last-conversation-summary.queue.js";
import { conversationSnapshotQueue } from "../infra/queues/conversation-snapshot.queue.js";
import { userMemoryQueue } from "../infra/queues/user-memory.queue.js";


/**
 * Queue a message to generate a summary
 */
export function GenerateSummery({
  userId,
  messageId,
  conversationId,
}) {
  try {
    console.log(messageId);
    lastConversationSummaryQueue.add(
      "generateSummary",
      {
        userId,
        messageId,
        conversationId,
      },
      {
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  } catch (err) {
    console.error("Summary queue error:", err.message);
  }
}

export async function enqueueConversationSnapshot(conversationId) {
  try {
    await conversationSnapshotQueue.add(
      "createSnapshot",
      { conversationId }
    );
  } catch (err) {
    // Never break request flow
    console.error("Snapshot queue error:", err.message);
  }
}

export async function handleUserMemory({
  userId,
  userMessage,
  messageId
}) {
  try {
    await userMemoryQueue.add(
      "saveUserMemory",
      { userId, userMessage, messageId}
    );
  } catch (err) {
    // Never break request flow
    console.error("Snapshot queue error:", err.message);
  }
}
