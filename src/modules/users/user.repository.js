import prisma from "../../../prisma/client.js";

/**
 * Create a new user
 */
export const createUser = async ({ email, passwordHash, refCode, sponsorId = null }) => {
  return prisma.user.create({
    data: {
      email,
      passwordHash,
      refCode,
      sponsorUserId: sponsorId,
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

/**
 * Save a refresh token
 */
export const saveRefreshToken = async (userId, token) => {
  return prisma.refreshToken.create({
    data: { userId, token },
  });
};

/**
 * Validate refresh token
 */
export const isRefreshTokenValid = async (userId, token) => {
  const rt = await prisma.refreshToken.findUnique({
    where: { token },
  });
  return rt && rt.userId === userId;
};

/**
 * Delete refresh token (logout)
 */
export const deleteRefreshToken = async (token) => {
  return prisma.refreshToken.deleteMany({
    where: { token },
  });
};
