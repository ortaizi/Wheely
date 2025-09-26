/**
 * Type definitions for offline functionality and background sync
 */

/**
 * Report queued for offline submission
 */
export interface QueuedReport {
  id: string
  placeId: string
  accessibilityStatus: 'accessible' | 'partial' | 'not_accessible'
  note?: string
  photoFile?: File
  timestamp: number
  retryCount: number
  queueStatus: 'pending' | 'retrying' | 'failed'
}

/**
 * Result of a sync operation
 */
export interface SyncResult {
  reportId: string
  success: boolean
  submittedAt?: number
  serverReportId?: string
  error?: string
  nextRetryAt?: number
}

/**
 * Current sync status
 */
export interface SyncStatus {
  totalPending: number
  lastSyncAttempt: number | null
  isOnline: boolean
  syncInProgress: boolean
}

/**
 * Offline storage configuration
 */
export interface OfflineConfig {
  dbName: string
  version: number
  maxStorageSize: number // in MB
  maxRetries: number
  baseRetryDelay: number // milliseconds
}

/**
 * Network status information
 */
export interface NetworkStatus {
  isOnline: boolean
  connectionType?: 'wifi' | 'cellular' | 'ethernet' | 'unknown'
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g'
  downlink?: number // Mbps
  rtt?: number // milliseconds
}

/**
 * Cache strategy for different resource types
 */
export interface CacheStrategy {
  strategy: 'cache-first' | 'network-first' | 'cache-only' | 'network-only' | 'stale-while-revalidate'
  maxAge: number // seconds
  maxEntries?: number
}

/**
 * PWA cache configuration
 */
export interface CacheConfig {
  appShell: CacheStrategy
  mapTiles: CacheStrategy
  apiData: CacheStrategy
  images: CacheStrategy
  fonts: CacheStrategy
}

/**
 * Service worker message types
 */
export interface ServiceWorkerMessage {
  type: 'SYNC_COMPLETE' | 'CACHE_UPDATE' | 'OFFLINE_STATUS' | 'SYNC_FAILED'
  data?: any
  timestamp: number
}

/**
 * Offline queue management
 */
export interface OfflineQueue {
  add(item: QueuedReport): Promise<void>
  getAll(): Promise<QueuedReport[]>
  remove(id: string): Promise<void>
  clear(): Promise<void>
  size(): Promise<number>
}

/**
 * Background sync event
 */
export interface BackgroundSyncEvent {
  tag: string
  lastChance: boolean
}

/**
 * Offline data conflict resolution
 */
export interface ConflictResolution {
  strategy: 'client-wins' | 'server-wins' | 'merge' | 'user-choice'
  timestamp: number
  clientData: any
  serverData: any
}

/**
 * Sync metrics for monitoring
 */
export interface SyncMetrics {
  totalSynced: number
  totalFailed: number
  averageLatency: number
  lastSyncTime: number
  queueSize: number
  retryDistribution: Record<number, number>
}

export default {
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
}