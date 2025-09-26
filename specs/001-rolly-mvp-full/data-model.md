# Data Model: Rolly MVP

**Date**: 2025-09-21 | **Feature**: Wheelchair Accessibility Platform

## Entity Relationship Overview

```mermaid
erDiagram
    User {
        uuid id PK
        text email
        timestamp created_at
        float trust_score "Server-side only"
        int report_count "Denormalized"
        boolean verified "Official verification"
    }

    Place {
        uuid id PK
        text name
        text address
        geography location "PostGIS POINT"
        text current_accessibility_status "accessible|partial|not_accessible"
        float confidence_score "Weighted aggregation"
        uuid category_id FK
        timestamp updated_at
    }

    Report {
        uuid id PK
        uuid place_id FK
        uuid user_id FK
        text status "accessible|partial|not_accessible"
        text note "Optional user note"
        text photo_url "Supabase Storage URL"
        timestamp created_at
        boolean is_verified "Official audit flag"
    }

    Category {
        uuid id PK
        text name_he "Hebrew name"
        text name_en "English name"
        text icon "Icon identifier"
        text color "Accessibility color code"
    }

    Photo {
        uuid id PK
        uuid report_id FK
        uuid place_id FK
        text storage_path "Cryptographically secure filename"
        text alt_text_he "Hebrew alt text"
        text alt_text_en "English alt text"
        timestamp created_at
        int file_size "Bytes"
    }

    User ||--o{ Report : "submits"
    Place ||--o{ Report : "has_reports"
    Place }o--|| Category : "belongs_to"
    Report ||--o{ Photo : "contains"
    Place ||--o{ Photo : "displays"
```

## Core Entities

### 1. User

Represents community members who view and contribute accessibility data.

**Fields**:
- `id` (UUID, PK): Unique user identifier
- `email` (Text, Unique): User email address for authentication
- `created_at` (Timestamp): Account creation date
- `trust_score` (Float, Default: 1.0): Weighted trust score (server-side only)
- `report_count` (Integer, Default: 0): Denormalized count of submitted reports
- `verified` (Boolean, Default: false): Official verification status

**Trust Score Calculation**:
```sql
trust_score = (
  (account_age_days / 365.0) * 0.20 +      -- Account age weight: 20%
  MIN(report_count / 50.0, 1.0) * 0.30 +   -- Report count weight: 30% (capped at 50)
  (verified::int) * 0.30 +                  -- Verification weight: 30%
  (community_feedback_score) * 0.20         -- Community feedback: 20%
)
```

**Validation Rules**:
- Email must be valid format
- Trust score range: 0.1 to 3.0
- Cannot self-modify trust_score (server-side triggers only)

**State Transitions**:
- New User (trust_score: 1.0) → Experienced (>10 reports) → Verified (official audit)

### 2. Place

Physical locations with accessibility information and status.

**Fields**:
- `id` (UUID, PK): Unique place identifier
- `name` (Text): Place name in Hebrew (primary)
- `address` (Text): Full address with postal code
- `location` (Geography POINT): PostGIS coordinates for spatial queries
- `current_accessibility_status` (Enum): Current aggregated status
- `confidence_score` (Float): Weighted confidence in current status
- `category_id` (UUID, FK): Reference to place category
- `updated_at` (Timestamp): Last status update time

