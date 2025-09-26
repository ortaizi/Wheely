/**
 * Background Sync Implementation for PWA
 * Handles offline report submission with automatic retry and sync when online
 *
 * Features:
 * - Queue offline reports in IndexedDB
 * - Background sync with exponential backoff
 * - Real-time sync status notifications
 * - Conflict resolution for concurrent updates
 * - Trust scoring integration
 */

import { QueuedReport, SyncStatus, SyncResult } from '@/lib/types/offline'
import { ReportService } from '@/lib/services/report-service'
import { openDB, IDBPDatabase } from 'idb'

interface BackgroundSyncConfig {
  maxRetries: number
  baseDelay: number // milliseconds
  maxDelay: number
  dbName: string
  storeName: string
}

export class BackgroundSyncManager {
  private db: IDBPDatabase | null = null
  private reportService: ReportService
  private config: BackgroundSyncConfig
  private syncInProgress = false
  private retryTimeouts = new Map<string, NodeJS.Timeout>()

  constructor(
    reportService: ReportService,
    config: Partial<BackgroundSyncConfig> = {}
  ) {
    this.reportService = reportService
    this.config = {
      maxRetries: 5,
      baseDelay: 1000, // Start with 1 second
      maxDelay: 30000, // Max 30 seconds between retries
      dbName: 'rolly-offline-db',
      storeName: 'pending-reports',
      ...config
    }
  }

