import { runProviderForRag } from "../providers/provider.gateway.js";
import prisma, { Prisma } from "../../../../prisma/client.js";
/**
 * Retrieves contextually relevant document chunks restricted to a specific conversation.
 */
export async function retrieveRelevantDocs(conversationId, query, documentId, limit = 5, threshold = 0.5) {
  try {
    const queryVector = await runProviderForRag(query);

    const vectorString = `[${queryVector.join(",")}]`;
    const matches = await prisma.$queryRaw`
      SELECT 
        dc.id, 
        dc.content, 
        dc.metadata, 
        d.filename,
        1 - (dc.embedding <=> ${vectorString}::vector) AS similarity
      FROM "DocumentChunk" dc
      JOIN "Document" d ON dc."documentId" = d.id
      WHERE 
        d."conversationId" = ${conversationId}
        AND d.id = ${documentId}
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