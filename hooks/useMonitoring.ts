// React hook for monitoring integration
// Constitutional requirement: Observability throughout the application

'use client';

import { useEffect, useCallback } from 'react';
import {
  performanceMonitor,
  accessibilityObserver,
  realtimeMetricsCollector,
  usePerformanceMonitoring,
  useAccessibilityMonitoring,
  useRealtimeMetrics,
} from '@/lib/monitoring';

export interface MonitoringConfig {
  trackPerformance?: boolean;
  trackAccessibility?: boolean;
  trackRealtime?: boolean;
  enableDebugMode?: boolean;
}

/**
 * Main monitoring hook for components that need comprehensive tracking
 */
export function useMonitoring(config: MonitoringConfig = {}) {
  const {
    trackPerformance = true,
    trackAccessibility = true,
    trackRealtime = true,
    enableDebugMode = false,
  } = config;

  const performance = usePerformanceMonitoring();
  const accessibility = useAccessibilityMonitoring();
  const realtime = useRealtimeMetrics();

  useEffect(() => {
    if (enableDebugMode) {
      console.log('[useMonitoring] Monitoring hook initialized with config:', config);
    }
  }, [config, enableDebugMode]);

  // Track page load performance
  const trackPageLoad = useCallback((pageName: string) => {
    if (!trackPerformance) return;

    const startTime = performance.mark?.(`${pageName}_start`) || Date.now();

    return () => {
      const endTime = Date.now();
      const loadTime = endTime - startTime;

      // Constitutional requirement: Track page load times
      if (pageName === 'map') {
        performance.trackPlaceDetailsLoad(startTime, endTime);
      }

      if (enableDebugMode) {
        console.log(`[useMonitoring] Page ${pageName} loaded in ${loadTime}ms`);
      }
    };
  }, [trackPerformance, performance, enableDebugMode]);

  // Track accessibility report submission
  const trackReportSubmission = useCallback(async (
    placeId: string,
    userId: string,
    accessibilityStatus: 'accessible' | 'partial' | 'not_accessible',
    confidenceScore: number,
    userTrustScore: number,
    lat: number,
    lng: number
  ) => {
    if (!trackAccessibility) return;

    const startTime = Date.now();

    try {
      // Track the submission process
      accessibility.trackReportSubmission({
        placeId,
        userId,
        accessibilityStatus,
        confidenceScore,
        userTrustScore,
        submissionTime: 0, // Will be calculated
        lat,
        lng,
      });

      return {
        onComplete: () => {
          const endTime = Date.now();
          const submissionTime = endTime - startTime;

          // Constitutional requirement: Report submission < 1s
          performance.trackReportSubmission(startTime, endTime);

          if (enableDebugMode) {
            console.log(`[useMonitoring] Report submitted in ${submissionTime}ms`);
          }

          // Update accessibility insights
          accessibility.trackReportSubmission({
            placeId,
            userId,
            accessibilityStatus,
            confidenceScore,
            userTrustScore,
            submissionTime,
            lat,
            lng,
          });
        },
        onError: (error: Error) => {
          if (enableDebugMode) {
            console.error('[useMonitoring] Report submission failed:', error);
          }
        },
      };
    } catch (error) {
      if (enableDebugMode) {
        console.error('[useMonitoring] Error tracking report submission:', error);
      }
      return null;
    }
  }, [trackAccessibility, accessibility, performance, enableDebugMode]);

  // Track place view
  const trackPlaceView = useCallback((
    placeId: string,
    userId: string | undefined,
    accessibilityStatus: 'accessible' | 'partial' | 'not_accessible',
    confidenceScore: number
  ) => {
    if (!trackAccessibility) return;

    const startTime = Date.now();

    accessibility.trackPlaceView({
      placeId,
      userId,
      accessibilityStatus,
      confidenceScore,
      loadTime: 0, // Will be updated
    });

    return () => {
      const endTime = Date.now();
      const loadTime = endTime - startTime;

      accessibility.trackPlaceView({
        placeId,
        userId,
        accessibilityStatus,
        confidenceScore,
        loadTime,
      });

      if (enableDebugMode) {
        console.log(`[useMonitoring] Place ${placeId} viewed in ${loadTime}ms`);
      }
    };
  }, [trackAccessibility, accessibility, enableDebugMode]);

  // Track map interactions
  const trackMapInteraction = useCallback((
    interactionType: 'zoom' | 'pan' | 'filter' | 'search',
    details: any
  ) => {
    if (!trackAccessibility) return;

    accessibility.trackFilterUsage(interactionType, JSON.stringify(details));

    if (enableDebugMode) {
      console.log(`[useMonitoring] Map interaction: ${interactionType}`, details);
    }
  }, [trackAccessibility, accessibility, enableDebugMode]);

  // Track offline actions
  const trackOfflineAction = useCallback((
    action: string,
    details: any
  ) => {
    if (!trackAccessibility) return;

    accessibility.trackOfflineAction(action, details);

    if (enableDebugMode) {
      console.log(`[useMonitoring] Offline action: ${action}`, details);
    }
  }, [trackAccessibility, accessibility, enableDebugMode]);

  // Get current monitoring status
  const getMonitoringStatus = useCallback(() => {
    return {
      performance: performance.checkPerformanceBudget(),
      accessibility: accessibility.generateReport(),
      realtime: realtime.getSystemHealth(),
    };
  }, [performance, accessibility, realtime]);

  // Check constitutional compliance
  const checkConstitutionalCompliance = useCallback(() => {
    const performanceBudget = performance.checkPerformanceBudget();
    const accessibilityReport = accessibility.generateReport();
    const systemHealth = realtime.getSystemHealth();

    const compliance = {
      performance: {
        passed: performanceBudget.passed,
        violations: performanceBudget.violations,
        requirements: [
          'Initial load < 3s',
          'Map load < 2s',
          'Report submission < 1s',
          'Real-time updates < 3s',
        ],
      },
      accessibility: {
        passed: accessibilityReport.violations === 0,
        score: accessibilityReport.engagement_score,
        requirements: [
          'WCAG 2.1 AA compliance',
          'Color contrast ≥4.5:1',
          'Touch targets ≥48×48px',
          'Hebrew/RTL support',
        ],
      },
      realtime: {
        passed: systemHealth.status === 'healthy',
        status: systemHealth.status,
        requirements: [
          'Update latency < 3s',
          'Success rate > 95%',
          'Subscription health: healthy',
        ],
      },
    };

    if (enableDebugMode) {
      console.log('[useMonitoring] Constitutional compliance check:', compliance);
    }

    return compliance;
  }, [performance, accessibility, realtime, enableDebugMode]);

  return {
    // Tracking functions
    trackPageLoad,
    trackReportSubmission,
    trackPlaceView,
    trackMapInteraction,
    trackOfflineAction,

    // Status functions
    getMonitoringStatus,
    checkConstitutionalCompliance,

    // Raw metrics access
    performance,
    accessibility,
    realtime,
  };
}

