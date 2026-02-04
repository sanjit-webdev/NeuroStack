import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

/**
 * Hash a password using Bcrypt
 */
export const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

/**
 * Compare a plain text password with a Bcrypt hash
 */
export const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};