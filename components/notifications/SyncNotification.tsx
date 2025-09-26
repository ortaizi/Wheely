/**
 * Sync Notification Component
 * Displays background sync status and progress to users
 */

'use client'

import { useState, useEffect } from 'react'
import { CheckCircleIcon, ExclamationCircleIcon, ArrowPathIcon, ClockIcon } from '@heroicons/react/24/outline'
import { XMarkIcon } from '@heroicons/react/20/solid'

interface SyncNotificationProps {
  show: boolean
  type: 'syncing' | 'success' | 'error' | 'queued'
  message: string
  count?: number
  onClose?: () => void
  autoHide?: boolean
  duration?: number
}

export default function SyncNotification({
  show,
  type,
  message,
  count,
  onClose,
  autoHide = true,
  duration = 4000
}: SyncNotificationProps) {
  const [isVisible, setIsVisible] = useState(show)

  useEffect(() => {
    setIsVisible(show)

    if (show && autoHide && (type === 'success' || type === 'queued')) {
      const timer = setTimeout(() => {
        setIsVisible(false)
        onClose?.()
      }, duration)

      return () => clearTimeout(timer)
    }
  }, [show, autoHide, type, duration, onClose])

  if (!isVisible) return null

  const getIcon = () => {
    switch (type) {
      case 'syncing':
        return <ArrowPathIcon className="w-6 h-6 animate-spin text-blue-600" />
      case 'success':
        return <CheckCircleIcon className="w-6 h-6 text-green-600" />
      case 'error':
        return <ExclamationCircleIcon className="w-6 h-6 text-red-600" />
      case 'queued':
        return <ClockIcon className="w-6 h-6 text-orange-600" />
      default:
        return null
    }
  }

  const getBackgroundColor = () => {
    switch (type) {
      case 'syncing':
        return 'bg-blue-50 border-blue-200'
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      case 'queued':
        return 'bg-orange-50 border-orange-200'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  const getTextColor = () => {
    switch (type) {
      case 'syncing':
        return 'text-blue-800'
      case 'success':
        return 'text-green-800'
      case 'error':
        return 'text-red-800'
      case 'queued':
        return 'text-orange-800'
      default:
        return 'text-gray-800'
    }
  }

  return (
    <div className="fixed top-4 right-4 z-50 transform transition-all duration-300 ease-in-out">
      <div className={`
        max-w-sm w-full shadow-lg rounded-lg border-2 ${getBackgroundColor()}
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
      `}>
        <div className="p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              {getIcon()}
            </div>
            <div className="ml-3 w-0 flex-1">
              <p className={`text-sm font-medium ${getTextColor()}`}>
                {message}
                {count !== undefined && count > 0 && (
                  <span className="mr-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white bg-opacity-20">
                    {count}
                  </span>
                )}
              </p>

              {/* Progress indicator for syncing */}
              {type === 'syncing' && (
                <div className="mt-2">
                  <div className="w-full bg-blue-200 rounded-full h-1.5">
                    <div className="bg-blue-600 h-1.5 rounded-full animate-pulse" style={{ width: '60%' }}></div>
                  </div>
                </div>
              )}

              {/* Action buttons for error state */}
              {type === 'error' && (
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      // Trigger retry - this would need to be passed as a prop
                      console.log('Retry sync requested')
                    }}
                    className="text-xs font-medium text-red-800 hover:text-red-900 underline"
                  >
                    נסה שוב
                  </button>
                </div>
              )}
            </div>

            {/* Close button */}
            {onClose && (
              <div className="ml-4 flex-shrink-0 flex">
                <button
                  className={`
                    rounded-md inline-flex ${getTextColor()} hover:opacity-70 focus:outline-none
                    focus:ring-2 focus:ring-offset-2 focus:ring-offset-current focus:ring-white
                  `}
                  onClick={() => {
                    setIsVisible(false)
                    onClose()
                  }}
                >
                  <span className="sr-only">סגור</span>
                  <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Progress bar for detailed sync status */}
        {type === 'syncing' && count && count > 0 && (
          <div className="px-4 pb-3">
            <div className="flex justify-between text-xs text-blue-700 mb-1">
              <span>מסנכרן דיווחים</span>
              <span>{count} בתור</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Sync Status Bar Component
 * Persistent status indicator for ongoing sync operations
 */
interface SyncStatusBarProps {
  totalPending: number
  isOnline: boolean
  syncInProgress: boolean
  onForceSync?: () => void
}

export function SyncStatusBar({
  totalPending,
  isOnline,
  syncInProgress,
  onForceSync
}: SyncStatusBarProps) {
  if (totalPending === 0) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40">
      <div className="max-w-md mx-auto bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            {syncInProgress ? (
              <ArrowPathIcon className="w-5 h-5 animate-spin text-blue-600" />
            ) : (
              <ClockIcon className="w-5 h-5 text-orange-600" />
            )}

            <div>
              <p className="text-sm font-medium text-gray-900">
                {totalPending} דיווחים ממתינים לסנכרון
              </p>
              <p className="text-xs text-gray-500">
                {isOnline ?
                  (syncInProgress ? 'מסנכרן...' : 'מחובר לאינטרנט') :
                  'ללא חיבור לאינטרנט'
                }
              </p>
            </div>
          </div>

          {isOnline && !syncInProgress && onForceSync && (
            <button
              onClick={onForceSync}
              className="text-xs font-medium text-blue-600 hover:text-blue-800 px-2 py-1 rounded border border-blue-200 hover:bg-blue-50"
            >
              סנכרן עכשיו
            </button>
          )}
        </div>
      </div>
    </div>
  )
}