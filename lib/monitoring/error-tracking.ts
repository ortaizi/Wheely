// Error tracking utilities for wheelchair accessibility platform
// Provides centralized error handling with context-aware logging

import * as Sentry from '@sentry/nextjs';

// Types for accessibility-specific error context
export interface AccessibilityErrorContext {
  placeId?: string;
  reportId?: string;
  userId?: string;
  accessibilityStatus?: 'accessible' | 'partial' | 'not_accessible';
  location?: {
    lat: number;
    lng: number;
  };
  userAgent?: string;
  language?: string;
}

export interface PerformanceContext {
  operation: string;
  duration?: number;
  resourceCount?: number;
  memoryUsage?: number;
}

// Custom error classes for accessibility platform
export class AccessibilityReportError extends Error {
  constructor(message: string, public context: AccessibilityErrorContext) {
    super(message);
    this.name = 'AccessibilityReportError';
  }
}

export class MapLoadError extends Error {
  constructor(message: string, public context: AccessibilityErrorContext) {
    super(message);
    this.name = 'MapLoadError';
  }
}

export class GeolocationError extends Error {
  constructor(message: string, public context: AccessibilityErrorContext) {
    super(message);
    this.name = 'GeolocationError';
  }
}

export class OfflineSyncError extends Error {
  constructor(message: string, public context: AccessibilityErrorContext) {
    super(message);
    this.name = 'OfflineSyncError';
  }
}

// Error tracking service
export class ErrorTrackingService {
  private static instance: ErrorTrackingService;

  static getInstance(): ErrorTrackingService {
    if (!ErrorTrackingService.instance) {
      ErrorTrackingService.instance = new ErrorTrackingService();
    }
    return ErrorTrackingService.instance;
  }

  // Track accessibility-specific errors
  trackAccessibilityError(
    error: Error,
    context: AccessibilityErrorContext,
    level: 'error' | 'warning' | 'info' = 'error'
  ): void {
    Sentry.withScope((scope) => {
      // Set accessibility-specific context
      scope.setContext('accessibility', {
        place_id: context.placeId,
        report_id: context.reportId,
        status: context.accessibilityStatus,
        location: context.location,
      });

      // Set user context (privacy-safe)
      if (context.userId) {
        scope.setUser({
          id: context.userId,
          // Don't include PII - only relevant flags
        });
      }

      // Set additional tags
      scope.setTags({
        error_category: 'accessibility',
        platform_feature: this.determineFeatureFromContext(context),
        language: context.language || 'he',
        user_agent_type: this.getUserAgentType(context.userAgent),
      });

      // Set fingerprinting for deduplication
      scope.setFingerprint([
        error.name,
        error.message,
        context.placeId || 'unknown_place',
      ]);

      Sentry.captureException(error, level);
    });
  }

  // Track performance issues
  trackPerformanceIssue(
    operation: string,
    context: PerformanceContext,
    level: 'warning' | 'info' = 'warning'
  ): void {
    Sentry.withScope((scope) => {
      scope.setContext('performance', {
        operation: context.operation,
        duration_ms: context.duration,
        resource_count: context.resourceCount,
        memory_usage_mb: context.memoryUsage,
      });

      scope.setTags({
        error_category: 'performance',
        operation_type: context.operation,
      });

      scope.setFingerprint([
        'performance',
        operation,
        Math.floor((context.duration || 0) / 1000).toString(), // Round to seconds
      ]);

      Sentry.captureMessage(
        `Performance issue: ${operation} took ${context.duration}ms`,
        level
      );
    });
  }

