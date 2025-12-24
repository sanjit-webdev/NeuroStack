import db from "../../config/database.js";

export const createUser = async ({ email, passwordHash, refCode, sponsorId }) => {
  const { rows } = await db.query(
    `
    INSERT INTO users (email, password_hash, ref_code, sponsor_user_id)
    VALUES ($1, $2, $3, $4)
    RETURNING id, email, ref_code
    `,
    [email, passwordHash, refCode, sponsorId]
  );

  return rows[0];
};

export const findUserByEmail = async (email) => {
  const { rows } = await db.query(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );
  return rows[0];
};
