/**
 * Background Sync Tests
 * Tests for offline functionality and background sync system
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { BackgroundSyncManager } from '@/lib/offline/background-sync'
import type { QueuedReport } from '@/lib/types/offline'

// Mock IndexedDB
const mockIDB = {
  open: vi.fn(),
  databases: vi.fn()
}

// Mock ReportService
const mockReportService = {
  submitReport: vi.fn()
}

// Mock navigator.onLine
Object.defineProperty(navigator, 'onLine', {
  writable: true,
  value: true
})

// Mock crypto.randomUUID
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: () => 'test-uuid-' + Date.now()
  }
})

describe('BackgroundSyncManager', () => {
  let syncManager: BackgroundSyncManager
  let mockDb: any

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks()

    // Mock IndexedDB
    mockDb = {
      add: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue(null),
      getAll: vi.fn().mockResolvedValue([]),
      put: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
      close: vi.fn()
    }

    // Mock the IDB import
    vi.doMock('idb', () => ({
      openDB: vi.fn().mockResolvedValue(mockDb)
    }))

    syncManager = new BackgroundSyncManager(mockReportService as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      await expect(syncManager.initialize()).resolves.not.toThrow()
    })

    it('should handle initialization errors gracefully', async () => {
      vi.doMock('idb', () => ({
        openDB: vi.fn().mockRejectedValue(new Error('DB Error'))
      }))

      await expect(syncManager.initialize()).rejects.toThrow('Background sync initialization failed')
    })
  })

  describe('Report Queueing', () => {
    beforeEach(async () => {
      await syncManager.initialize()
    })

    it('should queue a report successfully', async () => {
      const reportData = {
        placeId: 'test-place',
        accessibilityStatus: 'accessible' as const,
        note: 'Test report'
      }

      const reportId = await syncManager.queueReport(reportData)

      expect(reportId).toBeDefined()
      expect(typeof reportId).toBe('string')
      expect(mockDb.add).toHaveBeenCalledWith(
        'pending-reports',
        expect.objectContaining({
          id: expect.any(String),
          placeId: 'test-place',
          accessibilityStatus: 'accessible',
          note: 'Test report',
          timestamp: expect.any(Number),
          retryCount: 0,
          queueStatus: 'pending'
        })
      )
    })

    it('should throw error if not initialized', async () => {
      const uninitializedManager = new BackgroundSyncManager(mockReportService as any)

      await expect(uninitializedManager.queueReport({
        placeId: 'test',
        accessibilityStatus: 'accessible'
      })).rejects.toThrow('Background sync not initialized')
    })
  })

  describe('Sync Operations', () => {
    beforeEach(async () => {
      await syncManager.initialize()
    })

    it('should return empty array when no pending reports', async () => {
      mockDb.getAll.mockResolvedValue([])

      const results = await syncManager.syncPendingReports()

      expect(results).toEqual([])
    })

    it('should sync pending reports successfully', async () => {
      const mockReports: QueuedReport[] = [
        {
          id: 'report-1',
          placeId: 'place-1',
          accessibilityStatus: 'accessible',
          timestamp: Date.now(),
          retryCount: 0,
          queueStatus: 'pending'
        }
      ]

      mockDb.getAll.mockResolvedValue(mockReports)
      mockReportService.submitReport.mockResolvedValue({ id: 'server-report-1' })

      const results = await syncManager.syncPendingReports()

      expect(results).toHaveLength(1)
      expect(results[0]).toEqual({
        reportId: 'report-1',
        success: true,
        submittedAt: expect.any(Number),
        serverReportId: 'server-report-1'
      })
      expect(mockDb.delete).toHaveBeenCalledWith('pending-reports', 'report-1')
    })

    it('should handle sync failures with retry logic', async () => {
      const mockReports: QueuedReport[] = [
        {
          id: 'report-1',
          placeId: 'place-1',
          accessibilityStatus: 'accessible',
          timestamp: Date.now(),
          retryCount: 0,
          queueStatus: 'pending'
        }
      ]

      mockDb.getAll.mockResolvedValue(mockReports)
      mockReportService.submitReport.mockRejectedValue(new Error('Network error'))

      const results = await syncManager.syncPendingReports()

      expect(results).toHaveLength(1)
      expect(results[0]).toEqual({
        reportId: 'report-1',
        success: false,
        error: 'Network error',
        nextRetryAt: expect.any(Number)
      })
      expect(mockDb.put).toHaveBeenCalledWith(
        'pending-reports',
        expect.objectContaining({
          retryCount: 1,
          queueStatus: 'retrying'
        })
      )
    })
  })

  describe('Sync Status', () => {
    beforeEach(async () => {
      await syncManager.initialize()
    })

    it('should return correct sync status', async () => {
      const mockReports = [
        { id: '1', queueStatus: 'pending' },
        { id: '2', queueStatus: 'retrying' }
      ]
      mockDb.getAll.mockResolvedValue(mockReports)

      const status = await syncManager.getSyncStatus()

      expect(status).toEqual({
        totalPending: 2,
        lastSyncAttempt: null,
        isOnline: true,
        syncInProgress: false
      })
    })
  })

  describe('Retry Statistics', () => {
    beforeEach(async () => {
      await syncManager.initialize()
    })

    it('should calculate retry statistics correctly', async () => {
      const mockReports = [
        { queueStatus: 'pending', retryCount: 0 },
        { queueStatus: 'retrying', retryCount: 2 },
        { queueStatus: 'failed', retryCount: 5 }
      ]
      mockDb.getAll.mockResolvedValue(mockReports)

      const stats = await syncManager.getRetryStatistics()

      expect(stats).toEqual({
        pending: 1,
        retrying: 1,
        failed: 1,
        averageRetries: 2.33
      })
    })
  })

  describe('Cleanup', () => {
    beforeEach(async () => {
      await syncManager.initialize()
    })

    it('should clear all pending reports', async () => {
      await syncManager.clearPendingReports()

      expect(mockDb.clear).toHaveBeenCalledWith('pending-reports')
    })

    it('should destroy instance properly', async () => {
      await syncManager.destroy()

      expect(mockDb.close).toHaveBeenCalled()
    })
  })
})

describe('Network Status Handling', () => {
  let syncManager: BackgroundSyncManager

  beforeEach(() => {
    syncManager = new BackgroundSyncManager(mockReportService as any)
  })

  it('should handle online events', async () => {
    const syncSpy = vi.spyOn(syncManager, 'syncPendingReports').mockResolvedValue([])

    // Simulate online event
    window.dispatchEvent(new Event('online'))

    // Wait for the timeout in handleOnline
    await new Promise(resolve => setTimeout(resolve, 1100))

    expect(syncSpy).toHaveBeenCalled()
  })

  it('should handle offline events', () => {
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout')

    // Simulate offline event
    window.dispatchEvent(new Event('offline'))

    // The offline handler should clear timeouts
    expect(clearTimeoutSpy).toHaveBeenCalled()
  })
})

describe('Error Handling', () => {
  let syncManager: BackgroundSyncManager

  beforeEach(() => {
    syncManager = new BackgroundSyncManager(mockReportService as any)
  })

  it('should handle database errors gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    // Mock DB error
    vi.doMock('idb', () => ({
      openDB: vi.fn().mockRejectedValue(new Error('Database error'))
    }))

    await expect(syncManager.initialize()).rejects.toThrow()
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })

  it('should handle network errors in sync', async () => {
    await syncManager.initialize()

    const mockReports = [
      {
        id: 'report-1',
        placeId: 'place-1',
        accessibilityStatus: 'accessible',
        timestamp: Date.now(),
        retryCount: 0,
        queueStatus: 'pending'
      }
    ]

    mockDb.getAll.mockResolvedValue(mockReports)
    mockReportService.submitReport.mockRejectedValue(new Error('Network timeout'))

    const results = await syncManager.syncPendingReports()

    expect(results[0].success).toBe(false)
    expect(results[0].error).toBe('Network timeout')
  })
})