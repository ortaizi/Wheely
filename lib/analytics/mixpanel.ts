/**
 * Mixpanel Analytics Implementation
 *
 * Tracks user interactions and accessibility events for the Rolly MVP
 * Follows constitutional principles: privacy-first, minimal data collection
 */

import mixpanel from 'mixpanel-browser';

// Types for analytics events
export interface UserProperties {
  user_id?: string;
  trust_score?: number;
  reports_count?: number;
  verified?: boolean;
  language: 'he' | 'en';
  accessibility_preferences?: {
    screen_reader?: boolean;
    high_contrast?: boolean;
    reduced_motion?: boolean;
  };
}

export interface PlaceEvent {
  place_id: string;
  place_name: string;
  category: string;
  accessibility_status: 'accessible' | 'partial' | 'not_accessible';
  confidence_score: number;
  location: {
    latitude: number;
    longitude: number;
  };
}

export interface ReportEvent extends PlaceEvent {
  report_id: string;
  previous_status?: 'accessible' | 'partial' | 'not_accessible';
  has_photo: boolean;
  note_length?: number;
  submission_method: 'online' | 'offline_queue';
}

export interface MapEvent {
  zoom_level: number;
  center_lat: number;
  center_lng: number;
  viewport_bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  places_visible: number;
}

export interface PerformanceEvent {
  metric_name: 'CLS' | 'FID' | 'FCP' | 'LCP' | 'TTFB';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  navigation_type: string;
}

class MixpanelAnalytics {
  private initialized = false;
  private enabled = false;

  constructor() {
    this.initialize();
  }

  private initialize() {
    if (typeof window === 'undefined') {
      return; // Server-side rendering
    }

    const projectToken = process.env.NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN;
    const analyticsEnabled = process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true';

    if (!projectToken || !analyticsEnabled) {
      console.info('Analytics disabled or token missing');
      return;
    }

    try {
      mixpanel.init(projectToken, {
        debug: process.env.NODE_ENV === 'development',
        track_pageview: false, // We'll track page views manually
        persistence: 'localStorage',
        property_blacklist: ['$current_url', '$initial_referrer', '$referrer'],
        ip: false, // Privacy compliance - don't track IP
        ignore_dnt: false, // Respect Do Not Track
        secure_cookie: process.env.NODE_ENV === 'production',
        cross_subdomain_cookie: false,
        api_host: 'https://api-eu.mixpanel.com', // EU endpoint for privacy
      });

      this.initialized = true;
      this.enabled = true;

      console.info('Mixpanel analytics initialized');
    } catch (error) {
      console.error('Failed to initialize Mixpanel:', error);
    }
  }

  /**
   * Track accessibility-focused events
   */

