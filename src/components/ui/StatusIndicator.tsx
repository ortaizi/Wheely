'use client'

import { ReactNode } from 'react'
import { clsx } from 'clsx'

export type StatusType = 'available' | 'limited' | 'unavailable'

interface StatusIndicatorProps {
  status: StatusType
  size?: 'sm' | 'md' | 'lg'
  variant?: 'pill' | 'badge' | 'pin'
  showIcon?: boolean
  showText?: boolean
  className?: string
  children?: ReactNode
}

const statusConfig = {
  available: {
    color: 'var(--success-color)', // #2ECC71
    bgColor: 'bg-green-500',
    textColor: 'text-white',
    lightBg: 'bg-green-50',
    lightText: 'text-green-700',
    icon: (
      <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
      </svg>
    ),
    label: 'זמין',
    description: 'המקום זמין ופתוח'
  },
  limited: {
    color: 'var(--warning-color)', // #F39C12
    bgColor: 'bg-amber-500',
    textColor: 'text-white',
    lightBg: 'bg-amber-50',
    lightText: 'text-amber-700',
    icon: (
      <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
    ),
    label: 'מוגבל',
    description: 'המקום זמין עם הגבלות'
  },
  unavailable: {
    color: 'var(--error-color)', // #E74C3C
    bgColor: 'bg-red-500',
    textColor: 'text-white',
    lightBg: 'bg-red-50',
    lightText: 'text-red-700',
    icon: (
      <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
      </svg>
    ),
    label: 'לא זמין',
    description: 'המקום סגור או לא זמין'
  }
}

const sizeConfig = {
  sm: {
    pill: 'px-2 py-1 text-xs',
    badge: 'px-2 py-1 text-xs',
    pin: 'w-6 h-6',
    icon: 'w-3 h-3',
    text: 'text-xs'
  },
  md: {
    pill: 'px-3 py-1.5 text-sm',
    badge: 'px-3 py-1.5 text-sm',
    pin: 'w-8 h-8',
    icon: 'w-4 h-4',
    text: 'text-sm'
  },
  lg: {
    pill: 'px-4 py-2 text-base',
    badge: 'px-4 py-2 text-base',
    pin: 'w-10 h-10',
    icon: 'w-5 h-5',
    text: 'text-base'
  }
}

export function StatusIndicator({
  status,
  size = 'md',
  variant = 'pill',
  showIcon = true,
  showText = true,
  className,
  children
}: StatusIndicatorProps) {
  const config = statusConfig[status]
  const sizeClasses = sizeConfig[size]

  // Pin variant for map markers
  if (variant === 'pin') {
    return (
      <div
        className={clsx(
          'rounded-full flex items-center justify-center shadow-lg',
          'transition-all duration-200 ease-in-out',
          config.bgColor,
          config.textColor,
          sizeClasses.pin,
          className
        )}
        style={{ backgroundColor: config.color }}
        role="status"
        aria-label={`${config.label} - ${config.description}`}
      >
        {showIcon && (
          <span className={clsx('flex-shrink-0', sizeClasses.icon)}>
            {config.icon}
          </span>
        )}
        {children}
      </div>
    )
  }

  // Badge variant (light background)
  if (variant === 'badge') {
    return (
      <div
        className={clsx(
          'inline-flex items-center gap-1.5 rounded-full font-medium',
          'transition-all duration-200 ease-in-out',
          config.lightBg,
          config.lightText,
          sizeClasses.badge,
          className
        )}
        role="status"
        aria-label={`${config.label} - ${config.description}`}
      >
        {showIcon && (
          <span className={clsx('flex-shrink-0', sizeClasses.icon)}>
            {config.icon}
          </span>
        )}
        {showText && (
          <span className="hebrew-text whitespace-nowrap">
            {config.label}
          </span>
        )}
        {children}
      </div>
    )
  }

  // Default pill variant
  return (
    <div
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full font-medium shadow-sm',
        'transition-all duration-200 ease-in-out',
        config.bgColor,
        config.textColor,
        sizeClasses.pill,
        className
      )}
      style={{ backgroundColor: config.color }}
      role="status"
      aria-label={`${config.label} - ${config.description}`}
    >
      {showIcon && (
        <span className={clsx('flex-shrink-0', sizeClasses.icon)}>
          {config.icon}
        </span>
      )}
      {showText && (
        <span className="hebrew-text whitespace-nowrap">
          {config.label}
        </span>
      )}
      {children}
    </div>
  )
}

// Pre-configured status indicator components
export function AvailableIndicator(props: Omit<StatusIndicatorProps, 'status'>) {
  return <StatusIndicator {...props} status="available" />
}

export function LimitedIndicator(props: Omit<StatusIndicatorProps, 'status'>) {
  return <StatusIndicator {...props} status="limited" />
}

export function UnavailableIndicator(props: Omit<StatusIndicatorProps, 'status'>) {
  return <StatusIndicator {...props} status="unavailable" />
}

// Status grid for displaying multiple statuses
interface StatusGridProps {
  statuses: Array<{
    type: StatusType
    count: number
    label?: string
  }>
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function StatusGrid({ statuses, size = 'md', className }: StatusGridProps) {
  return (
    <div className={clsx('grid grid-cols-1 sm:grid-cols-3 gap-3', className)}>
      {statuses.map((statusItem) => (
        <div
          key={statusItem.type}
          className="flex items-center justify-between p-3 rounded-lg bg-white border border-gray-200 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <StatusIndicator
              status={statusItem.type}
              size={size}
              variant="pin"
              showText={false}
            />
            <span className="hebrew-text font-medium text-gray-900">
              {statusItem.label || statusConfig[statusItem.type].label}
            </span>
          </div>
          <span className="text-lg font-bold text-gray-600">
            {statusItem.count}
          </span>
        </div>
      ))}
    </div>
  )
}

// Interactive status selector
interface StatusSelectorProps {
  selectedStatus?: StatusType
  onStatusChange: (status: StatusType) => void
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function StatusSelector({
  selectedStatus,
  onStatusChange,
  size = 'md',
  className
}: StatusSelectorProps) {
  const statuses: StatusType[] = ['available', 'limited', 'unavailable']

  return (
    <div className={clsx('flex gap-2', className)}>
      {statuses.map((status) => {
        const isSelected = selectedStatus === status
        const config = statusConfig[status]

        return (
          <button
            key={status}
            onClick={() => onStatusChange(status)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-all duration-200',
              'focus-ring hebrew-text font-medium',
              isSelected
                ? `border-current ${config.bgColor} ${config.textColor}`
                : `border-gray-300 bg-white text-gray-700 hover:border-gray-400`
            )}
            style={isSelected ? { backgroundColor: config.color, borderColor: config.color } : {}}
            aria-pressed={isSelected}
            aria-label={`בחר ${config.label}`}
          >
            <span className={clsx('flex-shrink-0', sizeConfig[size].icon)}>
              {config.icon}
            </span>
            <span className="whitespace-nowrap">
              {config.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}