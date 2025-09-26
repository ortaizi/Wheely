/**
 * Card UI Component - NEW STYLE GUIDE
 * Reusable card component following Airbnb-inspired design patterns
 * Features: 12px border radius, proper spacing, accessibility-first design
 */

import React from 'react'
import { cn } from '@/lib/utils/cn'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  variant?: 'default' | 'elevated' | 'outlined' | 'accessible' | 'partial' | 'not-accessible'
  interactive?: boolean
  imageFirst?: boolean
}

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  children: React.ReactNode
  level?: 1 | 2 | 3
}

interface CardImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string
  alt: string
  aspectRatio?: '4:3' | '16:9' | '1:1'
}

interface CardBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  variant?: 'community' | 'verified' | 'official'
}

export function Card({
  children,
  className,
  variant = 'default',
  interactive = false,
  imageFirst = false,
  ...props
}: CardProps) {
  const baseClasses = cn(
    // Core styling - following style guide
    'rounded-xl bg-neutral-surface shadow-sm border transition-all duration-200',

    // Variants
    {
      // Default card
      'border-neutral-borders hover:shadow-md': variant === 'default',

      // Elevated card (similar to Airbnb's property cards)
      'border-neutral-borders shadow-md hover:shadow-lg transform': variant === 'elevated',

      // Outlined card
      'border-2 border-neutral-borders shadow-none': variant === 'outlined',

      // Accessibility status variants
      'border-l-4 border-l-accessible-500': variant === 'accessible',
      'border-l-4 border-l-partial-500': variant === 'partial',
      'border-l-4 border-l-not-accessible-500': variant === 'not-accessible',
    },

    // Interactive states
    {
      'cursor-pointer hover:scale-[1.02] focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2': interactive,
    },

    // Image-first layout
    {
      'overflow-hidden': imageFirst,
    },

    className
  )

  return (
    <div
      className={baseClasses}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardImage({
  src,
  alt,
  className,
  aspectRatio = '4:3',
  ...props
}: CardImageProps) {
  const aspectClasses = {
    '4:3': 'aspect-[4/3]',
    '16:9': 'aspect-[16/9]',
    '1:1': 'aspect-square'
  }

  return (
    <div className={cn('overflow-hidden', aspectClasses[aspectRatio])}>
      <img
        src={src}
        alt={alt}
        className={cn(
          'w-full h-full object-cover transition-transform duration-200',
          'hover:scale-105',
          className
        )}
        {...props}
      />
    </div>
  )
}

export function CardHeader({ children, className, ...props }: CardHeaderProps) {
  return (
    <div
      className={cn(
        // 8px base spacing from style guide
        'p-6 pb-4',
        'hebrew-text',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardTitle({
  children,
  className,
  level = 3,
  ...props
}: CardTitleProps) {
  const Component = `h${level}` as keyof JSX.IntrinsicElements

  const levelClasses = {
    1: 'text-h1 font-bold text-neutral-text-primary',
    2: 'text-h2 font-bold text-neutral-text-primary',
    3: 'text-h3 font-medium text-neutral-text-primary'
  }

  return (
    <Component
      className={cn(
        levelClasses[level],
        'hebrew-text leading-tight mb-2',
        className
      )}
      {...props}
    >
      {children}
    </Component>
  )
}

export function CardContent({ children, className, ...props }: CardContentProps) {
  return (
    <div
      className={cn(
        'px-6 pb-6',
        'text-neutral-text-primary hebrew-text',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardBadge({
  children,
  className,
  variant = 'community',
  ...props
}: CardBadgeProps) {
  const variantClasses = {
    community: 'bg-community-500 text-white',
    verified: 'bg-verified-500 text-white',
    official: 'bg-secondary-500 text-neutral-text-primary'
  }

  return (
    <span
      className={cn(
        // Base badge styling
        'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium',
        'hebrew-text transition-colors duration-150',

        // Variant styling
        variantClasses[variant],

        className
      )}
      {...props}
    >
      {variant === 'community' && (
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z"/>
        </svg>
      )}

      {variant === 'verified' && (
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
        </svg>
      )}

      {variant === 'official' && (
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
        </svg>
      )}

      {children}
    </span>
  )
}

// Accessibility status indicators following triple encoding (color + shape + icon)
interface AccessibilityIndicatorProps {
  status: 'accessible' | 'partial' | 'not-accessible'
  showLabel?: boolean
}

export function AccessibilityIndicator({
  status,
  showLabel = false
}: AccessibilityIndicatorProps) {
  const statusConfig = {
    accessible: {
      color: 'bg-accessible-500',
      shape: 'rounded-full', // Circle for fully accessible
      icon: (
        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
          <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
        </svg>
      ),
      label: 'נגיש במלואו',
      ariaLabel: 'נגיש במלואו'
    },
    partial: {
      color: 'bg-partial-500',
      shape: 'clip-triangle', // Triangle for partially accessible
      icon: (
        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
        </svg>
      ),
      label: 'נגיש חלקית',
      ariaLabel: 'נגיש חלקית'
    },
    'not-accessible': {
      color: 'bg-not-accessible-500',
      shape: 'rounded-none', // Square for not accessible
      icon: (
        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/>
        </svg>
      ),
      label: 'לא נגיש',
      ariaLabel: 'לא נגיש'
    }
  }

  const config = statusConfig[status]

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'flex items-center justify-center w-5 h-5',
          config.color,
          config.shape,
          'shadow-sm'
        )}
        aria-label={config.ariaLabel}
        title={config.ariaLabel}
      >
        {config.icon}
      </div>

      {showLabel && (
        <span className="text-sm text-neutral-text-secondary hebrew-text">
          {config.label}
        </span>
      )}
    </div>
  )
}