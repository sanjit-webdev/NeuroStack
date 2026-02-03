import { runProviderForRag } from "../providers/provider.gateway.js";
import { RagProcessingStatus } from './prisma/generated/client/index.js';
import prisma, { Prisma } from "../../../prisma/client.js";

/**
 * Retrieves contextually relevant document chunks restricted to a specific conversation.
 */
export async function retrieveRelevantDocs(userId, conversationId, query, limit = 5, threshold = 0.5) {
  try {
    const queryVector = await runProviderForRag(query);
    const vectorString = `[${queryVector.join(",")}]`;

    // We add d."conversationId" = ${conversationId} to the WHERE clause
    const matches = await prisma.$queryRaw`
      SELECT 
        dc.id, 
        dc.content, 
        dc.metadata, 
        d.filename,
        1 - (dc.embedding <=> ${vectorString}::vector) AS similarity
      FROM "DocumentChunk" dc
      JOIN "Document" d ON dc."documentId" = d.id
      WHERE d."userId" = ${userId}
        AND d."conversationId" = ${conversationId}
        AND d.status = ${RagProcessingStatus.EMBEDDING_COMPLETED}
        AND 1 - (dc.embedding <=> ${vectorString}::vector) > ${threshold}
      ORDER BY similarity DESC
      LIMIT ${limit}
    `;

    return matches;
  } catch (error) {
    console.error("[RETRIEVAL-FAILED]:", error);
    return [];
  }
}