  /**
   * Initialize IndexedDB for offline storage
   */
  async initialize(): Promise<void> {
    try {
      this.db = await openDB(this.config.dbName, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('pending-reports')) {
            const store = db.createObjectStore('pending-reports', {
              keyPath: 'id',
              autoIncrement: false
            })
            store.createIndex('timestamp', 'timestamp')
            store.createIndex('queueStatus', 'queueStatus')
            store.createIndex('retryCount', 'retryCount')
          }

          if (!db.objectStoreNames.contains('sync-metadata')) {
            db.createObjectStore('sync-metadata', {
              keyPath: 'key'
            })
          }
        }
      })

      // Register service worker background sync if available
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        await this.registerBackgroundSync()
      }

      // Listen for online/offline events
      window.addEventListener('online', () => this.handleOnline())
      window.addEventListener('offline', () => this.handleOffline())

    } catch (error) {
      console.error('Failed to initialize background sync:', error)
      throw new Error('Background sync initialization failed')
    }
  }

  /**
   * Queue a report for offline submission
   */
  async queueReport(reportData: Omit<QueuedReport, 'id' | 'timestamp' | 'queueStatus' | 'retryCount'>): Promise<string> {
    if (!this.db) {
      throw new Error('Background sync not initialized')
    }

    const queuedReport: QueuedReport = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      queueStatus: 'pending',
      retryCount: 0,
      ...reportData
    }

    try {
      await this.db.add(this.config.storeName, queuedReport)

      // Attempt immediate sync if online
      if (navigator.onLine) {
        this.syncPendingReports()
      }

      return queuedReport.id
    } catch (error) {
      console.error('Failed to queue report:', error)
      throw new Error('Failed to queue report for offline sync')
    }
  }

  /**
   * Get all pending reports
   */
  async getPendingReports(): Promise<QueuedReport[]> {
    if (!this.db) return []

    try {
      return await this.db.getAll(this.config.storeName)
    } catch (error) {
      console.error('Failed to get pending reports:', error)
      return []
    }
  }

  /**
   * Get sync status for the queue
   */
  async getSyncStatus(): Promise<SyncStatus> {
    if (!this.db) {
      return {
        totalPending: 0,
        lastSyncAttempt: null,
        isOnline: navigator.onLine,
        syncInProgress: false
      }
    }

    const pendingReports = await this.getPendingReports()
    const metadata = await this.db.get('sync-metadata', 'lastSyncAttempt')

    return {
      totalPending: pendingReports.length,
      lastSyncAttempt: metadata?.value || null,
      isOnline: navigator.onLine,
      syncInProgress: this.syncInProgress
    }
  }

  /**
   * Manually trigger sync of pending reports
   */
  async syncPendingReports(): Promise<SyncResult[]> {
    if (!this.db || this.syncInProgress) {
      return []
    }

    this.syncInProgress = true
    const results: SyncResult[] = []

    try {
      const pendingReports = await this.db.getAll(this.config.storeName)

      for (const report of pendingReports) {
        const result = await this.syncSingleReport(report)
        results.push(result)

        if (result.success) {
          await this.db.delete(this.config.storeName, report.id)
        } else {
          await this.updateRetryCount(report)
        }
      }

      // Update last sync attempt timestamp
      await this.updateSyncMetadata('lastSyncAttempt', Date.now())

    } catch (error) {
      console.error('Sync process failed:', error)
    } finally {
      this.syncInProgress = false
    }

    return results
  }

  /**
   * Sync a single report with retry logic
   */
  private async syncSingleReport(report: QueuedReport): Promise<SyncResult> {
    try {
      // Submit report through ReportService
      const submittedReport = await this.reportService.submitReport({
        placeId: report.placeId,
        status: report.accessibilityStatus,
        note: report.note,
        photoFile: report.photoFile // Will be handled by photo service
      })

      return {
        reportId: report.id,
        success: true,
        submittedAt: Date.now(),
        serverReportId: submittedReport.id
      }

    } catch (error) {
      console.error(`Failed to sync report ${report.id}:`, error)

      // Schedule retry if under max attempts
      if (report.retryCount < this.config.maxRetries) {
        this.scheduleRetry(report)
      }

      return {
        reportId: report.id,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        nextRetryAt: this.calculateNextRetry(report.retryCount)
      }
    }
  }

  /**
   * Update retry count for a failed report
   */
  private async updateRetryCount(report: QueuedReport): Promise<void> {
    if (!this.db) return

    const updatedReport = {
      ...report,
      retryCount: report.retryCount + 1,
      queueStatus: (report.retryCount + 1 >= this.config.maxRetries ? 'failed' : 'retrying') as 'failed' | 'retrying'
    } as QueuedReport

    await this.db.put(this.config.storeName, updatedReport)
  }

  /**
   * Schedule retry with exponential backoff
   */
  private scheduleRetry(report: QueuedReport): void {
    const delay = this.calculateRetryDelay(report.retryCount)

    // Clear existing timeout if any
    const existingTimeout = this.retryTimeouts.get(report.id)
    if (existingTimeout) {
      clearTimeout(existingTimeout)
    }

    // Schedule new retry
    const timeout = setTimeout(async () => {
      if (navigator.onLine) {
        const result = await this.syncSingleReport(report)
        if (result.success && this.db) {
          await this.db.delete(this.config.storeName, report.id)
        }
      }
      this.retryTimeouts.delete(report.id)
    }, delay)

    this.retryTimeouts.set(report.id, timeout)
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  private calculateRetryDelay(retryCount: number): number {
    const delay = this.config.baseDelay * Math.pow(2, retryCount)
    return Math.min(delay, this.config.maxDelay)
  }

  /**
   * Calculate next retry timestamp
   */
  private calculateNextRetry(retryCount: number): number {
    return Date.now() + this.calculateRetryDelay(retryCount)
  }

  /**
   * Handle online event
   */
  private async handleOnline(): Promise<void> {
    console.log('Network connection restored - attempting sync')

    // Small delay to ensure connection is stable
    setTimeout(() => {
      this.syncPendingReports()
    }, 1000)
  }

  /**
   * Handle offline event
   */
  private handleOffline(): void {
    console.log('Network connection lost - reports will be queued')

    // Clear any pending retry timeouts
    this.retryTimeouts.forEach(timeout => clearTimeout(timeout))
    this.retryTimeouts.clear()
  }

  /**
   * Register service worker background sync
   */
  private async registerBackgroundSync(): Promise<void> {
    try {
      const registration = await navigator.serviceWorker.ready

      // Register for background sync events
      await registration.sync.register('background-sync-reports')

      console.log('Background sync registered successfully')
    } catch (error) {
      console.warn('Background sync registration failed:', error)
    }
  }

  /**
   * Update sync metadata
   */
  private async updateSyncMetadata(key: string, value: any): Promise<void> {
    if (!this.db) return

    await this.db.put('sync-metadata', { key, value })
  }

  /**
   * Clear all pending reports (admin/debug function)
   */
  async clearPendingReports(): Promise<void> {
    if (!this.db) return

    await this.db.clear(this.config.storeName)

    // Clear retry timeouts
    this.retryTimeouts.forEach(timeout => clearTimeout(timeout))
    this.retryTimeouts.clear()
  }

  /**
   * Get retry statistics
   */
  async getRetryStatistics(): Promise<{
    pending: number
    retrying: number
    failed: number
    averageRetries: number
  }> {
    const reports = await this.getPendingReports()

    const pending = reports.filter(r => r.queueStatus === 'pending').length
    const retrying = reports.filter(r => r.queueStatus === 'retrying').length
    const failed = reports.filter(r => r.queueStatus === 'failed').length

    const totalRetries = reports.reduce((sum, r) => sum + r.retryCount, 0)
    const averageRetries = reports.length > 0 ? totalRetries / reports.length : 0

    return {
      pending,
      retrying,
      failed,
      averageRetries: Math.round(averageRetries * 100) / 100
    }
  }

  /**
   * Cleanup and destroy instance
   */
  async destroy(): Promise<void> {
    // Clear all timeouts
    this.retryTimeouts.forEach(timeout => clearTimeout(timeout))
    this.retryTimeouts.clear()

    // Remove event listeners
    window.removeEventListener('online', this.handleOnline)
    window.removeEventListener('offline', this.handleOffline)

    // Close database
    if (this.db) {
      this.db.close()
      this.db = null
    }
  }
}

/**
 * Global background sync manager instance
 */
let backgroundSyncInstance: BackgroundSyncManager | null = null

/**
 * Get or create the global background sync manager
 */
export function getBackgroundSyncManager(reportService?: ReportService): BackgroundSyncManager {
  if (!backgroundSyncInstance && reportService) {
    backgroundSyncInstance = new BackgroundSyncManager(reportService)
  }

  if (!backgroundSyncInstance) {
    throw new Error('Background sync manager not initialized. Provide ReportService on first call.')
  }

  return backgroundSyncInstance
}

/**
 * Initialize background sync for the application
 */
export async function initializeBackgroundSync(reportService: ReportService): Promise<BackgroundSyncManager> {
  const manager = getBackgroundSyncManager(reportService)
  await manager.initialize()
  return manager
}

export default BackgroundSyncManager