/**
 * Offline Functionality Exports
 * Central export point for all offline-related functionality
 */

// Core background sync
export {
  BackgroundSyncManager,
  getBackgroundSyncManager,
  initializeBackgroundSync
} from './background-sync'

// Types
export type {
  QueuedReport,
  SyncResult,
  SyncStatus,
  OfflineConfig,
  NetworkStatus,
  CacheStrategy,
  CacheConfig,
  ServiceWorkerMessage,
  OfflineQueue,
  BackgroundSyncEvent,
  ConflictResolution,
  SyncMetrics
} from '../types/offline'

// React hooks
export { useBackgroundSync } from '../hooks/useBackgroundSync'

// UI components
export { default as SyncNotification, SyncStatusBar } from '../../components/notifications/SyncNotification'
export { default as BackgroundSyncDemo } from '../../components/debug/BackgroundSyncDemo'

// Utilities
export const OfflineUtils = {
  isOnline: () => navigator.onLine,

  // Check if service worker is available
  isServiceWorkerSupported: () => 'serviceWorker' in navigator,

  // Check if background sync is supported
  isBackgroundSyncSupported: () =>
    'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype,

  // Check if IndexedDB is available
  isIndexedDBSupported: () => 'indexedDB' in window,

  // Get connection info if available
  getConnectionInfo: () => {
    const nav = navigator as any
    if ('connection' in nav) {
      const connection = nav.connection
      return {
        effectiveType: connection.effectiveType,
        downlink: connection.downlink,
        rtt: connection.rtt,
        saveData: connection.saveData
      }
    }
    return null
  },

  // Estimate storage quota
  getStorageEstimate: async () => {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      return await navigator.storage.estimate()
    }
    return null
  }
}

// Constants
export const SYNC_EVENTS = {
  BACKGROUND_SYNC_REPORTS: 'background-sync-reports',
  OFFLINE_REPORTS_SYNC: 'offline-reports-sync'
} as const

export const SYNC_MESSAGES = {
  SYNC_TRIGGER: 'BACKGROUND_SYNC_TRIGGER',
  REPORT_SYNCED: 'REPORT_SYNCED',
  SYNC_COMPLETE: 'SYNC_COMPLETE',
  SYNC_FAILED: 'SYNC_FAILED',
  QUEUE_REPORT: 'QUEUE_REPORT',
  GET_QUEUE_STATUS: 'GET_QUEUE_STATUS'
} as const

export default {
  BackgroundSyncManager,
  getBackgroundSyncManager,
  initializeBackgroundSync,
  useBackgroundSync,
  SyncNotification,
  SyncStatusBar,
  BackgroundSyncDemo,
  OfflineUtils,
  SYNC_EVENTS,
  SYNC_MESSAGES
}