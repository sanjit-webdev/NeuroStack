import prisma from "../../../prisma/client.js";

export const createChatLog = async (data) => {
  return prisma.aleroChatLog.create({ data });
};