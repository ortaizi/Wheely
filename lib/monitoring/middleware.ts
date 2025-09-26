// Monitoring middleware for automatic API request tracking
// Constitutional requirement: Observability and performance monitoring

import { NextRequest, NextResponse } from 'next/server';

export interface RequestMetrics {
  method: string;
  url: string;
  duration: number;
  status: number;
  success: boolean;
  userAgent?: string;
  timestamp: number;
  constitutional_requirement?: string;
  performance_violation?: boolean;
}

class MonitoringMiddleware {
  private metrics: RequestMetrics[] = [];
  private readonly MAX_METRICS = 1000;

  constructor() {
    // Clean up old metrics periodically
    if (typeof setInterval !== 'undefined') {
      setInterval(() => {
        this.cleanupMetrics();
      }, 300000); // Every 5 minutes
    }
  }

  public trackRequest(req: NextRequest, startTime: number, response: NextResponse): RequestMetrics {
    const endTime = Date.now();
    const duration = endTime - startTime;
    const url = req.nextUrl.pathname;

    const metric: RequestMetrics = {
      method: req.method,
      url,
      duration,
      status: response.status,
      success: response.status >= 200 && response.status < 400,
      userAgent: req.headers.get('user-agent') || undefined,
      timestamp: startTime,
    };

    // Check constitutional requirements
    this.checkConstitutionalRequirements(metric);

    // Store metric
    this.metrics.push(metric);

    // Log structured monitoring data
    this.logMetric(metric);

    // Limit memory usage
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-500);
    }

    return metric;
  }

  private checkConstitutionalRequirements(metric: RequestMetrics) {
    // Constitutional requirement checks based on endpoint
    const { url, duration } = metric;

    if (url.includes('/api/places')) {
      metric.constitutional_requirement = 'Place queries should be fast for map performance';
      if (duration > 2000) { // 2s threshold for place queries
        metric.performance_violation = true;
      }
    } else if (url.includes('/api/reports')) {
      metric.constitutional_requirement = 'Report submission should be <1s';
      if (duration > 1000) { // 1s threshold for reports
        metric.performance_violation = true;
      }
    } else if (url.includes('/api/user/profile')) {
      metric.constitutional_requirement = 'User profile should load quickly';
      if (duration > 500) { // 500ms threshold for profiles
        metric.performance_violation = true;
      }
    }

    // Real-time endpoints have stricter requirements
    if (url.includes('/realtime') || url.includes('/api/notifications')) {
      metric.constitutional_requirement = 'Real-time updates should be <3s';
      if (duration > 3000) { // 3s threshold for real-time
        metric.performance_violation = true;
      }
    }
  }

  private logMetric(metric: RequestMetrics) {
    // Constitutional requirement: Structured logging
    const logLevel = metric.performance_violation ? 'warn' : 'info';
    const logData = {
      method: metric.method,
      url: metric.url,
      duration: `${metric.duration}ms`,
      status: metric.status,
      timestamp: new Date(metric.timestamp).toISOString(),
      constitutional_requirement: metric.constitutional_requirement,
      performance_violation: metric.performance_violation,
    };

    if (logLevel === 'warn') {
      console.warn('[API Performance Violation]', logData);
    } else {
      console.log('[API Request]', logData);
    }

    // Send to external monitoring (if available)
    this.sendToExternalMonitoring(metric);
  }

  private sendToExternalMonitoring(metric: RequestMetrics) {
    // Send to Mixpanel if available
    if (typeof window !== 'undefined' && (window as any).mixpanel) {
      (window as any).mixpanel.track('API Request', {
        method: metric.method,
        url: metric.url,
        duration: metric.duration,
        status: metric.status,
        success: metric.success,
        performance_violation: metric.performance_violation,
        constitutional_requirement: metric.constitutional_requirement,
      });
    }

    // Send to Sentry if performance violation
    if (metric.performance_violation && typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.addBreadcrumb({
        category: 'api.performance',
        message: `Slow API request: ${metric.method} ${metric.url}`,
        level: 'warning',
        data: {
          duration: metric.duration,
          constitutional_requirement: metric.constitutional_requirement,
        },
      });
    }
  }

  private cleanupMetrics() {
    // Keep only last hour of metrics
    const oneHourAgo = Date.now() - 3600000;
    this.metrics = this.metrics.filter(m => m.timestamp > oneHourAgo);
  }

  public getMetrics(filters?: {
    method?: string;
    urlPattern?: string;
    minDuration?: number;
    timeRange?: { start: number; end: number };
  }): RequestMetrics[] {
    let filtered = [...this.metrics];

    if (filters) {
      if (filters.method) {
        filtered = filtered.filter(m => m.method === filters.method);
      }
      if (filters.urlPattern) {
        const pattern = new RegExp(filters.urlPattern);
        filtered = filtered.filter(m => pattern.test(m.url));
      }
      if (filters.minDuration) {
        filtered = filtered.filter(m => m.duration >= filters.minDuration);
      }
      if (filters.timeRange) {
        filtered = filtered.filter(m =>
          m.timestamp >= filters.timeRange!.start &&
          m.timestamp <= filters.timeRange!.end
        );
      }
    }

    return filtered;
  }

  public getPerformanceReport(): {
    summary: {
      total_requests: number;
      avg_duration: number;
      success_rate: number;
      violations: number;
    };
    by_endpoint: Record<string, {
      count: number;
      avg_duration: number;
      success_rate: number;
      violations: number;
    }>;
    constitutional_compliance: {
      place_queries: { passed: number; failed: number };
      report_submissions: { passed: number; failed: number };
      realtime_updates: { passed: number; failed: number };
    };
  } {
    const recentMetrics = this.getMetrics({
      timeRange: {
        start: Date.now() - 3600000, // Last hour
        end: Date.now(),
      },
    });

    // Summary stats
    const totalRequests = recentMetrics.length;
    const avgDuration = totalRequests > 0
      ? recentMetrics.reduce((sum, m) => sum + m.duration, 0) / totalRequests
      : 0;
    const successRate = totalRequests > 0
      ? recentMetrics.filter(m => m.success).length / totalRequests
      : 1;
    const violations = recentMetrics.filter(m => m.performance_violation).length;

    // By endpoint stats
    const byEndpoint: Record<string, any> = {};
    recentMetrics.forEach(metric => {
      const endpoint = metric.url.split('?')[0]; // Remove query params
      if (!byEndpoint[endpoint]) {
        byEndpoint[endpoint] = {
          count: 0,
          total_duration: 0,
          successes: 0,
          violations: 0,
        };
      }
      byEndpoint[endpoint].count++;
      byEndpoint[endpoint].total_duration += metric.duration;
      if (metric.success) byEndpoint[endpoint].successes++;
      if (metric.performance_violation) byEndpoint[endpoint].violations++;
    });

    // Process by endpoint stats
    Object.keys(byEndpoint).forEach(endpoint => {
      const stats = byEndpoint[endpoint];
      byEndpoint[endpoint] = {
        count: stats.count,
        avg_duration: stats.total_duration / stats.count,
        success_rate: stats.successes / stats.count,
        violations: stats.violations,
      };
    });

    // Constitutional compliance
    const placeQueries = recentMetrics.filter(m => m.url.includes('/api/places'));
    const reportSubmissions = recentMetrics.filter(m => m.url.includes('/api/reports'));
    const realtimeUpdates = recentMetrics.filter(m =>
      m.url.includes('/realtime') || m.url.includes('/api/notifications')
    );

    return {
      summary: {
        total_requests: totalRequests,
        avg_duration: Math.round(avgDuration),
        success_rate: Math.round(successRate * 100) / 100,
        violations,
      },
      by_endpoint: byEndpoint,
      constitutional_compliance: {
        place_queries: {
          passed: placeQueries.filter(m => !m.performance_violation).length,
          failed: placeQueries.filter(m => m.performance_violation).length,
        },
        report_submissions: {
          passed: reportSubmissions.filter(m => !m.performance_violation).length,
          failed: reportSubmissions.filter(m => m.performance_violation).length,
        },
        realtime_updates: {
          passed: realtimeUpdates.filter(m => !m.performance_violation).length,
          failed: realtimeUpdates.filter(m => m.performance_violation).length,
        },
      },
    };
  }
}