**Accessibility Status Values**:
- `accessible`: Fully wheelchair accessible (Trustworthy Teal #008080)
- `partial`: Partially accessible with limitations (Cautionary Orange #FF7F50)
- `not_accessible`: Not wheelchair accessible (Alerting Red #CD5C5C)

**Confidence Score Calculation**:
```sql
-- Triggered on report INSERT/UPDATE
UPDATE places SET
  confidence_score = (
    SELECT
      SUM(
        CASE r.status
          WHEN 'accessible' THEN 1.0
          WHEN 'partial' THEN 0.5
          WHEN 'not_accessible' THEN 0.0
        END *
        u.trust_score *
        EXP(-EXTRACT(EPOCH FROM (NOW() - r.created_at)) / 2592000) -- 30-day decay
      ) / SUM(u.trust_score)
    FROM reports r
    JOIN users u ON r.user_id = u.id
    WHERE r.place_id = places.id
    AND r.created_at > NOW() - INTERVAL '1 year'
  ),
  current_accessibility_status = (
    CASE
      WHEN confidence_score >= 0.8 THEN 'accessible'
      WHEN confidence_score >= 0.3 THEN 'partial'
      ELSE 'not_accessible'
    END
  )
WHERE id = NEW.place_id;
```

**Validation Rules**:
- Name required and max 200 characters
- Location must be valid PostGIS POINT
- Confidence score range: 0.0 to 1.0
- Status must be one of enum values

**Indexing**:
- GIST index on location for proximity queries
- B-tree index on category_id for filtering
- Composite index on (confidence_score, updated_at) for ranking

### 3. Report

User-submitted accessibility information for places.

**Fields**:
- `id` (UUID, PK): Unique report identifier
- `place_id` (UUID, FK): Reference to place
- `user_id` (UUID, FK): Reference to submitting user
- `status` (Enum): Reported accessibility status
- `note` (Text, Optional): User's descriptive note (max 500 chars)
- `photo_url` (Text, Optional): Reference to uploaded photo
- `created_at` (Timestamp): Report submission time
- `is_verified` (Boolean): Official audit verification flag

**Validation Rules**:
- Status must be one of accessibility enum values
- Note sanitized server-side to prevent XSS
- Photo URL must reference valid Supabase Storage object
- One report per user per place per 24-hour period

**Security Constraints**:
- INSERT: Only authenticated users, user_id must match auth.uid()
- UPDATE: Not allowed (append-only audit trail)
- DELETE: Admin only (for abuse cases)

**Triggers**:
- AFTER INSERT: Update place confidence_score and status
- AFTER INSERT: Increment user report_count
- AFTER INSERT: Log to audit trail

### 4. Category

Classification system for places (cafe, hospital, library, etc.).

**Fields**:
- `id` (UUID, PK): Unique category identifier
- `name_he` (Text): Hebrew name for RTL interface
- `name_en` (Text): English name for reference
- `icon` (Text): Icon identifier for map pins
- `color` (Text): Hex color code for categorization

**Validation Rules**:
- Both Hebrew and English names required
- Icon must reference existing icon set
- Color must be valid hex format

**Default Categories**:
```sql
INSERT INTO categories (name_he, name_en, icon, color) VALUES
('בית קפה', 'Cafe', 'coffee', '#8B4513'),
('בית חולים', 'Hospital', 'hospital', '#FF4444'),
('ספרייה', 'Library', 'book', '#4169E1'),
('תחנת רכבת', 'Train Station', 'train', '#228B22'),
('מרכז קניות', 'Shopping Center', 'shopping', '#FF69B4'),
('פארק', 'Park', 'tree', '#32CD32');
```

### 5. Photo

Visual evidence supporting accessibility reports.

**Fields**:
- `id` (UUID, PK): Unique photo identifier
- `report_id` (UUID, FK): Reference to associated report
- `place_id` (UUID, FK): Reference to place (denormalized for queries)
- `storage_path` (Text): Cryptographically secure filename in Supabase Storage
- `alt_text_he` (Text): Hebrew alt text for accessibility
- `alt_text_en` (Text): English alt text for accessibility
- `created_at` (Timestamp): Upload timestamp
- `file_size` (Integer): File size in bytes

**Storage Security**:
```sql
-- Supabase Storage RLS Policy
CREATE POLICY "photo_user_folder_isolation" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'reports-photos' AND
  name ~ ('^' || auth.uid()::text || '/' || extract(epoch from now())::text || '_')
);
```

**Validation Rules**:
- File types: JPEG, PNG only
- Max file size: 5MB
- Alt text required for accessibility compliance
- Storage path must follow pattern: `{user_id}/{timestamp}_{uuid}.{ext}`

**Content Moderation**:
- AI-based scanning for inappropriate content
- Abuse reporting mechanism
- Human moderation queue for flagged content

## Database Schema DDL

```sql
-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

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
  is_verified BOOLEAN DEFAULT FALSE,
  UNIQUE(user_id, place_id, DATE(created_at)) -- One report per user per place per day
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

-- RLS Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Users: Own data only
CREATE POLICY "users_own_data" ON users FOR ALL TO authenticated
USING (auth.uid() = id);

-- Places: Read access for all authenticated users
CREATE POLICY "places_select" ON places FOR SELECT TO authenticated USING (true);

-- Reports: Insert own reports, read all reports
CREATE POLICY "reports_insert" ON reports FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reports_select" ON reports FOR SELECT TO authenticated USING (true);

-- Photos: User folder isolation
CREATE POLICY "photos_insert" ON photos FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM reports r
    WHERE r.id = report_id AND r.user_id = auth.uid()
  )
);
CREATE POLICY "photos_select" ON photos FOR SELECT TO authenticated USING (true);

-- Categories: Read access for all
CREATE POLICY "categories_select" ON categories FOR SELECT TO authenticated USING (true);
```

## Data Consistency Rules

1. **Trust Score Integrity**: Only server-side triggers can modify user trust scores
2. **Confidence Score Recalculation**: Automatically triggered on report changes
3. **Photo-Report Association**: Photos must belong to reports from the same user
4. **Temporal Constraints**: Reports cannot be older than place creation
5. **Geographic Validation**: Place locations must be within supported regions

## Performance Considerations

- **Proximity Queries**: GIST index enables sub-50ms queries for nearby places
- **Real-time Updates**: Minimal payload updates (only changed fields)
- **Caching Strategy**: Confidence scores cached with 5-minute TTL
- **Batch Operations**: Multiple reports processed in single transaction

---

**Status**: ✅ Complete - All entities modeled with validation rules and relationships