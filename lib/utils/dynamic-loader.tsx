/**
 * Enhanced Dynamic Loading Utilities
 *
 * Advanced dynamic import utilities with intelligent preloading, error handling,
 * and performance optimization for the Rolly MVP.
 *
 * @fileoverview Dynamic loading utilities for code splitting optimization
 * @version 1.0.0
 */

'use client';

import React, { ComponentType, LazyExoticComponent, Suspense } from 'react';
import dynamic from 'next/dynamic';

// =============================================================================
// Types & Interfaces
// =============================================================================

export interface DynamicLoadOptions {
  /** Loading component to show while chunk loads */
  loading?: ComponentType<{ error?: Error; retry?: () => void }>;
  /** Disable server-side rendering */
  ssr?: boolean;
  /** Preload the component on hover/focus */
  preload?: boolean;
  /** Preload after specified delay (ms) */
  preloadDelay?: number;
  /** Retry attempts on load failure */
  retryAttempts?: number;
  /** Retry delay in milliseconds */
  retryDelay?: number;
  /** Custom error boundary */
  errorBoundary?: ComponentType<{ error: Error; retry: () => void }>;
  /** Analytics tracking for chunk loads */
  trackLoading?: boolean;
  /** Chunk name for webpack */
  chunkName?: string;
}

export interface PreloadableComponent<P = {}> extends ComponentType<P> {
  preload: () => Promise<void>;
  __dynamicLoader?: () => Promise<any>;
}

// =============================================================================
// Default Loading Components
// =============================================================================

/**
 * Default loading skeleton with Hebrew support
 */
const DefaultLoadingSkeleton: React.FC<{ error?: Error; retry?: () => void }> = ({
  error,
  retry
}) => {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-red-50 border border-red-200 rounded-lg">
        <div className="text-red-500 text-4xl mb-4">⚠️</div>
        <h3 className="hebrew-text font-semibold text-red-800 mb-2">
          שגיאה בטעינת הרכיב
        </h3>
        <p className="hebrew-text text-sm text-red-600 mb-4 text-center">
          לא הצלחנו לטעון את הרכיב. בדקו את החיבור לאינטרנט.
        </p>
        {retry && (
          <button
            onClick={retry}
            className="hebrew-text bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
          >
            נסו שוב
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-8 animate-pulse">
      <div className="flex items-center space-x-3 mb-4">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-teal-600 border-t-transparent" />
        <span className="hebrew-text text-gray-600 font-medium">
          טוען רכיב...
        </span>
      </div>
      <div className="w-full max-w-md space-y-3">
        <div className="h-4 bg-gray-300 rounded animate-pulse" />
        <div className="h-4 bg-gray-300 rounded animate-pulse w-3/4" />
        <div className="h-4 bg-gray-300 rounded animate-pulse w-1/2" />
      </div>
    </div>
  );
};

/**
 * Compact loading spinner for smaller components
 */
const CompactLoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center p-4">
    <div className="animate-spin rounded-full h-6 w-6 border-2 border-teal-600 border-t-transparent" />
    <span className="hebrew-text text-gray-600 text-sm mr-3">טוען...</span>
  </div>
);

/**
 * Map-specific loading component with visual skeleton
 */
const MapLoadingSkeleton: React.FC = () => (
  <div className="relative bg-gray-100 rounded-lg overflow-hidden animate-pulse h-[400px]">
    {/* Map base */}
    <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-green-100" />

    {/* Skeleton map pins */}
    {[...Array(8)].map((_, i) => (
      <div
        key={i}
        className="absolute w-6 h-6 bg-teal-400 rounded-full animate-pulse"
        style={{
          top: `${20 + (i % 4) * 20}%`,
          left: `${15 + (i % 3) * 30}%`,
          animationDelay: `${i * 150}ms`
        }}
      />
    ))}

    {/* Loading controls */}
    <div className="absolute top-4 right-4 space-y-2">
      <div className="w-10 h-10 bg-white rounded shadow animate-pulse" />
      <div className="w-10 h-10 bg-white rounded shadow animate-pulse" />
    </div>

    {/* Center loading message */}
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="bg-white rounded-lg p-4 shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-teal-600 border-t-transparent" />
          <span className="hebrew-text text-gray-700 font-medium">
            טוען מפה...
          </span>
        </div>
      </div>
    </div>
  </div>
);

