'use client';

/**
 * React Hooks for Analytics Integration
 *
 * Provides easy-to-use hooks for tracking analytics events in React components
 * Follows accessibility-first and privacy-first principles
 */

import { useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { analytics, PlaceEvent, ReportEvent, MapEvent, UserProperties } from './mixpanel';

/**
 * Hook to track page views automatically
 */
export function usePageTracking() {
  const pathname = usePathname();
  const previousPath = useRef<string>('');

  useEffect(() => {
    const startTime = performance.now();

    // Track page view after route change completes
    setTimeout(() => {
      const loadTime = performance.now() - startTime;

      analytics.trackPageView({
        page_path: pathname,
        page_title: document.title,
        referrer: previousPath.current,
        load_time_ms: loadTime,
        user_language: document.documentElement.lang === 'he' ? 'he' : 'en',
      });

      previousPath.current = pathname;
    }, 100); // Small delay to ensure page is loaded
  }, [pathname]);
}

/**
 * Hook for tracking place-related interactions
 */
export function usePlaceTracking() {
  const trackPlaceViewed = useCallback((place: PlaceEvent, source: 'map_pin' | 'search' | 'list') => {
    analytics.trackPlaceViewed({ ...place, source });
  }, []);

  const trackPlaceSearched = useCallback((query: string, results: any[], filters: string[]) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          analytics.trackPlaceSearched({
            query,
            results_count: results.length,
            filters_applied: filters,
            location: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
          });
        },
        () => {
          // Fallback to Tel Aviv coordinates if location unavailable
          analytics.trackPlaceSearched({
            query,
            results_count: results.length,
            filters_applied: filters,
            location: {
              latitude: 32.0853,
              longitude: 34.7818,
            },
          });
        }
      );
    }
  }, []);

  return {
    trackPlaceViewed,
    trackPlaceSearched,
  };
}

/**
 * Hook for tracking report submissions and updates
 */
export function useReportTracking() {
  const trackReportSubmitted = useCallback((report: ReportEvent) => {
    analytics.trackReportSubmitted(report);
    analytics.incrementUserProperty('reports_submitted');
  }, []);

  const trackReportUpdated = useCallback((report: ReportEvent, reason: 'correction' | 'additional_info') => {
    analytics.trackReportUpdated({ ...report, update_reason: reason });
  }, []);

  const trackPhotoUploaded = useCallback((
    reportId: string,
    placeId: string,
    fileSize: number,
    uploadDuration: number,
    compressionApplied = false
  ) => {
    analytics.trackPhotoUploaded({
      report_id: reportId,
      place_id: placeId,
      file_size_kb: Math.round(fileSize / 1024),
      upload_duration_ms: uploadDuration,
      compression_applied: compressionApplied,
    });
  }, []);

  return {
    trackReportSubmitted,
    trackReportUpdated,
    trackPhotoUploaded,
  };
}

/**
 * Hook for tracking map interactions
 */
export function useMapTracking() {
  const trackMapInteraction = useCallback((
    mapState: MapEvent,
    action: 'zoom' | 'pan' | 'filter_applied' | 'cluster_clicked',
    interactionMethod: 'touch' | 'mouse' | 'keyboard' = 'mouse'
  ) => {
    analytics.trackMapInteraction({
      ...mapState,
      action,
      interaction_method: interactionMethod,
    });
  }, []);

  const trackFilterApplied = useCallback((
    filterType: 'accessibility_status' | 'category' | 'distance',
    filterValue: string,
    resultsBefore: number,
    resultsAfter: number
  ) => {
    analytics.trackFilterApplied({
      filter_type: filterType,
      filter_value: filterValue,
      results_before: resultsBefore,
      results_after: resultsAfter,
    });
  }, []);

  return {
    trackMapInteraction,
    trackFilterApplied,
  };
}

/**
 * Hook for tracking accessibility features usage
 */
export function useAccessibilityTracking() {
  const trackFeatureUsage = useCallback((
    feature: 'screen_reader' | 'high_contrast' | 'large_text' | 'reduced_motion',
    enabled: boolean
  ) => {
    const userAgentSupports = checkFeatureSupport(feature);

    analytics.trackAccessibilityFeatureUsed({
      feature,
      enabled,
      user_agent_supports: userAgentSupports,
    });
  }, []);

  const trackLanguageChange = useCallback((
    from: 'he' | 'en',
    to: 'he' | 'en',
    method: 'manual' | 'auto_detect' = 'manual'
  ) => {
    analytics.trackLanguageChanged({ from, to, method });
  }, []);

  return {
    trackFeatureUsage,
    trackLanguageChange,
  };
}

/**
 * Hook for tracking PWA and offline functionality
 */
