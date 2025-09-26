'use client'

import React from 'react'

export type TrustLevel = 'community' | 'verified' | 'official'

interface TrustBadgeProps {
  level: TrustLevel
  score?: number
  size?: 'sm' | 'md' | 'lg'
  showScore?: boolean
  className?: string
}

/**
 * TrustBadge - Visual indicator for data trust level
 *
 * Features:
 * - Three trust levels: community, verified, official
 * - Optional confidence score display
 * - Visual hierarchy through colors
 * - Hebrew/RTL support
 */
export const TrustBadge: React.FC<TrustBadgeProps> = ({
  level,
  score,
  size = 'sm',
  showScore = false,
  className = ''
}) => {
  const badges = {
    community: {
      bgColor: 'bg-gray-100',
      borderColor: 'border-gray-300',
      textColor: 'text-gray-700',
      icon: (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
        </svg>
      ),
      label: 'דיווח קהילתי',
      description: 'מבוסס על דיווחי משתמשים'
    },
    verified: {
      bgColor: 'bg-blue-100',
      borderColor: 'border-blue-500',
      textColor: 'text-blue-800',
      icon: (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      ),
      label: 'מאומת',
      description: 'אומת על ידי הצוות'
    },
    official: {
      bgColor: 'bg-gradient-to-r from-yellow-100 to-amber-100',
      borderColor: 'border-amber-500',
      textColor: 'text-amber-800',
      icon: (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      ),
      label: 'ביקורת רשמית',
      description: 'נבדק על ידי גורם רשמי'
    }
  }

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5'
  }

  const badge = badges[level]

  return (
    <div
      className={`
        inline-flex items-center gap-1.5 rounded-full border font-medium
        ${badge.bgColor}
        ${badge.borderColor}
        ${badge.textColor}
        ${sizeClasses[size]}
        ${className}
      `}
      title={badge.description}
    >
      {badge.icon}
      <span className="hebrew-text">
        {badge.label}
      </span>
      {showScore && score !== undefined && (
        <span className="opacity-75">
          ({score}%)
        </span>
      )}
    </div>
  )
}

/**
 * TrustIndicator - Compact trust indicator for inline use
 */
export const TrustIndicator: React.FC<{
  level: TrustLevel
  className?: string
}> = ({ level, className = '' }) => {
  const colors = {
    community: 'text-gray-500',
    verified: 'text-blue-600',
    official: 'text-amber-600'
  }

  const icons = {
    community: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
      </svg>
    ),
    verified: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
      </svg>
    ),
    official: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
      </svg>
    )
  }

  return (
    <span className={`inline-flex ${colors[level]} ${className}`}>
      {icons[level]}
    </span>
  )
}

/**
 * TrustScore - Visual representation of trust score
 */
export const TrustScore: React.FC<{
  score: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
}> = ({ score, size = 'md', className = '' }) => {
  const getColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100'
    if (score >= 60) return 'text-blue-600 bg-blue-100'
    if (score >= 40) return 'text-yellow-600 bg-yellow-100'
    return 'text-gray-600 bg-gray-100'
  }

  const sizeClasses = {
    sm: 'text-xs w-8 h-8',
    md: 'text-sm w-10 h-10',
    lg: 'text-base w-12 h-12'
  }

  return (
    <div
      className={`
        rounded-full flex items-center justify-center font-bold
        ${getColor(score)}
        ${sizeClasses[size]}
        ${className}
      `}
      title={`ציון אמינות: ${score}%`}
    >
      {score}
    </div>
  )
}

export default TrustBadge