// =============================================================================
// Enhanced Dynamic Loading Functions
// =============================================================================

/**
 * Create enhanced dynamic component with intelligent loading
 */
export function createDynamicComponent<P = {}>(
  importFunction: () => Promise<{ default: ComponentType<P> }>,
  options: DynamicLoadOptions = {}
): PreloadableComponent<P> {
  const {
    loading = DefaultLoadingSkeleton,
    ssr = false,
    preload = false,
    preloadDelay,
    retryAttempts = 3,
    retryDelay = 1000,
    trackLoading = false,
    chunkName
  } = options;

  // Create dynamic component with Next.js
  const DynamicComponent = dynamic(importFunction, {
    loading: ({ error }) => {
      if (error && trackLoading) {
        console.error(`Failed to load dynamic component: ${chunkName || 'unknown'}`, error);
      }
      return React.createElement(loading, { error });
    },
    ssr,
  });

  // Enhanced component with preloading capability
  const EnhancedComponent: PreloadableComponent<P> = (props) => {
    const [retryKey, setRetryKey] = React.useState(0);

    const handleRetry = React.useCallback(() => {
      setRetryKey(prev => prev + 1);
    }, []);

    // Setup preloading
    React.useEffect(() => {
      if (preload && preloadDelay) {
        const timer = setTimeout(() => {
          EnhancedComponent.preload();
        }, preloadDelay);

        return () => clearTimeout(timer);
      }
    }, []);

    return (
      <Suspense
        key={retryKey}
        fallback={React.createElement(loading, { retry: handleRetry })}
      >
        <ErrorBoundary onRetry={handleRetry}>
          <DynamicComponent {...props} />
        </ErrorBoundary>
      </Suspense>
    );
  };

  // Add preload method
  EnhancedComponent.preload = async () => {
    try {
      await importFunction();
      if (trackLoading) {
        console.log(`Preloaded component: ${chunkName || 'unknown'}`);
      }
    } catch (error) {
      console.error(`Failed to preload component: ${chunkName || 'unknown'}`, error);
    }
  };

  // Store the import function for manual preloading
  EnhancedComponent.__dynamicLoader = importFunction;

  return EnhancedComponent;
}

/**
 * Lazy load component with intelligent preloading strategies
 */
export function lazyLoadWithStrategy<P = {}>(
  importFunction: () => Promise<{ default: ComponentType<P> }>,
  strategy: 'hover' | 'viewport' | 'immediate' | 'delay' = 'viewport',
  options: DynamicLoadOptions = {}
): PreloadableComponent<P> {
  const component = createDynamicComponent(importFunction, options);

  // Apply loading strategy
  React.useEffect(() => {
    switch (strategy) {
      case 'immediate':
        component.preload();
        break;

      case 'delay':
        setTimeout(() => component.preload(), options.preloadDelay || 2000);
        break;

      case 'viewport':
        setupViewportPreloading(component);
        break;

      case 'hover':
        setupHoverPreloading(component);
        break;
    }
  }, []);

  return component;
}

/**
 * Batch preload multiple components
 */
export async function batchPreload(
  components: Array<PreloadableComponent | (() => Promise<any>)>,
  options: { delay?: number; parallel?: boolean } = {}
): Promise<void> {
  const { delay = 0, parallel = true } = options;

  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  const preloadPromises = components.map(component => {
    if (typeof component === 'function' && 'preload' in component) {
      return component.preload();
    } else if (typeof component === 'function') {
      return component();
    }
    return Promise.resolve();
  });

  if (parallel) {
    await Promise.allSettled(preloadPromises);
  } else {
    for (const promise of preloadPromises) {
      await promise.catch(console.error);
    }
  }
}

