-- Supabase RPC Functions for Rolly MVP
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
  photos JSON,
  accessibility_features JSON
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
    ) as photos,

    -- Accessibility features aggregated from recent reports
    (SELECT JSON_BUILD_OBJECT(
      'entrance_accessible', COUNT(*) FILTER (WHERE r.note ILIKE '%כניסה נגישה%' OR r.note ILIKE '%accessible entrance%') > 0,
      'toilet_accessible', COUNT(*) FILTER (WHERE r.note ILIKE '%שירותים נגישים%' OR r.note ILIKE '%accessible toilet%') > 0,
      'parking_accessible', COUNT(*) FILTER (WHERE r.note ILIKE '%חניה נגישה%' OR r.note ILIKE '%accessible parking%') > 0,
      'ramp_available', COUNT(*) FILTER (WHERE r.note ILIKE '%רמפה%' OR r.note ILIKE '%ramp%') > 0,
      'elevator_available', COUNT(*) FILTER (WHERE r.note ILIKE '%מעלית%' OR r.note ILIKE '%elevator%') > 0
    )
    FROM reports r
    WHERE r.place_id = p.id AND r.created_at > NOW() - INTERVAL '6 months'
    ) as accessibility_features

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
  user_trust FLOAT;
  existing_report_today INTEGER;
  new_report_id UUID;
  calculated_confidence FLOAT;
  calculated_status TEXT;
BEGIN
  -- Get authenticated user
  user_uuid := auth.uid();

  IF user_uuid IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Authentication required'::TEXT, NULL::TEXT, NULL::FLOAT;
    RETURN;
  END IF;

  -- Check for existing report today
  SELECT COUNT(*) INTO existing_report_today
  FROM reports
  WHERE user_id = user_uuid
    AND place_id = target_place_id
    AND DATE(created_at) = CURRENT_DATE;

  IF existing_report_today > 0 THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Report already submitted today for this place'::TEXT, NULL::TEXT, NULL::FLOAT;
    RETURN;
  END IF;

  -- Get user trust score
  SELECT trust_score INTO user_trust
  FROM users
  WHERE id = user_uuid;

  -- Validate report status
  IF report_status NOT IN ('accessible', 'partial', 'not_accessible') THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Invalid accessibility status'::TEXT, NULL::TEXT, NULL::FLOAT;
    RETURN;
  END IF;

  -- Sanitize note (basic XSS prevention)
  IF report_note IS NOT NULL THEN
    report_note := REGEXP_REPLACE(report_note, '<[^>]*>', '', 'g');
    report_note := SUBSTRING(report_note FROM 1 FOR 500);
  END IF;

  -- Insert new report
  INSERT INTO reports (place_id, user_id, status, note, photo_url)
  VALUES (target_place_id, user_uuid, report_status, report_note, photo_url)
  RETURNING id INTO new_report_id;

  -- Recalculate place confidence score and status
  SELECT
    CASE
      WHEN SUM(trust_weighted_score) = 0 THEN 0.5
      ELSE SUM(trust_weighted_score) / SUM(user_weight)
    END,
    CASE
      WHEN SUM(trust_weighted_score) / SUM(user_weight) >= 0.8 THEN 'accessible'
      WHEN SUM(trust_weighted_score) / SUM(user_weight) >= 0.3 THEN 'partial'
      ELSE 'not_accessible'
    END
  INTO calculated_confidence, calculated_status
  FROM (
    SELECT
      CASE r.status
        WHEN 'accessible' THEN 1.0
        WHEN 'partial' THEN 0.5
        WHEN 'not_accessible' THEN 0.0
      END * u.trust_score * EXP(-EXTRACT(EPOCH FROM (NOW() - r.created_at)) / 2592000) as trust_weighted_score,
      u.trust_score as user_weight
    FROM reports r
    JOIN users u ON r.user_id = u.id
    WHERE r.place_id = target_place_id
      AND r.created_at > NOW() - INTERVAL '1 year'
  ) weighted_reports;

  -- Update place with new confidence score and status
  UPDATE places
  SET
    confidence_score = calculated_confidence,
    current_accessibility_status = calculated_status,
    updated_at = NOW()
  WHERE id = target_place_id;

  -- Update user report count
  UPDATE users
  SET report_count = report_count + 1
  WHERE id = user_uuid;

  -- Return success result
  RETURN QUERY SELECT
    new_report_id,
    TRUE,
    'תודה! הדיווח שלך עוזר לקהילה'::TEXT,
    calculated_status,
    calculated_confidence;
END;
$$;

