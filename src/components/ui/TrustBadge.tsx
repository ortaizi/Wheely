'use client'

import { ReactNode } from 'react'
import { clsx } from 'clsx'

export type TrustLevel = 'community' | 'verified'

interface TrustBadgeProps {
  level: TrustLevel
  score?: number
  size?: 'sm' | 'md' | 'lg'
  showScore?: boolean
  className?: string
  children?: ReactNode
}

const trustConfig = {
  community: {
    bgColor: 'bg-gray-100',
    textColor: 'text-gray-700',
    borderColor: 'border-gray-200',
    hoverBg: 'hover:bg-gray-200',
    icon: (
      <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z"/>
      </svg>
    ),
    label: 'קהילתי',
    description: 'דיווח מהקהילה',
    contrast: 'subtle',
    elevation: 'shadow-sm hover:shadow-md'
  },
  verified: {
    bgColor: 'bg-emerald-500',
    textColor: 'text-white',
    borderColor: 'border-emerald-600',
    hoverBg: 'hover:bg-emerald-600',
    icon: (
      <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
        <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
      </svg>
    ),
    label: 'מאומת',
    description: 'אומת רשמית',
    contrast: 'high',
    elevation: 'shadow-md hover:shadow-lg'
  }
}

const sizeConfig = {
  sm: 'px-2 py-1 text-xs',
  md: 'px-3 py-1.5 text-sm',
  lg: 'px-4 py-2 text-base'
}

export function TrustBadge({
  level,
  score,
  size = 'md',
  showScore = false,
  className,
  children
}: TrustBadgeProps) {
  const config = trustConfig[level]
  const sizeClasses = sizeConfig[size]

  return (
    <div
      className={clsx(
        // Base badge styles
        'inline-flex items-center gap-2 rounded-full font-medium border',
        'transition-all duration-200 ease-in-out transform-gpu',
        'cursor-default hover:scale-105',

        // Size
        sizeClasses,

        // Colors and style based on trust level
        config.bgColor,
        config.textColor,
        config.borderColor,
        config.hoverBg,
        config.elevation,

        className
      )}
      role="status"
      aria-label={`${config.description}${showScore && score ? ` - דירוג ${score}` : ''}`}
    >
      {/* Trust level icon */}
      <span aria-hidden="true" className="flex-shrink-0 w-4 h-4">
        {config.icon}
      </span>

      {/* Trust level text */}
      <span className="hebrew-text whitespace-nowrap">
        {config.label}
      </span>

      {/* Optional score display */}
      {showScore && score !== undefined && (
        <span className="font-bold text-xs px-1.5 py-0.5 bg-black/10 rounded-full">
          {score}
        </span>
      )}

      {children}
    </div>
  )
}

// Pre-configured badge components
export function CommunityBadge(props: Omit<TrustBadgeProps, 'level'>) {
  return <TrustBadge {...props} level="community" />
}

export function VerifiedBadge(props: Omit<TrustBadgeProps, 'level'>) {
  return <TrustBadge {...props} level="verified" />
}

// Progressive disclosure component for trust score details
interface TrustScoreDetailsProps {
  level: TrustLevel
  score: number
  reportCount: number
  userTrustScore?: number
  lastVerified?: Date
  className?: string
}

export function TrustScoreDetails({
  level,
  score,
  reportCount,
  userTrustScore,
  lastVerified,
  className
}: TrustScoreDetailsProps) {
  return (
    <div className={clsx('p-3 bg-gray-50 rounded-lg space-y-2', className)}>
      <div className="flex items-center justify-between">
        <TrustBadge level={level} score={score} showScore size="sm" />
      </div>

      <div className="space-y-1 text-sm text-gray-600 hebrew-text">
        <div className="flex justify-between">
          <span>מספר דיווחים:</span>
          <span className="font-medium">{reportCount}</span>
        </div>

        {userTrustScore !== undefined && (
          <div className="flex justify-between">
            <span>דירוג אמינות משתמש:</span>
            <span className="font-medium">{userTrustScore}/10</span>
          </div>
        )}

        {lastVerified && (
          <div className="flex justify-between">
            <span>אומת לאחרונה:</span>
            <span className="font-medium">
              {lastVerified.toLocaleDateString('he-IL')}
            </span>
          </div>
        )}
      </div>

      {level === 'verified' && (
        <div className="mt-2 p-2 bg-verified-50 rounded text-xs text-verified-700 hebrew-text">
          מידע זה אומת על ידי ארגון מוסמך או נציג רשמי
        </div>
      )}
    </div>
  )
}

// Trust badge with hover/click to reveal details
interface InteractiveTrustBadgeProps extends TrustBadgeProps {
  details?: {
    reportCount: number
    userTrustScore?: number
    lastVerified?: Date
  }
  onDetailsClick?: () => void
}

export function InteractiveTrustBadge({
  details,
  onDetailsClick,
  ...badgeProps
}: InteractiveTrustBadgeProps) {
  const hasDetails = details || onDetailsClick

  if (!hasDetails) {
    return <TrustBadge {...badgeProps} />
  }

  return (
    <div className="relative group">
      <button
        onClick={onDetailsClick}
        className="focus-ring rounded-md"
        aria-label="לחץ לפרטים נוספים על האמינות"
      >
        <TrustBadge {...badgeProps} />
      </button>

      {details && (
        <div className="absolute z-10 invisible group-hover:visible group-focus-within:visible transition-all duration-200 bottom-full mb-2 right-0 w-64">
          <TrustScoreDetails
            level={badgeProps.level}
            score={badgeProps.score || 0}
            reportCount={details.reportCount}
            userTrustScore={details.userTrustScore}
            lastVerified={details.lastVerified}
          />
        </div>
      )}
    </div>
  )
}