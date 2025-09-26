// API error tracking middleware for wheelchair accessibility platform
// Provides comprehensive error tracking for API routes with Sentry integration

import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { errorTracking } from '@/lib/monitoring/error-tracking';

// Types for API error context
export interface APIErrorContext {
  endpoint: string;
  method: string;
  userId?: string;
  placeId?: string;
  reportId?: string;
  requestId?: string;
  userAgent?: string;
  ipAddress?: string;
}

// Custom API error classes
export class APIValidationError extends Error {
  constructor(message: string, public field: string, public value: any) {
    super(message);
    this.name = 'APIValidationError';
  }
}

export class APIAuthenticationError extends Error {
  constructor(message: string = 'Authentication required') {
    super(message);
    this.name = 'APIAuthenticationError';
  }
}

export class APIAuthorizationError extends Error {
  constructor(message: string = 'Insufficient permissions') {
    super(message);
    this.name = 'APIAuthorizationError';
  }
}

export class APIRateLimitError extends Error {
  constructor(message: string = 'Rate limit exceeded') {
    super(message);
    this.name = 'APIRateLimitError';
  }
}

export class APIExternalServiceError extends Error {
  constructor(message: string, public service: string, public statusCode?: number) {
    super(message);
    this.name = 'APIExternalServiceError';
  }
}

// Error tracking middleware wrapper for API routes
export function withErrorTracking<T = any>(
  handler: (req: NextRequest, context?: any) => Promise<NextResponse<T>>,
  options: {
    endpoint: string;
    requireAuth?: boolean;
    rateLimit?: number;
  }
) {
  return async (req: NextRequest, context?: any): Promise<NextResponse<T>> => {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // Extract context from request
    const apiContext: APIErrorContext = {
      endpoint: options.endpoint,
      method: req.method,
      requestId,
      userAgent: req.headers.get('user-agent') || undefined,
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
    };

    // Add Sentry transaction for performance monitoring
    const transaction = Sentry.startTransaction({
      name: `${req.method} ${options.endpoint}`,
      op: 'http.server',
      data: {
        url: req.url,
        method: req.method,
        'user-agent': apiContext.userAgent,
      },
    });

    Sentry.getCurrentHub().configureScope(scope => {
      scope.setSpan(transaction);
      scope.setTag('api.endpoint', options.endpoint);
      scope.setTag('api.method', req.method);
      scope.setContext('request', {
        id: requestId,
        endpoint: options.endpoint,
        method: req.method,
        user_agent: apiContext.userAgent,
      });
    });

    try {
      // Execute the handler
      const response = await handler(req, context);
      const duration = Date.now() - startTime;

      // Log successful API call
      Sentry.addBreadcrumb({
        category: 'api',
        message: `${req.method} ${options.endpoint} - ${response.status}`,
        level: 'info',
        data: {
          status_code: response.status,
          duration_ms: duration,
          request_id: requestId,
        },
      });

      // Track performance if slow
      if (duration > 1000) {
        errorTracking.trackPerformanceIssue(`API ${options.endpoint}`, {
          operation: `${req.method} ${options.endpoint}`,
          duration,
        });
      }

      transaction.setStatus('ok');
      transaction.setData('response.status_code', response.status);
      transaction.finish();

      return response;

    } catch (error) {
      const duration = Date.now() - startTime;
      const err = error as Error;

      // Determine appropriate status code and Sentry level
      let statusCode = 500;
      let sentryLevel: Sentry.SeverityLevel = 'error';

      if (err instanceof APIValidationError) {
        statusCode = 400;
        sentryLevel = 'warning';
      } else if (err instanceof APIAuthenticationError) {
        statusCode = 401;
        sentryLevel = 'info';
      } else if (err instanceof APIAuthorizationError) {
        statusCode = 403;
        sentryLevel = 'warning';
      } else if (err instanceof APIRateLimitError) {
        statusCode = 429;
        sentryLevel = 'warning';
      } else if (err instanceof APIExternalServiceError) {
        statusCode = 502;
        sentryLevel = 'error';
      }

      // Track error with comprehensive context
      errorTracking.trackAPIError(options.endpoint, err, {
        method: req.method,
        statusCode,
        responseTime: duration,
        userId: apiContext.userId,
      });

      // Add error to Sentry transaction
      transaction.setStatus('internal_error');
      transaction.setData('error.type', err.name);
      transaction.setData('error.message', err.message);
      transaction.setData('response.status_code', statusCode);
      transaction.finish();

      // Create error response based on error type
      const errorResponse = createErrorResponse(err, statusCode, requestId);

      // Log error details in development
      if (process.env.NODE_ENV === 'development') {
        console.error(`API Error in ${options.endpoint}:`, {
          error: err.message,
          type: err.name,
          statusCode,
          duration,
          requestId,
        });
      }

      return errorResponse;
    }
  };
}

