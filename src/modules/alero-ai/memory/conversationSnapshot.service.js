import {
  countMessages,
  getSummaryMessages,
  getLatestConversationSnapshot,
  createConversationContextSnapshot,
} from "../alero.repository.js";
import  summarizeConversation  from "./snapshot.summarizer.js";

export async function maybeCreateConversationSnapshot({ conversationId }) {
  const messageCount = await countMessages(conversationId);

  console.log("messageCount",messageCount)

  // if (messageCount % 10 !== 0) return;

  const summaryMessages =  await getSummaryMessages({conversationId})
  const previousSnapshot = await getLatestConversationSnapshot(conversationId);

  const summary = summarizeConversation({
    previousSummary: previousSnapshot?.summary,
    summaryMessages,
  });

  console.log("summary",summary);

  await createConversationContextSnapshot({
    conversationId,
    fromMessageNo: messageCount - 9,
    toMessageNo: messageCount,
    summary,
  });
}
