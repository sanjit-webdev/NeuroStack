import prisma from "../../../prisma/client.js";

/**
 * Create a conversation
 */
export const createConversation = (data, tx = prisma) => {
  return tx.conversation.create({ data });
};

/**
 * Create a message (USER / ASSISTANT / SYSTEM / TOOL)
 */
export const createMessage = (data, tx = prisma) => {
  return tx.message.create({ data });
};

/**
 * Update a message (used for assistant success/failure updates)
 */
export const updateMessage = (messageId, data, tx = prisma) => {
  return tx.message.update({
    where: { id: messageId },
    data,
  });
};

/**
 * Create a usage log (ALWAYS linked to ASSISTANT message)
 */
export const createUsageLog = (data, tx = prisma) => {
  return tx.usageLog.create({ data });
};
