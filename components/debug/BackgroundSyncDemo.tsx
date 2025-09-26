/**
 * Background Sync Demo Component
 * Development tool to test offline functionality and background sync
 */

'use client'

import { useState, useEffect } from 'react'
import { useBackgroundSync } from '@/lib/hooks/useBackgroundSync'
import { ReportService } from '@/lib/services/report-service'
import SyncNotification, { SyncStatusBar } from '@/components/notifications/SyncNotification'

interface BackgroundSyncDemoProps {
  reportService: ReportService
}

export default function BackgroundSyncDemo({ reportService }: BackgroundSyncDemoProps) {
  const {
    syncStatus,
    isInitialized,
    queueReport,
    forcSync,
    retryStatistics,
    notifications,
    clearNotification
  } = useBackgroundSync(reportService)

  const [isOnline, setIsOnline] = useState(navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const simulateOfflineReport = async () => {
    const mockReport = {
      placeId: 'demo-place-' + Date.now(),
      accessibilityStatus: 'accessible' as const,
      note: 'דיווח בדיקה שנוצר במצב לא מקוון'
    }

    const reportId = await queueReport(mockReport)
    console.log('Queued report:', reportId)
  }

  const forceOfflineMode = () => {
    // Simulate offline by temporarily blocking network
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.controller?.postMessage({
        type: 'SIMULATE_OFFLINE',
        data: { duration: 10000 } // 10 seconds
      })
    }
  }

  if (!isInitialized) {
    return (
      <div className="p-6 bg-gray-50 border rounded-lg">
        <h3 className="text-lg font-semibold mb-2">טוען מערכת סנכרון...</h3>
        <div className="animate-pulse h-4 bg-gray-200 rounded w-3/4"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Sync Notifications */}
      <SyncNotification
        show={notifications.show}
        type={notifications.type}
        message={notifications.message}
        count={notifications.count}
        onClose={clearNotification}
      />

      {/* Sync Status Bar */}
      <SyncStatusBar
        totalPending={syncStatus?.totalPending || 0}
        isOnline={isOnline}
        syncInProgress={syncStatus?.syncInProgress || false}
        onForceSync={forcSync}
      />

      {/* Demo Controls */}
      <div className="p-6 bg-white border rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold mb-4">בדיקת סנכרון רקע</h3>

        {/* Status Display */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-gray-50 rounded">
            <h4 className="font-medium text-gray-700 mb-2">סטטוס רשת</h4>
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full mr-2 ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-sm">{isOnline ? 'מחובר' : 'לא מחובר'}</span>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded">
            <h4 className="font-medium text-gray-700 mb-2">דיווחים בתור</h4>
            <span className="text-2xl font-bold text-blue-600">
              {syncStatus?.totalPending || 0}
            </span>
          </div>
        </div>

        {/* Retry Statistics */}
        {retryStatistics && (
          <div className="mb-6 p-4 bg-blue-50 rounded">
            <h4 className="font-medium text-blue-700 mb-2">סטטיסטיקות נסיונות</h4>
            <div className="grid grid-cols-4 gap-2 text-sm">
              <div>
                <span className="text-blue-600">ממתינים:</span>
                <span className="font-semibold mr-1">{retryStatistics.pending}</span>
              </div>
              <div>
                <span className="text-orange-600">מנסים שוב:</span>
                <span className="font-semibold mr-1">{retryStatistics.retrying}</span>
              </div>
              <div>
                <span className="text-red-600">נכשלו:</span>
                <span className="font-semibold mr-1">{retryStatistics.failed}</span>
              </div>
              <div>
                <span className="text-gray-600">ממוצע:</span>
                <span className="font-semibold mr-1">{retryStatistics.averageRetries}</span>
              </div>
            </div>
          </div>
        )}

        {/* Demo Actions */}
        <div className="space-y-3">
          <button
            onClick={simulateOfflineReport}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            הוסף דיווח לתור (סימולציה)
          </button>

          <button
            onClick={forcSync}
            disabled={syncStatus?.syncInProgress}
            className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {syncStatus?.syncInProgress ? 'מסנכרן...' : 'אלץ סנכרון עכשיו'}
          </button>

          <button
            onClick={forceOfflineMode}
            className="w-full px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            סמלל מצב לא מקוון (10 שניות)
          </button>
        </div>

        {/* Last Sync Information */}
        {syncStatus?.lastSyncAttempt && (
          <div className="mt-4 p-3 bg-gray-50 rounded text-sm">
            <span className="text-gray-600">סנכרון אחרון: </span>
            <span className="font-medium">
              {new Date(syncStatus.lastSyncAttempt).toLocaleString('he-IL')}
            </span>
          </div>
        )}
      </div>

      {/* Service Worker Status */}
      <div className="p-4 bg-white border rounded-lg">
        <h4 className="font-medium mb-2">Service Worker</h4>
        <div className="text-sm text-gray-600">
          {navigator.serviceWorker.controller ? (
            <span className="text-green-600">✓ פעיל ומוכן</span>
          ) : (
            <span className="text-red-600">✗ לא זמין</span>
          )}
        </div>
      </div>

      {/* Technical Details */}
      <details className="p-4 bg-gray-50 border rounded-lg">
        <summary className="cursor-pointer font-medium">פרטים טכניים</summary>
        <pre className="mt-2 text-xs bg-white p-3 rounded border overflow-auto max-h-60">
          {JSON.stringify({
            syncStatus,
            retryStatistics,
            isOnline,
            userAgent: navigator.userAgent.substring(0, 100) + '...'
          }, null, 2)}
        </pre>
      </details>
    </div>
  )
}

/**
 * Simple usage example for integration
 */
export function BackgroundSyncProvider({ children }: { children: React.ReactNode }) {
  return (
    <div>
      {children}
      {/* Add sync notifications globally */}
      <div id="sync-notifications-portal" />
    </div>
  )
}