  // Track user actions for accessibility insights
  trackUserAction(
    action: string,
    context: AccessibilityErrorContext,
    successful: boolean = true
  ): void {
    if (process.env.NODE_ENV === 'development') {
      console.log(`User action: ${action}`, { context, successful });
    }

    Sentry.addBreadcrumb({
      category: 'user_action',
      message: action,
      level: successful ? 'info' : 'warning',
      data: {
        accessibility_status: context.accessibilityStatus,
        place_id: context.placeId,
        location: context.location,
        successful,
      },
    });

    // Track critical accessibility actions as transactions
    if (this.isCriticalAccessibilityAction(action)) {
      Sentry.withScope((scope) => {
        scope.setTag('action_type', 'critical_accessibility');
        scope.setContext('accessibility_action', {
          action,
          successful,
          place_id: context.placeId,
          status: context.accessibilityStatus,
        });

        Sentry.captureMessage(
          `Accessibility action: ${action} - ${successful ? 'Success' : 'Failed'}`,
          successful ? 'info' : 'warning'
        );
      });
    }
  }

  // Track API errors with request context
  trackAPIError(
    endpoint: string,
    error: Error,
    requestContext: {
      method: string;
      statusCode?: number;
      responseTime?: number;
      userId?: string;
    }
  ): void {
    Sentry.withScope((scope) => {
      scope.setContext('api_request', {
        endpoint,
        method: requestContext.method,
        status_code: requestContext.statusCode,
        response_time_ms: requestContext.responseTime,
      });

      scope.setTags({
        error_category: 'api',
        endpoint: endpoint.replace(/\/\d+/g, '/:id'), // Normalize IDs
        method: requestContext.method,
        status_code: requestContext.statusCode?.toString(),
      });

      if (requestContext.userId) {
        scope.setUser({ id: requestContext.userId });
      }

      scope.setFingerprint([
        'api_error',
        endpoint.replace(/\/\d+/g, '/:id'),
        requestContext.method,
        requestContext.statusCode?.toString() || 'unknown',
      ]);

      Sentry.captureException(error);
    });
  }

  // Private helper methods
  private determineFeatureFromContext(context: AccessibilityErrorContext): string {
    if (context.reportId) return 'report_submission';
    if (context.placeId) return 'place_details';
    if (context.location) return 'map_interaction';
    return 'unknown';
  }

  private getUserAgentType(userAgent?: string): string {
    if (!userAgent) return 'unknown';

    if (userAgent.includes('Mobile')) return 'mobile';
    if (userAgent.includes('Tablet')) return 'tablet';
    return 'desktop';
  }

  private isCriticalAccessibilityAction(action: string): boolean {
    const criticalActions = [
      'submit_accessibility_report',
      'update_place_status',
      'verify_accessibility',
      'upload_accessibility_photo',
    ];

    return criticalActions.some(critical => action.includes(critical));
  }
}

// Export singleton instance
export const errorTracking = ErrorTrackingService.getInstance();

// Convenience functions for common error tracking
export const trackError = (error: Error, context: AccessibilityErrorContext = {}) => {
  errorTracking.trackAccessibilityError(error, context);
};

export const trackWarning = (error: Error, context: AccessibilityErrorContext = {}) => {
  errorTracking.trackAccessibilityError(error, context, 'warning');
};

export const trackPerformance = (operation: string, duration: number, additionalContext: Partial<PerformanceContext> = {}) => {
  errorTracking.trackPerformanceIssue(operation, {
    operation,
    duration,
    ...additionalContext,
  });
};

export const trackUserAction = (action: string, context: AccessibilityErrorContext = {}, successful: boolean = true) => {
  errorTracking.trackUserAction(action, context, successful);
};

// Initialize error tracking with accessibility context
export const initializeErrorTracking = () => {
  // Set global tags for the accessibility platform
  Sentry.setTags({
    platform: 'wheelchair_accessibility',
    target_audience: 'wheelchair_users',
    language_support: 'hebrew_rtl',
    pwa_enabled: 'true',
  });

  // Set global context
  Sentry.setContext('application', {
    name: 'Rolly - Wheelchair Accessibility Platform',
    version: process.env.NEXT_PUBLIC_SENTRY_RELEASE || 'development',
    features: [
      'real_time_accessibility_data',
      'community_reporting',
      'trust_scoring',
      'offline_support',
      'hebrew_rtl',
    ],
  });

  console.log('Error tracking initialized for wheelchair accessibility platform');
};