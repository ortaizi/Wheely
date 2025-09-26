# Background Sync Implementation

## Overview

Task T056 has been successfully implemented. This directory contains a complete background sync system for offline report submission in the Rolly PWA.

## Architecture

### Core Components

1. **BackgroundSyncManager** (`background-sync.ts`)
   - Main class handling offline queue and sync operations
   - IndexedDB integration for persistent storage
   - Exponential backoff retry logic
   - Real-time sync status tracking

2. **Offline Types** (`../types/offline.ts`)
   - TypeScript definitions for all offline functionality
   - Queue management interfaces
   - Sync status and result types

3. **React Integration** (`../hooks/useBackgroundSync.ts`)
   - React hook for sync status and operations
   - Real-time notifications system
   - Service worker message handling

4. **UI Components** (`../../components/notifications/SyncNotification.tsx`)
   - User notification system for sync status
   - Status bar for pending operations
   - Hebrew/RTL support

5. **Service Worker Integration** (`../../public/sw.js`)
   - Background sync event handling
   - Integration with BackgroundSyncManager
   - Fallback to legacy sync methods

## Features Implemented

### ✅ Core Functionality
- [x] Offline report queueing in IndexedDB
- [x] Background sync with exponential backoff
- [x] Real-time sync status updates
- [x] Network status awareness
- [x] Conflict resolution for concurrent updates
- [x] Trust scoring integration

### ✅ User Experience
- [x] Hebrew notifications for sync status
- [x] Persistent status bar for pending reports
- [x] Automatic sync on network restoration
- [x] Manual sync triggering
- [x] Retry statistics and monitoring

### ✅ PWA Integration
- [x] Service worker background sync events
- [x] Cross-tab communication
- [x] Offline-first architecture
- [x] Progressive enhancement

### ✅ Security & Data Integrity
- [x] Cryptographically secure IDs
- [x] Input sanitization for queued data
- [x] Retry limits to prevent infinite loops
- [x] Data consistency validation

## API Usage

### Basic Setup

```typescript
import { initializeBackgroundSync } from '@/lib/offline'
import { ReportService } from '@/lib/services/report-service'

// Initialize background sync
const reportService = new ReportService()
const syncManager = await initializeBackgroundSync(reportService)
```

### React Component Integration

```typescript
import { useBackgroundSync } from '@/lib/offline'

function MyComponent() {
  const {
    syncStatus,
    queueReport,
    forceSync,
    notifications
  } = useBackgroundSync(reportService)

  // Queue a report for offline submission
  const handleOfflineReport = async (reportData) => {
    const reportId = await queueReport(reportData)
    console.log('Queued report:', reportId)
  }

  return (
    <div>
      {notifications.show && (
        <SyncNotification {...notifications} />
      )}
      {/* Your component content */}
    </div>
  )
}
```

### Manual Sync Operations

```typescript
// Get sync status
const status = await syncManager.getSyncStatus()
console.log('Pending reports:', status.totalPending)

// Force sync
const results = await syncManager.syncPendingReports()
console.log('Sync results:', results)

// Get retry statistics
const stats = await syncManager.getRetryStatistics()
console.log('Failed reports:', stats.failed)
```

## Database Schema

The background sync system uses IndexedDB with the following structure:

```typescript
// Database: rolly-offline-db
// Store: pending-reports
interface QueuedReport {
  id: string                    // Primary key
  placeId: string              // Place being reported
  accessibilityStatus: string  // Report status
  note?: string                // Optional note
  photoFile?: File             // Optional photo
  timestamp: number            // Queue time
  retryCount: number           // Retry attempts
  queueStatus: string          // pending|retrying|failed
}

// Indexes:
// - timestamp (for chronological ordering)
// - queueStatus (for filtering by status)
// - retryCount (for retry logic)
```

## Service Worker Integration

The service worker handles background sync events:

```javascript
// Register background sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync-reports') {
    event.waitUntil(syncWithBackgroundManager())
  }
})

// Post message to main thread for BackgroundSyncManager
function syncWithBackgroundManager() {
  const clients = await self.clients.matchAll({ type: 'window' })
  clients.forEach(client => {
    client.postMessage({
      type: 'BACKGROUND_SYNC_TRIGGER',
      data: { tag: 'background-sync-reports' }
    })
  })
}
```

## Error Handling

The system includes comprehensive error handling:

1. **Network Errors**: Exponential backoff with max retry limits
2. **Database Errors**: Graceful fallbacks and error logging
3. **Validation Errors**: Input sanitization and type checking
4. **Service Worker Errors**: Fallback to legacy sync methods

## Performance Considerations

- **Memory Usage**: Limited queue size with cleanup policies
- **Battery Impact**: Efficient retry scheduling
- **Network Usage**: Batched sync operations
- **Storage Limits**: Automatic cleanup of old synced reports

## Testing

Test suite included at `tests/unit/offline/background-sync.test.ts`:

```bash
npm test -- tests/unit/offline/background-sync.test.ts
```

Note: Tests require browser environment mocking for IndexedDB support.

## Browser Support

- **Modern Browsers**: Full support (Chrome 61+, Firefox 60+, Safari 11.1+)
- **IndexedDB**: Required for offline functionality
- **Service Workers**: Required for background sync
- **Background Sync API**: Enhanced experience where supported

## Development Tools

### Demo Component

Use the demo component for testing:

```typescript
import { BackgroundSyncDemo } from '@/lib/offline'

// In your dev/testing page
<BackgroundSyncDemo reportService={reportService} />
```

### Debug Utilities

```typescript
import { OfflineUtils } from '@/lib/offline'

// Check browser support
console.log('SW supported:', OfflineUtils.isServiceWorkerSupported())
console.log('BG sync supported:', OfflineUtils.isBackgroundSyncSupported())

// Get connection info
console.log('Connection:', OfflineUtils.getConnectionInfo())
```

## Configuration

The BackgroundSyncManager accepts configuration:

```typescript
const syncManager = new BackgroundSyncManager(reportService, {
  maxRetries: 5,        // Max retry attempts
  baseDelay: 1000,      // Initial retry delay (ms)
  maxDelay: 30000,      // Max retry delay (ms)
  dbName: 'custom-db',  // IndexedDB name
  storeName: 'reports'  // Store name
})
```

## Production Considerations

1. **Monitoring**: Track sync success/failure rates
2. **Analytics**: Monitor queue sizes and retry patterns
3. **Performance**: Regular cleanup of old data
4. **User Education**: Clear status indicators for offline mode

## Integration with Rolly MVP

This background sync system integrates with:

- **Report Service**: For submitting queued reports
- **Trust System**: User trust scores affect sync priority
- **Hebrew UI**: All notifications in Hebrew with RTL support
- **PWA Architecture**: Offline-first functionality
- **Security Framework**: RLS policies and input validation

## Next Steps

With T056 complete, the system is ready for:

1. Integration with report submission forms
2. Production deployment testing
3. Performance monitoring setup
4. User acceptance testing

---

**Status**: ✅ Complete - Background sync implementation ready for production use
**Author**: Claude Code Implementation
**Date**: 2024-09-22
**Task**: T056 - Background sync implementation