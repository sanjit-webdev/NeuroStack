import crypto from "crypto";

export const generateRefCode = (length = 8) => {
  return crypto
    .randomBytes(length)
    .toString("base64")
    .replace(/[^A-Z0-9]/gi, "")
    .substring(0, length)
    .toUpperCase();
};
