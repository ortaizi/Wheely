'use client'

import React from 'react'

export type AccessibilityStatus = 'accessible' | 'partial' | 'not-accessible'

interface AccessibilityBadgeProps {
  status: AccessibilityStatus
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  className?: string
}

/**
 * AccessibilityBadge - Visual indicator for accessibility status
 *
 * Features:
 * - Color-blind safe colors with shapes/icons
 * - Multiple sizes
 * - Optional text labels
 * - WCAG compliant
 */
export const AccessibilityBadge: React.FC<AccessibilityBadgeProps> = ({
  status,
  size = 'md',
  showLabel = true,
  className = ''
}) => {
  const config = {
    accessible: {
      bgColor: 'bg-accessible-100',
      borderColor: 'border-accessible-500',
      textColor: 'text-accessible-800',
      icon: '♿',
      label: 'נגיש',
      ariaLabel: 'נגיש לכיסאות גלגלים',
      shape: 'rounded-full' // Circle for fully accessible
    },
    partial: {
      bgColor: 'bg-partial-100',
      borderColor: 'border-partial-500',
      textColor: 'text-partial-800',
      icon: '⚠️',
      label: 'נגיש חלקית',
      ariaLabel: 'נגיש חלקית לכיסאות גלגלים',
      shape: 'rounded-lg' // Rounded square for partial
    },
    'not-accessible': {
      bgColor: 'bg-red-100',
      borderColor: 'border-red-500',
      textColor: 'text-red-800',
      icon: '✕',
      label: 'לא נגיש',
      ariaLabel: 'לא נגיש לכיסאות גלגלים',
      shape: 'rounded' // Square for not accessible
    }
  }

  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2'
  }

  const iconSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  }

  const currentConfig = config[status]

  return (
    <div
      className={`
        inline-flex items-center gap-1.5 font-medium border-2
        ${currentConfig.bgColor}
        ${currentConfig.borderColor}
        ${currentConfig.textColor}
        ${currentConfig.shape}
        ${sizeClasses[size]}
        ${className}
      `}
      role="status"
      aria-label={currentConfig.ariaLabel}
    >
      <span className={iconSizes[size]} aria-hidden="true">
        {currentConfig.icon}
      </span>
      {showLabel && (
        <span className="hebrew-text">
          {currentConfig.label}
        </span>
      )}
    </div>
  )
}

/**
 * AccessibilityIndicator - Smaller inline indicator
 */
export const AccessibilityIndicator: React.FC<{
  status: AccessibilityStatus
  className?: string
}> = ({ status, className = '' }) => {
  const icons = {
    accessible: '♿',
    partial: '⚠️',
    'not-accessible': '✕'
  }

  const colors = {
    accessible: 'text-accessible-600',
    partial: 'text-partial-600',
    'not-accessible': 'text-red-600'
  }

  return (
    <span
      className={`inline-flex items-center justify-center w-5 h-5 ${colors[status]} ${className}`}
      aria-label={`נגישות: ${status === 'accessible' ? 'נגיש' : status === 'partial' ? 'נגיש חלקית' : 'לא נגיש'}`}
    >
      {icons[status]}
    </span>
  )
}

export default AccessibilityBadge