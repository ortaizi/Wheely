'use client'

import React, { useEffect, useState } from 'react'
import { useOfflineQueue } from '@/lib/services/offline-queue'

/**
 * OfflineIndicator - Shows offline status and queued reports
 *
 * Features:
 * - Real-time online/offline detection
 * - Shows number of queued reports
 * - Auto-sync when back online
 * - Dismissible notifications
 */
export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(true)
  const [showNotification, setShowNotification] = useState(false)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced'>('idle')
  const { statistics, syncQueue } = useOfflineQueue()

  useEffect(() => {
    // Check initial state
    setIsOnline(navigator.onLine)

    // Handle online/offline events
    const handleOnline = async () => {
      setIsOnline(true)
      setShowNotification(true)

      // Auto-sync queue when coming back online
      if (statistics.pending > 0) {
        setSyncStatus('syncing')
        const { synced, failed } = await syncQueue()
        setSyncStatus('synced')

        // Hide notification after 5 seconds
        setTimeout(() => {
          setShowNotification(false)
          setSyncStatus('idle')
        }, 5000)
      } else {
        // Hide notification after 3 seconds if nothing to sync
        setTimeout(() => {
          setShowNotification(false)
        }, 3000)
      }
    }

    const handleOffline = () => {
      setIsOnline(false)
      setShowNotification(true)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [statistics.pending, syncQueue])

  // Don't show anything if online and no pending reports
  if (isOnline && statistics.pending === 0 && !showNotification) {
    return null
  }

  // Offline banner
  if (!isOnline) {
    return (
      <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50">
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg shadow-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <svg
                className="w-6 h-6 text-yellow-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-yellow-800 hebrew-text">
                אין חיבור לאינטרנט
              </h3>
              <p className="mt-1 text-xs text-yellow-700 hebrew-text">
                אתם עובדים במצב לא מקוון. דיווחים יישמרו ויישלחו כשהחיבור יחזור.
              </p>
              {statistics.pending > 0 && (
                <p className="mt-2 text-xs font-medium text-yellow-800 hebrew-text">
                  {statistics.pending} דיווחים ממתינים לשליחה
                </p>
              )}
            </div>
            <button
              onClick={() => setShowNotification(false)}
              className="flex-shrink-0 text-yellow-600 hover:text-yellow-800"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Online with pending reports or sync status
  if (showNotification && (statistics.pending > 0 || syncStatus !== 'idle')) {
    return (
      <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50">
        <div
          className={`${
            syncStatus === 'synced'
              ? 'bg-green-50 border-green-400'
              : 'bg-blue-50 border-blue-400'
          } border-2 rounded-lg shadow-lg p-4 transition-colors duration-300`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              {syncStatus === 'syncing' ? (
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent"></div>
              ) : syncStatus === 'synced' ? (
                <svg
                  className="w-6 h-6 text-green-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg
                  className="w-6 h-6 text-blue-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
            <div className="flex-1">
              <h3
                className={`text-sm font-medium hebrew-text ${
                  syncStatus === 'synced' ? 'text-green-800' : 'text-blue-800'
                }`}
              >
                {syncStatus === 'syncing'
                  ? 'מסנכרן דיווחים...'
                  : syncStatus === 'synced'
                  ? 'הדיווחים נשלחו בהצלחה!'
                  : 'חזרתם למצב מקוון'}
              </h3>
              {syncStatus === 'syncing' && (
                <p className="mt-1 text-xs text-blue-700 hebrew-text">
                  שולח {statistics.pending} דיווחים שנשמרו במצב לא מקוון
                </p>
              )}
            </div>
            <button
              onClick={() => setShowNotification(false)}
              className={`flex-shrink-0 ${
                syncStatus === 'synced'
                  ? 'text-green-600 hover:text-green-800'
                  : 'text-blue-600 hover:text-blue-800'
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Persistent indicator for pending reports
  if (statistics.pending > 0) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setShowNotification(true)}
          className="bg-yellow-500 text-white rounded-full p-3 shadow-lg hover:bg-yellow-600 transition-colors"
          title={`${statistics.pending} דיווחים ממתינים`}
        >
          <div className="relative">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
            </svg>
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {statistics.pending}
            </span>
          </div>
        </button>
      </div>
    )
  }

  return null
}

/**
 * OfflineStatusBar - Minimal offline indicator for header
 */
export const OfflineStatusBar: React.FC = () => {
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    setIsOnline(navigator.onLine)

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOnline) return null

  return (
    <div className="bg-yellow-400 text-yellow-900 text-center py-1 text-sm font-medium">
      <span className="hebrew-text">מצב לא מקוון - דיווחים יישמרו מקומית</span>
    </div>
  )
}

export default OfflineIndicator