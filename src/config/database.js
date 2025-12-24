import pg from "pg";
import logger from "./logger.js";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
});

export const connectDB = async () => {
  const client = await pool.connect();
  client.release();
  logger.info("PostgreSQL connected");
};

export const closeDB = async () => {
  await pool.end();
  logger.info("PostgreSQL pool closed");
};

export default pool;
