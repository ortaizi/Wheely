-- Create core database schema for Rolly MVP
-- Based on data-model.md specifications

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  trust_score FLOAT DEFAULT 1.0 CHECK (trust_score BETWEEN 0.1 AND 3.0),
  report_count INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT FALSE
);

-- Categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_he TEXT NOT NULL,
  name_en TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

-- Places table with PostGIS
CREATE TABLE places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(name) <= 200),
  address TEXT NOT NULL,
  location GEOGRAPHY(POINT) NOT NULL,
  current_accessibility_status TEXT CHECK (current_accessibility_status IN ('accessible', 'partial', 'not_accessible')),
  confidence_score FLOAT DEFAULT 0.5 CHECK (confidence_score BETWEEN 0.0 AND 1.0),
  category_id UUID REFERENCES categories(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reports table (append-only)
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID REFERENCES places(id) NOT NULL,
  user_id UUID REFERENCES users(id) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('accessible', 'partial', 'not_accessible')),
  note TEXT CHECK (length(note) <= 500),
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  is_verified BOOLEAN DEFAULT FALSE
);

-- Photos table
CREATE TABLE photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) NOT NULL,
  place_id UUID REFERENCES places(id) NOT NULL,
  storage_path TEXT NOT NULL,
  alt_text_he TEXT NOT NULL,
  alt_text_en TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  file_size INTEGER CHECK (file_size <= 5242880) -- 5MB limit
);

-- Indexes for performance
CREATE INDEX places_location_idx ON places USING GIST (location);
CREATE INDEX places_category_idx ON places (category_id);
CREATE INDEX places_confidence_updated_idx ON places (confidence_score DESC, updated_at DESC);
CREATE INDEX reports_place_created_idx ON reports (place_id, created_at DESC);
CREATE INDEX reports_user_created_idx ON reports (user_id, created_at DESC);

-- Note: One report per user per place per day constraint
-- will be enforced in application logic and RPC functions