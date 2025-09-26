-- NextAuth.js schema for Supabase adapter
-- https://next-auth.js.org/adapters/supabase

CREATE SCHEMA IF NOT EXISTS next_auth;

-- Users table for NextAuth (separate from our app users table)
CREATE TABLE IF NOT EXISTS next_auth.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  email TEXT UNIQUE,
  email_verified TIMESTAMPTZ,
  image TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Accounts table for OAuth providers
CREATE TABLE IF NOT EXISTS next_auth.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES next_auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type TEXT,
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(provider, provider_account_id)
);

-- Sessions table for NextAuth
CREATE TABLE IF NOT EXISTS next_auth.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES next_auth.users(id) ON DELETE CASCADE,
  expires TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Verification tokens table for email verification
CREATE TABLE IF NOT EXISTS next_auth.verification_tokens (
  identifier TEXT,
  token TEXT,
  expires TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (identifier, token)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS accounts_user_id_idx ON next_auth.accounts(user_id);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON next_auth.sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_session_token_idx ON next_auth.sessions(session_token);

-- Enable RLS on NextAuth tables
ALTER TABLE next_auth.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE next_auth.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE next_auth.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE next_auth.verification_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies for NextAuth (these are permissive for the service role key)
CREATE POLICY "Enable all access for service role" ON next_auth.users
  FOR ALL USING (true);

CREATE POLICY "Enable all access for service role" ON next_auth.accounts
  FOR ALL USING (true);

CREATE POLICY "Enable all access for service role" ON next_auth.sessions
  FOR ALL USING (true);

CREATE POLICY "Enable all access for service role" ON next_auth.verification_tokens
  FOR ALL USING (true);

-- Trigger to sync NextAuth users to our main users table
CREATE OR REPLACE FUNCTION sync_nextauth_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update our main users table when NextAuth user is created/updated
  INSERT INTO public.users (email, created_at)
  VALUES (NEW.email, NEW.created_at)
  ON CONFLICT (email) DO UPDATE SET
    -- Don't overwrite existing trust scores, just ensure the user exists
    email = EXCLUDED.email;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
CREATE TRIGGER sync_nextauth_user_trigger
  AFTER INSERT OR UPDATE ON next_auth.users
  FOR EACH ROW
  EXECUTE FUNCTION sync_nextauth_user();