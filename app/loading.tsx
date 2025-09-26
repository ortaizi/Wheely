/**
 * Global Loading Page - Application Loading State
 *
 * Features:
 * - Accessible loading indicators with ARIA labels
 * - Progressive loading states with contextual messages
 * - Hebrew/RTL interface with smooth animations
 * - WCAG compliant loading indicators
 * - Skeleton screens for content areas
 * - Accessibility announcements for screen readers
 * - Performance-optimized animations
 */

import React from 'react';
import { RTLLayout, RTLCard, RTLStack, RTLText } from '@/components/layout/RTLLayout';

// =============================================================================
// Loading Components
// =============================================================================

/**
 * Animated loading spinner
 */
const LoadingSpinner = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-2',
    lg: 'h-12 w-12 border-4'
  };

  return (
    <div
      className={`
        animate-spin rounded-full border-teal-600 border-t-transparent
        ${sizeClasses[size]}
      `}
      role="status"
      aria-label="טוען תוכן"
    />
  );
};

/**
 * Skeleton loader for text content
 */
const SkeletonText = ({
  lines = 1,
  width = 'full'
}: {
  lines?: number;
  width?: 'full' | 'half' | 'quarter' | 'three-quarter'
}) => {
  const widthClasses = {
    full: 'w-full',
    half: 'w-1/2',
    quarter: 'w-1/4',
    'three-quarter': 'w-3/4'
  };

  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className={`
            h-4 bg-gray-200 rounded animate-pulse
            ${index === lines - 1 && lines > 1 ? widthClasses['three-quarter'] : widthClasses[width]}
          `}
        />
      ))}
    </div>
  );
};

/**
 * Skeleton loader for card content
 */
const SkeletonCard = () => (
  <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
    <div className="flex items-center space-x-4 rtl:space-x-reverse">
      <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse" />
      <div className="flex-1 space-y-2">
        <SkeletonText width="three-quarter" />
        <SkeletonText width="half" />
      </div>
    </div>
    <SkeletonText lines={3} />
  </div>
);

/**
 * Loading dots animation
 */
const LoadingDots = () => (
  <div className="flex space-x-1 rtl:space-x-reverse">
    {[0, 1, 2].map((index) => (
      <div
        key={index}
        className={`
          w-2 h-2 bg-teal-600 rounded-full animate-bounce
        `}
        style={{
          animationDelay: `${index * 0.1}s`,
          animationDuration: '1.4s'
        }}
      />
    ))}
  </div>
);

// =============================================================================
// Main Loading Component
// =============================================================================

export default function LoadingPage() {
  return (
    <RTLLayout fullHeight padding maxWidth="2xl">
      <div className="min-h-screen flex items-center justify-center">
        <RTLCard className="text-center max-w-md mx-auto">
          <RTLStack spacing="lg">
            {/* Main loading animation */}
            <div className="relative">
              {/* Pulsing background circle */}
              <div className="absolute inset-0 bg-teal-100 rounded-full animate-ping opacity-25" />

              {/* Main spinner */}
              <div className="relative flex items-center justify-center w-24 h-24 mx-auto">
                <LoadingSpinner size="lg" />

                {/* Center icon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl">♿</span>
                </div>
              </div>
            </div>

            {/* Loading text */}
            <div>
              <RTLText as="h1" size="xl" weight="semibold" className="text-gray-900 mb-2">
                טוען...
              </RTLText>
              <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse text-gray-600">
                <span>מכין את המפה שלך</span>
                <LoadingDots />
              </div>
            </div>

            {/* Loading steps */}
            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex items-center justify-between">
                <span>טוען נתוני נגישות</span>
                <LoadingSpinner size="sm" />
              </div>
              <div className="flex items-center justify-between">
                <span>מכין רכיבי ממשק</span>
                <LoadingSpinner size="sm" />
              </div>
              <div className="flex items-center justify-between">
                <span>מתחבר לשרתי המפה</span>
                <LoadingSpinner size="sm" />
              </div>
            </div>

            {/* Skeleton preview */}
            <div className="pt-6 border-t border-gray-200">
              <RTLText size="sm" color="muted" className="mb-4">
                תצוגה מקדימה
              </RTLText>
              <div className="space-y-4">
                {/* Map skeleton */}
                <div className="h-32 bg-gray-100 rounded-lg relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-200 to-transparent animate-shimmer" />
                  <div className="flex items-center justify-center h-full">
                    <span className="text-gray-400 text-sm">🗺️ מפה</span>
                  </div>
                </div>

                {/* Filters skeleton */}
                <div className="flex space-x-2 rtl:space-x-reverse">
                  <SkeletonText width="quarter" />
                  <SkeletonText width="quarter" />
                  <SkeletonText width="quarter" />
                </div>
              </div>
            </div>

            {/* Accessibility note */}
            <div className="pt-4 border-t border-gray-200">
              <RTLText size="xs" color="muted" className="leading-relaxed">
                🔄 הטעינה עשויה לקחת כמה שניות בהתאם למהירות החיבור שלך
              </RTLText>
            </div>
          </RTLStack>
        </RTLCard>
      </div>

      {/* Screen reader announcements */}
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        הדף נטען, אנא המתן...
      </div>

      {/* Hidden loading indicator for assistive technology */}
      <div
        className="sr-only"
        role="progressbar"
        aria-label="טוען תוכן הדף"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={50}
      >
        טוען 50%
      </div>
    </RTLLayout>
  );
}

// =============================================================================
// Additional Loading Components for Reuse
// =============================================================================

/**
 * Inline loading component for buttons and small areas
 */
export const InlineLoader = ({
  text = 'טוען...',
  size = 'sm'
}: {
  text?: string;
  size?: 'sm' | 'md' | 'lg'
}) => (
  <div className="flex items-center space-x-2 rtl:space-x-reverse">
    <LoadingSpinner size={size} />
    <span className="text-sm text-gray-600">{text}</span>
  </div>
);

/**
 * Page section loader with skeleton
 */
export const SectionLoader = ({
  title,
  showSkeleton = true
}: {
  title?: string;
  showSkeleton?: boolean
}) => (
  <RTLCard>
    <RTLStack spacing="md">
      {title && (
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <LoadingSpinner size="sm" />
          <RTLText weight="medium">{title}</RTLText>
        </div>
      )}

      {showSkeleton && (
        <div className="space-y-4">
          <SkeletonText lines={2} />
          <SkeletonText width="three-quarter" />
          <SkeletonText width="half" />
        </div>
      )}
    </RTLStack>
  </RTLCard>
);

/**
 * Map loading placeholder
 */
export const MapLoader = ({ height = '400px' }: { height?: string }) => (
  <div
    className="bg-gray-100 rounded-lg flex items-center justify-center relative overflow-hidden"
    style={{ height }}
  >
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-200 to-transparent animate-shimmer" />
    <div className="text-center">
      <div className="text-4xl mb-2">🗺️</div>
      <LoadingSpinner size="md" />
      <RTLText size="sm" color="muted" className="mt-2">
        טוען מפה...
      </RTLText>
    </div>
  </div>
);