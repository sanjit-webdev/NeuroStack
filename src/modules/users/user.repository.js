import prisma from "../../../prisma/client.js"; // use import, add .js if needed

/**
 * Create a new user
 */
export const createUser = async ({ email, passwordHash, refCode, sponsorId = null }) => {
  return prisma.user.create({
    data: {
      email,
      passwordHash,
      refCode,
      sponsorUserId: sponsorId, // Prisma field name
    },
    select: {
      id: true,
      email: true,
      refCode: true,
    },
  });
};

/**
 * Find user by email
 */
export const findUserByEmail = async (email) => {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      refCode: true,
      passwordHash: true,
      sponsorUserId: true,
    },
  });
};

/**
 * Find user by referral code
 */
export const findUserByRefCode = async (refCode) => {
  return prisma.user.findUnique({
    where: { refCode },
    select: {
      id: true,
      email: true,
      refCode: true,
    },
  });
};
