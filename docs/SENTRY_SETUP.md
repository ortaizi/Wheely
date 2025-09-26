# Sentry Error Tracking Setup - Rolly Wheelchair Accessibility Platform

This document outlines the comprehensive error tracking implementation using Sentry for the wheelchair accessibility platform.

## Overview

Sentry has been integrated to provide real-time error tracking, performance monitoring, and issue management with accessibility-specific context and Hebrew/RTL support.

## Architecture

### 1. Core Components

- **Instrumentation File** (`instrumentation.ts`): Next.js server/edge runtime initialization
- **Client Configuration** (`sentry.client.config.ts`): Browser-side error tracking
- **Error Boundary** (`components/error-boundary/AccessibilityErrorBoundary.tsx`): React error boundaries with Hebrew fallbacks
- **Error Tracking Service** (`lib/monitoring/error-tracking.ts`): Centralized error handling utilities
- **API Middleware** (`lib/middleware/error-tracking-middleware.ts`): API route error tracking
- **Global Error Handler** (`app/global-error.tsx`): Next.js App Router global error handling

### 2. Configuration Files

```typescript
// Environment Variables Required
NEXT_PUBLIC_SENTRY_DSN=https://your_dsn@sentry.io/project_id
SENTRY_DSN=https://your_dsn@sentry.io/project_id
SENTRY_ORG=your_organization
SENTRY_PROJECT=your_project
SENTRY_AUTH_TOKEN=your_auth_token
NEXT_PUBLIC_SENTRY_RELEASE=wheelchair-accessibility-platform@1.0.0
SENTRY_RELEASE=wheelchair-accessibility-platform@1.0.0
```

## Features

### 1. Accessibility-Specific Error Tracking

- **Custom Error Classes**: `AccessibilityReportError`, `MapLoadError`, `GeolocationError`, `OfflineSyncError`
- **Contextual Information**: Place IDs, accessibility status, user locations, trust scores
- **Hebrew Error Messages**: RTL-compatible error displays with Hebrew translations

### 2. Performance Monitoring

- **Performance Tracking**: API response times, map loading, report submissions
- **Resource Monitoring**: Memory usage, bundle size, Core Web Vitals
- **Transaction Sampling**: Smart sampling for production environments

### 3. Privacy Protection

- **Data Sanitization**: Automatic removal of PII, authentication tokens, and sensitive headers
- **GDPR Compliance**: Configurable data collection with user consent
- **Hebrew Language Support**: Native RTL and Hebrew error messaging

### 4. Error Classification

```typescript
// Error Categories
error_category: 'accessibility' | 'api' | 'performance' | 'security'
platform_feature: 'map_interaction' | 'report_submission' | 'place_details'
error_severity: 'error' | 'warning' | 'info'
```

### 5. Production Optimization

- **Intelligent Sampling**: Lower sampling rates for routine operations
- **Critical Path Protection**: Always capture accessibility-related errors
- **Source Map Management**: Hidden source maps with debug symbol uploads

## Usage Examples

### 1. Basic Error Tracking

```typescript
import { trackError, AccessibilityErrorContext } from '@/lib/monitoring/error-tracking';

try {
  await submitAccessibilityReport(reportData);
} catch (error) {
  trackError(error, {
    placeId: 'place-123',
    userId: 'user-456',
    accessibilityStatus: 'accessible',
    location: { lat: 32.0853, lng: 34.7818 },
  });
}
```

### 2. Performance Tracking

```typescript
import { trackPerformance } from '@/lib/monitoring/error-tracking';

const startTime = Date.now();
await loadMapData();
const duration = Date.now() - startTime;

trackPerformance('map_load', duration, {
  resourceCount: mapTiles.length,
  memoryUsage: performance.memory?.usedJSHeapSize,
});
```

### 3. User Action Tracking

```typescript
import { trackUserAction } from '@/lib/monitoring/error-tracking';

// Track successful report submission
trackUserAction('submit_accessibility_report', {
  placeId: 'place-123',
  accessibilityStatus: 'accessible',
}, true);

// Track failed action
trackUserAction('upload_photo', {
  reportId: 'report-456',
}, false);
```

### 4. API Error Handling

```typescript
import { withErrorTracking } from '@/lib/middleware/error-tracking-middleware';

export const POST = withErrorTracking(
  async (req) => {
    // Your API logic here
    return NextResponse.json({ success: true });
  },
  {
    endpoint: '/api/reports',
    requireAuth: true,
  }
);
```

### 5. React Error Boundaries

