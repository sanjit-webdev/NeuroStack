import { extractTextFromFilesQueue } from "../infra/queues/extract-text-from-files.js";
import { embedTextQueue } from "../infra/queues/embed-text.queue.js";
import { getDocumentByConversationIdOrDocumentId } from "../multi.llm.core.repository.js";
import { getStructuredDataFromProvider } from "../providers/provider.gateway.js";
import { json } from "zod";


/**
 * Enqueue a background extraction job for a Document.
 * Non-blocking: never throws to the request path.
 */
export async function enqueueExtractTextJob(documentId) {
  try {
    const job = await extractTextFromFilesQueue.add(
      "extractText",
      { documentId },
      {
        removeOnComplete: true,
        removeOnFail: false,
      }
    );

    return { jobId: job.id };
  } catch (err) {
    console.error("Extract-text queue error:", err.message);
    return { jobId: null };
  }
}

export async function enqueueEmbedTextQueue(documentId) {
  try {
    const job = await embedTextQueue.add(`embed-${documentId}`, { documentId });

    return { jobId: job.id };
  } catch (err) {
    console.error("Extract-text queue error:", err.message);
    return { jobId: null };
  }
}

export async function determineQueryContext(conversationId, userMessage) {
  const conversationFiles = await getDocumentByConversationIdOrDocumentId(conversationId, null, userMessage);
  
  if (!conversationFiles || conversationFiles.length === 0) {
    return { 
      shouldSearch: false, 
      targetFileIds: [], 
      intent: "GENERAL_CHAT", 
      reason: "No files available." 
    };
  }

  try {
    const fileSummaries = conversationFiles.map(f => (
      `FILE_ID: ${f.id}\nFILENAME: ${f.filename}\nCONTENT_SNIPPETS: ${f.head} ... ${f.middle} ... ${f.tail}`
    )).join("\n\n---\n\n");

    const combinedPrompt = `
      <user_query>
      ${userMessage}
      </user_query>

      <available_documents>
      ${fileSummaries}
      </available_documents>
    `.trim();

    const decision = await getStructuredDataFromProvider(combinedPrompt, "orchestrator");
    const parsedText = JSON.parse(decision.text);

    // Note : need to store the user log data into the sb for the token and cost calculation.

    const { shouldSearch, targetFileIds } = parsedText;
    return { shouldSearch, targetFileIds };

  } catch (error) {
    console.error("[ROUTER-ERROR]:", error);
    return { 
      shouldSearch: true, 
      targetFileIds: conversationFiles.map(f => f.id), 
      intent: "FALLBACK" 
    };
  }
}