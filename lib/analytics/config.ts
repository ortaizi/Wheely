/**
 * Analytics Configuration
 *
 * Environment-specific analytics settings and feature flags
 * Supports development, staging, and production environments
 */

export interface AnalyticsConfig {
  enabled: boolean;
  requireConsent: boolean;
  debug: boolean;
  sampleRate: number;
  flushInterval: number;
  allowedDomains: string[];
  privacyMode: 'strict' | 'balanced' | 'minimal';
  trackingLevel: 'essential' | 'functional' | 'analytics' | 'marketing';
}

/**
 * Get analytics configuration based on environment
 */
export function getAnalyticsConfig(): AnalyticsConfig {
  const environment = process.env.NEXT_PUBLIC_ENVIRONMENT || 'development';
  const analyticsEnabled = process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true';

  const baseConfig: AnalyticsConfig = {
    enabled: analyticsEnabled,
    requireConsent: true, // Default to requiring consent for privacy compliance
    debug: false,
    sampleRate: 1.0,
    flushInterval: 10000, // 10 seconds
    allowedDomains: [],
    privacyMode: 'strict',
    trackingLevel: 'functional',
  };

  switch (environment) {
    case 'development':
      return {
        ...baseConfig,
        debug: true,
        requireConsent: false, // For easier development
        privacyMode: 'minimal',
        trackingLevel: 'analytics',
        allowedDomains: ['localhost', '127.0.0.1'],
      };

    case 'staging':
      return {
        ...baseConfig,
        debug: true,
        requireConsent: true,
        privacyMode: 'balanced',
        trackingLevel: 'functional',
        sampleRate: 0.5, // Sample 50% of events in staging
        allowedDomains: ['staging.rolly-app.vercel.app', 'rolly-staging.com'],
      };

    case 'production':
      return {
        ...baseConfig,
        debug: false,
        requireConsent: true,
        privacyMode: 'strict',
        trackingLevel: 'essential',
        sampleRate: 1.0,
        allowedDomains: ['rolly.app', 'www.rolly.app'],
      };

    default:
      return baseConfig;
  }
}

/**
 * Privacy-compliant tracking levels
 */
const essentialTracking = [
  'error_tracking',
  'performance_monitoring',
  'security_events',
];

const functionalTracking = [
  ...essentialTracking,
  'page_views',
  'button_clicks',
  'form_submissions',
  'accessibility_feature_usage',
];

const analyticsTracking = [
  ...functionalTracking,
  'user_journey_tracking',
  'search_queries',
  'filter_usage',
  'map_interactions',
  'report_submissions',
];

const marketingTracking = [
  ...analyticsTracking,
  'campaign_attribution',
  'referrer_tracking',
  'conversion_funnels',
  'engagement_metrics',
];

export const trackingLevels = {
  essential: essentialTracking,
  functional: functionalTracking,
  analytics: analyticsTracking,
  marketing: marketingTracking,
} as const;

/**
 * Event categorization for privacy compliance
 */
export const eventCategories = {
  // Essential events (always tracked when analytics enabled)
  essential: {
    app_error: 'Essential for debugging and stability',
    performance_metric: 'Essential for monitoring app performance',
    security_event: 'Essential for protecting user data',
  },

  // Functional events (require basic consent)
  functional: {
    page_view: 'Helps us understand how users navigate the app',
    accessibility_feature_used: 'Helps us improve accessibility features',
    place_viewed: 'Helps us understand which places are most useful',
    report_submitted: 'Helps us track data quality improvements',
  },

  // Analytics events (require analytics consent)
  analytics: {
    search_performed: 'Helps us improve search functionality',
    filter_applied: 'Helps us optimize filtering options',
    map_interaction: 'Helps us improve map usability',
    trust_score_calculated: 'Helps us refine data accuracy algorithms',
  },

  // Marketing events (require marketing consent)
  marketing: {
    campaign_click: 'Used for measuring marketing campaign effectiveness',
    referrer_tracked: 'Used for understanding traffic sources',
    conversion_event: 'Used for optimizing user acquisition',
  },
} as const;

/**
 * Data retention periods by event type
 */
export const dataRetention = {
  essential: 90, // 90 days
  functional: 365, // 1 year
  analytics: 730, // 2 years
  marketing: 1095, // 3 years
} as const;

/**
 * Privacy-safe default properties
 */
export function getPrivacySafeDefaults() {
  return {
    // Always include app context
    app_version: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
    platform: 'web',
    environment: process.env.NEXT_PUBLIC_ENVIRONMENT || 'development',

    // Include basic technical context (privacy-safe)
    screen_resolution: typeof window !== 'undefined' ? `${screen.width}x${screen.height}` : undefined,
    viewport_size: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : undefined,
    timezone: typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined,
    language: typeof navigator !== 'undefined' ? navigator.language : undefined,

    // Include accessibility context
    reduced_motion: typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : undefined,
    high_contrast: typeof window !== 'undefined' ? window.matchMedia('(prefers-contrast: high)').matches : undefined,

    // Timestamp for all events
    timestamp: new Date().toISOString(),
  };
}

/**
 * Check if an event should be tracked based on current privacy settings
 */
export function shouldTrackEvent(
  eventName: string,
  userConsent: {
    essential: boolean;
    functional: boolean;
    analytics: boolean;
    marketing: boolean;
  }
): boolean {
  const config = getAnalyticsConfig();

  if (!config.enabled) {
    return false;
  }

  // Determine event category
  if (eventName in eventCategories.essential) {
    return userConsent.essential;
  }

  if (eventName in eventCategories.functional) {
    return userConsent.functional;
  }

  if (eventName in eventCategories.analytics) {
    return userConsent.analytics;
  }

  if (eventName in eventCategories.marketing) {
    return userConsent.marketing;
  }

  // Default to functional level for unknown events
  return userConsent.functional;
}

/**
 * Sanitize event properties for privacy compliance
 */
export function sanitizeEventProperties(
  properties: Record<string, any>,
  privacyMode: 'strict' | 'balanced' | 'minimal' = 'strict'
): Record<string, any> {
  const sanitized = { ...properties };

  // Always remove potentially sensitive data
  delete sanitized.email;
  delete sanitized.phone;
  delete sanitized.ip_address;

  if (privacyMode === 'strict') {
    // Remove any detailed technical information
    delete sanitized.stack_trace;
    delete sanitized.detailed_error;
    delete sanitized.full_url;
    delete sanitized.user_agent; // Remove in strict mode

    // Truncate long text fields
    Object.keys(sanitized).forEach(key => {
      if (typeof sanitized[key] === 'string' && sanitized[key].length > 100) {
        sanitized[key] = sanitized[key].substring(0, 100) + '...';
      }
    });
  }

  if (privacyMode === 'balanced') {
    // Keep some technical info but limit detail
    if (sanitized.stack_trace) {
      sanitized.stack_trace = 'Stack trace available (hidden for privacy)';
    }
  }

  // Minimal mode keeps most data for development

  return sanitized;
}