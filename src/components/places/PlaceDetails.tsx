'use client'

/**
 * Place Details Component
 *
 * Features:
 * - Progressive disclosure interface
 * - Trust system visualization
 * - Hebrew/RTL layout
 * - Accessibility-first design
 * - Photo galleries and reports
 */

import React, { useState } from 'react'
import { clsx } from 'clsx'
import { AccessibilityPin, AccessibilityStatus } from '../map/AccessibilityPin'
import { TrustBadge, TrustLevel, InteractiveTrustBadge } from '../ui/TrustBadge'
import { PrimaryButton, SecondaryButton } from '../ui/Button'
import { Stack, Flex } from '../layout/Grid'

interface AccessibilityFeature {
  name: string
  nameHebrew: string
  status: AccessibilityStatus
  note?: string
}

interface Report {
  id: string
  userId: string
  userName: string
  status: AccessibilityStatus
  note?: string
  photos?: string[]
  timestamp: Date
  trustLevel: TrustLevel
  userTrustScore: number
}

interface Place {
  id: string
  name: string
  address: string
  coordinates: [number, number]
  category: string
  accessibility: AccessibilityStatus
  trustLevel: TrustLevel
  confidenceScore: number
  features: AccessibilityFeature[]
  reports: Report[]
  photos: string[]
  distance?: number
  lastUpdated: Date
}

interface PlaceDetailsProps {
  place: Place
  onClose?: () => void
  onReport?: () => void
  onDirections?: () => void
  showActions?: boolean
  className?: string
}

