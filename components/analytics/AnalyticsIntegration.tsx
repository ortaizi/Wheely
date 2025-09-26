/**
 * Analytics Integration Examples
 *
 * Demonstrates how to integrate analytics tracking into existing components
 * Provides examples for map, place, and report interactions
 */

'use client';

import { useEffect } from 'react';
import {
  usePlaceTracking,
  useMapTracking,
  useReportTracking,
  useUserTracking,
  useAccessibilityTracking,
  usePWATracking,
  analytics,
} from '@/lib/analytics';

/**
 * Example integration for Map component
 */
export function useMapAnalytics() {
  const { trackMapInteraction, trackFilterApplied } = useMapTracking();

  const trackMapView = (mapState: {
    zoom: number;
    center: [number, number];
    bounds: any;
    visiblePlaces: number;
  }) => {
    trackMapInteraction(
      {
        zoom_level: mapState.zoom,
        center_lat: mapState.center[1],
        center_lng: mapState.center[0],
        viewport_bounds: {
          north: mapState.bounds.getNorth(),
          south: mapState.bounds.getSouth(),
          east: mapState.bounds.getEast(),
          west: mapState.bounds.getWest(),
        },
        places_visible: mapState.visiblePlaces,
      },
      'pan',
      'mouse'
    );
  };

  const trackMapZoom = (zoomLevel: number, mapState: any) => {
    trackMapInteraction(
      {
        zoom_level: zoomLevel,
        center_lat: mapState.center[1],
        center_lng: mapState.center[0],
        viewport_bounds: mapState.bounds,
        places_visible: mapState.visiblePlaces,
      },
      'zoom',
      'mouse'
    );
  };

  const trackFilter = (
    type: 'accessibility_status' | 'category' | 'distance',
    value: string,
    beforeCount: number,
    afterCount: number
  ) => {
    trackFilterApplied(type, value, beforeCount, afterCount);
  };

  return {
    trackMapView,
    trackMapZoom,
    trackFilter,
  };
}

/**
 * Example integration for Place components
 */
export function usePlaceAnalytics() {
  const { trackPlaceViewed, trackPlaceSearched } = usePlaceTracking();

  const trackPlaceClick = (place: any, source: 'map_pin' | 'search' | 'list') => {
    trackPlaceViewed(
      {
        place_id: place.id,
        place_name: place.name,
        category: place.category?.name_en || 'unknown',
        accessibility_status: place.current_accessibility_status,
        confidence_score: place.confidence_score,
        location: {
          latitude: place.location.coordinates[1],
          longitude: place.location.coordinates[0],
        },
      },
      source
    );
  };

  const trackSearch = (query: string, results: any[], filters: string[]) => {
    trackPlaceSearched(query, results, filters);
  };

  return {
    trackPlaceClick,
    trackSearch,
  };
}

/**
 * Example integration for Report components
 */
export function useReportAnalytics() {
  const { trackReportSubmitted, trackPhotoUploaded } = useReportTracking();

  const trackReportSubmit = (report: any, place: any) => {
    trackReportSubmitted({
      report_id: report.id,
      place_id: place.id,
      place_name: place.name,
      category: place.category?.name_en || 'unknown',
      accessibility_status: report.status,
      confidence_score: place.confidence_score,
      location: {
        latitude: place.location.coordinates[1],
        longitude: place.location.coordinates[0],
      },
      previous_status: place.current_accessibility_status,
      has_photo: !!report.photo_url,
      note_length: report.note?.length || 0,
      submission_method: navigator.onLine ? 'online' : 'offline_queue',
    });
  };

  const trackPhotoUpload = (
    reportId: string,
    placeId: string,
    fileSize: number,
    uploadTime: number
  ) => {
    trackPhotoUploaded(reportId, placeId, fileSize, uploadTime, fileSize > 1024 * 1024);
  };

  return {
    trackReportSubmit,
    trackPhotoUpload,
  };
}

/**
 * Authentication analytics integration
 */
export function useAuthAnalytics() {
  const { trackSignUp, trackLogin, identifyUser } = useUserTracking();

  const trackUserSignUp = (method: 'google' | 'email') => {
    const language = document.documentElement.lang === 'he' ? 'he' : 'en';
    trackSignUp(method, language);
  };

  const trackUserLogin = (method: 'google' | 'email', isReturning: boolean) => {
    trackLogin(method, isReturning);
  };

  const identifyUserSession = (user: any) => {
    identifyUser(user.id, {
      user_id: user.id,
      trust_score: user.trust_score,
      reports_count: user.report_count,
      verified: user.verified,
      language: document.documentElement.lang === 'he' ? 'he' : 'en',
    });
  };

  return {
    trackUserSignUp,
    trackUserLogin,
    identifyUserSession,
  };
}

/**
 * PWA analytics integration
 */
export function usePWAAnalytics() {
  const { trackInstallation, trackOfflineAction } = usePWATracking();

  useEffect(() => {
    // Track PWA installation
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      analytics.track('PWA Install Prompt Shown', {
        timestamp: new Date().toISOString(),
      });
    };

    const handleAppInstalled = () => {
      trackInstallation(true, 'browser_prompt');
    };

    // Track online/offline state changes
    const handleOnline = () => {
      trackOfflineAction('report_synced');
    };

    const handleOffline = () => {
      analytics.track('App Went Offline', {
        timestamp: new Date().toISOString(),
      });
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [trackInstallation, trackOfflineAction]);

  return {
    trackInstallation,
    trackOfflineAction,
  };
}

/**
 * Component to automatically set up global analytics tracking
 */
export function AnalyticsSetup() {
  // Set up PWA tracking
  usePWAAnalytics();

  useEffect(() => {
    // Track initial app load
    analytics.track('App Loaded', {
      timestamp: new Date().toISOString(),
      user_agent: navigator.userAgent,
      screen_resolution: `${screen.width}x${screen.height}`,
      viewport_size: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });

    // Track visibility changes
    const handleVisibilityChange = () => {
      if (document.hidden) {
        analytics.track('App Backgrounded', {
          timestamp: new Date().toISOString(),
        });
      } else {
        analytics.track('App Foregrounded', {
          timestamp: new Date().toISOString(),
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return null;
}

/**
 * Higher-order component to add analytics to any component
 */
export function withAnalytics<T extends Record<string, any>>(
  Component: React.ComponentType<T>,
  trackingConfig: {
    onMount?: (props: T) => void;
    onUnmount?: (props: T) => void;
    onPropsChange?: (prevProps: T, nextProps: T) => void;
  }
) {
  return function AnalyticsWrappedComponent(props: T) {
    useEffect(() => {
      trackingConfig.onMount?.(props);

      return () => {
        trackingConfig.onUnmount?.(props);
      };
    }, []);

    return <Component {...props} />;
  };
}