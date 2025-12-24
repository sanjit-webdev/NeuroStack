import * as repo from "./user.repository.js";
import ApiError from "../../utils/ApiError.js";
import { hashPassword } from "../../utils/hash.js";

export const registerUser = async (data) => {
  const exists = await repo.findUserByEmail(data.email);
  if (exists) throw new ApiError(409, "Email already exists");

  return repo.createUser({
    email: data.email,
    passwordHash: hashPassword(data.password),
    refCode: data.refCode,
    sponsorId: data.sponsorUserId || null,
  });
};
