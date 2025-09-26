/**
 * Optimized Accessibility Icons for Map Markers
 *
 * High-performance SVG components for wheelchair accessibility indicators.
 * Designed for color-blind accessibility with unique shapes and optimized for rendering.
 *
 * @fileoverview Accessibility icon components for Rolly MVP
 * @version 1.0.0
 */

import React from 'react';
import type { AccessibilityStatus } from '@/lib/types/place';
import { cn } from '@/lib/utils/cn';

// =============================================================================
// Types & Interfaces
// =============================================================================

interface IconProps {
  /** Icon size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Additional CSS classes */
  className?: string;
  /** Accessibility label in Hebrew */
  ariaLabel?: string;
}

interface AccessibilityIconProps extends IconProps {
  /** Accessibility status to determine which icon to render */
  status: AccessibilityStatus;
}

// =============================================================================
// Size Constants
// =============================================================================

const ICON_SIZES = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8'
} as const;

// =============================================================================
// Optimized SVG Icon Components
// =============================================================================

/**
 * Fully Accessible Icon - Wheelchair symbol in circular shape
 * Represents places that are completely wheelchair accessible
 */
export const AccessibleIcon: React.FC<IconProps> = ({
  size = 'md',
  className,
  ariaLabel = 'נגיש במלואו'
}) => (
  <svg
    className={cn('inline-block fill-current', ICON_SIZES[size], className)}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    role="img"
    aria-label={ariaLabel}
  >
    {/* Optimized wheelchair symbol path */}
    <path d="M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm9 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM6 11.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"/>
    <path d="M12 6c-1.66 0-3 1.34-3 3 0 1.31.84 2.41 2 2.83V20h2v-8.17c1.16-.42 2-1.52 2-2.83 0-1.66-1.34-3-3-3z"/>
    <circle cx="12" cy="20" r="2"/>
  </svg>
);

/**
 * Partially Accessible Icon - Broken/dashed wheelchair symbol in triangular shape
 * Represents places with limited wheelchair accessibility
 */
export const PartiallyAccessibleIcon: React.FC<IconProps> = ({
  size = 'md',
  className,
  ariaLabel = 'נגיש חלקית'
}) => (
  <svg
    className={cn('inline-block fill-current', ICON_SIZES[size], className)}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    role="img"
    aria-label={ariaLabel}
  >
    {/* Person head */}
    <path d="M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
    {/* Right side accessible */}
    <path d="M21 11.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"/>
    {/* Dashed/broken left side - indicating partial accessibility */}
    <path d="M7.5 14a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" opacity="0.6"/>
    {/* Partial body - dashed stroke to indicate limitations */}
    <path
      d="M12 6c-1.66 0-3 1.34-3 3 0 .8.32 1.52.84 2.05"
      stroke="currentColor"
      strokeWidth="2"
      strokeDasharray="3,2"
      fill="none"
    />
    <path
      d="M11 11.83V16h2v-4"
      stroke="currentColor"
      strokeWidth="2"
      strokeDasharray="3,2"
      fill="none"
    />
    {/* Partial wheel */}
    <circle cx="12" cy="20" r="2" opacity="0.7"/>
  </svg>
);

/**
 * Not Accessible Icon - X mark in square shape
 * Represents places that are not wheelchair accessible
 */
export const NotAccessibleIcon: React.FC<IconProps> = ({
  size = 'md',
  className,
  ariaLabel = 'לא נגיש'
}) => (
  <svg
    className={cn('inline-block fill-current', ICON_SIZES[size], className)}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    role="img"
    aria-label={ariaLabel}
  >
    {/* X mark - clear indication of no accessibility */}
    <path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7a1 1 0 1 0-1.41 1.41L10.59 12 5.7 16.89a1 1 0 0 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"/>
  </svg>
);

/**
 * Unknown Status Icon - Question mark for unclear accessibility status
 * Used when accessibility information is not available
 */
export const UnknownAccessibilityIcon: React.FC<IconProps> = ({
  size = 'md',
  className,
  ariaLabel = 'נגישות לא ידועה'
}) => (
  <svg
    className={cn('inline-block fill-current', ICON_SIZES[size], className)}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    role="img"
    aria-label={ariaLabel}
  >
    {/* Question mark icon */}
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>
  </svg>
);

