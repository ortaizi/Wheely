// React Error Boundary for wheelchair accessibility platform
// Provides graceful error handling with accessibility-first fallbacks

'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import * as Sentry from '@sentry/nextjs';
import { errorTracking, AccessibilityErrorContext } from '@/lib/monitoring/error-tracking';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  context?: AccessibilityErrorContext;
  resetOnPropsChange?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorId: string | null;
}

export class AccessibilityErrorBoundary extends Component<Props, State> {
  private resetTimeoutId: number | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorId: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorId: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to Sentry with accessibility context
    const errorId = Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack,
        },
        accessibility: this.props.context || {},
      },
      tags: {
        error_boundary: 'accessibility',
        component_type: 'error_boundary',
      },
    });

    // Track with our error tracking service
    errorTracking.trackAccessibilityError(
      error,
      {
        ...this.props.context,
        userAgent: navigator.userAgent,
        language: navigator.language,
      }
    );

    this.setState({ errorId });

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('AccessibilityErrorBoundary caught an error:', error);
      console.error('Component stack:', errorInfo.componentStack);
    }
  }

  componentDidUpdate(prevProps: Props) {
    // Reset error boundary when props change (if enabled)
    if (
      this.props.resetOnPropsChange &&
      this.state.hasError &&
      prevProps.children !== this.props.children
    ) {
      this.resetErrorBoundary();
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }
  }

  resetErrorBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      errorId: null,
    });
  };

  retryAfterDelay = () => {
    // Retry after 3 seconds to allow temporary issues to resolve
    this.resetTimeoutId = window.setTimeout(() => {
      this.resetErrorBoundary();
    }, 3000);
  };

  render() {
    if (this.state.hasError) {
      // Render fallback UI with accessibility considerations
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <AccessibilityErrorFallback
        error={this.state.error}
        errorId={this.state.errorId}
        onRetry={this.resetErrorBoundary}
        onRetryAfterDelay={this.retryAfterDelay}
        context={this.props.context}
      />;
    }

    return this.props.children;
  }
}

// Accessibility-focused error fallback component
interface ErrorFallbackProps {
  error: Error | null;
  errorId: string | null;
  onRetry: () => void;
  onRetryAfterDelay: () => void;
  context?: AccessibilityErrorContext;
}

function AccessibilityErrorFallback({
  error,
  errorId,
  onRetry,
  onRetryAfterDelay,
  context,
}: ErrorFallbackProps) {
  const isMapError = error?.name === 'MapLoadError';
  const isReportError = error?.name === 'AccessibilityReportError';
  const isGeolocationError = error?.name === 'GeolocationError';
  const isOfflineError = error?.name === 'OfflineSyncError';

  // Determine appropriate Hebrew error message based on error type
  const getErrorMessage = () => {
    if (isMapError) return 'שגיאה בטעינת המפה. אנו עובדים על פתרון הבעיה.';
    if (isReportError) return 'שגיאה בשליחת הדוח. נסה שוב בעוד כמה רגעים.';
    if (isGeolocationError) return 'לא ניתן לקבל את המיקום שלך. ודא שההרשאות מופעלות.';
    if (isOfflineError) return 'אין חיבור לאינטרנט. הנתונים יישמרו עד שהחיבור יחזור.';
    return 'אירעה שגיאה בלתי צפויה. אנו עובדים על פתרון הבעיה.';
  };

  const getActionMessage = () => {
    if (isMapError) return 'המפה תטען מחדש אוטומטית בעוד כמה שניות';
    if (isReportError) return 'ניתן לנסות שוב או לחזור מאוחר יותר';
    if (isGeolocationError) return 'בדוק את הגדרות הדפדפן ונסה שוב';
    if (isOfflineError) return 'הפעולה תתבצע כשהחיבור יחזור';
    return 'נסה לרענן את הדף או לחזור מאוחר יותר';
  };

  return (
    <div
      className="min-h-[200px] flex flex-col items-center justify-center p-6 bg-red-50 rounded-lg border border-red-200"
      role="alert"
      aria-live="polite"
    >
      {/* Accessibility icon - visual indicator */}
      <div className="mb-4 p-3 bg-red-100 rounded-full">
        <svg
          className="w-8 h-8 text-red-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z"
          />
        </svg>
      </div>

      {/* Hebrew error message - primary */}
      <h2 className="text-lg font-semibold text-red-800 mb-2 text-center">
        {getErrorMessage()}
      </h2>

      {/* Action message */}
      <p className="text-red-600 mb-4 text-center text-sm">
        {getActionMessage()}
      </p>

      {/* Context information if available */}
      {context?.placeId && (
        <p className="text-xs text-red-500 mb-4">
          מקום: {context.placeId}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex gap-3 flex-col sm:flex-row">
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
          aria-label="נסה שוב עכשיו"
        >
          נסה שוב
        </button>

        {(isMapError || isOfflineError) && (
          <button
            onClick={onRetryAfterDelay}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
            aria-label="נסה שוב אוטומטית בעוד כמה שניות"
          >
            נסה שוב בעוד 3 שניות
          </button>
        )}
      </div>

      {/* Error ID for support (development only) */}
      {process.env.NODE_ENV === 'development' && errorId && (
        <details className="mt-4 text-xs">
          <summary className="cursor-pointer text-red-500">פרטי שגיאה למפתחים</summary>
          <div className="mt-2 p-2 bg-red-100 rounded text-left" dir="ltr">
            <p>Error ID: {errorId}</p>
            <p>Error: {error?.message}</p>
            <p>Type: {error?.name}</p>
          </div>
        </details>
      )}
    </div>
  );
}

// Hook for error boundary context
export function useErrorBoundary() {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  const captureError = React.useCallback((error: Error, context?: AccessibilityErrorContext) => {
    errorTracking.trackAccessibilityError(error, context || {});
    setError(error);
  }, []);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  return {
    captureError,
    resetError,
  };
}

// HOC for wrapping components with error boundary
export function withAccessibilityErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <AccessibilityErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </AccessibilityErrorBoundary>
  );

  WrappedComponent.displayName = `withAccessibilityErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}

export default AccessibilityErrorBoundary;