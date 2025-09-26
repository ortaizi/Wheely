/**
 * PlaceMarker Component - Wheelchair Accessibility Platform
 *
 * Color-blind safe map markers with shape + icon + color combinations.
 * Follows S-Tier design principles with accessibility-first approach.
 *
 * Constitutional Requirements:
 * - Accessibility-First: WCAG compliant with color + shape + icon
 * - Hebrew/RTL Support: RTL-aware positioning and icons
 * - Color-blind Safe: Trustworthy Teal, Cautionary Orange, Alerting Red
 * - Touch-friendly: 48×48px minimum touch targets
 */

'use client';

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';
import {
  AccessibilityStatus,
  TrustBadge,
  getAccessibilityColor,
  getAccessibilityLabelHe,
  getTrustBadgeLabelHe,
  type Place,
} from '@/lib/types/place';
import {
  AccessibilityIcon,
  VerifiedBadgeIcon,
  getAccessibilityLabelHe as getIconLabel
} from '@/components/icons/AccessibilityIcons';

// =============================================================================
// Component Variants (CVA)
// =============================================================================

/**
 * PlaceMarker variants using class-variance-authority
 * Defines color-blind safe styling with shape combinations
 */
const placeMarkerVariants = cva(
  // Base styles - common to all markers
  [
    'relative inline-flex items-center justify-center',
    'cursor-pointer transition-all duration-200 ease-out',
    'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
    'hover:scale-110 active:scale-95',
    'min-w-[48px] min-h-[48px]', // WCAG touch target minimum
    'select-none user-select-none',
  ],
  {
    variants: {
      // Accessibility status with color + shape combinations
      accessibility: {
        accessible: [
          'bg-[#008080]', // Trustworthy Teal
          'text-white',
          'rounded-full', // Circle shape for accessible
          'shadow-lg shadow-teal-500/30',
          'hover:bg-[#006666] hover:shadow-teal-500/40',
        ],
        partial: [
          'bg-[#FF7F50]', // Cautionary Orange
          'text-white',
          'clip-triangle', // Triangle shape for partial
          'shadow-lg shadow-orange-500/30',
          'hover:bg-[#FF6347] hover:shadow-orange-500/40',
        ],
        not_accessible: [
          'bg-[#CD5C5C]', // Alerting Red
          'text-white',
          'rounded-none', // Square shape for not accessible
          'shadow-lg shadow-red-500/30',
          'hover:bg-[#B22222] hover:shadow-red-500/40',
        ],
      },
      // Size variants for different zoom levels
      size: {
        small: 'w-8 h-8 text-xs',
        medium: 'w-12 h-12 text-sm',
        large: 'w-16 h-16 text-base',
      },
      // Trust badge indicator
      trust: {
        community: 'ring-2 ring-gray-300',
        verified: 'ring-2 ring-yellow-400 ring-offset-1',
      },
    },
    defaultVariants: {
      size: 'medium',
      accessibility: 'accessible',
      trust: 'community',
    },
  }
);

// =============================================================================
// Component Props
// =============================================================================

export interface PlaceMarkerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'size'>,
    VariantProps<typeof placeMarkerVariants> {
  /** Place data for marker display */
  place: Place;
  /** Selected state for highlighting */
  isSelected?: boolean;
  /** Loading state during data updates */
  isLoading?: boolean;
  /** Show confidence score indicator */
  showConfidence?: boolean;
  /** Show distance from user */
  showDistance?: boolean;
  /** RTL layout support */
  isRTL?: boolean;
  /** Click handler with place data */
  onMarkerClick?: (place: Place) => void;
  /** Hover handler for preview */
  onMarkerHover?: (place: Place | null) => void;
}

// =============================================================================
// Accessibility Icons Component
// =============================================================================

/**
 * Local accessibility status icons with semantic meaning
 * Uses universal symbols for wheelchair accessibility
 */