export function PlaceDetails({
  place,
  onClose,
  onReport,
  onDirections,
  showActions = true,
  className
}: PlaceDetailsProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'features' | 'reports'>('overview')
  const [showAllReports, setShowAllReports] = useState(false)

  // ==========================================================================
  // Render Functions
  // ==========================================================================

  const renderHeader = () => (
    <div className="p-6 border-b border-gray-200">
      <Flex align="start" justify="between" className="mb-4">
        <div className="flex-1">
          <Flex align="center" gap={3} className="mb-2">
            <AccessibilityPin
              status={place.accessibility}
              size="md"
            />
            <div>
              <h1 className="text-xl font-bold text-gray-900 hebrew-text">
                {place.name}
              </h1>
              <p className="text-gray-600 hebrew-text text-sm">
                {place.address}
              </p>
            </div>
          </Flex>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className={`
              flex items-center justify-center w-8 h-8 rounded-lg
              text-gray-500 hover:text-gray-700 hover:bg-gray-100
              focus-ring transition-colors duration-200
            `}
            aria-label="סגור פרטי מקום"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </Flex>

      {/* Trust and Distance Info */}
      <Flex align="center" justify="between" className="mb-4">
        <InteractiveTrustBadge
          level={place.trustLevel}
          score={place.confidenceScore}
          showScore
          details={{
            reportCount: place.reports.length,
            userTrustScore: place.reports[0]?.userTrustScore,
            lastVerified: place.lastUpdated
          }}
        />

        {place.distance && (
          <span className="text-sm text-gray-600 hebrew-text">
            {place.distance < 1000
              ? `${Math.round(place.distance)} מ׳`
              : `${(place.distance / 1000).toFixed(1)} ק״מ`
            }
          </span>
        )}
      </Flex>

      {/* Action Buttons */}
      {showActions && (
        <Flex gap={3}>
          <PrimaryButton
            onClick={onDirections}
            leftIcon={
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
            }
            fullWidth
          >
            נווט למקום
          </PrimaryButton>

          <SecondaryButton
            onClick={onReport}
            leftIcon={
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            }
            fullWidth
          >
            דווח עדכון
          </SecondaryButton>
        </Flex>
      )}
    </div>
  )

  const renderTabs = () => (
    <div className="border-b border-gray-200">
      <nav className="flex">
        {[
          { key: 'overview', label: 'סקירה' },
          { key: 'features', label: 'נגישות' },
          { key: 'reports', label: `דיווחים (${place.reports.length})` }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={clsx(
              'flex-1 px-4 py-3 text-sm font-medium hebrew-text',
              'border-b-2 transition-colors duration-200',
              activeTab === tab.key
                ? 'border-accessible-500 text-accessible-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  )

  const renderOverviewTab = () => (
    <div className="p-6">
      <Stack gap={4}>
        {/* Quick Status */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 hebrew-text mb-3">
            מצב נגישות כללי
          </h3>
          <Flex align="center" gap={3}>
            <AccessibilityPin status={place.accessibility} size="sm" />
            <div>
              <div className="font-medium text-gray-900 hebrew-text">
                {place.accessibility === 'accessible' && 'נגיש מלא'}
                {place.accessibility === 'partial' && 'נגיש חלקית'}
                {place.accessibility === 'not-accessible' && 'לא נגיש'}
              </div>
              <div className="text-sm text-gray-600 hebrew-text">
                בטחון {place.confidenceScore}% · עודכן ב{place.lastUpdated.toLocaleDateString('he-IL')}
              </div>
            </div>
          </Flex>
        </div>

        {/* Key Features */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 hebrew-text mb-3">
            מאפייני נגישות עיקריים
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {place.features.slice(0, 3).map((feature) => (
              <Flex key={feature.name} align="center" justify="between" className="p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-900 hebrew-text">
                  {feature.nameHebrew}
                </span>
                <AccessibilityPin status={feature.status} size="sm" />
              </Flex>
            ))}
          </div>
        </div>

        {/* Photos */}
        {place.photos.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-700 hebrew-text mb-3">
              תמונות ({place.photos.length})
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {place.photos.slice(0, 6).map((photo, index) => (
                <div
                  key={index}
                  className="aspect-square bg-gray-200 rounded-lg overflow-hidden"
                >
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Stack>
    </div>
  )

  const renderFeaturesTab = () => (
    <div className="p-6">
      <Stack gap={4}>
        <h3 className="text-base font-semibold text-gray-900 hebrew-text">
          פירוט מאפייני נגישות
        </h3>

        <div className="space-y-3">
          {place.features.map((feature) => (
            <div
              key={feature.name}
              className="p-4 bg-gray-50 rounded-lg"
            >
              <Flex align="center" justify="between" className="mb-2">
                <span className="font-medium text-gray-900 hebrew-text">
                  {feature.nameHebrew}
                </span>
                <AccessibilityPin status={feature.status} size="sm" />
              </Flex>
              {feature.note && (
                <p className="text-sm text-gray-600 hebrew-text">
                  {feature.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </Stack>
    </div>
  )

  const renderReportsTab = () => {
    const displayedReports = showAllReports ? place.reports : place.reports.slice(0, 3)

    return (
      <div className="p-6">
        <Stack gap={4}>
          <Flex align="center" justify="between">
            <h3 className="text-base font-semibold text-gray-900 hebrew-text">
              דיווחי קהילה
            </h3>
            <TrustBadge level="community" size="sm" />
          </Flex>

          <div className="space-y-4">
            {displayedReports.map((report) => (
              <div
                key={report.id}
                className="p-4 bg-gray-50 rounded-lg"
              >
                <Flex align="start" justify="between" className="mb-3">
                  <div>
                    <div className="font-medium text-gray-900 hebrew-text">
                      {report.userName}
                    </div>
                    <div className="text-sm text-gray-600 hebrew-text">
                      {report.timestamp.toLocaleDateString('he-IL')}
                    </div>
                  </div>
                  <Flex align="center" gap={2}>
                    <AccessibilityPin status={report.status} size="sm" />
                    <TrustBadge level={report.trustLevel} size="sm" />
                  </Flex>
                </Flex>

                {report.note && (
                  <p className="text-sm text-gray-700 hebrew-text mb-3">
                    {report.note}
                  </p>
                )}

                {report.photos && report.photos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {report.photos.slice(0, 4).map((photo, index) => (
                      <div
                        key={index}
                        className="aspect-square bg-gray-200 rounded overflow-hidden"
                      >
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {place.reports.length > 3 && !showAllReports && (
            <button
              onClick={() => setShowAllReports(true)}
              className="w-full p-3 text-center text-accessible-600 hover:text-accessible-700 border border-accessible-200 hover:border-accessible-300 rounded-lg transition-colors"
            >
              הצג עוד {place.reports.length - 3} דיווחים
            </button>
          )}
        </Stack>
      </div>
    )
  }

  // ==========================================================================
  // Main Render
  // ==========================================================================

  return (
    <div className={clsx('bg-white rounded-lg shadow-lg overflow-hidden', className)}>
      {renderHeader()}
      {renderTabs()}

      <div className="min-h-[300px]">
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'features' && renderFeaturesTab()}
        {activeTab === 'reports' && renderReportsTab()}
      </div>
    </div>
  )
}

export default PlaceDetails