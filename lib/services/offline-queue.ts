/**
 * Offline Queue Service
 *
 * Manages queuing of user reports when offline and automatic
 * syncing when connection is restored.
 */

import { supabase } from '@/lib/supabase/client'

export interface QueuedReport {
  id: string
  timestamp: number
  data: ReportData
  status: 'pending' | 'syncing' | 'failed' | 'completed'
  retryCount: number
  lastError?: string
}

export interface ReportData {
  place_id?: string
  place_name: string
  address: string
  category: string
  lat: number
  lng: number
  accessibility_status: 'accessible' | 'partial' | 'not-accessible'
  description?: string
  photo_url?: string
  user_email?: string
}

class OfflineQueueService {
  private readonly STORAGE_KEY = 'rolly_offline_queue'
  private readonly MAX_RETRIES = 3
  private isSyncing = false
  private syncListeners: Set<(queue: QueuedReport[]) => void> = new Set()

  constructor() {
    // Listen for online/offline events
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline.bind(this))
      window.addEventListener('offline', this.handleOffline.bind(this))

      // Check and sync on initialization
      if (navigator.onLine) {
        this.syncQueue()
      }
    }
  }

  /**
   * Add a report to the offline queue
   */
  async addReport(report: ReportData): Promise<{ queued: boolean; id: string }> {
    const queuedReport: QueuedReport = {
      id: this.generateId(),
      timestamp: Date.now(),
      data: report,
      status: 'pending',
      retryCount: 0
    }

    // If online, try to submit directly
    if (navigator.onLine) {
      try {
        const result = await this.submitReport(report)
        if (result.success) {
          return { queued: false, id: result.id }
        }
      } catch (error) {
        console.log('Direct submission failed, queuing for later:', error)
      }
    }

    // Queue for later submission
    await this.storeReport(queuedReport)
    this.notifyListeners()

    return { queued: true, id: queuedReport.id }
  }

  /**
   * Submit a report to the server
   */
  private async submitReport(report: ReportData): Promise<{ success: boolean; id?: string }> {
    try {
      const { data, error } = await supabase
        .from('reports')
        .insert([{
          ...report,
          created_at: new Date().toISOString()
        }])
        .select('id')
        .single()

      if (error) throw error

      return { success: true, id: data.id }
    } catch (error) {
      console.error('Failed to submit report:', error)
      return { success: false }
    }
  }

  /**
   * Store a report in local storage
   */
  private async storeReport(report: QueuedReport): Promise<void> {
    const queue = await this.getQueue()
    queue.push(report)
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue))
  }

  /**
   * Get all queued reports
   */
  async getQueue(): Promise<QueuedReport[]> {
    if (typeof window === 'undefined') return []

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY)
      return stored ? JSON.parse(stored) : []
    } catch (error) {
      console.error('Failed to read offline queue:', error)
      return []
    }
  }

  /**
   * Update a specific report in the queue
   */
  private async updateReport(id: string, updates: Partial<QueuedReport>): Promise<void> {
    const queue = await this.getQueue()
    const index = queue.findIndex(r => r.id === id)

    if (index !== -1) {
      queue[index] = { ...queue[index], ...updates }
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue))
      this.notifyListeners()
    }
  }

  /**
   * Remove a report from the queue
   */
  private async removeReport(id: string): Promise<void> {
    const queue = await this.getQueue()
    const filtered = queue.filter(r => r.id !== id)
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered))
    this.notifyListeners()
  }

  /**
   * Sync all pending reports when online
   */
  async syncQueue(): Promise<{ synced: number; failed: number }> {
    if (this.isSyncing || !navigator.onLine) {
      return { synced: 0, failed: 0 }
    }

    this.isSyncing = true
    const queue = await this.getQueue()
    const pending = queue.filter(r => r.status === 'pending' || r.status === 'failed')

    let synced = 0
    let failed = 0

    for (const report of pending) {
      // Update status to syncing
      await this.updateReport(report.id, { status: 'syncing' })

      try {
        const result = await this.submitReport(report.data)

        if (result.success) {
          // Remove from queue on success
          await this.removeReport(report.id)
          synced++
        } else {
          throw new Error('Submission failed')
        }
      } catch (error) {
        const retryCount = report.retryCount + 1

        if (retryCount >= this.MAX_RETRIES) {
          // Mark as permanently failed after max retries
          await this.updateReport(report.id, {
            status: 'failed',
            retryCount,
            lastError: error instanceof Error ? error.message : 'Unknown error'
          })
        } else {
          // Mark for retry
          await this.updateReport(report.id, {
            status: 'pending',
            retryCount,
            lastError: error instanceof Error ? error.message : 'Unknown error'
          })
        }

        failed++
      }
    }

    this.isSyncing = false
    return { synced, failed }
  }

  /**
   * Clear all completed reports from the queue
   */
  async clearCompleted(): Promise<void> {
    const queue = await this.getQueue()
    const filtered = queue.filter(r => r.status !== 'completed')
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered))
    this.notifyListeners()
  }

  /**
   * Clear entire queue
   */
  async clearAll(): Promise<void> {
    localStorage.removeItem(this.STORAGE_KEY)
    this.notifyListeners()
  }

  /**
   * Subscribe to queue changes
   */
  subscribe(callback: (queue: QueuedReport[]) => void): () => void {
    this.syncListeners.add(callback)

    // Return unsubscribe function
    return () => {
      this.syncListeners.delete(callback)
    }
  }

  /**
   * Notify all listeners of queue changes
   */
  private async notifyListeners(): Promise<void> {
    const queue = await this.getQueue()
    this.syncListeners.forEach(listener => listener(queue))
  }

  /**
   * Handle coming online
   */
  private handleOnline(): void {
    console.log('Connection restored, syncing offline queue...')
    this.syncQueue().then(({ synced, failed }) => {
      if (synced > 0) {
        console.log(`Successfully synced ${synced} reports`)
      }
      if (failed > 0) {
        console.log(`Failed to sync ${failed} reports`)
      }
    })
  }

  /**
   * Handle going offline
   */
  private handleOffline(): void {
    console.log('Connection lost, reports will be queued')
  }

  /**
   * Generate unique ID for queued reports
   */
  private generateId(): string {
    return `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get queue statistics
   */
  async getStatistics(): Promise<{
    total: number
    pending: number
    syncing: number
    failed: number
    completed: number
  }> {
    const queue = await this.getQueue()

    return {
      total: queue.length,
      pending: queue.filter(r => r.status === 'pending').length,
      syncing: queue.filter(r => r.status === 'syncing').length,
      failed: queue.filter(r => r.status === 'failed').length,
      completed: queue.filter(r => r.status === 'completed').length
    }
  }
}

// Export singleton instance
export const offlineQueue = new OfflineQueueService()

// Export hook for React components
import { useEffect, useState } from 'react'

export function useOfflineQueue() {
  const [queue, setQueue] = useState<QueuedReport[]>([])
  const [statistics, setStatistics] = useState({
    total: 0,
    pending: 0,
    syncing: 0,
    failed: 0,
    completed: 0
  })

  useEffect(() => {
    // Load initial queue
    offlineQueue.getQueue().then(setQueue)
    offlineQueue.getStatistics().then(setStatistics)

    // Subscribe to changes
    const unsubscribe = offlineQueue.subscribe((updatedQueue) => {
      setQueue(updatedQueue)
      offlineQueue.getStatistics().then(setStatistics)
    })

    return unsubscribe
  }, [])

  return {
    queue,
    statistics,
    addReport: offlineQueue.addReport.bind(offlineQueue),
    syncQueue: offlineQueue.syncQueue.bind(offlineQueue),
    clearCompleted: offlineQueue.clearCompleted.bind(offlineQueue),
    clearAll: offlineQueue.clearAll.bind(offlineQueue)
  }
}