// Export singleton instance
export const monitoringMiddleware = new MonitoringMiddleware();

// Next.js middleware wrapper
export function withMonitoring(handler: (req: NextRequest) => Promise<NextResponse> | NextResponse) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const startTime = Date.now();

    try {
      const response = await handler(req);

      // Track the request
      monitoringMiddleware.trackRequest(req, startTime, response);

      return response;
    } catch (error) {
      const errorResponse = NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );

      // Track the failed request
      monitoringMiddleware.trackRequest(req, startTime, errorResponse);

      throw error;
    }
  };
}

// API route wrapper for automatic monitoring
export function monitoredApiRoute<T = any>(
  handler: (req: NextRequest, context?: any) => Promise<NextResponse>
) {
  return withMonitoring(handler);
}

// Helper to add monitoring headers to responses
export function addMonitoringHeaders(response: NextResponse, metrics?: Partial<RequestMetrics>): NextResponse {
  if (metrics?.duration) {
    response.headers.set('X-Response-Time', `${metrics.duration}ms`);
  }

  response.headers.set('X-Monitoring', 'enabled');

  if (metrics?.constitutional_requirement) {
    response.headers.set('X-Constitutional-Requirement', metrics.constitutional_requirement);
  }

  if (metrics?.performance_violation) {
    response.headers.set('X-Performance-Violation', 'true');
  }

  return response;
}

// Development helper for monitoring dashboard
export function getMonitoringData() {
  return {
    metrics: monitoringMiddleware.getMetrics(),
    performance_report: monitoringMiddleware.getPerformanceReport(),
    constitutional_compliance: monitoringMiddleware.getPerformanceReport().constitutional_compliance,
  };
}