// Create standardized error responses
function createErrorResponse(error: Error, statusCode: number, requestId: string): NextResponse {
  const isProduction = process.env.NODE_ENV === 'production';

  // Base error response
  const errorResponse: any = {
    success: false,
    error: {
      type: error.name,
      message: error.message,
      request_id: requestId,
      timestamp: new Date().toISOString(),
    },
  };

  // Add specific error details based on type
  if (error instanceof APIValidationError) {
    errorResponse.error.field = error.field;
    errorResponse.error.details = 'Validation failed for the provided input';

    // Include Hebrew error message for accessibility
    errorResponse.error.message_he = 'נתונים שגויים. אנא בדוק את הפרטים ונסה שוב.';
  } else if (error instanceof APIAuthenticationError) {
    errorResponse.error.details = 'Authentication required to access this resource';
    errorResponse.error.message_he = 'נדרש אימות למשתמש. אנא התחבר ונסה שוב.';
  } else if (error instanceof APIAuthorizationError) {
    errorResponse.error.details = 'Insufficient permissions to perform this action';
    errorResponse.error.message_he = 'אין הרשאה לבצע פעולה זו.';
  } else if (error instanceof APIRateLimitError) {
    errorResponse.error.details = 'Rate limit exceeded. Please try again later';
    errorResponse.error.message_he = 'יותר מדי בקשות. נסה שוב בעוד כמה דקות.';
    errorResponse.error.retry_after = 60; // seconds
  } else if (error instanceof APIExternalServiceError) {
    errorResponse.error.service = error.service;
    errorResponse.error.details = 'External service temporarily unavailable';
    errorResponse.error.message_he = 'השירות אינו זמין כרגע. נסה שוב בעוד כמה דקות.';
  } else {
    // Generic error
    errorResponse.error.details = isProduction
      ? 'An unexpected error occurred'
      : error.stack;
    errorResponse.error.message_he = 'אירעה שגיאה בלתי צפויה. אנו עובדים על פתרון הבעיה.';
  }

  // Don't expose sensitive information in production
  if (isProduction) {
    delete errorResponse.error.stack;
  }

  return NextResponse.json(errorResponse, { status: statusCode });
}

// Utility function to extract user context from request
export function extractUserContext(req: NextRequest): Partial<APIErrorContext> {
  // This would typically extract from JWT token or session
  // Implementation depends on your auth system

  const authHeader = req.headers.get('authorization');
  const urlParams = new URL(req.url).searchParams;

  return {
    placeId: urlParams.get('placeId') || undefined,
    reportId: urlParams.get('reportId') || undefined,
    // userId would be extracted from auth token
  };
}

// Middleware for unhandled promise rejections in API routes
export function setupGlobalErrorHandling() {
  if (typeof window === 'undefined') {
    // Server-side only
    process.on('unhandledRejection', (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);

      Sentry.captureException(reason, {
        tags: {
          error_type: 'unhandled_rejection',
          component: 'api',
        },
      });
    });

    process.on('uncaughtException', (error) => {
      console.error('Uncaught Exception:', error);

      Sentry.captureException(error, {
        tags: {
          error_type: 'uncaught_exception',
          component: 'api',
        },
      });

      // Give Sentry time to upload the error before exiting
      setTimeout(() => {
        process.exit(1);
      }, 1000);
    });
  }
}

// Initialize global error handling
setupGlobalErrorHandling();