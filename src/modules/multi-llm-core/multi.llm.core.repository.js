import prisma, { Prisma } from "../../../prisma/client.js";
import { prepareSearchPattern } from "./utils/helper.js"
//////////////////////
// CONVERSATION
//////////////////////

/**
 * Create a conversation
 */
export const createConversation = (data, tx = prisma) => {
  return tx.conversation.create({ data });
};


/**
 * Check if a conversation exists by ID
 * @param {string} conversationId
 * @param {object} tx - Optional Prisma transaction client
 * @returns {Promise<Conversation | null>}
 */
export const existConversation = (conversationId, tx = prisma) => {
  return tx.conversation.findUnique({
    where: { id: conversationId },
  });
};

//////////////////////
// MESSAGE
//////////////////////

/**
 * Create a message (USER / ASSISTANT / SYSTEM / TOOL)
 */
export const createMessage = (data, tx = prisma) => {
  return tx.message.create({ data });
};

/**
 * Update a message (assistant success/failure updates)
 */
export const updateMessage = (messageId, data, tx = prisma) => {
  return tx.message.update({
    where: { id: messageId },
    data,
  });
};

/**
 * Count messages in a conversation
 */
export const countMessages = (conversationId, tx = prisma) => {
  return tx.message.count({
    where: { conversationId },
  });
};

/**
 * Get messages by range (used for snapshots / summarization)
 */
export const getMessagesByRange = (
  conversationId,
  from = 0,
  limit = 10,
  tx = prisma
) => {
  return tx.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    skip: from,
    take: limit,
  });
};



export const createSummeryMessage = (data, tx = prisma) => {
  const { messageId, summary } = data;
  return tx.messageSummary.upsert({
    where: { messageId },
    update: { summary },
    create: {
      messageId,
      summary,
    },
  });
};

