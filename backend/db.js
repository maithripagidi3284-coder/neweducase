import pg from "pg";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name VARCHAR(120) NOT NULL,
      phone VARCHAR(20),
      email VARCHAR(150) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      company_name VARCHAR(150),
      is_agency BOOLEAN DEFAULT false,
      bio TEXT,
      avatar_url TEXT,
      is_verified BOOLEAN DEFAULT false,
      verification_token TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  await pool.query(`
    ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS verification_token TEXT;
  `);
  console.log("Database ready ✅");
}