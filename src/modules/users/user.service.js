import jwt from "jsonwebtoken";
import * as repo from "./user.repository.js";
import ApiError from "../../utils/ApiError.js";
import { hashPassword, comparePassword } from "../../utils/hash.js";
import { generateRefCode } from "../../utils/refCode.js";

const JWT_SECRET = process.env.JWT_SECRET || "access_secret";
const REFRESH_SECRET = process.env.REFRESH_SECRET || "refresh_secret";

/**
 * Generates a unique referral code.
 * Retries up to 10 times if a collision occurs.
 */
const generateUniqueRefCode = async () => {
  const MAX_ATTEMPTS = 10;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const refCode = generateRefCode(6);
    
    // Check if code exists in the database
    const exists = await repo.findUserByRefCode(refCode);

    if (!exists) {
      return refCode;
    }
    
    console.warn(`Collision detected for code: ${refCode}. Attempt ${attempt} of ${MAX_ATTEMPTS}`);
  }

  // If we reach here, we've failed 10 times
  const error = new Error("Failed to generate a unique referral code after 10 attempts.");
  error.code = "REF_CODE_GENERATION_FAILED";
  throw error;
};


/**
 * Resolves a sponsor ID from a given referral code.
 * @param {string} sponsorCode - The 'ALR-XXXXXX' string from the user.
 * @param {object} tx - The Prisma transaction client.
 * @returns {Promise<string|null>} - Returns the sponsor's UUID or throws a 400 error.
 */
export const resolveSponsorId = async (sponsorCode) => {
  if (!sponsorCode) return null;

  const sponsor = await repo.findUserByRefCode(sponsorCode);

  if (!sponsor) {
    const error = new Error("The provided sponsor code does not exist.");
    error.statusCode = 400;
    error.errorCode = "INVALID_SPONSOR_CODE";
    throw error;
  }

  return sponsor.id;
};

export const registerUser = async (data) => {
  const exists = await repo.findUserByEmail(data.email);
  if (exists) throw new ApiError(409, "Email already exists");

  const refCode = await generateUniqueRefCode();

  const sponsorUserId = await resolveSponsorId(data.sponsor_code)

  return repo.createUser({
    email: data.email,
    passwordHash: await hashPassword(data.password),
    refCode,
    sponsorUserId,
  });
};

export const loginUser = async ({ email, password }) => {
  const user = await repo.findUserByEmail(email);
  if (!user) throw new ApiError(401, "Invalid email or password");

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) throw new ApiError(401, "Invalid email or password");

  const { passwordHash, ...userWithoutPassword } = user;

  const accessToken = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "1h" });
  const refreshToken = jwt.sign({ id: user.id, email: user.email }, REFRESH_SECRET, { expiresIn: "7d" });

  await repo.saveRefreshToken(user.id, refreshToken);

  return {
    ...userWithoutPassword,
    accessToken,
    refreshToken,
  };
};

export const refreshAccessToken = async (refreshToken) => {
  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET);
    const isValid = await repo.isRefreshTokenValid(payload.id, refreshToken);
    if (!isValid) throw new ApiError(401, "Invalid refresh token");

    const newAccessToken = jwt.sign({ id: payload.id, email: payload.email }, JWT_SECRET, { expiresIn: "1h" });
    return { accessToken: newAccessToken };
  } catch (err) {
    throw new ApiError(401, "Invalid refresh token");
  }
};

export const logoutUser = async (refreshToken) => {
  await repo.deleteRefreshToken(refreshToken);
};

export const exportGenealogyCsv = async () => {
  const users = await repo.getAllUsers(); 
  const userMap = new Map(users.map(u => [u.id, u.refCode]));
  
  const columns = ["email", "ref_code", "sponsor_ref_code", "created_at"];
  let csvContent = columns.join(",") + "\n";

  users.forEach((user) => {
    const sponsorRefCode = user.sponsorUserId ? userMap.get(user.sponsorUserId) : "";

    const row = [
      user.email,
      user.refCode,
      sponsorRefCode || "",
      user.createdAt ? user.createdAt.toISOString() : ""
    ];

    const escapedRow = row.map(value => `"${String(value || "").replace(/"/g, '""')}"`);
    csvContent += escapedRow.join(",") + "\n";
  });

  return Buffer.from(csvContent, 'utf-8');
};