/**
 * Specialized hook for map component monitoring
 */
export function useMapMonitoring() {
  const monitoring = useMonitoring({
    trackPerformance: true,
    trackAccessibility: true,
    trackRealtime: true,
  });

  const trackMapLoad = useCallback(() => {
    const startTime = Date.now();
    return () => {
      const endTime = Date.now();
      // Constitutional requirement: Map load < 2s
      monitoring.performance.trackPlaceDetailsLoad(startTime, endTime);
    };
  }, [monitoring]);

  const trackPlaceClick = useCallback((placeId: string, accessibilityStatus: string) => {
    monitoring.trackMapInteraction('place_click', {
      place_id: placeId,
      accessibility_status: accessibilityStatus,
      timestamp: Date.now(),
    });
  }, [monitoring]);

  const trackFilterUsage = useCallback((filterType: string, filterValue: string) => {
    monitoring.trackMapInteraction('filter', {
      filter_type: filterType,
      filter_value: filterValue,
      timestamp: Date.now(),
    });
  }, [monitoring]);

  return {
    trackMapLoad,
    trackPlaceClick,
    trackFilterUsage,
    ...monitoring,
  };
}

/**
 * Specialized hook for report submission monitoring
 */
export function useReportMonitoring() {
  const monitoring = useMonitoring({
    trackPerformance: true,
    trackAccessibility: true,
    trackRealtime: false, // Reports don't need real-time metrics
  });

  const trackSubmissionFlow = useCallback((step: string) => {
    monitoring.trackMapInteraction('report_flow', {
      step,
      timestamp: Date.now(),
    });
  }, [monitoring]);

  const trackPhotoUpload = useCallback(() => {
    const startTime = Date.now();
    return (success: boolean, fileSize?: number) => {
      const endTime = Date.now();
      const uploadTime = endTime - startTime;

      monitoring.trackMapInteraction('photo_upload', {
        success,
        upload_time: uploadTime,
        file_size: fileSize,
        timestamp: Date.now(),
      });
    };
  }, [monitoring]);

  return {
    trackSubmissionFlow,
    trackPhotoUpload,
    trackReportSubmission: monitoring.trackReportSubmission,
    ...monitoring,
  };
}

/**
 * Hook for admin/development monitoring dashboard
 */
export function useAdminMonitoring() {
  const monitoring = useMonitoring({
    trackPerformance: true,
    trackAccessibility: true,
    trackRealtime: true,
    enableDebugMode: true,
  });

  const generateComprehensiveReport = useCallback(() => {
    const report = {
      timestamp: new Date().toISOString(),
      constitutional_compliance: monitoring.checkConstitutionalCompliance(),
      performance_metrics: monitoring.performance.getMetrics(),
      accessibility_insights: monitoring.accessibility.getInsights(),
      realtime_metrics: monitoring.realtime.getCommunityMetrics(),
      system_health: monitoring.realtime.getSystemHealth(),
    };

    console.log('[Admin Monitoring] Comprehensive report generated:', report);
    return report;
  }, [monitoring]);

  const exportMetrics = useCallback((format: 'json' | 'csv' = 'json') => {
    const report = generateComprehensiveReport();

    if (format === 'json') {
      const dataStr = JSON.stringify(report, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `rolly-monitoring-${Date.now()}.json`;
      link.click();

      URL.revokeObjectURL(url);
    }

    return report;
  }, [generateComprehensiveReport]);

  return {
    generateComprehensiveReport,
    exportMetrics,
    ...monitoring,
  };
}