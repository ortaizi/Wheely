-- PostGIS RPC Functions for PlaceService proximity queries
-- These functions provide efficient geospatial operations for the Rolly platform

-- Function to find places within a radius using PostGIS
CREATE OR REPLACE FUNCTION places_within_radius(
  center_lat FLOAT,
  center_lng FLOAT,
  radius_meters INTEGER
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  location GEOGRAPHY,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_id UUID,
  updated_at TIMESTAMPTZ,
  distance_meters FLOAT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id,
    p.name,
    p.address,
    p.location,
    p.current_accessibility_status,
    p.confidence_score,
    p.category_id,
    p.updated_at,
    ST_Distance(
      p.location::geography,
      ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)::geography
    ) as distance_meters
  FROM places p
  WHERE ST_DWithin(
    p.location::geography,
    ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)::geography,
    radius_meters
  )
  ORDER BY distance_meters ASC;
$$;

-- Function to find places within a bounding box (for map viewport queries)
CREATE OR REPLACE FUNCTION places_within_bounds(
  north FLOAT,
  south FLOAT,
  east FLOAT,
  west FLOAT
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  location GEOGRAPHY,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_id UUID,
  updated_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id,
    p.name,
    p.address,
    p.location,
    p.current_accessibility_status,
    p.confidence_score,
    p.category_id,
    p.updated_at
  FROM places p
  WHERE ST_Within(
    p.location::geometry,
    ST_MakeEnvelope(west, south, east, north, 4326)
  );
$$;

-- Function to get nearest places to a point
CREATE OR REPLACE FUNCTION nearest_places(
  center_lat FLOAT,
  center_lng FLOAT,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  location GEOGRAPHY,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_id UUID,
  updated_at TIMESTAMPTZ,
  distance_meters FLOAT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id,
    p.name,
    p.address,
    p.location,
    p.current_accessibility_status,
    p.confidence_score,
    p.category_id,
    p.updated_at,
    ST_Distance(
      p.location::geography,
      ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)::geography
    ) as distance_meters
  FROM places p
  ORDER BY p.location::geography <-> ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)::geography
  LIMIT limit_count;
$$;

