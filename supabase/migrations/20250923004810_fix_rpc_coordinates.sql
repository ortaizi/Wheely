-- Fix RPC function to return proper coordinates for client-side consumption
-- Drop and recreate the function with new return signature

DROP FUNCTION IF EXISTS places_within_radius(FLOAT, FLOAT, INTEGER);

CREATE FUNCTION places_within_radius(
  center_lat FLOAT,
  center_lng FLOAT,
  radius_meters INTEGER
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  latitude FLOAT,
  longitude FLOAT,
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
    ST_Y(p.location::geometry) as latitude,
    ST_X(p.location::geometry) as longitude,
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