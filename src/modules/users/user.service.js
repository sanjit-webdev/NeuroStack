import jwt from "jsonwebtoken";
import * as repo from "./user.repository.js";
import ApiError from "../../utils/ApiError.js";
import { hashPassword, comparePassword } from "../../utils/hash.js";
import { generateRefCode } from "../../utils/refCode.js";

const JWT_SECRET = process.env.JWT_SECRET || "access_secret";
const REFRESH_SECRET = process.env.REFRESH_SECRET || "refresh_secret";

const generateUniqueRefCode = async () => {
  let refCode;
  let exists;
  do {
    refCode = generateRefCode(8);
    exists = await repo.findUserByRefCode(refCode);
  } while (exists);
  return refCode;
};

export const registerUser = async (data) => {
  const exists = await repo.findUserByEmail(data.email);
  if (exists) throw new ApiError(409, "Email already exists");

  const refCode = await generateUniqueRefCode();

  return repo.createUser({
    email: data.email,
    passwordHash: await hashPassword(data.password),
    refCode,
    sponsorId: data.sponsorUserId || null,
  });
};

export const loginUser = async ({ email, password }) => {
  const user = await repo.findUserByEmail(email);
  if (!user) throw new ApiError(401, "Invalid email or password");

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) throw new ApiError(401, "Invalid email or password");

  const { passwordHash, ...userWithoutPassword } = user;

  const accessToken = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "15m" });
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

    const newAccessToken = jwt.sign({ id: payload.id, email: payload.email }, JWT_SECRET, { expiresIn: "15m" });
    return { accessToken: newAccessToken };
  } catch (err) {
    throw new ApiError(401, "Invalid refresh token");
  }
};

export const logoutUser = async (refreshToken) => {
  await repo.deleteRefreshToken(refreshToken);
};
