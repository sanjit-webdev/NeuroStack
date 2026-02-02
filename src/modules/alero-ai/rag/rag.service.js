import { aleroExtractTextFromFilesQueue } from "../infra/queues/alero-extract-text-from-files.js";
import { aleroEmbedTextQueue } from "../infra/queues/aleroEmbedTextQueue.js";
import { getDocumentByConversationId } from "../alero.repository.js";


/**
 * Enqueue a background extraction job for a Document.
 * Non-blocking: never throws to the request path.
 */
export async function enqueueExtractTextJob(documentId) {
  try {
    const job = await aleroExtractTextFromFilesQueue.add(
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
    const job = await aleroEmbedTextQueue.add(`embed-${documentId}`, { documentId });

    return { jobId: job.id };
  } catch (err) {
    console.error("Extract-text queue error:", err.message);
    return { jobId: null };
  }
}

export async function determineQueryContext(conversationId, userMessage) {
  // 1. Fetch all documents linked to this conversation that are fully embedded
  const conversationFiles = await prisma.document.findMany({
    where: { 
      conversationId: conversationId,
      status: RagProcessingStatus.EMBEDDING_COMPLETED 
    },
    select: {
      id: true,
      filename: true,
      metadata: true
    }
  });

  if (conversationFiles.length === 0) {
    return { shouldSearch: false, targetFileIds: [], reason: "No processed files found." };
  }

  try {
    // 2. Prepare a simplified list for the Router LLM
    const fileList = conversationFiles.map(f => ({
      id: f.id,
      name: f.filename,
      description: f.metadata?.description || "General content"
    }));

    // 3. Call your Router LLM (e.g., Gemini Flash) to judge relevancy
    // This is a helper you'll create to send a prompt to the LLM
    const decision = await callRouterLLM(userMessage, fileList);

    return {
      shouldSearch: decision.relevant, // Boolean: Did the user ask about files?
      targetFileIds: decision.selectedFileIds, // Array: Which IDs should we query?
      intent: decision.intent, // String: e.g., "GREETING", "DOCUMENT_QUERY", "GENERAL_KNOWLEDGE"
    };

  } catch (error) {
    console.error("[ROUTER-FAILED]:", error);
    // Fallback: If the router fails, search all files in the conversation as a backup
    return { 
      shouldSearch: true, 
      targetFileIds: conversationFiles.map(f => f.id), 
      intent: "FALLBACK_SEARCH" 
    };
  }
}