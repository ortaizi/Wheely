'use client'

import React from 'react'
import { PlaceCard, type Place } from './PlaceCard'
import { PlaceListSkeleton } from './PlaceCardSkeleton'

interface PlaceGridProps {
  places: Place[]
  loading?: boolean
  onPlaceClick?: (place: Place) => void
  emptyMessage?: string
  className?: string
  columns?: {
    mobile?: number
    tablet?: number
    desktop?: number
  }
}

/**
 * PlaceGrid - Grid layout for displaying place cards
 *
 * Features:
 * - Responsive grid layout
 * - Loading states
 * - Empty state handling
 * - Configurable columns
 */
export const PlaceGrid: React.FC<PlaceGridProps> = ({
  places,
  loading = false,
  onPlaceClick,
  emptyMessage = 'לא נמצאו מקומות',
  className = '',
  columns = {
    mobile: 1,
    tablet: 2,
    desktop: 3
  }
}) => {
  // Generate grid classes based on column configuration
  const gridClasses = `
    grid
    grid-cols-${columns.mobile || 1}
    md:grid-cols-${columns.tablet || 2}
    lg:grid-cols-${columns.desktop || 3}
    gap-6
  `

  // Show loading skeleton
  if (loading) {
    return (
      <PlaceListSkeleton
        count={6}
        className={className}
      />
    )
  }

  // Show empty state
  if (!places || places.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
          </svg>
        </div>
        <p className="text-gray-600 hebrew-text text-lg">
          {emptyMessage}
        </p>
      </div>
    )
  }

  // Render place cards
  return (
    <div className={`${gridClasses} ${className}`}>
      {places.map((place) => (
        <PlaceCard
          key={place.id}
          place={place}
          onClick={() => onPlaceClick?.(place)}
        />
      ))}
    </div>
  )
}

/**
 * PlaceList - List layout for displaying place cards
 */
export const PlaceList: React.FC<PlaceGridProps> = ({
  places,
  loading = false,
  onPlaceClick,
  emptyMessage = 'לא נמצאו מקומות',
  className = ''
}) => {
  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        {[...Array(3)].map((_, index) => (
          <PlaceListItemSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (!places || places.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <p className="text-gray-600 hebrew-text">
          {emptyMessage}
        </p>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {places.map((place) => (
        <PlaceListItem
          key={place.id}
          place={place}
          onClick={() => onPlaceClick?.(place)}
        />
      ))}
    </div>
  )
}

/**
 * PlaceListItem - Horizontal list item layout
 */
const PlaceListItem: React.FC<{
  place: Place
  onClick?: () => void
}> = ({ place, onClick }) => {
  return (
    <div
      className="flex gap-4 p-4 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer"
      onClick={onClick}
      role="button"
      tabIndex={0}
    >
      {/* Image thumbnail */}
      <div className="w-24 h-24 rounded-lg bg-gray-100 shrink-0 overflow-hidden">
        {place.image ? (
          <img
            src={place.image}
            alt={place.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-semibold text-gray-900 hebrew-text truncate">
            {place.name}
          </h3>
          <AccessibilityIndicator status={place.accessibility} />
        </div>
        <p className="text-sm text-gray-600 hebrew-text mb-2 truncate">
          {place.address}
        </p>
        <div className="flex items-center gap-3">
          <TrustIndicator level={place.trustLevel} />
          {place.distance && (
            <span className="text-xs text-gray-500">
              {formatDistance(place.distance)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * PlaceListItemSkeleton - Skeleton for list item
 */
const PlaceListItemSkeleton: React.FC = () => {
  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg shadow-sm border border-gray-200 animate-pulse">
      <div className="w-24 h-24 rounded-lg bg-gray-200 shrink-0"></div>
      <div className="flex-1 space-y-2">
        <div className="h-5 bg-gray-200 rounded w-2/3"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
      </div>
    </div>
  )
}

// Import components used
import { AccessibilityIndicator } from './AccessibilityBadge'
import { TrustIndicator } from './TrustBadge'

// Helper functions
function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} מטר`
  }
  return `${(meters / 1000).toFixed(1)} ק״מ`
}

export default PlaceGrid