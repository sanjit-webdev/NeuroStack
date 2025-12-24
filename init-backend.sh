#!/bin/bash

echo "🚀 Initializing Node.js + PostgreSQL backend..."

# Root folders
mkdir -p src/{config,modules/users,db/migrations,middlewares,utils}

# ---------------- .env ----------------
cat <<EOF > .env
PORT=3000
DATABASE_URL=postgresql://postgres:password@localhost:5432/referral_db
EOF

# ---------------- server.js ----------------
cat <<EOF > src/server.js
import app from "./app.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
EOF

# ---------------- app.js ----------------
cat <<EOF > src/app.js
import express from "express";
import userRoutes from "./modules/users/user.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(express.json());
app.use("/users", userRoutes);
app.use(errorHandler);

export default app;
EOF

# ---------------- database.js ----------------
cat <<EOF > src/config/database.js
import pkg from "pg";
const { Pool } = pkg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
EOF

# ---------------- user.routes.js ----------------
cat <<EOF > src/modules/users/user.routes.js
import express from "express";
import { registerUser } from "./user.controller.js";

const router = express.Router();

router.post("/register", registerUser);

export default router;
EOF

# ---------------- user.controller.js ----------------
cat <<EOF > src/modules/users/user.controller.js
import { createUserWithReferral } from "./user.service.js";
import { validateRegisterUser } from "./user.validation.js";

export async function registerUser(req, res, next) {
  try {
    validateRegisterUser(req.body);
    const user = await createUserWithReferral(req.body);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}
EOF

# ---------------- user.service.js ----------------
cat <<EOF > src/modules/users/user.service.js
import { pool } from "../../config/database.js";
import { hashPassword } from "../../utils/hash.js";
import * as UserRepo from "./user.repository.js";

export async function createUserWithReferral(data) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let sponsorId = null;

    if (data.sponsorRefCode) {
      const sponsor = await UserRepo.findByRefCode(
        client,
        data.sponsorRefCode
      );
      if (!sponsor) throw new Error("SPONSOR_NOT_FOUND");
      sponsorId = sponsor.id;
    }

    const passwordHash = await hashPassword(data.password);

    const user = await UserRepo.createUser(
      client,
      data.email,
      passwordHash,
      data.refCode,
      sponsorId
    );

    await client.query("COMMIT");
    return user;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
EOF

# ---------------- user.repository.js ----------------
cat <<EOF > src/modules/users/user.repository.js
export async function findByRefCode(client, refCode) {
  const { rows } = await client.query(
    "SELECT id FROM users WHERE ref_code = $1",
    [refCode]
  );
  return rows[0] || null;
}

export async function createUser(
  client,
  email,
  passwordHash,
  refCode,
  sponsorUserId
) {
  const { rows } = await client.query(
    \`
    INSERT INTO users (email, password_hash, ref_code, sponsor_user_id)
    VALUES ($1, $2, $3, $4)
    RETURNING id, email, ref_code, sponsor_user_id, created_at
    \`,
    [email, passwordHash, refCode, sponsorUserId]
  );
  return rows[0];
}
EOF

# ---------------- user.validation.js ----------------
cat <<EOF > src/modules/users/user.validation.js
export function validateRegisterUser(data) {
  if (!data.email || !data.password || !data.refCode) {
    throw new Error("MISSING_FIELDS");
  }

  if (data.password.length < 8) {
    throw new Error("WEAK_PASSWORD");
  }
}
EOF

# ---------------- error.middleware.js ----------------
cat <<EOF > src/middlewares/error.middleware.js
export function errorHandler(err, req, res, next) {
  if (err.message === "MISSING_FIELDS")
    return res.status(400).json({ error: "Missing fields" });

  if (err.message === "WEAK_PASSWORD")
    return res.status(400).json({ error: "Weak password" });

  if (err.message === "SPONSOR_NOT_FOUND")
    return res.status(400).json({ error: "Invalid referral code" });

  if (err.code === "23505")
    return res.status(409).json({ error: "Duplicate email or ref code" });

  if (err.message === "SPONSOR_IMMUTABLE")
    return res.status(400).json({ error: "Sponsor cannot be changed" });

  res.status(500).json({ error: "Internal server error" });
}
EOF

# ---------------- hash.js ----------------
cat <<EOF > src/utils/hash.js
import bcrypt from "bcrypt";

export function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}
EOF

# ---------------- migration ----------------
cat <<EOF > src/db/migrations/001_create_users.sql
-- Add your final users table SQL here
EOF

echo "✅ Project structure created successfully"