-- Function: Get user profile with trust score breakdown
CREATE OR REPLACE FUNCTION get_user_profile()
RETURNS TABLE (
  id UUID,
  email TEXT,
  created_at TIMESTAMPTZ,
  trust_score FLOAT,
  report_count INTEGER,
  verified BOOLEAN,
  trust_badge TEXT,
  recent_activity JSON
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
    END as trust_badge,

    -- Recent activity as JSON
    COALESCE(
      (SELECT JSON_AGG(
        JSON_BUILD_OBJECT(
          'report_id', r.id,
          'place_name', p.name,
          'status', r.status,
          'created_at', r.created_at
        ) ORDER BY r.created_at DESC
      )
      FROM reports r
      JOIN places p ON r.place_id = p.id
      WHERE r.user_id = u.id
      LIMIT 10),
      '[]'::JSON
    ) as recent_activity

  FROM users u
  WHERE u.id = user_uuid;
END;
$$;

-- Function: Search places by name or address
CREATE OR REPLACE FUNCTION search_places(
  search_query TEXT,
  user_lat FLOAT DEFAULT NULL,
  user_lng FLOAT DEFAULT NULL,
  limit_count INTEGER DEFAULT 20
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
  distance_meters FLOAT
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
    CASE
      WHEN user_lat IS NOT NULL AND user_lng IS NOT NULL THEN
        ST_Distance(p.location, ST_Point(user_lng, user_lat)::geography)::FLOAT
      ELSE NULL
    END as distance_meters
  FROM places p
  LEFT JOIN categories c ON p.category_id = c.id
  WHERE
    p.name ILIKE '%' || search_query || '%'
    OR p.address ILIKE '%' || search_query || '%'
  ORDER BY
    CASE
      WHEN user_lat IS NOT NULL AND user_lng IS NOT NULL THEN
        ST_Distance(p.location, ST_Point(user_lng, user_lat)::geography)
      ELSE 0
    END ASC
  LIMIT limit_count;
END;
$$;

-- Function: Get accessibility statistics for dashboard
CREATE OR REPLACE FUNCTION get_accessibility_stats()
RETURNS TABLE (
  total_places INTEGER,
  accessible_places INTEGER,
  partial_places INTEGER,
  not_accessible_places INTEGER,
  total_reports INTEGER,
  reports_this_month INTEGER,
  active_users INTEGER,
  high_confidence_places INTEGER
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::INTEGER FROM places) as total_places,
    (SELECT COUNT(*)::INTEGER FROM places WHERE current_accessibility_status = 'accessible') as accessible_places,
    (SELECT COUNT(*)::INTEGER FROM places WHERE current_accessibility_status = 'partial') as partial_places,
    (SELECT COUNT(*)::INTEGER FROM places WHERE current_accessibility_status = 'not_accessible') as not_accessible_places,
    (SELECT COUNT(*)::INTEGER FROM reports) as total_reports,
    (SELECT COUNT(*)::INTEGER FROM reports WHERE created_at > NOW() - INTERVAL '1 month') as reports_this_month,
    (SELECT COUNT(DISTINCT user_id)::INTEGER FROM reports WHERE created_at > NOW() - INTERVAL '1 month') as active_users,
    (SELECT COUNT(*)::INTEGER FROM places WHERE confidence_score >= 0.8) as high_confidence_places;
END;
$$;

-- Trigger: Update place confidence score on new report
CREATE OR REPLACE FUNCTION update_place_confidence_on_report()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  calculated_confidence FLOAT;
  calculated_status TEXT;
BEGIN
  -- Recalculate confidence score for the affected place
  SELECT
    CASE
      WHEN SUM(trust_weighted_score) = 0 THEN 0.5
      ELSE SUM(trust_weighted_score) / SUM(user_weight)
    END,
    CASE
      WHEN SUM(trust_weighted_score) / SUM(user_weight) >= 0.8 THEN 'accessible'
      WHEN SUM(trust_weighted_score) / SUM(user_weight) >= 0.3 THEN 'partial'
      ELSE 'not_accessible'
    END
  INTO calculated_confidence, calculated_status
  FROM (
    SELECT
      CASE r.status
        WHEN 'accessible' THEN 1.0
        WHEN 'partial' THEN 0.5
        WHEN 'not_accessible' THEN 0.0
      END * u.trust_score * EXP(-EXTRACT(EPOCH FROM (NOW() - r.created_at)) / 2592000) as trust_weighted_score,
      u.trust_score as user_weight
    FROM reports r
    JOIN users u ON r.user_id = u.id
    WHERE r.place_id = NEW.place_id
      AND r.created_at > NOW() - INTERVAL '1 year'
  ) weighted_reports;

  -- Update place
  UPDATE places
  SET
    confidence_score = calculated_confidence,
    current_accessibility_status = calculated_status,
    updated_at = NOW()
  WHERE id = NEW.place_id;

  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_place_confidence ON reports;
CREATE TRIGGER trigger_update_place_confidence
  AFTER INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION update_place_confidence_on_report();

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_nearby_places TO authenticated;
GRANT EXECUTE ON FUNCTION get_place_details TO authenticated;
GRANT EXECUTE ON FUNCTION submit_accessibility_report TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION search_places TO authenticated;
GRANT EXECUTE ON FUNCTION get_accessibility_stats TO public;

-- RLS for function security
ALTER FUNCTION get_nearby_places SECURITY DEFINER;
ALTER FUNCTION get_place_details SECURITY DEFINER;
ALTER FUNCTION submit_accessibility_report SECURITY DEFINER;
ALTER FUNCTION get_user_profile SECURITY DEFINER;
ALTER FUNCTION search_places SECURITY DEFINER;
ALTER FUNCTION get_accessibility_stats SECURITY DEFINER;