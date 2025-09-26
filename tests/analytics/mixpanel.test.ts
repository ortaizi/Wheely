/**
 * Analytics (Mixpanel) Tests
 *
 * Tests analytics functionality, privacy compliance, and event tracking
 * Ensures analytics work correctly across different scenarios
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { getAnalyticsConfig, shouldTrackEvent, sanitizeEventProperties } from '@/lib/analytics/config';

// Mock Mixpanel
vi.mock('mixpanel-browser', () => ({
  default: {
    init: vi.fn(),
    track: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
    people: {
      set: vi.fn(),
      increment: vi.fn(),
    },
  },
}));

import { MixpanelAnalytics } from '@/lib/analytics/mixpanel';
import mixpanel from 'mixpanel-browser';

describe('Analytics Configuration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset environment variables
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'test';
    process.env.NEXT_PUBLIC_ENABLE_ANALYTICS = 'true';
  });

  it('should return correct config for development environment', () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'development';
    const config = getAnalyticsConfig();

    expect(config.enabled).toBe(true);
    expect(config.debug).toBe(true);
    expect(config.requireConsent).toBe(false);
    expect(config.privacyMode).toBe('minimal');
  });

  it('should return correct config for production environment', () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'production';
    const config = getAnalyticsConfig();

    expect(config.enabled).toBe(true);
    expect(config.debug).toBe(false);
    expect(config.requireConsent).toBe(true);
    expect(config.privacyMode).toBe('strict');
  });

  it('should disable analytics when environment variable is false', () => {
    process.env.NEXT_PUBLIC_ENABLE_ANALYTICS = 'false';
    const config = getAnalyticsConfig();

    expect(config.enabled).toBe(false);
  });
});

describe('Privacy Compliance', () => {
  it('should respect tracking levels for event filtering', () => {
    const userConsent = {
      essential: true,
      functional: true,
      analytics: false,
      marketing: false,
    };

    expect(shouldTrackEvent('app_error', userConsent)).toBe(true);
    expect(shouldTrackEvent('page_view', userConsent)).toBe(true);
    expect(shouldTrackEvent('search_performed', userConsent)).toBe(false);
    expect(shouldTrackEvent('campaign_click', userConsent)).toBe(false);
  });

  it('should sanitize properties in strict privacy mode', () => {
    const properties = {
      email: 'user@example.com',
      user_agent: 'Mozilla/5.0...',
      stack_trace: 'Error at line 123...',
      long_text: 'a'.repeat(200),
      safe_property: 'safe_value',
    };

    const sanitized = sanitizeEventProperties(properties, 'strict');

    expect(sanitized.email).toBeUndefined();
    expect(sanitized.user_agent).toBeUndefined();
    expect(sanitized.stack_trace).toBeUndefined();
    expect(sanitized.long_text).toHaveLength(103); // 100 chars + '...'
    expect(sanitized.safe_property).toBe('safe_value');
  });

  it('should preserve more data in minimal privacy mode', () => {
    const properties = {
      email: 'user@example.com',
      user_agent: 'Mozilla/5.0...',
      stack_trace: 'Error at line 123...',
      safe_property: 'safe_value',
    };

    const sanitized = sanitizeEventProperties(properties, 'minimal');

    expect(sanitized.email).toBeUndefined(); // Always removed
    expect(sanitized.user_agent).toBe('Mozilla/5.0...'); // Kept in minimal mode
    expect(sanitized.stack_trace).toBe('Error at line 123...'); // Kept in minimal mode
    expect(sanitized.safe_property).toBe('safe_value');
  });
});

describe('MixpanelAnalytics', () => {
  let analytics: MixpanelAnalytics;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'navigator', {
      value: {
        userAgent: 'test-user-agent',
        language: 'en-US',
      },
      writable: true,
    });

    Object.defineProperty(window, 'screen', {
      value: {
        width: 1920,
        height: 1080,
      },
      writable: true,
    });

    Object.defineProperty(window, 'innerWidth', {
      value: 1200,
      writable: true,
    });

    Object.defineProperty(window, 'innerHeight', {
      value: 800,
      writable: true,
    });

    // Mock localStorage
    const localStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    Object.defineProperty(window, 'localStorage', {
      value: localStorageMock,
    });

    process.env.NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN = 'test-token';
    process.env.NEXT_PUBLIC_ENABLE_ANALYTICS = 'true';

    analytics = new MixpanelAnalytics();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize Mixpanel with correct configuration', () => {
    expect(mixpanel.init).toHaveBeenCalledWith('test-token', expect.objectContaining({
      debug: expect.any(Boolean),
      track_pageview: false,
      persistence: 'localStorage',
      ip: false,
      ignore_dnt: false,
      api_host: 'https://api-eu.mixpanel.com',
    }));
  });

  it('should track place viewed event correctly', () => {
    const placeEvent = {
      place_id: 'place-123',
      place_name: 'Test Cafe',
      category: 'cafe',
      accessibility_status: 'accessible' as const,
      confidence_score: 0.8,
      location: {
        latitude: 32.0853,
        longitude: 34.7818,
      },
    };

    analytics.trackPlaceViewed(placeEvent, 'map_pin');

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Place Viewed',
      expect.objectContaining({
        ...placeEvent,
        source: 'map_pin',
        timestamp: expect.any(String),
        app_version: expect.any(String),
        platform: 'web',
      })
    );
  });

  it('should track report submission correctly', () => {
    const reportEvent = {
      report_id: 'report-123',
      place_id: 'place-123',
      place_name: 'Test Cafe',
      category: 'cafe',
      accessibility_status: 'accessible' as const,
      confidence_score: 0.8,
      location: {
        latitude: 32.0853,
        longitude: 34.7818,
      },
      has_photo: true,
      note_length: 50,
      submission_method: 'online' as const,
    };

    analytics.trackReportSubmitted(reportEvent);

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Accessibility Report Submitted',
      expect.objectContaining({
        ...reportEvent,
        timestamp: expect.any(String),
      })
    );
  });

  it('should track user identification correctly', () => {
    const userProperties = {
      user_id: 'user-123',
      trust_score: 2.5,
      reports_count: 10,
      verified: true,
      language: 'he' as const,
    };

    analytics.identifyUser('user-123', userProperties);

    expect(mixpanel.identify).toHaveBeenCalledWith('user-123');
    expect(mixpanel.people.set).toHaveBeenCalledWith(
      expect.objectContaining({
        ...userProperties,
        $last_seen: expect.any(String),
      })
    );
  });

  it('should handle errors gracefully', () => {
    (mixpanel.track as any).mockImplementation(() => {
      throw new Error('Network error');
    });

    // Should not throw error
    expect(() => {
      analytics.trackPlaceViewed({
        place_id: 'place-123',
        place_name: 'Test Cafe',
        category: 'cafe',
        accessibility_status: 'accessible',
        confidence_score: 0.8,
        location: { latitude: 32.0853, longitude: 34.7818 },
      }, 'map_pin');
    }).not.toThrow();
  });

  it('should respect enabled/disabled state', () => {
    analytics.disable();

    analytics.trackPlaceViewed({
      place_id: 'place-123',
      place_name: 'Test Cafe',
      category: 'cafe',
      accessibility_status: 'accessible',
      confidence_score: 0.8,
      location: { latitude: 32.0853, longitude: 34.7818 },
    }, 'map_pin');

    // Should not track when disabled
    expect(mixpanel.track).not.toHaveBeenCalled();

    analytics.enable();

    analytics.trackPlaceViewed({
      place_id: 'place-123',
      place_name: 'Test Cafe',
      category: 'cafe',
      accessibility_status: 'accessible',
      confidence_score: 0.8,
      location: { latitude: 32.0853, longitude: 34.7818 },
    }, 'map_pin');

    // Should track when re-enabled
    expect(mixpanel.track).toHaveBeenCalled();
  });

  it('should track accessibility features usage', () => {
    analytics.trackAccessibilityFeatureUsed({
      feature: 'screen_reader',
      enabled: true,
      user_agent_supports: true,
    });

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Accessibility Feature Used',
      expect.objectContaining({
        feature: 'screen_reader',
        enabled: true,
        user_agent_supports: true,
        timestamp: expect.any(String),
      })
    );
  });

  it('should track performance metrics correctly', () => {
    analytics.trackPerformanceMetric({
      metric_name: 'LCP',
      value: 1500,
      rating: 'good',
      navigation_type: 'navigate',
    });

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Performance Metric',
      expect.objectContaining({
        metric_name: 'LCP',
        value: 1500,
        rating: 'good',
        navigation_type: 'navigate',
        timestamp: expect.any(String),
      })
    );
  });

  it('should track offline functionality', () => {
    analytics.trackOfflineAction({
      action: 'report_queued',
      queue_length: 3,
    });

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Offline Action',
      expect.objectContaining({
        action: 'report_queued',
        queue_length: 3,
        timestamp: expect.any(String),
      })
    );
  });
});

describe('Accessibility-Focused Analytics', () => {
  let analytics: MixpanelAnalytics;

  beforeEach(() => {
    analytics = new MixpanelAnalytics();
  });

  it('should track Hebrew/RTL language usage', () => {
    analytics.trackLanguageChanged({ from: 'en', to: 'he', method: 'manual' });

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Language Changed',
      expect.objectContaining({
        from: 'en',
        to: 'he',
        method: 'manual',
      })
    );
  });

  it('should track trust score calculations', () => {
    analytics.trackTrustScoreCalculated({
      place_id: 'place-123',
      old_score: 0.6,
      new_score: 0.8,
      reports_count: 5,
      calculation_method: 'trust_weighted',
    });

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Trust Score Calculated',
      expect.objectContaining({
        place_id: 'place-123',
        old_score: 0.6,
        new_score: 0.8,
        reports_count: 5,
        score_change: 0.2,
        calculation_method: 'trust_weighted',
      })
    );
  });

  it('should include accessibility context in all events', () => {
    analytics.trackPlaceViewed({
      place_id: 'place-123',
      place_name: 'Test Cafe',
      category: 'cafe',
      accessibility_status: 'accessible',
      confidence_score: 0.8,
      location: { latitude: 32.0853, longitude: 34.7818 },
    }, 'map_pin');

    expect(mixpanel.track).toHaveBeenCalledWith(
      'Place Viewed',
      expect.objectContaining({
        app_version: expect.any(String),
        platform: 'web',
        screen_resolution: expect.any(String),
        viewport_size: expect.any(String),
        timezone: expect.any(String),
        language: expect.any(String),
      })
    );
  });
});