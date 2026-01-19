import { aleroLastConversationSummaryQueue } from "../infra/queues/alero-last-conversation-summary.queue.js";
import { aleroConversationSnapshotQueue } from "../infra/queues/alero-conversation-snapshot.queue.js";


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
    aleroLastConversationSummaryQueue.add(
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
    await aleroConversationSnapshotQueue.add(
      "createSnapshot",
      { conversationId }
    );
  } catch (err) {
    // Never break request flow
    console.error("Snapshot queue error:", err.message);
  }
}
