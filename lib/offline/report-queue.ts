/**
 * Offline Report Queue - PWA Offline Functionality
 *
 * Manages offline report submission queue with IndexedDB persistence,
 * automatic sync when online, and optimistic UI updates. Integrates with
 * the main ReportService to provide seamless offline experience.
 *
 * Key Features:
 * - IndexedDB persistent storage for offline reports
 * - Automatic sync when connection restored
 * - Duplicate prevention and conflict resolution
 * - Queue status and progress tracking
 * - Integration with Service Worker background sync
 *
 * @fileoverview Offline report queue for Rolly MVP PWA
 * @version 1.0.0
 */

import { randomUUID } from 'crypto';
import {
  CreateReportData,
  Report,
  validateCreateReport,
  sanitizeReportNote,
  AccessibilityStatusType,
} from '../types/report';

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Queued report with metadata for offline handling
 */
export interface QueuedReport {
  /** Unique queue item ID */
  id: string;
  /** Timestamp when report was queued */
  queuedAt: number;
  /** Number of sync attempts */
  attempts: number;
  /** Last sync attempt timestamp */
  lastAttempt?: number;
  /** Sync error if failed */
  lastError?: string;
  /** Report data to submit */
  reportData: CreateReportData;
  /** Photo file data if included */
  photoFile?: File;
  /** Current sync status */
  status: QueueStatus;
}

/**
 * Queue item status enumeration
 */
export enum QueueStatus {
  PENDING = 'pending',
  SYNCING = 'syncing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

/**
 * Queue statistics and status
 */
export interface QueueStats {
  /** Total items in queue */
  total: number;
  /** Items pending sync */
  pending: number;
  /** Items currently syncing */
  syncing: number;
  /** Items successfully synced */
  completed: number;
  /** Items that failed to sync */
  failed: number;
  /** Queue is currently processing */
  isProcessing: boolean;
  /** Connection status */
  isOnline: boolean;
}

/**
 * Sync result for individual report
 */
export interface SyncResult {
  /** Queue item ID */
  queueId: string;
  /** Sync success status */
  success: boolean;
  /** Synced report if successful */
  report?: Report;
  /** Error details if failed */
  error?: string;
  /** Whether this was a retry */
  isRetry: boolean;
}

/**
 * Sync progress callback
 */
export type SyncProgressCallback = (progress: {
  completed: number;
  total: number;
  current?: QueuedReport;
  result?: SyncResult;
}) => void;

// =============================================================================
// IndexedDB Configuration
// =============================================================================

const DB_NAME = 'RollyOfflineReports';
const DB_VERSION = 1;
const STORE_NAME = 'reportQueue';

/**
 * Initialize IndexedDB for offline report storage
 */
const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(new Error('Failed to open IndexedDB'));

    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = () => {
      const db = request.result;

      // Create report queue store
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });

        // Indexes for efficient querying
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('queuedAt', 'queuedAt', { unique: false });
        store.createIndex('placeId', 'reportData.place_id', { unique: false });
      }
    };
  });
};

// =============================================================================
// Offline Report Queue Class
// =============================================================================

/**
 * Main offline report queue manager
 */
export class OfflineReportQueue {
  private db: IDBDatabase | null = null;
  private syncInProgress = false;
  private progressCallback?: SyncProgressCallback;
  private onlineStatusCallback?: (isOnline: boolean) => void;

  constructor() {
    this.initializeDB();
    this.setupOnlineStatusListener();
  }

  // ---------------------------------------------------------------------------
  // Initialization
  // ---------------------------------------------------------------------------

  /**
   * Initialize IndexedDB connection
   */
  private async initializeDB(): Promise<void> {
    try {
      this.db = await initDB();
    } catch (error) {
      console.error('Failed to initialize offline report queue:', error);
      throw new Error('Offline functionality unavailable');
    }
  }