const LocalAccessibilityIcon: React.FC<{
  status: AccessibilityStatus;
  size?: 'sm' | 'md' | 'lg';
}> = ({ status, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-6 h-6',
  };

  const iconClass = cn('inline-block', sizeClasses[size]);

  switch (status) {
    case AccessibilityStatus.ACCESSIBLE:
      return (
        <svg
          className={iconClass}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          role="img"
          aria-label="נגיש במלואו"
        >
          {/* Wheelchair icon - fully accessible */}
          <path d="M12 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 7.5c0-.83-.67-1.5-1.5-1.5S16 10.67 16 11.5 16.67 13 17.5 13 19 12.33 19 11.5zM6 11.5C6 10.67 5.33 10 4.5 10S3 10.67 3 11.5 3.67 13 4.5 13 6 12.33 6 11.5zM7.5 14c-.83 0-1.5.67-1.5 1.5S6.67 17 7.5 17s1.5-.67 1.5-1.5S8.33 14 7.5 14zM12 6c-1.66 0-3 1.34-3 3 0 1.31.84 2.41 2 2.83V20h2v-8.17c1.16-.42 2-1.52 2-2.83 0-1.66-1.34-3-3-3z" />
          <circle cx="12" cy="20" r="2" fill="currentColor" />
        </svg>
      );

    case AccessibilityStatus.PARTIAL:
      return (
        <svg
          className={iconClass}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          role="img"
          aria-label="נגיש חלקית"
        >
          {/* Broken wheelchair icon - partially accessible */}
          <path d="M12 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 7.5c0-.83-.67-1.5-1.5-1.5S16 10.67 16 11.5 16.67 13 17.5 13 19 12.33 19 11.5z" />
          <path d="M7.5 14c-.83 0-1.5.67-1.5 1.5S6.67 17 7.5 17s1.5-.67 1.5-1.5S8.33 14 7.5 14z" />
          {/* Broken/dashed parts */}
          <path d="M12 6c-1.66 0-3 1.34-3 3 0 .8.32 1.52.84 2.05" strokeDasharray="2,2" stroke="currentColor" fill="none" strokeWidth="2" />
          <path d="M11 11.83V16h2v-4" strokeDasharray="2,2" stroke="currentColor" fill="none" strokeWidth="2" />
          <circle cx="12" cy="20" r="2" fill="currentColor" opacity="0.6" />
        </svg>
      );

    case AccessibilityStatus.NOT_ACCESSIBLE:
      return (
        <svg
          className={iconClass}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          role="img"
          aria-label="לא נגיש"
        >
          {/* X mark - not accessible */}
          <path d="M18.3 5.71c-.39-.39-1.02-.39-1.41 0L12 10.59 7.11 5.7c-.39-.39-1.02-.39-1.41 0-.39.39-.39 1.02 0 1.41L10.59 12 5.7 16.89c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0L12 13.41l4.89 4.89c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z" />
        </svg>
      );

    default:
      return (
        <svg
          className={iconClass}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          role="img"
          aria-label="לא ידוע"
        >
          {/* Question mark - unknown status */}
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z" />
        </svg>
      );
  }
};

// =============================================================================
// Trust Badge Component
// =============================================================================

/**
 * Trust level indicator for data reliability
 */
const TrustBadgeIndicator: React.FC<{
  trust: TrustBadge;
  size?: 'sm' | 'md';
}> = ({ trust, size = 'sm' }) => {
  const sizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
  };

  const iconClass = cn('inline-block', sizeClasses[size]);

  if (trust === TrustBadge.VERIFIED) {
    return (
      <div className="absolute -top-1 -end-1 bg-yellow-400 rounded-full p-0.5">
        <svg
          className={iconClass}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          role="img"
          aria-label="מאומת רשמית"
        >
          {/* Shield with checkmark */}
          <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9L10,17Z" />
        </svg>
      </div>
    );
  }

  return null; // Community reports don't show badge
};

// =============================================================================
// Main PlaceMarker Component
// =============================================================================

/**
 * PlaceMarker - Color-blind safe accessibility marker
 *
 * Features:
 * - Color + Shape + Icon combinations for accessibility
 * - WCAG compliant 48×48px touch targets
 * - Hebrew/RTL support with proper labeling
 * - Trust badges for verified data
 * - Hover and selection states
 * - Distance and confidence indicators
 */