  // User interactions
  trackUserSignUp(properties: { method: 'google' | 'email'; language: 'he' | 'en' }) {
    this.track('User Signed Up', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  trackUserLogin(properties: { method: 'google' | 'email'; returning_user: boolean }) {
    this.track('User Logged In', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  // Place discovery and interaction
  trackPlaceViewed(place: PlaceEvent, source: 'map_pin' | 'search' | 'list') {
    this.track('Place Viewed', {
      ...place,
      source,
      timestamp: new Date().toISOString(),
    });
  }

  trackPlaceSearched(properties: {
    query: string;
    results_count: number;
    filters_applied: string[];
    location: { latitude: number; longitude: number };
  }) {
    this.track('Places Searched', {
      ...properties,
      query_length: properties.query.length,
      has_filters: properties.filters_applied.length > 0,
      timestamp: new Date().toISOString(),
    });
  }

  // Accessibility reporting
  trackReportSubmitted(event: ReportEvent) {
    this.track('Accessibility Report Submitted', {
      ...event,
      timestamp: new Date().toISOString(),
    });
  }

  trackReportUpdated(event: ReportEvent & { update_reason: 'correction' | 'additional_info' }) {
    this.track('Accessibility Report Updated', {
      ...event,
      timestamp: new Date().toISOString(),
    });
  }

  trackPhotoUploaded(properties: {
    report_id: string;
    place_id: string;
    file_size_kb: number;
    upload_duration_ms: number;
    compression_applied: boolean;
  }) {
    this.track('Accessibility Photo Uploaded', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  // Map interactions
  trackMapInteraction(event: MapEvent & {
    action: 'zoom' | 'pan' | 'filter_applied' | 'cluster_clicked';
    interaction_method: 'touch' | 'mouse' | 'keyboard';
  }) {
    this.track('Map Interaction', {
      ...event,
      timestamp: new Date().toISOString(),
    });
  }

  trackFilterApplied(properties: {
    filter_type: 'accessibility_status' | 'category' | 'distance';
    filter_value: string;
    results_before: number;
    results_after: number;
  }) {
    this.track('Filter Applied', {
      ...properties,
      filter_effectiveness: properties.results_after / properties.results_before,
      timestamp: new Date().toISOString(),
    });
  }

  // Accessibility features usage
  trackAccessibilityFeatureUsed(properties: {
    feature: 'screen_reader' | 'high_contrast' | 'large_text' | 'reduced_motion';
    enabled: boolean;
    user_agent_supports: boolean;
  }) {
    this.track('Accessibility Feature Used', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  trackLanguageChanged(properties: { from: 'he' | 'en'; to: 'he' | 'en'; method: 'manual' | 'auto_detect' }) {
    this.track('Language Changed', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  // PWA and offline functionality
  trackPWAInstalled(properties: { install_prompt_shown: boolean; installation_source: string }) {
    this.track('PWA Installed', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  trackOfflineAction(properties: {
    action: 'report_queued' | 'report_synced' | 'map_cached' | 'data_accessed_offline';
    queue_length?: number;
    cache_size_mb?: number;
  }) {
    this.track('Offline Action', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  // Performance monitoring
  trackPerformanceMetric(event: PerformanceEvent) {
    this.track('Performance Metric', {
      ...event,
      timestamp: new Date().toISOString(),
    });
  }

  trackErrorOccurred(properties: {
    error_type: 'javascript' | 'network' | 'auth' | 'map' | 'upload';
    error_message: string;
    user_agent: string;
    page_url: string;
    stack_trace?: string; // Only in development
  }) {
    this.track('Error Occurred', {
      ...properties,
      stack_trace: process.env.NODE_ENV === 'development' ? properties.stack_trace : undefined,
      timestamp: new Date().toISOString(),
    });
  }

  // Trust system analytics
  trackTrustScoreCalculated(properties: {
    place_id: string;
    old_score: number;
    new_score: number;
    reports_count: number;
    calculation_method: 'weighted_average' | 'time_decay' | 'trust_weighted';
  }) {
    this.track('Trust Score Calculated', {
      ...properties,
      score_change: properties.new_score - properties.old_score,
      timestamp: new Date().toISOString(),
    });
  }

  // Page navigation
  trackPageView(properties: {
    page_path: string;
    page_title: string;
    referrer?: string;
    load_time_ms: number;
    user_language: 'he' | 'en';
  }) {
    this.track('Page Viewed', {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * User profile management
   */
  identifyUser(userId: string, properties?: UserProperties) {
    if (!this.isEnabled()) return;

    try {
      mixpanel.identify(userId);
      if (properties) {
        this.setUserProperties(properties);
      }
    } catch (error) {
      console.error('Failed to identify user:', error);
    }
  }

  setUserProperties(properties: UserProperties) {
    if (!this.isEnabled()) return;

    try {
      mixpanel.people.set({
        ...properties,
        $last_seen: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to set user properties:', error);
    }
  }

  incrementUserProperty(property: string, value = 1) {
    if (!this.isEnabled()) return;

    try {
      mixpanel.people.increment(property, value);
    } catch (error) {
      console.error('Failed to increment user property:', error);
    }
  }

  /**
   * Core tracking methods
   */
  track(event: string, properties?: Record<string, any>) {
    if (!this.isEnabled()) return;

    try {
      mixpanel.track(event, {
        ...properties,
        app_version: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
        platform: 'web',
        user_agent: navigator.userAgent,
        screen_resolution: `${screen.width}x${screen.height}`,
        viewport_size: `${window.innerWidth}x${window.innerHeight}`,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language,
      });
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }

  /**
   * Utility methods
   */
  isEnabled(): boolean {
    return this.initialized && this.enabled;
  }

  disable() {
    this.enabled = false;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mixpanel_opt_out', 'true');
    }
  }

  enable() {
    this.enabled = true;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('mixpanel_opt_out');
    }
  }

  reset() {
    if (!this.isEnabled()) return;

    try {
      mixpanel.reset();
    } catch (error) {
      console.error('Failed to reset analytics:', error);
    }
  }

  flush() {
    if (!this.isEnabled()) return;

    try {
      // Force send any queued events
      mixpanel.track('Flush Analytics');
    } catch (error) {
      console.error('Failed to flush analytics:', error);
    }
  }
}

// Export singleton instance
export const analytics = new MixpanelAnalytics();

// Export class for testing
export { MixpanelAnalytics };