  /**
   * Setup online status monitoring
   */
  private setupOnlineStatusListener(): void {
    const handleOnlineStatus = () => {
      const isOnline = navigator.onLine;
      this.onlineStatusCallback?.(isOnline);

      // Automatically start sync when back online
      if (isOnline && !this.syncInProgress) {
        this.processPendingReports();
      }
    };

    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);
  }

  /**
   * Set callback for online status changes
   */
  public onOnlineStatusChange(callback: (isOnline: boolean) => void): void {
    this.onlineStatusCallback = callback;
  }

  /**
   * Set callback for sync progress updates
   */
  public onSyncProgress(callback: SyncProgressCallback): void {
    this.progressCallback = callback;
  }

  // ---------------------------------------------------------------------------
  // Queue Management
  // ---------------------------------------------------------------------------

  /**
   * Add report to offline queue
   */
  public async queueReport(
    reportData: CreateReportData,
    photoFile?: File
  ): Promise<string> {
    if (!this.db) {
      await this.initializeDB();
    }

    // Validate report data
    try {
      validateCreateReport(reportData);
    } catch (error) {
      throw new Error(`Invalid report data: ${error}`);
    }

    // Sanitize note if present
    if (reportData.note) {
      reportData.note = sanitizeReportNote(reportData.note);
    }

    // Check for duplicates in queue
    const existingReport = await this.findDuplicateInQueue(reportData);
    if (existingReport) {
      throw new Error('Report for this place already queued');
    }

    // Create queue item
    const queuedReport: QueuedReport = {
      id: randomUUID(),
      queuedAt: Date.now(),
      attempts: 0,
      reportData,
      photoFile,
      status: QueueStatus.PENDING,
    };

    // Store in IndexedDB
    await this.storeQueuedReport(queuedReport);

    // If online, try immediate sync
    if (navigator.onLine) {
      this.processPendingReports();
    }

    return queuedReport.id;
  }

  /**
   * Find duplicate report in queue for same place
   */
  private async findDuplicateInQueue(
    reportData: CreateReportData
  ): Promise<QueuedReport | null> {
    if (!this.db) return null;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('placeId');
      const request = index.getAll(reportData.place_id);

      request.onsuccess = () => {
        const reports = request.result as QueuedReport[];

        // Find active report for same place by same user
        const duplicate = reports.find(
          (report) =>
            report.reportData.user_id === reportData.user_id &&
            report.status === QueueStatus.PENDING
        );

        resolve(duplicate || null);
      };

      request.onerror = () => reject(new Error('Failed to check for duplicates'));
    });
  }

  /**
   * Store queued report in IndexedDB
   */
  private async storeQueuedReport(queuedReport: QueuedReport): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(queuedReport);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to store queued report'));
    });
  }

  /**
   * Update queued report status
   */
  private async updateQueuedReport(
    id: string,
    updates: Partial<QueuedReport>
  ): Promise<void> {
    if (!this.db) return;

    const existing = await this.getQueuedReport(id);
    if (!existing) return;

    const updated = { ...existing, ...updates };
    await this.storeQueuedReport(updated);
  }

  /**
   * Get queued report by ID
   */
  private async getQueuedReport(id: string): Promise<QueuedReport | null> {
    if (!this.db) return null;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('Failed to get queued report'));
    });
  }

  /**
   * Get all queued reports with optional status filter
   */
  public async getQueuedReports(status?: QueueStatus): Promise<QueuedReport[]> {
    if (!this.db) {
      await this.initializeDB();
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      let request: IDBRequest;
      if (status) {
        const index = store.index('status');
        request = index.getAll(status);
      } else {
        request = store.getAll();
      }

      request.onsuccess = () => {
        const reports = request.result as QueuedReport[];
        // Sort by queue time, oldest first
        reports.sort((a, b) => a.queuedAt - b.queuedAt);
        resolve(reports);
      };

      request.onerror = () => reject(new Error('Failed to get queued reports'));
    });
  }

  /**
   * Remove completed or cancelled reports from queue
   */
  public async cleanupQueue(): Promise<number> {
    if (!this.db) return 0;

    const completed = await this.getQueuedReports(QueueStatus.COMPLETED);
    const cancelled = await this.getQueuedReports(QueueStatus.CANCELLED);
    const toRemove = [...completed, ...cancelled];

    let removedCount = 0;
    for (const report of toRemove) {
      await this.removeQueuedReport(report.id);
      removedCount++;
    }

    return removedCount;
  }

  /**
   * Remove queued report from IndexedDB
   */
  private async removeQueuedReport(id: string): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to remove queued report'));
    });
  }

  // ---------------------------------------------------------------------------
  // Sync Management
  // ---------------------------------------------------------------------------

  /**
   * Process all pending reports in queue
   */
  public async processPendingReports(): Promise<SyncResult[]> {
    if (this.syncInProgress) {
      console.log('Sync already in progress');
      return [];
    }

    if (!navigator.onLine) {
      console.log('Cannot sync while offline');
      return [];
    }

    this.syncInProgress = true;
    const results: SyncResult[] = [];

    try {
      const pendingReports = await this.getQueuedReports(QueueStatus.PENDING);

      if (pendingReports.length === 0) {
        return results;
      }

      console.log(`Starting sync for ${pendingReports.length} queued reports`);

      // Process reports sequentially to avoid overwhelming the server
      for (let i = 0; i < pendingReports.length; i++) {
        const queuedReport = pendingReports[i];

        // Update progress
        this.progressCallback?.({
          completed: i,
          total: pendingReports.length,
          current: queuedReport,
        });

        const result = await this.syncSingleReport(queuedReport);
        results.push(result);

        // Update progress with result
        this.progressCallback?.({
          completed: i + 1,
          total: pendingReports.length,
          current: queuedReport,
          result,
        });

        // Small delay between requests to be nice to the server
        if (i < pendingReports.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      // Cleanup completed reports
      await this.cleanupQueue();

    } finally {
      this.syncInProgress = false;
    }

    return results;
  }

  /**
   * Sync a single queued report
   */
  private async syncSingleReport(queuedReport: QueuedReport): Promise<SyncResult> {
    const result: SyncResult = {
      queueId: queuedReport.id,
      success: false,
      isRetry: queuedReport.attempts > 0,
    };

    try {
      // Update status to syncing
      await this.updateQueuedReport(queuedReport.id, {
        status: QueueStatus.SYNCING,
        attempts: queuedReport.attempts + 1,
        lastAttempt: Date.now(),
      });

      // Import report service dynamically to avoid circular dependencies
      const { ReportService } = await import('../services/report-service');

      // Submit report via main service
      const submittedReport = await ReportService.createReport(queuedReport.reportData);

      // Upload photo if present
      if (queuedReport.photoFile && submittedReport.id) {
        const { PhotoService } = await import('../services/photo-service');
        await PhotoService.uploadReportPhoto(
          submittedReport.id,
          queuedReport.photoFile,
          `Report photo for ${queuedReport.reportData.place_id}`
        );
      }

      // Mark as completed
      await this.updateQueuedReport(queuedReport.id, {
        status: QueueStatus.COMPLETED,
        lastError: undefined,
      });

      result.success = true;
      result.report = submittedReport;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Update with error
      await this.updateQueuedReport(queuedReport.id, {
        status: QueueStatus.FAILED,
        lastError: errorMessage,
      });

      result.error = errorMessage;
      console.error(`Failed to sync report ${queuedReport.id}:`, error);
    }

    return result;
  }

  /**
   * Retry failed reports
   */
  public async retryFailedReports(): Promise<SyncResult[]> {
    const failedReports = await this.getQueuedReports(QueueStatus.FAILED);

    // Reset failed reports to pending
    for (const report of failedReports) {
      await this.updateQueuedReport(report.id, {
        status: QueueStatus.PENDING,
        lastError: undefined,
      });
    }

    // Process them
    return this.processPendingReports();
  }

  /**
   * Cancel a queued report
   */
  public async cancelQueuedReport(queueId: string): Promise<boolean> {
    try {
      await this.updateQueuedReport(queueId, {
        status: QueueStatus.CANCELLED,
      });
      return true;
    } catch (error) {
      console.error(`Failed to cancel queued report ${queueId}:`, error);
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Status & Statistics
  // ---------------------------------------------------------------------------

  /**
   * Get current queue statistics
   */
  public async getQueueStats(): Promise<QueueStats> {
    const allReports = await this.getQueuedReports();

    const stats: QueueStats = {
      total: allReports.length,
      pending: 0,
      syncing: 0,
      completed: 0,
      failed: 0,
      isProcessing: this.syncInProgress,
      isOnline: navigator.onLine,
    };

    for (const report of allReports) {
      switch (report.status) {
        case QueueStatus.PENDING:
          stats.pending++;
          break;
        case QueueStatus.SYNCING:
          stats.syncing++;
          break;
        case QueueStatus.COMPLETED:
          stats.completed++;
          break;
        case QueueStatus.FAILED:
          stats.failed++;
          break;
      }
    }

    return stats;
  }

  /**
   * Check if queue has pending items
   */
  public async hasPendingReports(): Promise<boolean> {
    const pendingReports = await this.getQueuedReports(QueueStatus.PENDING);
    return pendingReports.length > 0;
  }

  /**
   * Clear all reports from queue (for testing/reset)
   */
  public async clearQueue(): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to clear queue'));
    });
  }

  /**
   * Destroy queue and close database connection
   */
  public async destroy(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

// =============================================================================
// Singleton Instance & Utilities
// =============================================================================

/**
 * Global singleton instance of the offline report queue
 */
let globalReportQueue: OfflineReportQueue | null = null;

/**
 * Get the global report queue instance
 */
export const getReportQueue = (): OfflineReportQueue => {
  if (!globalReportQueue) {
    globalReportQueue = new OfflineReportQueue();
  }
  return globalReportQueue;
};

/**
 * Utility function to submit report with offline support
 */
export const submitReportWithOfflineSupport = async (
  reportData: CreateReportData,
  photoFile?: File
): Promise<{
  immediate: boolean;
  queueId?: string;
  report?: Report;
}> => {
  if (navigator.onLine) {
    try {
      // Try immediate submission
      const { ReportService } = await import('../services/report-service');
      const report = await ReportService.createReport(reportData);

      // Upload photo if present
      if (photoFile && report.id) {
        const { PhotoService } = await import('../services/photo-service');
        await PhotoService.uploadReportPhoto(
          report.id,
          photoFile,
          `Report photo for ${reportData.place_id}`
        );
      }

      return { immediate: true, report };
    } catch (error) {
      console.warn('Immediate submission failed, queuing for offline sync:', error);
    }
  }

  // Fallback to queue
  const queue = getReportQueue();
  const queueId = await queue.queueReport(reportData, photoFile);

  return { immediate: false, queueId };
};

/**
 * Hook for React components to monitor queue status
 */
export const useOfflineReportQueue = () => {
  const queue = getReportQueue();

  return {
    queue,
    submitReport: submitReportWithOfflineSupport,
    getStats: () => queue.getQueueStats(),
    hasPending: () => queue.hasPendingReports(),
    retry: () => queue.retryFailedReports(),
    sync: () => queue.processPendingReports(),
  };
};

export default OfflineReportQueue;