// Performance monitoring and Web Vitals tracking
// Constitutional requirement: Performance targets and observability

import { onCLS, onINP, onFCP, onLCP, onTTFB } from 'web-vitals';

export interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  connection?: string;
}

export interface AccessibilityMetrics {
  reportSubmissionTime: number;
  mapLoadTime: number;
  placeDetailsLoadTime: number;
  offlineQueueSyncTime: number;
  realTimeUpdateLatency: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private accessibilityMetrics: Partial<AccessibilityMetrics> = {};
  private isInitialized = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initialize();
    }
  }

  private initialize() {
    if (this.isInitialized) return;

    // Core Web Vitals monitoring
    onCLS(this.handleMetric.bind(this));
    onINP(this.handleMetric.bind(this)); // INP replaces FID in web-vitals v5
    onFCP(this.handleMetric.bind(this));
    onLCP(this.handleMetric.bind(this));
    onTTFB(this.handleMetric.bind(this));

    // Custom accessibility performance monitoring
    this.initializeAccessibilityMetrics();

    this.isInitialized = true;
  }

  private handleMetric(metric: any) {
    const performanceMetric: PerformanceMetric = {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      timestamp: Date.now(),
      url: window.location.href,
      deviceType: this.getDeviceType(),
      connection: this.getConnectionInfo(),
    };

    this.metrics.push(performanceMetric);
    this.sendMetricToAnalytics(performanceMetric);

    // Alert on poor performance (constitutional requirement: sub-3s loads)
    if (metric.rating === 'poor') {
      this.logPerformanceAlert(performanceMetric);
    }
  }

  private initializeAccessibilityMetrics() {
    // Track map loading performance (target: <2s)
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name.includes('mapbox') || entry.name.includes('map-tile')) {
            this.accessibilityMetrics.mapLoadTime = entry.duration;
          }
        }
      });
      observer.observe({ entryTypes: ['resource'] });
    }

    // Track real-time update latency
    this.monitorRealtimeLatency();
  }

  private monitorRealtimeLatency() {
    // Monitor Supabase real-time subscription latency
    const originalWebSocket = window.WebSocket;
    const self = this;

    if (typeof window !== 'undefined') {
      window.WebSocket = function(url: string, protocols?: string | string[]) {
        const ws = new originalWebSocket(url, protocols);
        let lastPingTime: number;

        ws.addEventListener('message', function(event) {
          try {
            const data = JSON.parse(event.data);

            // Track real-time updates (constitutional target: <3s)
            if (data.type === 'broadcast' && data.event === 'postgres_changes') {
              const updateLatency = Date.now() - new Date(data.payload.commit_timestamp).getTime();
              self.accessibilityMetrics.realTimeUpdateLatency = updateLatency;

              if (updateLatency > 3000) {
                self.logPerformanceAlert({
                  name: 'realtime_latency',
                  value: updateLatency,
                  rating: 'poor',
                  timestamp: Date.now(),
                  url: window.location.href,
                  deviceType: self.getDeviceType(),
                });
              }
            }
          } catch (e) {
            // Ignore non-JSON messages
          }
        });

        return ws;
      };
    }
  }

  // Track report submission performance (target: <1s)
  public trackReportSubmission(startTime: number, endTime: number) {
    const duration = endTime - startTime;
    this.accessibilityMetrics.reportSubmissionTime = duration;

    if (duration > 1000) {
      this.logPerformanceAlert({
        name: 'report_submission',
        value: duration,
        rating: 'poor',
        timestamp: Date.now(),
        url: window.location.href,
        deviceType: this.getDeviceType(),
      });
    }

    this.sendAccessibilityMetric('report_submission', duration);
  }

  // Track place details loading (target: fast disclosure)
  public trackPlaceDetailsLoad(startTime: number, endTime: number) {
    const duration = endTime - startTime;
    this.accessibilityMetrics.placeDetailsLoadTime = duration;
    this.sendAccessibilityMetric('place_details_load', duration);
  }

  // Track offline queue sync performance
  public trackOfflineQueueSync(startTime: number, endTime: number, reportCount: number) {
    const duration = endTime - startTime;
    this.accessibilityMetrics.offlineQueueSyncTime = duration;

    this.sendAccessibilityMetric('offline_queue_sync', duration, {
      reportCount,
      avgTimePerReport: duration / reportCount,
    });
  }

  private getDeviceType(): 'desktop' | 'mobile' | 'tablet' {
    const userAgent = navigator.userAgent;
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) return 'tablet';
    if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) return 'mobile';
    return 'desktop';
  }

  private getConnectionInfo(): string | undefined {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    return connection?.effectiveType;
  }

  private sendMetricToAnalytics(metric: PerformanceMetric) {
    // Send to analytics service (Mixpanel integration)
    if (typeof window !== 'undefined' && (window as any).mixpanel) {
      (window as any).mixpanel.track('Performance Metric', {
        metric_name: metric.name,
        metric_value: metric.value,
        metric_rating: metric.rating,
        device_type: metric.deviceType,
        connection_type: metric.connection,
        url: metric.url,
      });
    }

    // Constitutional requirement: Structured logging
    console.log('[Performance]', {
      metric: metric.name,
      value: `${metric.value.toFixed(2)}ms`,
      rating: metric.rating,
      device: metric.deviceType,
      url: metric.url,
    });
  }

  private sendAccessibilityMetric(name: string, value: number, metadata?: any) {
    if (typeof window !== 'undefined' && (window as any).mixpanel) {
      (window as any).mixpanel.track('Accessibility Performance', {
        metric_name: name,
        metric_value: value,
        device_type: this.getDeviceType(),
        ...metadata,
      });
    }
  }

  private logPerformanceAlert(metric: PerformanceMetric) {
    console.warn('[Performance Alert]', {
      metric: metric.name,
      value: metric.value,
      threshold_exceeded: true,
      constitutional_requirement: this.getThresholdForMetric(metric.name),
    });

    // Send alert to monitoring service
    if (typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.addBreadcrumb({
        category: 'performance',
        message: `Poor performance detected: ${metric.name}`,
        level: 'warning',
        data: metric,
      });
    }
  }

  private getThresholdForMetric(metricName: string): string {
    const thresholds: Record<string, string> = {
      'LCP': 'Largest Contentful Paint should be < 2.5s',
      'INP': 'Interaction to Next Paint should be < 200ms',
      'CLS': 'Cumulative Layout Shift should be < 0.1',
      'FCP': 'First Contentful Paint should be < 1.8s',
      'TTFB': 'Time to First Byte should be < 600ms',
      'report_submission': 'Report submission should be < 1s',
      'realtime_latency': 'Real-time updates should be < 3s',
    };
    return thresholds[metricName] || 'No specific threshold defined';
  }

  // Public API for getting current metrics
  public getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  public getAccessibilityMetrics(): Partial<AccessibilityMetrics> {
    return { ...this.accessibilityMetrics };
  }

  // Performance budget monitoring
  public checkPerformanceBudget(): {
    passed: boolean;
    violations: string[];
  } {
    const violations: string[] = [];
    const recentMetrics = this.metrics.filter(m => m.timestamp > Date.now() - 60000); // Last minute

    // Constitutional performance requirements
    const budgets = {
      LCP: 2500, // 2.5s
      INP: 200,  // 200ms (replaces FID in web-vitals v5)
      CLS: 0.1,  // 0.1
      FCP: 1800, // 1.8s
    };

    for (const [metricName, threshold] of Object.entries(budgets)) {
      const latestMetric = recentMetrics
        .filter(m => m.name === metricName)
        .sort((a, b) => b.timestamp - a.timestamp)[0];

      if (latestMetric && latestMetric.value > threshold) {
        violations.push(`${metricName}: ${latestMetric.value.toFixed(2)} > ${threshold}`);
      }
    }

    return {
      passed: violations.length === 0,
      violations,
    };
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Hook for React components
export function usePerformanceMonitoring() {
  return {
    trackReportSubmission: performanceMonitor.trackReportSubmission.bind(performanceMonitor),
    trackPlaceDetailsLoad: performanceMonitor.trackPlaceDetailsLoad.bind(performanceMonitor),
    trackOfflineQueueSync: performanceMonitor.trackOfflineQueueSync.bind(performanceMonitor),
    getMetrics: performanceMonitor.getMetrics.bind(performanceMonitor),
    getAccessibilityMetrics: performanceMonitor.getAccessibilityMetrics.bind(performanceMonitor),
    checkPerformanceBudget: performanceMonitor.checkPerformanceBudget.bind(performanceMonitor),
  };
}