export const PlaceMarker: React.FC<PlaceMarkerProps> = ({
  place,
  isSelected = false,
  isLoading = false,
  showConfidence = false,
  showDistance = false,
  isRTL = false,
  onMarkerClick,
  onMarkerHover,
  accessibility,
  size = 'medium',
  trust,
  className,
  ...props
}) => {
  // Extract accessibility status and trust badge from place data
  const accessibilityStatus = accessibility || place.current_accessibility_status;
  const trustBadge = trust || (place.category?.id ? TrustBadge.COMMUNITY : TrustBadge.COMMUNITY);

  // Handle click events
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onMarkerClick?.(place);
    props.onClick?.(event);
  };

  // Handle hover events
  const handleMouseEnter = () => {
    onMarkerHover?.(place);
  };

  const handleMouseLeave = () => {
    onMarkerHover?.(null);
  };

  // Generate accessibility labels
  const accessibilityLabel = getAccessibilityLabelHe(accessibilityStatus);
  const trustLabel = getTrustBadgeLabelHe(trustBadge);
  const ariaLabel = `${place.name}, ${accessibilityLabel}, ${trustLabel}`;

  return (
    <div className="relative inline-block">
      {/* Main marker button */}
      <button
        type="button"
        className={cn(
          placeMarkerVariants({
            accessibility: accessibilityStatus,
            size,
            trust: trustBadge,
          }),
          // Selection state
          isSelected && [
            'ring-4 ring-blue-500 ring-offset-2',
            'scale-110 z-10',
          ],
          // Loading state
          isLoading && [
            'opacity-50 cursor-wait',
            'animate-pulse',
          ],
          // RTL support
          isRTL && 'rtl:transform rtl:scale-x-[-1]',
          className
        )}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        aria-label={ariaLabel}
        aria-pressed={isSelected}
        disabled={isLoading}
        {...props}
      >
        {/* Optimized accessibility icon */}
        <AccessibilityIcon
          status={accessibilityStatus}
          size={size === 'small' ? 'sm' : size === 'large' ? 'lg' : 'md'}
        />

        {/* Loading indicator */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </button>

      {/* Trust badge overlay */}
      {trustBadge === TrustBadge.VERIFIED && (
        <div className="absolute -top-1 -end-1 bg-yellow-400 rounded-full p-0.5">
          <VerifiedBadgeIcon size="sm" ariaLabel="מאומת רשמית" />
        </div>
      )}

      {/* Confidence score indicator */}
      {showConfidence && place.confidence_score !== undefined && (
        <div
          className={cn(
            'absolute -bottom-1 left-1/2 transform -translate-x-1/2',
            'bg-gray-900 text-white text-xs px-1.5 py-0.5 rounded-full',
            'min-w-[20px] text-center leading-none',
            isRTL && 'rtl:left-auto rtl:right-1/2 rtl:translate-x-1/2'
          )}
          aria-label={`רמת אמינות: ${Math.round(place.confidence_score * 100)}%`}
        >
          {Math.round(place.confidence_score * 100)}%
        </div>
      )}

      {/* Distance indicator */}
      {showDistance && place.distance !== undefined && (
        <div
          className={cn(
            'absolute -top-1 -start-2',
            'bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full',
            'min-w-[30px] text-center leading-none',
            isRTL && 'rtl:-start-auto rtl:-end-2'
          )}
          aria-label={`מרחק: ${place.distance < 1000 ? `${Math.round(place.distance)}מ` : `${(place.distance / 1000).toFixed(1)}ק"מ`}`}
        >
          {place.distance < 1000
            ? `${Math.round(place.distance)}מ`
            : `${(place.distance / 1000).toFixed(1)}ק"מ`}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// Utility Components
// =============================================================================

/**
 * PlaceMarkerCluster - For grouped markers at high zoom levels
 */
export const PlaceMarkerCluster: React.FC<{
  count: number;
  accessibilityBreakdown: Record<AccessibilityStatus, number>;
  onClick?: () => void;
  isRTL?: boolean;
}> = ({ count, accessibilityBreakdown, onClick, isRTL = false }) => {
  const total = Object.values(accessibilityBreakdown).reduce((sum, count) => sum + count, 0);
  const accessiblePercentage = (accessibilityBreakdown[AccessibilityStatus.ACCESSIBLE] / total) * 100;

  // Determine cluster color based on accessibility breakdown
  const getClusterColor = () => {
    if (accessiblePercentage >= 80) return '#008080'; // Trustworthy Teal
    if (accessiblePercentage >= 40) return '#FF7F50'; // Cautionary Orange
    return '#CD5C5C'; // Alerting Red
  };

  return (
    <button
      type="button"
      className={cn(
        'relative inline-flex items-center justify-center',
        'w-12 h-12 rounded-full text-white font-bold text-sm',
        'cursor-pointer transition-all duration-200 ease-out',
        'hover:scale-110 active:scale-95',
        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
        'shadow-lg',
        isRTL && 'rtl:transform rtl:scale-x-[-1]'
      )}
      style={{ backgroundColor: getClusterColor() }}
      onClick={onClick}
      aria-label={`${count} מקומות, ${Math.round(accessiblePercentage)}% נגישים`}
    >
      {count}

      {/* Accessibility breakdown indicator */}
      <div className="absolute -bottom-1 -end-1 w-4 h-4 bg-gray-900 rounded-full flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-white" />
      </div>
    </button>
  );
};

// =============================================================================
// Exports
// =============================================================================

export default PlaceMarker;

// Export utility components
export { LocalAccessibilityIcon as AccessibilityIcon, TrustBadgeIndicator };