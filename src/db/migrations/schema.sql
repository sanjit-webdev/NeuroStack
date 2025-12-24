-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  ref_code TEXT NOT NULL UNIQUE,
  sponsor_user_id UUID NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_ref_code
  ON users(ref_code);

CREATE INDEX IF NOT EXISTS idx_users_sponsor_user_id
  ON users(sponsor_user_id);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Sponsor immutability
CREATE OR REPLACE FUNCTION enforce_sponsor_immutable()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.sponsor_user_id IS NOT NULL
     AND NEW.sponsor_user_id IS DISTINCT FROM OLD.sponsor_user_id THEN
    RAISE EXCEPTION 'SPONSOR_IMMUTABLE';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_sponsor_immutable ON users;

CREATE TRIGGER trg_users_sponsor_immutable
BEFORE UPDATE OF sponsor_user_id ON users
FOR EACH ROW
EXECUTE FUNCTION enforce_sponsor_immutable();
