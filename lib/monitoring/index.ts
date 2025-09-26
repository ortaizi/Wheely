// Monitoring and observability exports
// Central module for all monitoring functionality

export { performanceMonitor, usePerformanceMonitoring } from './performance';
export { accessibilityObserver, useAccessibilityMonitoring } from './accessibility-observer';
export { realtimeMetricsCollector, useRealtimeMetrics } from './real-time-metrics';
export { MonitoringDashboard } from './dashboard';

export type {
  PerformanceMetric,
  AccessibilityMetrics,
} from './performance';

export type {
  AccessibilityEvent,
  AccessibilityInsights,
} from './accessibility-observer';

export type {
  RealtimeMetric,
  CommunityMetrics,
  DataAccuracyMetrics,
} from './real-time-metrics';

// Initialize monitoring when module is imported
import { performanceMonitor } from './performance';
import { accessibilityObserver } from './accessibility-observer';
import { realtimeMetricsCollector } from './real-time-metrics';

// Auto-start monitoring in browser environment
if (typeof window !== 'undefined') {
  // Performance monitoring starts automatically
  // Accessibility observer starts automatically
  // Real-time metrics collector starts automatically

  console.log('[Monitoring] All monitoring systems initialized');
  console.log('[Monitoring] Constitutional requirements:');
  console.log('  - Performance: <3s loads, <2s map, <1s reports');
  console.log('  - Real-time: <3s update propagation');
  console.log('  - Accessibility: WCAG 2.1 AA compliance');
  console.log('  - Observability: Structured logging enabled');
}

// Global monitoring interface for debugging
if (typeof window !== 'undefined') {
  (window as any).__rollyMonitoring = {
    performance: performanceMonitor,
    accessibility: accessibilityObserver,
    realtime: realtimeMetricsCollector,

    // Quick status check
    getStatus: () => ({
      performance: performanceMonitor.checkPerformanceBudget(),
      accessibility: accessibilityObserver.generateAccessibilityReport(),
      realtime: realtimeMetricsCollector.getSystemHealth(),
    }),

    // Generate comprehensive report
    generateReport: () => {
      const report = {
        timestamp: new Date().toISOString(),
        performance: {
          metrics: performanceMonitor.getMetrics(),
          accessibility_metrics: performanceMonitor.getAccessibilityMetrics(),
          budget_check: performanceMonitor.checkPerformanceBudget(),
        },
        accessibility: {
          insights: accessibilityObserver.getInsights(),
          events: accessibilityObserver.getEvents().slice(-50), // Last 50 events
          report: accessibilityObserver.generateAccessibilityReport(),
        },
        realtime: {
          community_metrics: realtimeMetricsCollector.getCommunityMetrics(),
          data_accuracy: realtimeMetricsCollector.getDataAccuracyMetrics(),
          system_health: realtimeMetricsCollector.getSystemHealth(),
          recent_metrics: realtimeMetricsCollector.getMetrics().slice(-50), // Last 50 metrics
        },
      };

      console.log('[Monitoring Report]', report);
      return report;
    },
  };
}