import { v4 as uuidv4 } from 'uuid';
import { getDocumentById, countDocumentChunks, createDocumentChunksBulk } from "../multi.llm.core.repository.js";
import { runProviderForRag } from "../providers/provider.gateway.js";
import ApiError from "../../../utils/ApiError.js";

/**
 * Converts document text into vector embeddings and stores them as searchable chunks.
 */
export async function embedText(documentId) {
  const document = await getDocumentById(documentId);
  
  if (!document || !document.extractedText) {
    throw new ApiError(404, "Document or extracted text not found.");
  }

  try {
    const existingChunksCount = await countDocumentChunks(documentId)

    if (existingChunksCount > 0) {
      console.log(`[RAG] Skipping: Document ${documentId} already has ${existingChunksCount} embeddings.`);
      return;
    }

    const text = document.extractedText;
    const chunks = chunkTextWithOverlap(text, 1000, 200);
    console.log(`[RAG] Embedding ${chunks.length} chunks for document: ${documentId}`);
    const embeddingPromises = chunks.map(chunk => runProviderForRag(chunk));
    const vectors = await Promise.all(embeddingPromises);

    const chunkRecords = chunks.map((chunk, index) => ({
      id: uuidv4(),
      content: chunk,
      embedding: vectors[index],
      documentId: documentId,
      metadata: {
        index,
        charCount: chunk.length,
        source: document.filename
      }
    }));

    await createDocumentChunksBulk(chunkRecords);
  } catch (error) {
    console.error("[EMBEDDING-FAILED]:", error);
    throw new ApiError(500, `Failed to embed document: ${error.message}`);
  }
}

/**
 * Advanced Chunking Utility
 * Splits text into overlapping segments to prevent losing context at the edges.
 */
function chunkTextWithOverlap(text, size, overlap) {
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = start + size;
    chunks.push(text.slice(start, end));
    start = end - overlap;
  }

  return chunks;
}