// =============================================================================
// Specialized Dynamic Components
// =============================================================================

/**
 * Dynamic Map component with optimized loading
 */
export const DynamicMapboxMap = createDynamicComponent(
  () => import('@/components/map/MapboxMap').then(mod => ({ default: mod.MapboxMap })),
  {
    loading: MapLoadingSkeleton,
    ssr: false,
    preload: true,
    preloadDelay: 1000,
    trackLoading: true,
    chunkName: 'mapbox-map'
  }
);

/**
 * Dynamic Report Form with preloading
 */
export const DynamicReportForm = createDynamicComponent(
  () => import('@/components/reports/ReportForm'),
  {
    loading: DefaultLoadingSkeleton,
    ssr: false,
    preload: false,
    trackLoading: true,
    chunkName: 'report-form'
  }
);

/**
 * Dynamic Place Details with hover preloading
 */
export const DynamicPlaceDetails = lazyLoadWithStrategy(
  () => import('@/components/places/PlaceDetails'),
  'hover',
  {
    loading: CompactLoadingSpinner,
    ssr: false,
    trackLoading: true,
    chunkName: 'place-details'
  }
);

/**
 * Dynamic Photo Upload with viewport preloading
 */
export const DynamicPhotoUpload = lazyLoadWithStrategy(
  () => import('@/components/reports/OptimizedPhotoUpload'),
  'viewport',
  {
    loading: CompactLoadingSpinner,
    ssr: false,
    trackLoading: true,
    chunkName: 'photo-upload'
  }
);

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Setup viewport-based preloading
 */
function setupViewportPreloading(component: PreloadableComponent): void {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            component.preload();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.1 }
    );

    // Observe the document body as a proxy for viewport
    observer.observe(document.body);
  }
}

/**
 * Setup hover-based preloading
 */
function setupHoverPreloading(component: PreloadableComponent): void {
  let preloaded = false;

  const handleMouseEnter = () => {
    if (!preloaded) {
      component.preload();
      preloaded = true;
    }
  };

  document.addEventListener('mouseenter', handleMouseEnter, { once: true });
  document.addEventListener('focusin', handleMouseEnter, { once: true });
}

/**
 * Error boundary for dynamic components
 */
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onRetry?: () => void },
  { hasError: boolean; error?: Error }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Dynamic component error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <DefaultLoadingSkeleton
          error={this.state.error}
          retry={() => {
            this.setState({ hasError: false, error: undefined });
            this.props.onRetry?.();
          }}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * Preload components based on user intent
 */
export function preloadOnUserIntent(): void {
  // Preload on mouse movement (user is active)
  let mouseMoveTimer: NodeJS.Timeout;
  document.addEventListener('mousemove', () => {
    clearTimeout(mouseMoveTimer);
    mouseMoveTimer = setTimeout(() => {
      batchPreload([
        DynamicReportForm,
        DynamicPlaceDetails,
      ], { delay: 1000, parallel: true });
    }, 2000);
  });

  // Preload on scroll (user is exploring)
  let scrollTimer: NodeJS.Timeout;
  document.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      batchPreload([DynamicPhotoUpload], { delay: 500 });
    }, 1000);
  });
}

// =============================================================================
// Auto-initialization
// =============================================================================

if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    // Start intelligent preloading after page load
    setTimeout(preloadOnUserIntent, 3000);
  });
}

// =============================================================================
// Exports
// =============================================================================

export {
  DefaultLoadingSkeleton,
  CompactLoadingSpinner,
  MapLoadingSkeleton,
  batchPreload,
  preloadOnUserIntent,
};

export default {
  createDynamicComponent,
  lazyLoadWithStrategy,
  batchPreload,
  DynamicMapboxMap,
  DynamicReportForm,
  DynamicPlaceDetails,
  DynamicPhotoUpload,
};