```tsx
import { AccessibilityErrorBoundary } from '@/components/error-boundary/AccessibilityErrorBoundary';

function MapComponent() {
  return (
    <AccessibilityErrorBoundary
      context={{
        placeId: 'place-123',
        location: { lat: 32.0853, lng: 34.7818 },
      }}
      resetOnPropsChange={true}
    >
      <MapboxMap />
    </AccessibilityErrorBoundary>
  );
}
```

## Error Context Schema

### Accessibility Error Context
```typescript
interface AccessibilityErrorContext {
  placeId?: string;           // Place identifier
  reportId?: string;          // Report identifier
  userId?: string;            // User identifier (hashed)
  accessibilityStatus?: 'accessible' | 'partial' | 'not_accessible';
  location?: {                // Geographic context
    lat: number;
    lng: number;
  };
  userAgent?: string;         // Browser/device info
  language?: string;          // Interface language
}
```

### Performance Context
```typescript
interface PerformanceContext {
  operation: string;          // Operation name
  duration?: number;          // Duration in milliseconds
  resourceCount?: number;     // Number of resources loaded
  memoryUsage?: number;       // Memory usage in bytes
}
```

## Sentry Dashboard Organization

### 1. Tags for Filtering
- `platform`: wheelchair_accessibility
- `target_audience`: wheelchair_users
- `language_support`: hebrew_rtl
- `error_category`: accessibility, api, performance
- `platform_feature`: map_interaction, report_submission, place_details

### 2. Custom Contexts
- `accessibility`: Place and status information
- `performance`: Timing and resource metrics
- `user_action`: User interaction tracking
- `api_request`: API call details

### 3. Fingerprinting Strategy
- Error type + message + context (place/user/action)
- Performance issues grouped by operation and duration ranges
- API errors grouped by endpoint and status code

## Deployment Considerations

### 1. Environment Configuration

**Development:**
- Full error details and stack traces
- 100% transaction sampling
- Debug mode enabled
- Console logging

**Staging:**
- Reduced sampling (50%)
- Error details without stack traces
- Performance monitoring enabled

**Production:**
- Minimal sampling (10% general, 100% critical)
- PII scrubbing enabled
- Source maps hidden
- Release tracking

### 2. Performance Impact

- **Bundle Size**: ~50KB additional (client)
- **Runtime Overhead**: <2ms per transaction
- **Memory Usage**: ~1MB for error queue
- **Network Impact**: Batched uploads, compression enabled

### 3. Security Measures

- **Header Sanitization**: Authorization, cookies, API keys removed
- **Request Data Filtering**: Passwords, tokens, sensitive fields removed
- **User Context**: Only hashed/anonymous identifiers
- **CSP Compliance**: Sentry domains whitelisted

## Monitoring Alerts

### 1. Critical Alerts
- Accessibility report submission failures >5%
- Map loading failures >10%
- API response time >2 seconds
- Error rate >1% for critical paths

### 2. Performance Alerts
- Core Web Vitals degradation
- Memory leaks (heap growth >100MB)
- Bundle size increases >10%
- Accessibility compliance violations

## Troubleshooting

### 1. Common Issues

**Sentry not initializing:**
- Check environment variables
- Verify DSN format
- Confirm Next.js instrumentation is enabled

**Missing error context:**
- Ensure error boundaries wrap components
- Verify context is passed to tracking functions
- Check scope isolation in async operations

**Performance impact:**
- Review sampling rates
- Optimize error filtering
- Check bundle splitting

### 2. Debug Commands

```bash
# Test Sentry configuration
npm run build

# Check source maps upload
SENTRY_LOG_LEVEL=debug npm run build

# Validate environment
npm run validate:environment
```

## Integration with Other Systems

### 1. Analytics Integration
- Error events tracked in Mixpanel
- User journey correlation
- Accessibility usage patterns

### 2. Supabase Integration
- Database error correlation
- RLS policy violation tracking
- Real-time subscription errors

### 3. CI/CD Integration
- Release tracking
- Source map uploads
- Performance regression detection

## Accessibility Compliance

### 1. WCAG 2.1 AA Compliance
- Error messages in Hebrew and English
- High contrast error displays
- Screen reader compatible error announcements
- Keyboard navigation for error actions

### 2. Hebrew/RTL Support
- Error boundaries with RTL layouts
- Hebrew error messages
- Culturally appropriate error icons
- RTL-aware error positioning

## Maintenance

### 1. Regular Tasks
- Review error patterns monthly
- Update error filtering rules
- Monitor performance impact
- Clean up resolved fingerprints

### 2. Updates
- Keep Sentry SDK updated
- Review new features for accessibility
- Update error classifications
- Optimize sampling strategies

---

**Status**: ✅ Implemented and configured for wheelchair accessibility platform
**Last Updated**: September 2025
**Next Review**: Monthly error pattern analysis