// =============================================================================
// Main Accessibility Icon Component
// =============================================================================

/**
 * AccessibilityIcon - Dynamic icon component based on accessibility status
 * Renders the appropriate icon based on the accessibility status with optimized SVG paths
 */
export const AccessibilityIcon: React.FC<AccessibilityIconProps> = ({
  status,
  size = 'md',
  className,
  ariaLabel
}) => {
  // Determine which icon to render based on status
  switch (status) {
    case 'accessible':
      return (
        <AccessibleIcon
          size={size}
          className={className}
          ariaLabel={ariaLabel || 'נגיש במלואו'}
        />
      );

    case 'partial':
      return (
        <PartiallyAccessibleIcon
          size={size}
          className={className}
          ariaLabel={ariaLabel || 'נגיש חלקית'}
        />
      );

    case 'not_accessible':
      return (
        <NotAccessibleIcon
          size={size}
          className={className}
          ariaLabel={ariaLabel || 'לא נגיש'}
        />
      );

    default:
      return (
        <UnknownAccessibilityIcon
          size={size}
          className={className}
          ariaLabel={ariaLabel || 'נגישות לא ידועה'}
        />
      );
  }
};

// =============================================================================
// Trust Verification Icons
// =============================================================================

/**
 * Verified Badge Icon - Shield with checkmark for official verification
 * Indicates that accessibility information has been officially verified
 */
export const VerifiedBadgeIcon: React.FC<IconProps> = ({
  size = 'sm',
  className,
  ariaLabel = 'מאומת רשמית'
}) => (
  <svg
    className={cn('inline-block fill-current', ICON_SIZES[size], className)}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    role="img"
    aria-label={ariaLabel}
  >
    {/* Shield with checkmark - official verification */}
    <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zM10 17l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/>
  </svg>
);

/**
 * Community Badge Icon - Users icon for community-sourced data
 * Indicates that accessibility information comes from community reports
 */
export const CommunityBadgeIcon: React.FC<IconProps> = ({
  size = 'sm',
  className,
  ariaLabel = 'דיווח קהילתי'
}) => (
  <svg
    className={cn('inline-block fill-current', ICON_SIZES[size], className)}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    role="img"
    aria-label={ariaLabel}
  >
    {/* Multiple users icon - community data */}
    <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zm5 0c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM17.5 13c1.11 0 2-.89 2-2s-.89-2-2-2-2 .89-2 2 .89 2 2 2zm-11 0c1.11 0 2-.89 2-2s-.89-2-2-2-2 .89-2 2 .89 2 2 2zm5.5 0c1.11 0 2-.89 2-2s-.89-2-2-2-2 .89-2 2 .89 2 2 2z"/>
  </svg>
);

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Get the appropriate Hebrew label for accessibility status
 */
export function getAccessibilityLabelHe(status: AccessibilityStatus): string {
  switch (status) {
    case 'accessible': return 'נגיש במלואו';
    case 'partial': return 'נגיש חלקית';
    case 'not_accessible': return 'לא נגיש';
    default: return 'נגישות לא ידועה';
  }
}

/**
 * Get the appropriate color for accessibility status (for use with Tailwind CSS)
 */
export function getAccessibilityColorClass(status: AccessibilityStatus): string {
  switch (status) {
    case 'accessible': return 'text-teal-600'; // Trustworthy Teal
    case 'partial': return 'text-orange-500'; // Cautionary Orange
    case 'not_accessible': return 'text-red-500'; // Alerting Red
    default: return 'text-gray-400'; // Unknown
  }
}

/**
 * Get the background color class for accessibility status
 */
export function getAccessibilityBgClass(status: AccessibilityStatus): string {
  switch (status) {
    case 'accessible': return 'bg-teal-600'; // Trustworthy Teal
    case 'partial': return 'bg-orange-500'; // Cautionary Orange
    case 'not_accessible': return 'bg-red-500'; // Alerting Red
    default: return 'bg-gray-400'; // Unknown
  }
}

// =============================================================================
// Exports
// =============================================================================

export default AccessibilityIcon;

// All icons already exported above as const exports