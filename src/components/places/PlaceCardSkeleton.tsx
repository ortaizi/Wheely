'use client'

import React from 'react'

interface PlaceCardSkeletonProps {
  className?: string
}

/**
 * PlaceCardSkeleton - Loading skeleton for PlaceCard
 *
 * Features:
 * - Matches PlaceCard layout exactly
 * - Smooth pulse animation
 * - 4:3 aspect ratio placeholder
 */
export const PlaceCardSkeleton: React.FC<PlaceCardSkeletonProps> = ({
  className = ''
}) => {
  return (
    <div className={`animate-pulse ${className}`}>
      {/* Image placeholder with 4:3 aspect ratio */}
      <div className="aspect-[4/3] bg-gray-200 rounded-xl mb-3"></div>

      {/* Content skeleton */}
      <div className="space-y-2">
        {/* Title */}
        <div className="h-5 bg-gray-200 rounded w-3/4"></div>

        {/* Address */}
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>

        {/* Badge area */}
        <div className="flex items-center justify-between pt-1">
          <div className="h-6 bg-gray-200 rounded-full w-24"></div>
          <div className="h-3 bg-gray-200 rounded w-16"></div>
        </div>
      </div>
    </div>
  )
}

/**
 * PlaceListSkeleton - Loading skeleton for a list of places
 */
export const PlaceListSkeleton: React.FC<{
  count?: number
  className?: string
}> = ({ count = 6, className = '' }) => {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
      {[...Array(count)].map((_, index) => (
        <PlaceCardSkeleton key={index} />
      ))}
    </div>
  )
}

/**
 * PlaceDetailSkeleton - Loading skeleton for place detail view
 */
export const PlaceDetailSkeleton: React.FC<{
  className?: string
}> = ({ className = '' }) => {
  return (
    <div className={`animate-pulse space-y-4 ${className}`}>
      {/* Header section */}
      <div className="space-y-3">
        <div className="h-8 bg-gray-200 rounded w-2/3"></div>
        <div className="h-5 bg-gray-200 rounded w-1/2"></div>
      </div>

      {/* Image gallery placeholder */}
      <div className="aspect-[16/9] bg-gray-200 rounded-xl"></div>

      {/* Info sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-full"></div>
          <div className="h-4 bg-gray-200 rounded w-5/6"></div>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-full"></div>
          <div className="h-4 bg-gray-200 rounded w-4/5"></div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <div className="h-10 bg-gray-200 rounded-lg flex-1"></div>
        <div className="h-10 bg-gray-200 rounded-lg flex-1"></div>
      </div>
    </div>
  )
}

export default PlaceCardSkeleton