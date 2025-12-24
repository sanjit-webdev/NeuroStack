// services/user.service.js
import * as repo from "./user.repository.js";
import ApiError from "../../utils/ApiError.js";
import { hashPassword, comparePassword } from "../../utils/hash.js";
import { generateRefCode } from "../../utils/refCode.js";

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
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }
  
  const isPasswordValid = await comparePassword(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const { passwordHash, ...userWithoutPassword } = user;
  return userWithoutPassword;
};