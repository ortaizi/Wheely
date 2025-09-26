'use client'

import { ReactNode } from 'react'
import { clsx } from 'clsx'

interface SkeletonProps {
  className?: string
  children?: ReactNode
}

export function Skeleton({ className, children }: SkeletonProps) {
  return (
    <div
      className={clsx(
        'animate-pulse bg-gray-200 rounded-md',
        className
      )}
      aria-hidden="true"
    >
      {children}
    </div>
  )
}

// Pre-configured skeleton components
export function SkeletonText({
  lines = 1,
  className
}: {
  lines?: number
  className?: string
}) {
  return (
    <div className={clsx('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={clsx(
            'h-4',
            index === lines - 1 ? 'w-3/4' : 'w-full'
          )}
        />
      ))}
    </div>
  )
}

export function SkeletonButton({
  size = 'md',
  fullWidth = false,
  className
}: {
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  className?: string
}) {
  const sizeClasses = {
    sm: 'h-8 w-20',
    md: 'h-10 w-24',
    lg: 'h-12 w-32'
  }

  return (
    <Skeleton
      className={clsx(
        'rounded-lg',
        fullWidth ? 'w-full' : sizeClasses[size],
        sizeClasses[size].split(' ')[0], // Get height
        className
      )}
    />
  )
}

export function SkeletonCard({
  hasImage = false,
  className
}: {
  hasImage?: boolean
  className?: string
}) {
  return (
    <div className={clsx('p-6 border border-gray-200 rounded-lg space-y-4', className)}>
      {hasImage && (
        <Skeleton className="h-48 w-full rounded-lg" />
      )}
      <div className="space-y-2">
        <Skeleton className="h-6 w-3/4" />
        <SkeletonText lines={2} />
      </div>
      <div className="flex gap-2">
        <SkeletonButton size="sm" />
        <SkeletonButton size="sm" />
      </div>
    </div>
  )
}

export function SkeletonList({
  items = 3,
  className
}: {
  items?: number
  className?: string
}) {
  return (
    <div className={clsx('space-y-4', className)}>
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="flex items-center space-x-4 rtl:space-x-reverse">
          <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonTable({
  rows = 5,
  columns = 4,
  className
}: {
  rows?: number
  columns?: number
  className?: string
}) {
  return (
    <div className={clsx('w-full', className)}>
      {/* Header */}
      <div className="grid gap-4 p-4 border-b border-gray-200" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={index} className="h-4 w-20" />
        ))}
      </div>

      {/* Rows */}
      <div className="divide-y divide-gray-200">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="grid gap-4 p-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton key={colIndex} className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

// Map-specific skeleton components
export function SkeletonMap({ className }: { className?: string }) {
  return (
    <div className={clsx('relative bg-gray-100 rounded-lg overflow-hidden', className)}>
      <Skeleton className="w-full h-full" />

      {/* Floating skeleton markers */}
      <div className="absolute top-4 left-4">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
      <div className="absolute top-12 right-8">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
      <div className="absolute bottom-16 left-1/3">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>

      {/* Map controls skeleton */}
      <div className="absolute top-4 right-4 space-y-2">
        <Skeleton className="h-10 w-10 rounded-md" />
        <Skeleton className="h-10 w-10 rounded-md" />
      </div>
    </div>
  )
}

export function SkeletonCategoryGrid({
  items = 6,
  className
}: {
  items?: number
  className?: string
}) {
  return (
    <div className={clsx('grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4', className)}>
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="p-4 border border-gray-200 rounded-lg text-center space-y-3">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-20 mx-auto" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonPlaceDetails({ className }: { className?: string }) {
  return (
    <div className={clsx('space-y-6', className)}>
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>

        {/* Address and contact */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>

      {/* Image gallery */}
      <div className="grid grid-cols-3 gap-2">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>

      {/* Description */}
      <SkeletonText lines={3} />

      {/* Actions */}
      <div className="flex gap-2">
        <SkeletonButton fullWidth />
        <SkeletonButton />
      </div>
    </div>
  )
}

// Loading wrapper component
interface LoadingWrapperProps {
  isLoading: boolean
  skeleton: ReactNode
  children: ReactNode
  className?: string
}

export function LoadingWrapper({
  isLoading,
  skeleton,
  children,
  className
}: LoadingWrapperProps) {
  return (
    <div className={className}>
      {isLoading ? skeleton : children}
    </div>
  )
}

// Shimmer effect skeleton
export function ShimmerSkeleton({
  className,
  children
}: SkeletonProps) {
  return (
    <div
      className={clsx(
        'relative overflow-hidden bg-gray-200 rounded-md',
        'before:absolute before:inset-0',
        'before:-translate-x-full before:animate-[shimmer_2s_infinite]',
        'before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent',
        className
      )}
      aria-hidden="true"
    >
      {children}
    </div>
  )
}

// Add shimmer animation to globals.css if not already present
// @keyframes shimmer {
//   100% {
//     transform: translateX(100%);
//   }
// }