export function usePWATracking() {
  const trackInstallation = useCallback((promptShown: boolean, source: string) => {
    analytics.trackPWAInstalled({
      install_prompt_shown: promptShown,
      installation_source: source,
    });
  }, []);

  const trackOfflineAction = useCallback((
    action: 'report_queued' | 'report_synced' | 'map_cached' | 'data_accessed_offline',
    metadata?: { queueLength?: number; cacheSizeMb?: number }
  ) => {
    analytics.trackOfflineAction({
      action,
      queue_length: metadata?.queueLength,
      cache_size_mb: metadata?.cacheSizeMb,
    });
  }, []);

  return {
    trackInstallation,
    trackOfflineAction,
  };
}

/**
 * Hook for tracking user authentication
 */
export function useUserTracking() {
  const trackSignUp = useCallback((method: 'google' | 'email', language: 'he' | 'en') => {
    analytics.trackUserSignUp({ method, language });
  }, []);

  const trackLogin = useCallback((method: 'google' | 'email', returningUser: boolean) => {
    analytics.trackUserLogin({ method, returning_user: returningUser });
  }, []);

  const identifyUser = useCallback((userId: string, properties?: UserProperties) => {
    analytics.identifyUser(userId, properties);
  }, []);

  const updateUserProperties = useCallback((properties: UserProperties) => {
    analytics.setUserProperties(properties);
  }, []);

  return {
    trackSignUp,
    trackLogin,
    identifyUser,
    updateUserProperties,
  };
}

/**
 * Hook for tracking errors and performance
 */
export function useErrorTracking() {
  const trackError = useCallback((
    errorType: 'javascript' | 'network' | 'auth' | 'map' | 'upload',
    errorMessage: string,
    stackTrace?: string
  ) => {
    analytics.trackErrorOccurred({
      error_type: errorType,
      error_message: errorMessage,
      user_agent: navigator.userAgent,
      page_url: window.location.href,
      stack_trace: stackTrace,
    });
  }, []);

  const trackPerformance = useCallback((
    metricName: 'CLS' | 'FID' | 'FCP' | 'LCP' | 'TTFB',
    value: number,
    rating: 'good' | 'needs-improvement' | 'poor'
  ) => {
    analytics.trackPerformanceMetric({
      metric_name: metricName,
      value,
      rating,
      navigation_type: (performance.navigation as any)?.type || 'unknown',
    });
  }, []);

  return {
    trackError,
    trackPerformance,
  };
}

/**
 * Hook for tracking trust system events
 */
export function useTrustTracking() {
  const trackTrustScoreCalculated = useCallback((
    placeId: string,
    oldScore: number,
    newScore: number,
    reportsCount: number,
    method: 'weighted_average' | 'time_decay' | 'trust_weighted'
  ) => {
    analytics.trackTrustScoreCalculated({
      place_id: placeId,
      old_score: oldScore,
      new_score: newScore,
      reports_count: reportsCount,
      calculation_method: method,
    });
  }, []);

  return {
    trackTrustScoreCalculated,
  };
}

/**
 * Utility function to check browser support for accessibility features
 */
function checkFeatureSupport(feature: string): boolean {
  switch (feature) {
    case 'screen_reader':
      return 'speechSynthesis' in window || 'webkitSpeechSynthesis' in window;
    case 'high_contrast':
      return window.matchMedia('(prefers-contrast: high)').matches;
    case 'large_text':
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    case 'reduced_motion':
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    default:
      return false;
  }
}

/**
 * Hook to automatically track accessibility preferences
 */
export function useAccessibilityPreferences() {
  useEffect(() => {
    // Track user's accessibility preferences on load
    const preferences = {
      screen_reader: checkFeatureSupport('screen_reader'),
      high_contrast: checkFeatureSupport('high_contrast'),
      reduced_motion: checkFeatureSupport('reduced_motion'),
    };

    analytics.setUserProperties({
      accessibility_preferences: preferences,
      language: navigator.language.startsWith('he') ? 'he' : 'en',
    });

    // Listen for preference changes
    const mediaQueries = [
      { query: '(prefers-contrast: high)', feature: 'high_contrast' },
      { query: '(prefers-reduced-motion: reduce)', feature: 'reduced_motion' },
    ];

    const listeners: Array<{ query: MediaQueryList; handler: () => void }> = [];

    mediaQueries.forEach(({ query, feature }) => {
      const mq = window.matchMedia(query);
      const handler = () => {
        analytics.trackAccessibilityFeatureUsed({
          feature: feature as any,
          enabled: mq.matches,
          user_agent_supports: true,
        });
      };

      mq.addEventListener('change', handler);
      listeners.push({ query: mq, handler });
    });

    return () => {
      listeners.forEach(({ query, handler }) => {
        query.removeEventListener('change', handler);
      });
    };
  }, []);
}