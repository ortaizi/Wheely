-- Web Vitals Performance Monitoring Tables
-- T070: Performance monitoring setup with Web Vitals

-- Table: web_vitals
-- Stores Core Web Vitals and performance metrics from client-side monitoring
CREATE TABLE web_vitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name TEXT NOT NULL CHECK (metric_name IN ('LCP', 'FID', 'CLS', 'FCP', 'TTFB', 'INP')),
  metric_value FLOAT NOT NULL CHECK (metric_value >= 0),
  rating TEXT NOT NULL CHECK (rating IN ('good', 'needs-improvement', 'poor')),
  page_url TEXT NOT NULL,
  user_agent TEXT,
  connection_type TEXT,
  device_memory INTEGER,
  is_pwa BOOLEAN DEFAULT FALSE,
  is_online BOOLEAN DEFAULT TRUE,
  recorded_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: performance_alerts
-- Stores performance alerts when metrics exceed thresholds
CREATE TABLE performance_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name TEXT NOT NULL,
  metric_value FLOAT NOT NULL,
  threshold_exceeded FLOAT NOT NULL,
  page_url TEXT NOT NULL,
  user_agent TEXT,
  is_pwa BOOLEAN DEFAULT FALSE,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  acknowledged BOOLEAN DEFAULT FALSE,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX web_vitals_metric_name_idx ON web_vitals (metric_name);
CREATE INDEX web_vitals_recorded_at_idx ON web_vitals (recorded_at DESC);
CREATE INDEX web_vitals_rating_idx ON web_vitals (rating);
CREATE INDEX web_vitals_page_url_idx ON web_vitals (page_url);
CREATE INDEX web_vitals_is_pwa_idx ON web_vitals (is_pwa);

CREATE INDEX performance_alerts_created_at_idx ON performance_alerts (created_at DESC);
CREATE INDEX performance_alerts_severity_idx ON performance_alerts (severity);
CREATE INDEX performance_alerts_acknowledged_idx ON performance_alerts (acknowledged);

-- RLS Policies
ALTER TABLE web_vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_alerts ENABLE ROW LEVEL SECURITY;

-- Web Vitals: Allow anonymous inserts (for performance monitoring)
-- Read access for authenticated users (for admin dashboard)
CREATE POLICY "web_vitals_insert_anon" ON web_vitals FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "web_vitals_select_auth" ON web_vitals FOR SELECT TO authenticated USING (true);

-- Performance Alerts: Admin access only
CREATE POLICY "performance_alerts_admin_access" ON performance_alerts FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.uid() = id
    AND raw_user_meta_data->>'role' = 'admin'
  )
);

-- Function: Get performance summary statistics
CREATE OR REPLACE FUNCTION get_performance_summary(
  hours_back INTEGER DEFAULT 24,
  metric_filter TEXT DEFAULT NULL
)
RETURNS TABLE (
  metric_name TEXT,
  total_measurements INTEGER,
  average_value FLOAT,
  min_value FLOAT,
  max_value FLOAT,
  p50_value FLOAT,
  p75_value FLOAT,
  p90_value FLOAT,
  p95_value FLOAT,
  good_count INTEGER,
  needs_improvement_count INTEGER,
  poor_count INTEGER,
  good_percentage FLOAT,
  poor_percentage FLOAT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  WITH metric_data AS (
    SELECT
      wv.metric_name,
      wv.metric_value,
      wv.rating
    FROM web_vitals wv
    WHERE
      wv.created_at >= NOW() - (hours_back || ' hours')::INTERVAL
      AND (metric_filter IS NULL OR wv.metric_name = metric_filter)
  ),
  percentiles AS (
    SELECT
      md.metric_name,
      PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY md.metric_value) as p50,
      PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY md.metric_value) as p75,
      PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY md.metric_value) as p90,
      PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY md.metric_value) as p95
    FROM metric_data md
    GROUP BY md.metric_name
  )
  SELECT
    md.metric_name,
    COUNT(*)::INTEGER as total_measurements,
    AVG(md.metric_value)::FLOAT as average_value,
    MIN(md.metric_value)::FLOAT as min_value,
    MAX(md.metric_value)::FLOAT as max_value,
    p.p50::FLOAT as p50_value,
    p.p75::FLOAT as p75_value,
    p.p90::FLOAT as p90_value,
    p.p95::FLOAT as p95_value,
    COUNT(*) FILTER (WHERE md.rating = 'good')::INTEGER as good_count,
    COUNT(*) FILTER (WHERE md.rating = 'needs-improvement')::INTEGER as needs_improvement_count,
    COUNT(*) FILTER (WHERE md.rating = 'poor')::INTEGER as poor_count,
    (COUNT(*) FILTER (WHERE md.rating = 'good')::FLOAT / COUNT(*)::FLOAT * 100)::FLOAT as good_percentage,
    (COUNT(*) FILTER (WHERE md.rating = 'poor')::FLOAT / COUNT(*)::FLOAT * 100)::FLOAT as poor_percentage
  FROM metric_data md
  LEFT JOIN percentiles p ON md.metric_name = p.metric_name
  GROUP BY md.metric_name, p.p50, p.p75, p.p90, p.p95
  ORDER BY md.metric_name;
END;
$$;

