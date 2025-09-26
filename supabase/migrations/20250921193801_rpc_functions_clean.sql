-- RPC Functions for Rolly MVP (ASCII only)
-- GraphQL-like API endpoints for complex queries and operations

-- Function: Get nearby places with accessibility filtering
CREATE OR REPLACE FUNCTION get_nearby_places(
  user_lat FLOAT,
  user_lng FLOAT,
  search_radius INTEGER DEFAULT 1000,
  accessibility_filter TEXT DEFAULT NULL,
  category_filter UUID DEFAULT NULL,
  limit_count INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  lat FLOAT,
  lng FLOAT,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_name_he TEXT,
  category_icon TEXT,
  category_color TEXT,
  distance_meters FLOAT,
  recent_report_count INTEGER,
  last_updated TIMESTAMPTZ
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name,
    p.address,
    ST_Y(p.location::geometry) as lat,
    ST_X(p.location::geometry) as lng,
    p.current_accessibility_status,
    p.confidence_score,
    c.name_he as category_name_he,
    c.icon as category_icon,
    c.color as category_color,
    ST_Distance(
      p.location,
      ST_Point(user_lng, user_lat)::geography
    )::FLOAT as distance_meters,
    COALESCE(recent_reports.count, 0)::INTEGER as recent_report_count,
    p.updated_at as last_updated
  FROM places p
  LEFT JOIN categories c ON p.category_id = c.id
  LEFT JOIN (
    SELECT
      place_id,
      COUNT(*) as count
    FROM reports
    WHERE created_at > NOW() - INTERVAL '30 days'
    GROUP BY place_id
  ) recent_reports ON p.id = recent_reports.place_id
  WHERE
    ST_DWithin(
      p.location,
      ST_Point(user_lng, user_lat)::geography,
      search_radius
    )
    AND (accessibility_filter IS NULL OR p.current_accessibility_status = accessibility_filter)
    AND (category_filter IS NULL OR p.category_id = category_filter)
  ORDER BY distance_meters ASC
  LIMIT limit_count;
END;
$$;

-- Function: Get detailed place information with reports and photos
CREATE OR REPLACE FUNCTION get_place_details(place_uuid UUID)
RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  lat FLOAT,
  lng FLOAT,
  current_accessibility_status TEXT,
  confidence_score FLOAT,
  category_name_he TEXT,
  category_icon TEXT,
  updated_at TIMESTAMPTZ,
  recent_reports JSON,
  photos JSON
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name,
    p.address,
    ST_Y(p.location::geometry) as lat,
    ST_X(p.location::geometry) as lng,
    p.current_accessibility_status,
    p.confidence_score,
    c.name_he as category_name_he,
    c.icon as category_icon,
    p.updated_at,

    -- Recent reports as JSON
    COALESCE(
      (SELECT JSON_AGG(
        JSON_BUILD_OBJECT(
          'id', r.id,
          'status', r.status,
          'note', r.note,
          'created_at', r.created_at,
          'is_verified', r.is_verified,
          'trust_badge', CASE
            WHEN r.is_verified THEN 'verified'
            ELSE 'community'
          END
        ) ORDER BY r.created_at DESC
      )
      FROM reports r
      WHERE r.place_id = p.id
      LIMIT 10),
      '[]'::JSON
    ) as recent_reports,

    -- Photos as JSON
    COALESCE(
      (SELECT JSON_AGG(
        JSON_BUILD_OBJECT(
          'id', ph.id,
          'storage_path', ph.storage_path,
          'alt_text_he', ph.alt_text_he,
          'alt_text_en', ph.alt_text_en,
          'created_at', ph.created_at
        ) ORDER BY ph.created_at DESC
      )
      FROM photos ph
      WHERE ph.place_id = p.id
      LIMIT 20),
      '[]'::JSON
    ) as photos

  FROM places p
  LEFT JOIN categories c ON p.category_id = c.id
  WHERE p.id = place_uuid;
END;
$$;

-- Function: Submit accessibility report with trust score validation
CREATE OR REPLACE FUNCTION submit_accessibility_report(
  target_place_id UUID,
  report_status TEXT,
  report_note TEXT DEFAULT NULL,
  photo_url TEXT DEFAULT NULL
)
RETURNS TABLE (
  report_id UUID,
  success BOOLEAN,
  message TEXT,
  new_place_status TEXT,
  new_confidence_score FLOAT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  user_uuid UUID;
  new_report_id UUID;
BEGIN
  -- Get authenticated user
  user_uuid := auth.uid();

  IF user_uuid IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Authentication required'::TEXT, NULL::TEXT, NULL::FLOAT;
    RETURN;
  END IF;

  -- Validate report status
  IF report_status NOT IN ('accessible', 'partial', 'not_accessible') THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Invalid accessibility status'::TEXT, NULL::TEXT, NULL::FLOAT;
    RETURN;
  END IF;

  -- Insert new report (triggers will handle confidence calculation)
  INSERT INTO reports (place_id, user_id, status, note, photo_url)
  VALUES (target_place_id, user_uuid, report_status, report_note, photo_url)
  RETURNING id INTO new_report_id;

  -- Return success result
  RETURN QUERY SELECT
    new_report_id,
    TRUE,
    'Thank you! Your report helps the community'::TEXT,
    (SELECT current_accessibility_status FROM places WHERE id = target_place_id),
    (SELECT confidence_score FROM places WHERE id = target_place_id);
END;
$$;

-- Function: Get user profile
CREATE OR REPLACE FUNCTION get_user_profile()
RETURNS TABLE (
  id UUID,
  email TEXT,
  created_at TIMESTAMPTZ,
  trust_score FLOAT,
  report_count INTEGER,
  verified BOOLEAN,
  trust_badge TEXT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  user_uuid UUID;
BEGIN
  user_uuid := auth.uid();

  IF user_uuid IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    u.email,
    u.created_at,
    u.trust_score,
    u.report_count,
    u.verified,
    CASE
      WHEN u.verified THEN 'verified'
      WHEN u.report_count >= 10 THEN 'experienced'
      ELSE 'new'
    END as trust_badge
  FROM users u
  WHERE u.id = user_uuid;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_nearby_places TO authenticated;
GRANT EXECUTE ON FUNCTION get_place_details TO authenticated;
GRANT EXECUTE ON FUNCTION submit_accessibility_report TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_profile TO authenticated;