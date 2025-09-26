/**
 * React Hook for Background Sync Status and Notifications
 * Provides real-time sync status updates and user notifications
 */

import { useState, useEffect, useCallback } from 'react'
import { getBackgroundSyncManager } from '@/lib/offline/background-sync'
import { SyncStatus, SyncResult } from '@/lib/types/offline'
import { ReportService } from '@/lib/services/report-service'

interface UseBackgroundSyncReturn {
  syncStatus: SyncStatus | null
  isInitialized: boolean
  queueReport: (reportData: any) => Promise<string | null>
  forcSync: () => Promise<SyncResult[]>
  retryStatistics: {
    pending: number
    retrying: number
    failed: number
    averageRetries: number
  } | null
  notifications: {
    show: boolean
    type: 'syncing' | 'success' | 'error' | 'queued'
    message: string
    count?: number
  }
  clearNotification: () => void
}

export function useBackgroundSync(reportService?: ReportService): UseBackgroundSyncReturn {
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [retryStatistics, setRetryStatistics] = useState<any>(null)
  const [notifications, setNotifications] = useState({
    show: false,
    type: 'syncing' as const,
    message: '',
    count: 0
  })

  // Initialize background sync manager
  useEffect(() => {
    let syncManager: any = null

    async function initialize() {
      if (!reportService) return

      try {
        const { initializeBackgroundSync } = await import('@/lib/offline/background-sync')
        syncManager = await initializeBackgroundSync(reportService)
        setIsInitialized(true)

        // Update initial status
        const status = await syncManager.getSyncStatus()
        setSyncStatus(status)

        const stats = await syncManager.getRetryStatistics()
        setRetryStatistics(stats)

      } catch (error) {
        console.error('Failed to initialize background sync:', error)
      }
    }

    initialize()

    // Listen for service worker messages
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      const { type, data } = event.data

      switch (type) {
        case 'BACKGROUND_SYNC_TRIGGER':
          handleSyncTrigger()
          break
        case 'REPORT_SYNCED':
          handleReportSynced(data)
          break
        case 'SYNC_COMPLETE':
          handleSyncComplete(data)
          break
        case 'SYNC_FAILED':
          handleSyncFailed(data)
          break
      }
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage)
    }

    // Update status periodically
    const statusInterval = setInterval(async () => {
      if (syncManager) {
        const status = await syncManager.getSyncStatus()
        setSyncStatus(status)

        const stats = await syncManager.getRetryStatistics()
        setRetryStatistics(stats)
      }
    }, 5000) // Update every 5 seconds

    return () => {
      clearInterval(statusInterval)
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage)
      }
    }
  }, [reportService])

  // Handle sync trigger from service worker
  const handleSyncTrigger = useCallback(async () => {
    if (!isInitialized) return

    try {
      setNotifications({
        show: true,
        type: 'syncing',
        message: 'מסנכרן דיווחים...',
        count: syncStatus?.totalPending || 0
      })

      const syncManager = getBackgroundSyncManager()
      const results = await syncManager.syncPendingReports()

      const successCount = results.filter(r => r.success).length
      const failureCount = results.filter(r => !r.success).length

      if (failureCount === 0 && successCount > 0) {
        setNotifications({
          show: true,
          type: 'success',
          message: `${successCount} דיווחים הועלו בהצלחה`,
          count: successCount
        })
      } else if (failureCount > 0) {
        setNotifications({
          show: true,
          type: 'error',
          message: `${failureCount} דיווחים נכשלו בהעלאה`,
          count: failureCount
        })
      }

      // Auto-hide success notifications
      if (successCount > 0 && failureCount === 0) {
        setTimeout(() => {
          setNotifications(prev => ({ ...prev, show: false }))
        }, 3000)
      }

    } catch (error) {
      console.error('Sync trigger failed:', error)
      setNotifications({
        show: true,
        type: 'error',
        message: 'שגיאה בסנכרון דיווחים',
        count: 0
      })
    }
  }, [isInitialized, syncStatus])

  // Handle individual report sync success
  const handleReportSynced = useCallback((data: { reportId: string; tempId: string }) => {
    console.log('Report synced:', data)
    // Update UI to show that specific report was synced
  }, [])

  // Handle sync completion
  const handleSyncComplete = useCallback((data: any) => {
    const { successCount, failureCount } = data

    if (successCount > 0) {
      setNotifications({
        show: true,
        type: 'success',
        message: `${successCount} דיווחים הועלו בהצלחה`,
        count: successCount
      })

      setTimeout(() => {
        setNotifications(prev => ({ ...prev, show: false }))
      }, 3000)
    }
  }, [])

  // Handle sync failure
  const handleSyncFailed = useCallback((data: any) => {
    setNotifications({
      show: true,
      type: 'error',
      message: 'שגיאה בסנכרון דיווחים',
      count: 0
    })
  }, [])

  // Queue a report for offline submission
  const queueReport = useCallback(async (reportData: any): Promise<string | null> => {
    if (!isInitialized) return null

    try {
      const syncManager = getBackgroundSyncManager()
      const reportId = await syncManager.queueReport(reportData)

      setNotifications({
        show: true,
        type: 'queued',
        message: 'דיווח נשמר ויועלה כשיחזור החיבור',
        count: 1
      })

      // Auto-hide queued notification
      setTimeout(() => {
        setNotifications(prev => ({ ...prev, show: false }))
      }, 4000)

      return reportId

    } catch (error) {
      console.error('Failed to queue report:', error)
      setNotifications({
        show: true,
        type: 'error',
        message: 'שגיאה בשמירת הדיווח',
        count: 0
      })
      return null
    }
  }, [isInitialized])

  // Force manual sync
  const forceSync = useCallback(async (): Promise<SyncResult[]> => {
    if (!isInitialized) return []

    try {
      setNotifications({
        show: true,
        type: 'syncing',
        message: 'מסנכרן דיווחים...',
        count: syncStatus?.totalPending || 0
      })

      const syncManager = getBackgroundSyncManager()
      const results = await syncManager.syncPendingReports()

      const successCount = results.filter(r => r.success).length
      const failureCount = results.filter(r => !r.success).length

      if (failureCount === 0 && successCount > 0) {
        setNotifications({
          show: true,
          type: 'success',
          message: `${successCount} דיווחים הועלו בהצלחה`,
          count: successCount
        })

        setTimeout(() => {
          setNotifications(prev => ({ ...prev, show: false }))
        }, 3000)
      } else if (failureCount > 0) {
        setNotifications({
          show: true,
          type: 'error',
          message: `${failureCount} דיווחים נכשלו בהעלאה`,
          count: failureCount
        })
      }

      return results

    } catch (error) {
      console.error('Force sync failed:', error)
      setNotifications({
        show: true,
        type: 'error',
        message: 'שגיאה בסנכרון דיווחים',
        count: 0
      })
      return []
    }
  }, [isInitialized, syncStatus])

  // Clear notification
  const clearNotification = useCallback(() => {
    setNotifications(prev => ({ ...prev, show: false }))
  }, [])

  return {
    syncStatus,
    isInitialized,
    queueReport,
    forcSync: forceSync,
    retryStatistics,
    notifications,
    clearNotification
  }
}

export default useBackgroundSync