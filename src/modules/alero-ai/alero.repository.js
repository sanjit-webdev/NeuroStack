import prisma from "../../../prisma/client.js";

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
  const { userId, key, value, source, confidence } = data;

  return tx.userMemory.upsert({
    where: {
      userId_key: {
        userId,
        key,
      },
    },
    update: {
      value,
      source,
      confidence,
      updatedAt: new Date(),
    },
    create: {
      userId,
      key,
      value,
      source,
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