export const getSummaryMessages = (
  { conversationId },
  tx = prisma
) => {
  return tx.message.findMany({
    where: {
      conversationId,
      role: "ASSISTANT",
      summary: {
        some: {},
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 5,
    select: {
      id: true,
      summary: {
        select: {
          summary: true,
          createdAt: true,
        },
      },
    },
  });
};




//////////////////////
// USAGE / COST LOG
//////////////////////

/**
 * Create a usage log (ALWAYS linked to ASSISTANT message)
 */
export const createUsageLog = (data, tx = prisma) => {
  return tx.usageLog.create({ data });
};


//////////////////////
// USER MEMORY
//////////////////////

/**
 * Upsert user memory (facts like name, preference, tone, etc.)
 */
export const upsertUserMemory = (data, tx = prisma) => {
  const { userId, key, value, type, confidence } = data;

  return tx.userMemory.upsert({
    where: {
      userId_key: {
        userId,
        key,
      },
    },
    update: {
      value,
      type,
      confidence,
      updatedAt: new Date(),
    },
    create: {
      userId,
      key,
      value,
      type,
      confidence,
    },
  });
};

/**
 * Get all stored memory for a user
 */
export const getUserMemory = (userId, tx = prisma) => {
  return tx.userMemory.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
};

//////////////////////
// CONVERSATION CONTEXT SNAPSHOT
//////////////////////

/**
 * Get latest snapshot for a conversation
 */
export const getLatestConversationSnapshot = (
  conversationId,
  tx = prisma
) => {
  return tx.conversationContextSnapshot.findFirst({
    where: { conversationId },
    orderBy: { toMessageNo: "desc" },
  });
};

/**
 * Create a conversation context snapshot
 */
export const createConversationContextSnapshot = (
  data,
  tx = prisma
) => {
  return tx.conversationContextSnapshot.create({ data });
};

export const getMessagesUsingConversationId = (conversationId, userId, limit = null, tx = prisma) => {

  // If limit is provided, use it; otherwise, Prisma retrieves all if take is undefined
  const findOptions = limit ? { take: limit } : {};

  return tx.conversation.findFirst({
    where: {
      id: conversationId,
      userId: userId,
    },
    include: {
      messages: {
        ...findOptions,
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          role: true,
          content: true,
        },
      },
    },
  });
};

//////////////////////
// DOCUMENTS (RAG)
//////////////////////

/**
 * Create a Document record
 * Stores the file path and metadata after uploadGuard passes.
 */
export const createDocument = (data, tx = prisma) => {
  return tx.document.create({ data });
};

/**
 * Get a document by ID
 */
export const getDocumentById = (documentId, tx = prisma) => {
  return tx.document.findUnique({
    where: { id: documentId },
    include: {
      _count: {
        select: { chunks: true } // Tells you how many chunks exist without loading them all
      }
    }
  });
};

/**
 * Get a document by ID
 */
export const isEmbeddingDone = async (documentId, tx = prisma) => {
  const count = await tx.document.count({
    where: { 
      id: documentId, 
      status: "EMBEDDING_COMPLETED" 
    }
  });

  return count > 0;
};

/**
 * Get a document by ID
 */
export const getDocumentByConversationIdOrDocumentId = async (conversationId, documentId = null, query = "", size = 100, tx = prisma) => {
  
  const keywords = prepareSearchPattern(query)
    .filter(word => word.length > 3)
    .sort((a, b) => b.length - a.length)
    .slice(0, 5);

  const hasKeywords = keywords.length > 0;

  const result = await tx.$queryRaw`
    WITH target_docs AS (
      SELECT id, filename, "extractedText", LOWER("extractedText") as lower_text
      FROM "Document"
      WHERE "conversationId" = ${conversationId}
        AND (${documentId}::text IS NULL OR id = ${documentId})
    )
    SELECT 
      id, 
      filename,
      SUBSTRING("extractedText", 1, ${size}) as "head",
      SUBSTRING("extractedText", GREATEST(1, LENGTH("extractedText") - ${size}), ${size}) as "tail",
      -- IF hasKeywords is false, we return empty string immediately
      CASE WHEN ${hasKeywords} = TRUE THEN (
        SELECT COALESCE(STRING_AGG(snippet, '\n'), '')
        FROM (
          SELECT DISTINCT ON (kw)
            '[Context for ' || kw || ']: ...' || 
            SUBSTRING(td."extractedText", GREATEST(1, POSITION(LOWER(kw) IN td.lower_text) - 50), ${size}) || '...' as snippet
          FROM unnest(${keywords}::text[]) AS kw
          WHERE POSITION(LOWER(kw) IN td.lower_text) > 0
          LIMIT 5
        ) s
      ) ELSE '' END as "keywordMatch"
    FROM target_docs td;
  `;
  
  return result;
};

/**
 * Returns the number of chunks existing for a specific document.
 * Used to determine if embedding should be skipped.
 */
export const countDocumentChunks = async (documentId, tx = prisma) => {
  return await tx.documentChunk.count({
    where: { documentId: documentId }
  });
};

/**
 * update document by ID
 */
export const updateDocument = (documentId, data, tx = prisma) => {
  return tx.document.update({
    where: { id: documentId },
    data,
  });
};

/**
 * Link Chunks to a Document
 * This handles the vector data we set up in Postgres 17.
 * Note: Since 'embedding' is an Unsupported("vector"), 
 * we often use raw SQL for the actual insertion of the vector.
 */
export const createDocumentChunksBulk = async (chunks, tx = prisma) => {
  if (!chunks || chunks.length === 0) return;

  // 1. Map chunks into individual SQL row fragments
  const rowFragments = chunks.map(c => {
      const vectorString = `[${c.embedding.join(",")}]`;
      // We use Prisma.sql for the inner row to keep types safe
      return Prisma.sql`(${c.id}, ${c.content}, ${vectorString}::vector, ${c.documentId}, ${c.metadata}::jsonb, NOW())`
    }
  );

  try {
    // 2. Join the row fragments with commas
    // The final result must be: INSERT ... VALUES (row1), (row2), (row3)
    return await tx.$executeRaw`
      INSERT INTO "DocumentChunk" (id, content, embedding, "documentId", metadata, "createdAt")
      VALUES ${Prisma.join(rowFragments)}
    `;
  } catch (error) {
    // Check for common pgvector issues (like dimension mismatch)
    if (error.message.includes('vector')) {
      console.error("[VECTOR-SIZE-ERROR]: Vector dimension mismatch. Expected 3072.");
    }
    console.error("[BULK-INSERT-ERROR]:", error);
    throw error;
  }
};

/**
 * Similarity Search
 * Finds the most relevant chunks based on vector distance.
 */
export const searchSimilarChunks = (vector, limit = 5, threshold = 0.5, tx = prisma) => {
  return tx.$queryRaw`
    SELECT id, content, "documentId", metadata, 
           1 - (embedding <=> ${vector}::vector) AS similarity
    FROM "DocumentChunk"
    WHERE 1 - (embedding <=> ${vector}::vector) > ${threshold}
    ORDER BY similarity DESC
    LIMIT ${limit}
  `;
};

/**
 * Delete a document and its chunks
 * (Foreign key CASCADE handles the chunks automatically in your DB schema)
 */
export const deleteDocument = (documentId, tx = prisma) => {
  return tx.document.delete({
    where: { id: documentId },
  });
};