'use client'

import { ReactNode } from 'react'
import { clsx } from 'clsx'

export type AccessibilityStatus = 'accessible' | 'partial' | 'not-accessible'

interface AccessibilityPinProps {
  status: AccessibilityStatus
  size?: 'sm' | 'md' | 'lg'
  onClick?: () => void
  isSelected?: boolean
  children?: ReactNode
  className?: string
}

const statusConfig = {
  accessible: {
    bgColor: 'bg-accessible-500',
    borderColor: 'border-accessible-600',
    shape: 'rounded-full', // Circle for fully accessible
    icon: '♿', // Wheelchair icon
    ariaLabel: 'נגיש מלא'
  },
  partial: {
    bgColor: 'bg-partial-500',
    borderColor: 'border-partial-600',
    shape: 'clip-triangle', // Triangle for partially accessible
    icon: '⚠️', // Warning icon for partial
    ariaLabel: 'נגיש חלקית'
  },
  'not-accessible': {
    bgColor: 'bg-not-accessible-500',
    borderColor: 'border-not-accessible-600',
    shape: 'rounded-none', // Square for not accessible
    icon: '✕', // X icon for not accessible
    ariaLabel: 'לא נגיש'
  }
}

const sizeConfig = {
  sm: 'w-6 h-6 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base'
}

export function AccessibilityPin({
  status,
  size = 'md',
  onClick,
  isSelected = false,
  children,
  className
}: AccessibilityPinProps) {
  const config = statusConfig[status]
  const sizeClasses = sizeConfig[size]

  return (
    <button
      onClick={onClick}
      className={clsx(
        // Base pin styles
        'relative inline-flex items-center justify-center',
        'transition-all duration-200 ease-in-out',
        'cursor-pointer focus-ring touch-target',

        // Size and shape
        sizeClasses,
        config.shape,

        // Colors
        config.bgColor,
        config.borderColor,
        'border-2',

        // Text and icon
        'text-white font-medium',

        // Shadow and depth
        'shadow-lg hover:shadow-xl',
        'transform hover:scale-110',

        // Selected state
        isSelected && [
          'ring-4 ring-white ring-opacity-80',
          'scale-110'
        ],

        // Accessibility
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',

        className
      )}
      aria-label={config.ariaLabel}
      role="button"
      type="button"
    >
      {/* Status icon */}
      <span className="sr-only">{config.ariaLabel}</span>
      <span aria-hidden="true" className="text-current">
        {config.icon}
      </span>

      {children}

      {/* Pulse animation for new reports */}
      {isSelected && (
        <span className="absolute inset-0 rounded-full animate-ping bg-current opacity-20" />
      )}
    </button>
  )
}

// Pre-configured pin components for common use cases
export function FullyAccessiblePin(props: Omit<AccessibilityPinProps, 'status'>) {
  return <AccessibilityPin {...props} status="accessible" />
}

export function PartiallyAccessiblePin(props: Omit<AccessibilityPinProps, 'status'>) {
  return <AccessibilityPin {...props} status="partial" />
}

export function NotAccessiblePin(props: Omit<AccessibilityPinProps, 'status'>) {
  return <AccessibilityPin {...props} status="not-accessible" />
}

// Utility component for displaying multiple pins as a legend
interface AccessibilityLegendProps {
  className?: string
}

export function AccessibilityLegend({ className }: AccessibilityLegendProps) {
  return (
    <div className={clsx('flex gap-4 items-center', className)}>
      <div className="flex items-center gap-2">
        <FullyAccessiblePin size="sm" />
        <span className="text-sm hebrew-text">נגיש מלא</span>
      </div>
      <div className="flex items-center gap-2">
        <PartiallyAccessiblePin size="sm" />
        <span className="text-sm hebrew-text">נגיש חלקית</span>
      </div>
      <div className="flex items-center gap-2">
        <NotAccessiblePin size="sm" />
        <span className="text-sm hebrew-text">לא נגיש</span>
      </div>
    </div>
  )
}