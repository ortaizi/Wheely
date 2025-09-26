'use client';

/**
 * Lazy-loaded MapboxMap wrapper for bundle optimization
 *
 * This component implements dynamic importing to reduce initial bundle size
 * by loading the Mapbox component only when needed.
 */

import React, { Suspense, lazy } from 'react';
import type {
  Place,
  Coordinates,
  AccessibilityStatus
} from '@/lib/types/place';

// Dynamic import with chunk naming for bundle optimization
const MapboxMap = lazy(() =>
  import('./MapboxMap').then(module => ({
    default: module.MapboxMap
  }))
);

interface LazyMapboxMapProps {
  /** Initial map center coordinates */
  initialCenter?: Coordinates;
  /** Initial zoom level (default: 15) */
  initialZoom?: number;
  /** Height of the map container */
  height?: string;
  /** Accessibility filter to apply */
  accessibilityFilter?: AccessibilityStatus;
  /** Category filter to apply */
  categoryFilter?: string;
  /** Callback when place is selected */
  onPlaceSelect?: (place: Place) => void;
  /** Callback when map moves */
  onMapMove?: (center: Coordinates, zoom: number, bounds: any) => void;
  /** Loading state from parent */
  isLoading?: boolean;
  /** Error state from parent */
  error?: string | null;
  /** Hebrew/RTL interface mode */
  isRTL?: boolean;
  /** Enable real-time updates */
  enableRealtime?: boolean;
  /** Custom CSS classes */
  className?: string;
}

/**
 * Loading skeleton for map component
 */
const MapLoadingSkeleton = ({ height = '400px' }: { height?: string }) => (
  <div
    className="relative bg-gray-100 rounded-lg overflow-hidden animate-pulse"
    style={{ height }}
    role="status"
    aria-label="טוען מפה..."
  >
    {/* Map loading skeleton */}
    <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300">
      {/* Skeleton pins */}
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="absolute w-8 h-8 bg-gray-400 rounded-full animate-pulse"
          style={{
            top: `${20 + i * 15}%`,
            left: `${15 + i * 20}%`,
            animationDelay: `${i * 200}ms`
          }}
        />
      ))}

      {/* Loading controls skeleton */}
      <div className="absolute top-4 right-4 space-y-2">
        <div className="w-10 h-10 bg-white rounded shadow animate-pulse" />
        <div className="w-10 h-10 bg-white rounded shadow animate-pulse" />
      </div>

      {/* Legend skeleton */}
      <div className="absolute bottom-4 left-4 bg-white rounded-lg p-3 shadow">
        <div className="space-y-2">
          <div className="h-4 w-24 bg-gray-300 rounded animate-pulse" />
          <div className="h-3 w-20 bg-gray-300 rounded animate-pulse" />
          <div className="h-3 w-16 bg-gray-300 rounded animate-pulse" />
        </div>
      </div>

      {/* Center loading indicator */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-white rounded-lg p-4 shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-teal-600 border-t-transparent" />
            <span className="hebrew-text text-gray-700 font-medium">
              טוען מפת נגישות...
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/**
 * Error fallback for failed map loading
 */
const MapErrorFallback = ({
  height = '400px',
  onRetry
}: {
  height?: string;
  onRetry?: () => void;
}) => (
  <div
    className="relative bg-red-50 border border-red-200 rounded-lg overflow-hidden"
    style={{ height }}
    role="alert"
  >
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="text-center p-6">
        <div className="text-red-500 text-4xl mb-4">⚠️</div>
        <h3 className="hebrew-text font-semibold text-red-800 mb-2">
          שגיאה בטעינת המפה
        </h3>
        <p className="hebrew-text text-sm text-red-600 mb-4">
          לא הצלחנו לטעון את רכיב המפה. בדקו את החיבור לאינטרנט.
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="hebrew-text bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
          >
            נסו שוב
          </button>
        )}
      </div>
    </div>
  </div>
);

/**
 * Lazy-loaded MapboxMap component with optimized loading
 */
export const LazyMapboxMap: React.FC<LazyMapboxMapProps> = (props) => {
  const [retryKey, setRetryKey] = React.useState(0);

  const handleRetry = React.useCallback(() => {
    setRetryKey(prev => prev + 1);
  }, []);

  return (
    <Suspense
      key={retryKey}
      fallback={<MapLoadingSkeleton height={props.height} />}
    >
      <ErrorBoundary
        fallback={
          <MapErrorFallback
            height={props.height}
            onRetry={handleRetry}
          />
        }
      >
        <MapboxMap {...props} />
      </ErrorBoundary>
    </Suspense>
  );
};

/**
 * Error boundary for map component
 */
class ErrorBoundary extends React.Component<
  {
    children: React.ReactNode;
    fallback: React.ReactNode;
  },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): { hasError: boolean } {
    console.error('MapboxMap error:', error);
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('MapboxMap error details:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}

export default LazyMapboxMap;