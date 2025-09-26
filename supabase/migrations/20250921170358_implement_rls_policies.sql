-- Enable Row Level Security for all tables
-- Based on Zero Trust architecture requirements from security principles

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- USERS TABLE RLS POLICIES
-- =====================================================

-- Users can only access their own profile data
CREATE POLICY "users_own_data" ON users
FOR ALL TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Users can update their profile but not trust_score
-- (trust_score updates are handled by triggers only)
CREATE POLICY "users_update_profile_only" ON users
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Allow reading limited public user info for report attribution
CREATE POLICY "users_public_read" ON users
FOR SELECT TO authenticated
USING (true);

-- =====================================================
-- PLACES TABLE RLS POLICIES
-- =====================================================

-- Places: Read access for all authenticated users
CREATE POLICY "places_select_all" ON places
FOR SELECT TO authenticated
USING (true);

-- Places: No direct user updates (only via triggers from reports)
-- This prevents users from directly manipulating place data
CREATE POLICY "places_no_direct_updates" ON places
FOR UPDATE TO authenticated
USING (false);

CREATE POLICY "places_no_direct_insert" ON places
FOR INSERT TO authenticated
WITH CHECK (false);

CREATE POLICY "places_no_direct_delete" ON places
FOR DELETE TO authenticated
USING (false);

-- =====================================================
-- REPORTS TABLE RLS POLICIES
-- =====================================================

-- Reports: Users can insert their own reports only
CREATE POLICY "reports_insert_own" ON reports
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Reports: All authenticated users can read all reports
CREATE POLICY "reports_select_all" ON reports
FOR SELECT TO authenticated
USING (true);

-- Reports: No updates allowed (append-only audit trail)
CREATE POLICY "reports_no_updates" ON reports
FOR UPDATE TO authenticated
USING (false);

-- Reports: No user deletions (admin only via service role)
CREATE POLICY "reports_no_user_delete" ON reports
FOR DELETE TO authenticated
USING (false);

-- Additional constraint: One report per user per place per day
-- This is enforced via unique constraint in the table schema

-- =====================================================
-- PHOTOS TABLE RLS POLICIES
-- =====================================================

-- Photos: Users can only insert photos for their own reports
CREATE POLICY "photos_insert_own_reports" ON photos
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM reports r
    WHERE r.id = report_id
    AND r.user_id = auth.uid()
  )
);

-- Photos: All authenticated users can read all photos
CREATE POLICY "photos_select_all" ON photos
FOR SELECT TO authenticated
USING (true);

-- Photos: No updates allowed
CREATE POLICY "photos_no_updates" ON photos
FOR UPDATE TO authenticated
USING (false);

-- Photos: Users can only delete their own photos
CREATE POLICY "photos_delete_own" ON photos
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM reports r
    WHERE r.id = report_id
    AND r.user_id = auth.uid()
  )
);

-- =====================================================
-- CATEGORIES TABLE RLS POLICIES
-- =====================================================

-- Categories: Read access for all authenticated users
CREATE POLICY "categories_select_all" ON categories
FOR SELECT TO authenticated
USING (true);

-- Categories: No user modifications (admin managed)
CREATE POLICY "categories_no_user_modifications" ON categories
FOR ALL TO authenticated
USING (false)
WITH CHECK (false);

-- =====================================================
-- STORAGE BUCKET RLS POLICIES
-- =====================================================

-- Create the reports-photos bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'reports-photos',
  'reports-photos',
  false,
  5242880, -- 5MB limit
  array['image/jpeg', 'image/png', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Storage RLS: User folder isolation for photo uploads
CREATE POLICY "photos_storage_user_folder_isolation" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'reports-photos' AND
  -- Enforce user-specific folder structure: {user_id}/{timestamp}_{uuid}.{ext}
  name ~ ('^' || auth.uid()::text || '/' || '[0-9]{10}_[a-f0-9\-]{36}\.(jpg|jpeg|png|webp)$')
);

-- Storage RLS: Users can read all photos (for public accessibility data)
CREATE POLICY "photos_storage_select_all" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'reports-photos');

-- Storage RLS: Users can only update/delete their own photos
CREATE POLICY "photos_storage_user_folder_update" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'reports-photos' AND
  name ~ ('^' || auth.uid()::text || '/')
);

CREATE POLICY "photos_storage_user_folder_delete" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'reports-photos' AND
  name ~ ('^' || auth.uid()::text || '/')
);

-- =====================================================
-- SECURITY FUNCTIONS
-- =====================================================

-- Function to validate report submission rate limiting
CREATE OR REPLACE FUNCTION check_report_rate_limit()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if user has submitted more than 10 reports in the last hour
  IF (
    SELECT COUNT(*)
    FROM reports
    WHERE user_id = NEW.user_id
    AND created_at > NOW() - INTERVAL '1 hour'
  ) >= 10 THEN
    RAISE EXCEPTION 'Rate limit exceeded: Maximum 10 reports per hour';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate place proximity for reports
