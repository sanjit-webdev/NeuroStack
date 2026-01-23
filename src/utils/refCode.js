import crypto from "crypto";

/**
 * Generates a referral code with format: ALR-XXXXXX
 * Uses a specific 30-character alphabet to avoid ambiguous characters.
 */
export const generateRefCode = (length = 6) => {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZ234567";
  let result = "";

  // Generate cryptographically strong random bytes
  const randomBytes = crypto.randomBytes(length);

  for (let i = 0; i < length; i++) {
    // Map each byte to a character in our 30-char alphabet
    // Using modulo ensures we stay within the charset range
    result += charset[randomBytes[i] % charset.length];
  }

  return `ALR-${result}`;
};