-- Function: Get performance trends over time
CREATE OR REPLACE FUNCTION get_performance_trends(
  hours_back INTEGER DEFAULT 168, -- 1 week default
  interval_hours INTEGER DEFAULT 1
)
RETURNS TABLE (
  time_bucket TIMESTAMPTZ,
  metric_name TEXT,
  average_value FLOAT,
  measurement_count INTEGER,
  good_percentage FLOAT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT
    date_trunc('hour', wv.created_at) +
    INTERVAL '1 hour' * FLOOR(EXTRACT(HOUR FROM wv.created_at) / interval_hours) * interval_hours as time_bucket,
    wv.metric_name,
    AVG(wv.metric_value)::FLOAT as average_value,
    COUNT(*)::INTEGER as measurement_count,
    (COUNT(*) FILTER (WHERE wv.rating = 'good')::FLOAT / COUNT(*)::FLOAT * 100)::FLOAT as good_percentage
  FROM web_vitals wv
  WHERE wv.created_at >= NOW() - (hours_back || ' hours')::INTERVAL
  GROUP BY time_bucket, wv.metric_name
  ORDER BY time_bucket DESC, wv.metric_name;
END;
$$;

-- Function: Get PWA vs non-PWA performance comparison
CREATE OR REPLACE FUNCTION get_pwa_performance_comparison(
  hours_back INTEGER DEFAULT 24
)
RETURNS TABLE (
  metric_name TEXT,
  pwa_average FLOAT,
  non_pwa_average FLOAT,
  pwa_good_percentage FLOAT,
  non_pwa_good_percentage FLOAT,
  performance_improvement FLOAT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  WITH pwa_stats AS (
    SELECT
      metric_name,
      AVG(metric_value) as avg_value,
      (COUNT(*) FILTER (WHERE rating = 'good')::FLOAT / COUNT(*)::FLOAT * 100) as good_pct
    FROM web_vitals
    WHERE created_at >= NOW() - (hours_back || ' hours')::INTERVAL
      AND is_pwa = true
    GROUP BY metric_name
  ),
  non_pwa_stats AS (
    SELECT
      metric_name,
      AVG(metric_value) as avg_value,
      (COUNT(*) FILTER (WHERE rating = 'good')::FLOAT / COUNT(*)::FLOAT * 100) as good_pct
    FROM web_vitals
    WHERE created_at >= NOW() - (hours_back || ' hours')::INTERVAL
      AND is_pwa = false
    GROUP BY metric_name
  )
  SELECT
    COALESCE(p.metric_name, np.metric_name) as metric_name,
    p.avg_value::FLOAT as pwa_average,
    np.avg_value::FLOAT as non_pwa_average,
    p.good_pct::FLOAT as pwa_good_percentage,
    np.good_pct::FLOAT as non_pwa_good_percentage,
    CASE
      WHEN np.avg_value > 0 THEN ((np.avg_value - p.avg_value) / np.avg_value * 100)::FLOAT
      ELSE 0::FLOAT
    END as performance_improvement
  FROM pwa_stats p
  FULL OUTER JOIN non_pwa_stats np ON p.metric_name = np.metric_name
  ORDER BY metric_name;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_performance_summary TO authenticated;
GRANT EXECUTE ON FUNCTION get_performance_trends TO authenticated;
GRANT EXECUTE ON FUNCTION get_pwa_performance_comparison TO authenticated;

-- Create a view for real-time performance monitoring dashboard
CREATE VIEW performance_dashboard AS
SELECT
  metric_name,
  AVG(metric_value) as avg_value_24h,
  COUNT(*) as measurements_24h,
  COUNT(*) FILTER (WHERE rating = 'good') as good_count,
  COUNT(*) FILTER (WHERE rating = 'poor') as poor_count,
  (COUNT(*) FILTER (WHERE rating = 'good')::FLOAT / COUNT(*)::FLOAT * 100) as good_percentage,
  MAX(created_at) as last_measurement
FROM web_vitals
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY metric_name;

-- Grant select on view
GRANT SELECT ON performance_dashboard TO authenticated;

-- Trigger: Auto-cleanup old Web Vitals data (keep 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_web_vitals()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM web_vitals
  WHERE created_at < NOW() - INTERVAL '30 days';

  -- Also cleanup old acknowledged alerts (keep 90 days)
  DELETE FROM performance_alerts
  WHERE acknowledged = true
    AND acknowledged_at < NOW() - INTERVAL '90 days';
END;
$$;

-- Schedule cleanup (would typically use pg_cron in production)
-- SELECT cron.schedule('cleanup-web-vitals', '0 2 * * *', 'SELECT cleanup_old_web_vitals();');

-- Comments for documentation
COMMENT ON TABLE web_vitals IS 'Core Web Vitals and performance metrics collected from client-side monitoring';
COMMENT ON TABLE performance_alerts IS 'Performance alerts triggered when metrics exceed defined thresholds';
COMMENT ON FUNCTION get_performance_summary IS 'Returns statistical summary of Web Vitals metrics over specified time period';
COMMENT ON FUNCTION get_performance_trends IS 'Returns time-series data for performance trending analysis';
COMMENT ON FUNCTION get_pwa_performance_comparison IS 'Compares performance metrics between PWA and non-PWA usage';
COMMENT ON VIEW performance_dashboard IS 'Real-time view of performance metrics for monitoring dashboard';