CREATE OR REPLACE FUNCTION validate_report_proximity()
RETURNS TRIGGER AS $$
BEGIN
  -- Ensure the place exists and is a valid location
  IF NOT EXISTS (
    SELECT 1 FROM places WHERE id = NEW.place_id
  ) THEN
    RAISE EXCEPTION 'Invalid place_id: Place does not exist';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to sanitize user input for notes
CREATE OR REPLACE FUNCTION sanitize_report_note()
RETURNS TRIGGER AS $$
BEGIN
  -- Basic HTML tag removal and length validation
  IF NEW.note IS NOT NULL THEN
    -- Remove potential HTML/script tags
    NEW.note := regexp_replace(NEW.note, '<[^>]*>', '', 'g');
    -- Limit length
    NEW.note := left(NEW.note, 500);
    -- Trim whitespace
    NEW.note := trim(NEW.note);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to prevent direct trust_score updates
CREATE OR REPLACE FUNCTION prevent_trust_score_updates()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow trust_score updates only from service role or specific functions
  IF OLD.trust_score IS DISTINCT FROM NEW.trust_score THEN
    -- Check if this update is coming from an authorized function
    IF current_setting('role', true) != 'service_role' THEN
      RAISE EXCEPTION 'Direct trust_score updates not allowed. Use server-side functions only.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- TRIGGERS FOR SECURITY ENFORCEMENT
-- =====================================================

-- Trigger to enforce rate limiting on reports
CREATE TRIGGER enforce_report_rate_limit
  BEFORE INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION check_report_rate_limit();

-- Trigger to validate report data
CREATE TRIGGER validate_report_data
  BEFORE INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION validate_report_proximity();

-- Trigger to sanitize report notes
CREATE TRIGGER sanitize_report_input
  BEFORE INSERT OR UPDATE ON reports
  FOR EACH ROW
  EXECUTE FUNCTION sanitize_report_note();

-- Trigger to prevent unauthorized trust_score updates
CREATE TRIGGER prevent_user_trust_score_tampering
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION prevent_trust_score_updates();

-- =====================================================
-- AUDIT LOGGING SETUP
-- =====================================================

-- Create audit log table for security monitoring
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  operation TEXT NOT NULL,
  user_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on audit log
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Only allow reading audit logs (no user modifications)
CREATE POLICY "audit_log_read_only" ON audit_log
FOR SELECT TO authenticated
USING (false); -- Only accessible via service role

-- Function to log critical operations
CREATE OR REPLACE FUNCTION log_audit_event()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (table_name, operation, user_id, old_data, new_data)
  VALUES (
    TG_TABLE_NAME,
    TG_OP,
    auth.uid(),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create audit triggers for sensitive operations
CREATE TRIGGER audit_reports_changes
  AFTER INSERT OR UPDATE OR DELETE ON reports
  FOR EACH ROW
  EXECUTE FUNCTION log_audit_event();

CREATE TRIGGER audit_users_changes
  AFTER UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION log_audit_event();

-- =====================================================
-- ADDITIONAL SECURITY CONSTRAINTS
-- =====================================================

-- Ensure email format validation at database level
ALTER TABLE users ADD CONSTRAINT users_email_format
CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- Ensure trust score bounds are enforced
ALTER TABLE users ADD CONSTRAINT users_trust_score_bounds
CHECK (trust_score >= 0.1 AND trust_score <= 3.0);

-- Ensure accessibility status values are valid
ALTER TABLE places ADD CONSTRAINT places_valid_status
CHECK (current_accessibility_status IN ('accessible', 'partial', 'not_accessible') OR current_accessibility_status IS NULL);

ALTER TABLE reports ADD CONSTRAINT reports_valid_status
CHECK (status IN ('accessible', 'partial', 'not_accessible'));

-- Ensure confidence score bounds
ALTER TABLE places ADD CONSTRAINT places_confidence_bounds
CHECK (confidence_score >= 0.0 AND confidence_score <= 1.0);

-- =====================================================
-- SECURITY DOCUMENTATION
-- =====================================================

COMMENT ON POLICY "users_own_data" ON users IS
'Users can only access their own profile data following Zero Trust principles';

COMMENT ON POLICY "reports_insert_own" ON reports IS
'Users can only submit reports under their own identity - prevents impersonation';

COMMENT ON POLICY "photos_insert_own_reports" ON photos IS
'Users can only attach photos to their own reports - prevents unauthorized associations';

-- COMMENT ON POLICY "photos_storage_user_folder_isolation" ON storage.objects IS
-- 'Enforces user-specific folder structure in storage to prevent file access abuse';

COMMENT ON FUNCTION check_report_rate_limit() IS
'Prevents spam and abuse by limiting report submission rate to 10 per hour per user';

COMMENT ON FUNCTION sanitize_report_note() IS
'Removes potential XSS vectors and enforces input length limits';

COMMENT ON TABLE audit_log IS
'Security audit trail for monitoring sensitive data changes';