-- Function to recalculate place confidence score based on reports
CREATE OR REPLACE FUNCTION recalculate_place_confidence(place_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_confidence_score FLOAT;
  new_status TEXT;
BEGIN
  -- Calculate weighted confidence score
  SELECT
    COALESCE(
      SUM(
        CASE r.status
          WHEN 'accessible' THEN 1.0
          WHEN 'partial' THEN 0.5
          WHEN 'not_accessible' THEN 0.0
        END *
        u.trust_score *
        EXP(-EXTRACT(EPOCH FROM (NOW() - r.created_at)) / 2592000) -- 30-day decay
      ) / NULLIF(SUM(u.trust_score), 0),
      0.5 -- Default confidence if no reports
    )
  INTO new_confidence_score
  FROM reports r
  JOIN users u ON r.user_id = u.id
  WHERE r.place_id = recalculate_place_confidence.place_id
    AND r.created_at > NOW() - INTERVAL '1 year';

  -- Determine status based on confidence score
  IF new_confidence_score >= 0.8 THEN
    new_status := 'accessible';
  ELSIF new_confidence_score >= 0.3 THEN
    new_status := 'partial';
  ELSE
    new_status := 'not_accessible';
  END IF;

  -- Update the place
  UPDATE places
  SET
    confidence_score = new_confidence_score,
    current_accessibility_status = new_status,
    updated_at = NOW()
  WHERE id = recalculate_place_confidence.place_id;
END;
$$;

-- Function to get places needing verification (low confidence)
CREATE OR REPLACE FUNCTION places_needing_verification(limit_count INTEGER DEFAULT 50)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  location GEOGRAPHY,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_id UUID,
  updated_at TIMESTAMPTZ,
  report_count BIGINT,
  last_report_date TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id,
    p.name,
    p.address,
    p.location,
    p.current_accessibility_status,
    p.confidence_score,
    p.category_id,
    p.updated_at,
    COUNT(r.id) as report_count,
    MAX(r.created_at) as last_report_date
  FROM places p
  LEFT JOIN reports r ON p.id = r.place_id
  WHERE p.confidence_score < 0.5
  GROUP BY p.id, p.name, p.address, p.location, p.current_accessibility_status,
           p.confidence_score, p.category_id, p.updated_at
  ORDER BY p.confidence_score ASC, p.updated_at ASC
  LIMIT limit_count;
$$;

-- Function to search places with full-text search (Hebrew support)
CREATE OR REPLACE FUNCTION search_places(
  search_term TEXT,
  limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  location GEOGRAPHY,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_id UUID,
  updated_at TIMESTAMPTZ,
  relevance_score FLOAT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id,
    p.name,
    p.address,
    p.location,
    p.current_accessibility_status,
    p.confidence_score,
    p.category_id,
    p.updated_at,
    -- Simple relevance scoring
    (
      CASE
        WHEN LOWER(p.name) LIKE LOWER('%' || search_term || '%') THEN 3.0
        WHEN LOWER(p.address) LIKE LOWER('%' || search_term || '%') THEN 2.0
        ELSE 1.0
      END +
      p.confidence_score -- Boost high-confidence places
    ) as relevance_score
  FROM places p
  LEFT JOIN categories c ON p.category_id = c.id
  WHERE
    LOWER(p.name) LIKE LOWER('%' || search_term || '%') OR
    LOWER(p.address) LIKE LOWER('%' || search_term || '%') OR
    LOWER(c.name_he) LIKE LOWER('%' || search_term || '%') OR
    LOWER(c.name_en) LIKE LOWER('%' || search_term || '%')
  ORDER BY relevance_score DESC, p.confidence_score DESC
  LIMIT limit_count;
$$;

-- Function to get place statistics for dashboard
CREATE OR REPLACE FUNCTION get_place_statistics()
RETURNS JSON
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT json_build_object(
    'total_places', (SELECT COUNT(*) FROM places),
    'by_accessibility', json_build_object(
      'accessible', (SELECT COUNT(*) FROM places WHERE current_accessibility_status = 'accessible'),
      'partial', (SELECT COUNT(*) FROM places WHERE current_accessibility_status = 'partial'),
      'not_accessible', (SELECT COUNT(*) FROM places WHERE current_accessibility_status = 'not_accessible'),
      'unknown', (SELECT COUNT(*) FROM places WHERE current_accessibility_status IS NULL)
    ),
    'by_confidence', json_build_object(
      'high', (SELECT COUNT(*) FROM places WHERE confidence_score >= 0.8),
      'medium', (SELECT COUNT(*) FROM places WHERE confidence_score >= 0.3 AND confidence_score < 0.8),
      'low', (SELECT COUNT(*) FROM places WHERE confidence_score < 0.3)
    ),
    'recent_updates', (
      SELECT COUNT(*) FROM places
      WHERE updated_at > NOW() - INTERVAL '7 days'
    ),
    'avg_confidence_score', (
      SELECT ROUND(AVG(confidence_score)::numeric, 3) FROM places
    )
  );
$$;

-- Function to get places by category with accessibility breakdown
CREATE OR REPLACE FUNCTION places_by_category(
  category_uuid UUID,
  accessibility_filter TEXT DEFAULT NULL,
  min_confidence FLOAT DEFAULT NULL,
  limit_count INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  location GEOGRAPHY,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_id UUID,
  updated_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id,
    p.name,
    p.address,
    p.location,
    p.current_accessibility_status,
    p.confidence_score,
    p.category_id,
    p.updated_at
  FROM places p
  WHERE p.category_id = category_uuid
    AND (accessibility_filter IS NULL OR p.current_accessibility_status = accessibility_filter)
    AND (min_confidence IS NULL OR p.confidence_score >= min_confidence)
  ORDER BY p.confidence_score DESC, p.updated_at DESC
  LIMIT limit_count;
$$;

-- Enable trigram extension for better text search (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create indexes for better performance on geospatial queries
CREATE INDEX IF NOT EXISTS places_location_gist_idx ON places USING GIST (location);
CREATE INDEX IF NOT EXISTS places_confidence_idx ON places (confidence_score DESC);
CREATE INDEX IF NOT EXISTS places_category_confidence_idx ON places (category_id, confidence_score DESC);
CREATE INDEX IF NOT EXISTS places_status_confidence_idx ON places (current_accessibility_status, confidence_score DESC);
CREATE INDEX IF NOT EXISTS places_updated_at_idx ON places (updated_at DESC);

-- Create index for text search (after enabling trigram extension)
CREATE INDEX IF NOT EXISTS places_name_trgm_idx ON places USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS places_address_trgm_idx ON places USING GIN (address gin_trgm_ops);

-- Grant permissions to authenticated users for RPC functions
GRANT EXECUTE ON FUNCTION places_within_radius(FLOAT, FLOAT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION places_within_bounds(FLOAT, FLOAT, FLOAT, FLOAT) TO authenticated;
GRANT EXECUTE ON FUNCTION nearest_places(FLOAT, FLOAT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION recalculate_place_confidence(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION places_needing_verification(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION search_places(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_place_statistics() TO authenticated;
GRANT EXECUTE ON FUNCTION places_by_category(UUID, TEXT, FLOAT, INTEGER) TO authenticated;