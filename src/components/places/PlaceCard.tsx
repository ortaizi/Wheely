'use client'

import React from 'react'
import Image from 'next/image'
import { AccessibilityBadge } from './AccessibilityBadge'
import { TrustBadge } from './TrustBadge'

export interface Place {
  id: string
  name: string
  address: string
  image?: string
  category: string
  accessibility: 'accessible' | 'partial' | 'not-accessible'
  trustLevel: 'community' | 'verified' | 'official'
  confidenceScore: number
  distance?: number
  rating?: number
  reviewCount?: number
}

interface PlaceCardProps {
  place: Place
  onClick?: () => void
  className?: string
}

/**
 * PlaceCard - Airbnb-inspired card component for displaying places
 *
 * Features:
 * - 4:3 aspect ratio images
 * - Accessibility badge overlay
 * - Trust indicators
 * - Hover effects
 * - Hebrew/RTL support
 */
export const PlaceCard: React.FC<PlaceCardProps> = ({
  place,
  onClick,
  className = ''
}) => {
  const handleClick = () => {
    onClick?.()
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick?.()
    }
  }

  // Format distance for display
  const formatDistance = (meters?: number) => {
    if (!meters) return null
    if (meters < 1000) {
      return `${Math.round(meters)} מטר`
    }
    return `${(meters / 1000).toFixed(1)} ק״מ`
  }

  return (
    <div
      className={`group cursor-pointer focus:outline-none focus:ring-2 focus:ring-accessible-500 focus:ring-offset-2 rounded-xl ${className}`}
      onClick={handleClick}
      onKeyPress={handleKeyPress}
      tabIndex={0}
      role="button"
      aria-label={`${place.name} - ${place.accessibility === 'accessible' ? 'נגיש' : place.accessibility === 'partial' ? 'נגיש חלקית' : 'לא נגיש'}`}
    >
      {/* Image Container with 4:3 aspect ratio */}
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden mb-3 bg-gray-100">
        {place.image ? (
          <Image
            src={place.image}
            alt={place.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
            <svg className="w-16 h-16 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
          </div>
        )}

        {/* Accessibility Badge Overlay */}
        <div className="absolute top-3 right-3">
          <AccessibilityBadge
            status={place.accessibility}
            size="md"
            showLabel={false}
          />
        </div>

        {/* Distance Badge (if available) */}
        {place.distance && (
          <div className="absolute bottom-3 left-3">
            <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-xs font-medium text-gray-700">
              {formatDistance(place.distance)}
            </div>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="space-y-1">
        {/* Title and Rating Row */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 hebrew-text line-clamp-1 group-hover:text-accessible-600 transition-colors">
            {place.name}
          </h3>
          {place.rating && (
            <div className="flex items-center gap-1 shrink-0">
              <svg className="w-4 h-4 text-gray-900" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-sm font-medium">{place.rating.toFixed(1)}</span>
              {place.reviewCount && (
                <span className="text-xs text-gray-500">({place.reviewCount})</span>
              )}
            </div>
          )}
        </div>

        {/* Address */}
        <p className="text-sm text-gray-600 hebrew-text line-clamp-1">
          {place.address}
        </p>

        {/* Trust Badge and Category */}
        <div className="flex items-center justify-between pt-1">
          <TrustBadge
            level={place.trustLevel}
            score={place.confidenceScore}
          />

          {/* Category label */}
          <span className="text-xs text-gray-500 hebrew-text">
            {getCategoryLabel(place.category)}
          </span>
        </div>
      </div>
    </div>
  )
}

// Helper function to get Hebrew category labels
function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    'cafe': 'בית קפה',
    'restaurant': 'מסעדה',
    'shop': 'חנות',
    'hospital': 'בית חולים',
    'library': 'ספרייה',
    'bank': 'בנק',
    'hotel': 'מלון',
    'pharmacy': 'בית מרקחת',
    'park': 'פארק',
    'museum': 'מוזיאון',
    'cinema': 'קולנוע',
    'gym': 'חדר כושר'
  }
  return labels[category] || category
}

export default PlaceCard