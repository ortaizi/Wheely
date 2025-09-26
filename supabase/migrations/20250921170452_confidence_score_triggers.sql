-- Confidence Score Calculation Triggers for Rolly MVP
-- This migration implements automated confidence score calculation
-- when reports are added or modified

-- Function: Calculate and update place confidence score
-- Based on trust-weighted aggregation with time decay
CREATE OR REPLACE FUNCTION calculate_place_confidence_score(target_place_id UUID)
RETURNS TABLE (
  new_confidence_score FLOAT,
  new_accessibility_status TEXT
) LANGUAGE plpgsql AS $$
DECLARE
  calculated_confidence FLOAT;
  calculated_status TEXT;
BEGIN
  -- Calculate weighted confidence score with time decay
  SELECT
    CASE
      WHEN SUM(trust_weighted_score) = 0 OR SUM(user_weight) = 0 THEN 0.5
      ELSE GREATEST(0.0, LEAST(1.0, SUM(trust_weighted_score) / SUM(user_weight)))
    END,
    CASE
      WHEN SUM(trust_weighted_score) / NULLIF(SUM(user_weight), 0) >= 0.8 THEN 'accessible'
      WHEN SUM(trust_weighted_score) / NULLIF(SUM(user_weight), 0) >= 0.3 THEN 'partial'
      ELSE 'not_accessible'
    END
  INTO calculated_confidence, calculated_status
  FROM (
    SELECT
      -- Status weight: accessible=1.0, partial=0.5, not_accessible=0.0
      CASE r.status
        WHEN 'accessible' THEN 1.0
        WHEN 'partial' THEN 0.5
        WHEN 'not_accessible' THEN 0.0
        ELSE 0.5
      END *
      -- User trust score weight
      GREATEST(0.1, LEAST(3.0, u.trust_score)) *
      -- Time decay: 30-day half-life (2592000 seconds)
      EXP(-EXTRACT(EPOCH FROM (NOW() - r.created_at)) / 2592000) as trust_weighted_score,

      GREATEST(0.1, LEAST(3.0, u.trust_score)) as user_weight
    FROM reports r
    JOIN users u ON r.user_id = u.id
    WHERE r.place_id = target_place_id
      AND r.created_at > NOW() - INTERVAL '1 year'  -- Only consider reports from past year
  ) weighted_reports;

  -- Handle edge case where no valid calculations exist
  IF calculated_confidence IS NULL THEN
    calculated_confidence := 0.5;
    calculated_status := 'partial';
  END IF;

  RETURN QUERY SELECT calculated_confidence, calculated_status;
END;
$$;

-- Trigger function: Update place confidence on report changes
CREATE OR REPLACE FUNCTION trigger_update_place_confidence()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  new_confidence FLOAT;
  new_status TEXT;
BEGIN
  -- Calculate new confidence score and status
  SELECT
    new_confidence_score,
    new_accessibility_status
  INTO new_confidence, new_status
  FROM calculate_place_confidence_score(NEW.place_id);

  -- Update the place with calculated values
  UPDATE places
  SET
    confidence_score = new_confidence,
    current_accessibility_status = new_status,
    updated_at = NOW()
  WHERE id = NEW.place_id;

  -- Log the update for audit trail (if needed for debugging)
  RAISE NOTICE 'Updated place % confidence: % -> %, status: %',
    NEW.place_id,
    (SELECT confidence_score FROM places WHERE id = NEW.place_id),
    new_confidence,
    new_status;

  RETURN NEW;
END;
$$;

-- Trigger function: Update user report count
CREATE OR REPLACE FUNCTION trigger_update_user_report_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  -- Increment user report count
  UPDATE users
  SET
    report_count = report_count + 1,
    -- Recalculate trust score based on new report count
    trust_score = GREATEST(0.1, LEAST(3.0,
      -- Account age component (20%)
      (EXTRACT(EPOCH FROM (NOW() - created_at)) / 31557600.0) * 0.20 +  -- 31557600 = seconds in year
      -- Report count component (30%, capped at 50 reports)
      LEAST(report_count / 50.0, 1.0) * 0.30 +
      -- Verification component (30%)
      (verified::int) * 0.30 +
      -- Base community score (20% - can be enhanced with feedback system later)
      0.20
    ))
  WHERE id = NEW.user_id;

  RETURN NEW;
END;
$$;

-- Create triggers for reports table
DROP TRIGGER IF EXISTS trigger_place_confidence_on_report_insert ON reports;
CREATE TRIGGER trigger_place_confidence_on_report_insert
  AFTER INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_place_confidence();

DROP TRIGGER IF EXISTS trigger_user_stats_on_report_insert ON reports;
CREATE TRIGGER trigger_user_stats_on_report_insert
  AFTER INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_user_report_count();

-- Create trigger for report updates (if reports can be modified)
DROP TRIGGER IF EXISTS trigger_place_confidence_on_report_update ON reports;
CREATE TRIGGER trigger_place_confidence_on_report_update
  AFTER UPDATE ON reports
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status OR OLD.place_id IS DISTINCT FROM NEW.place_id)
  EXECUTE FUNCTION trigger_update_place_confidence();

-- Utility function: Recalculate all place confidence scores (for maintenance)
CREATE OR REPLACE FUNCTION recalculate_all_place_confidence()
RETURNS TABLE (
  place_id UUID,
  old_confidence FLOAT,
  new_confidence FLOAT,
  old_status TEXT,
  new_status TEXT
) LANGUAGE plpgsql AS $$
DECLARE
  place_record RECORD;
  calc_confidence FLOAT;
  calc_status TEXT;
BEGIN
  -- Iterate through all places and recalculate
  FOR place_record IN
    SELECT id, confidence_score, current_accessibility_status
    FROM places
  LOOP
    -- Calculate new values
    SELECT
      new_confidence_score,
      new_accessibility_status
    INTO calc_confidence, calc_status
    FROM calculate_place_confidence_score(place_record.id);

    -- Update place
    UPDATE places
    SET
      confidence_score = calc_confidence,
      current_accessibility_status = calc_status,
      updated_at = NOW()
    WHERE id = place_record.id;

    -- Return the changes for monitoring
    RETURN QUERY SELECT
      place_record.id,
      place_record.confidence_score,
      calc_confidence,
      place_record.current_accessibility_status,
      calc_status;
  END LOOP;

  RETURN;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION calculate_place_confidence_score TO authenticated;
GRANT EXECUTE ON FUNCTION recalculate_all_place_confidence TO authenticated;

-- Security: These functions are SECURITY DEFINER to run with elevated privileges
ALTER FUNCTION calculate_place_confidence_score SECURITY DEFINER;
ALTER FUNCTION trigger_update_place_confidence SECURITY DEFINER;
ALTER FUNCTION trigger_update_user_report_count SECURITY DEFINER;
ALTER FUNCTION recalculate_all_place_confidence SECURITY DEFINER;

-- Add helpful comments
COMMENT ON FUNCTION calculate_place_confidence_score IS 'Calculate weighted confidence score for a place based on user trust scores and time decay';
COMMENT ON FUNCTION trigger_update_place_confidence IS 'Trigger function to automatically update place confidence when reports change';
COMMENT ON FUNCTION trigger_update_user_report_count IS 'Trigger function to update user statistics when they submit reports';
COMMENT ON FUNCTION recalculate_all_place_confidence IS 'Utility function to recalculate confidence scores for all places (maintenance use)';

-- Create index to optimize trigger performance
CREATE INDEX IF NOT EXISTS idx_reports_place_created_at ON reports (place_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_user_created_at ON reports (user_id, created_at DESC);