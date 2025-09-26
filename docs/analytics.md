# Analytics Implementation Guide

## Overview

The Rolly MVP includes a comprehensive analytics implementation using Mixpanel, designed with accessibility-first principles and strict privacy compliance. This document outlines the analytics architecture, usage patterns, and privacy considerations.

## Architecture

### Core Components

1. **MixpanelAnalytics** (`lib/analytics/mixpanel.ts`)
   - Main analytics service class
   - Handles event tracking, user identification, and privacy controls
   - Supports accessibility-focused event taxonomy

2. **React Hooks** (`lib/analytics/hooks.ts`)
   - Component-level analytics integration
   - Automatic tracking for common patterns
   - Type-safe event tracking

3. **AnalyticsProvider** (`lib/analytics/provider.tsx`)
   - React context provider for analytics state
   - Privacy consent management
   - GDPR/PPL compliance features

4. **Configuration** (`lib/analytics/config.ts`)
   - Environment-specific settings
   - Privacy mode configurations
   - Event categorization and retention policies

## Key Features

### Accessibility-First Analytics

- **Comprehensive Accessibility Tracking**: Events for screen reader usage, high contrast mode, reduced motion preferences
- **Hebrew/RTL Support**: Language switching analytics and RTL layout interaction tracking
- **Trust System Analytics**: Weighted scoring and community data quality metrics
- **Wheelchair Accessibility Focus**: Specialized events for accessibility status reporting and verification

### Privacy Compliance

- **GDPR/PPL Compliant**: Requires explicit consent, respects Do Not Track
- **Data Minimization**: Only collects necessary data for app improvement
- **EU Data Residency**: Uses EU Mixpanel endpoints
- **Configurable Privacy Modes**: Strict, balanced, and minimal data collection levels
- **Automatic Data Sanitization**: Removes PII and sensitive information

### Performance & Reliability

- **Offline Support**: Queues events when offline, syncs when reconnected
- **Error Resilience**: Graceful degradation when analytics fails
- **Configurable Sampling**: Environment-specific event sampling rates
- **Bundle Size Optimization**: Lazy loading of analytics libraries

## Configuration

### Environment Variables

```env
# Analytics Configuration
NEXT_PUBLIC_ENABLE_ANALYTICS=true
NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN=your_mixpanel_project_token
NEXT_PUBLIC_APP_VERSION=1.0.0
NEXT_PUBLIC_ENVIRONMENT=production
```

### Environment-Specific Settings

#### Development
- Debug mode enabled
- No consent required
- Full event tracking
- Localhost domain allowlist

#### Staging
- Debug mode enabled
- Consent required
- 50% event sampling
- Staging domain allowlist

#### Production
- Debug mode disabled
- Consent required
- Full event sampling
- Production domain allowlist
- Strict privacy mode

## Event Taxonomy

### Essential Events (Always Tracked)
- `app_error`: JavaScript errors and exceptions
- `performance_metric`: Core Web Vitals and performance data
- `security_event`: Authentication and security-related events

### Functional Events (Require Basic Consent)
- `page_view`: Page navigation tracking
- `accessibility_feature_used`: Accessibility preference changes
- `place_viewed`: Place detail interactions
- `report_submitted`: Accessibility report submissions

### Analytics Events (Require Analytics Consent)
- `search_performed`: Search queries and results
- `filter_applied`: Map and list filtering usage
- `map_interaction`: Map zooming, panning, clustering
- `trust_score_calculated`: Data quality algorithm tracking

### Marketing Events (Require Marketing Consent)
- `campaign_click`: Marketing campaign interactions
- `referrer_tracked`: Traffic source analysis
- `conversion_event`: Goal completion tracking

## Usage Examples

### Basic Integration

```tsx
import { AnalyticsProvider } from '@/lib/analytics';

export default function RootLayout({ children }) {
  return (
    <AnalyticsProvider requireConsent={true}>
      {children}
    </AnalyticsProvider>
  );
}
```

### Component-Level Tracking

```tsx
import { usePlaceTracking } from '@/lib/analytics';

export function PlaceCard({ place }) {
  const { trackPlaceViewed } = usePlaceTracking();

  const handleClick = () => {
    trackPlaceViewed(place, 'list');
  };

  return (
    <div onClick={handleClick}>
      {place.name}
    </div>
  );
}
```

### Map Interaction Tracking

```tsx
import { useMapAnalytics } from '@/components/analytics/AnalyticsIntegration';

export function MapboxMap() {
  const { trackMapView, trackMapZoom } = useMapAnalytics();

  const handleMapMove = (mapState) => {
    trackMapView(mapState);
  };

  const handleMapZoom = (zoomLevel, mapState) => {
    trackMapZoom(zoomLevel, mapState);
  };

  // Map implementation...
}
```

### User Authentication Tracking

```tsx
import { useAuthAnalytics } from '@/components/analytics/AnalyticsIntegration';

export function SignUpForm() {
  const { trackUserSignUp, identifyUserSession } = useAuthAnalytics();

  const handleSignUp = async (method: 'google' | 'email') => {
    trackUserSignUp(method);

    const user = await signUp(method);
    identifyUserSession(user);
  };

  // Form implementation...
}
```

## Privacy Features

### Consent Management

```tsx
import { useConsentBanner, ConsentBanner } from '@/lib/analytics';

export function App() {
  const { showBanner, handleAccept, handleDecline } = useConsentBanner();

  return (
    <div>
      {/* App content */}

      {showBanner && (
        <ConsentBanner
          onAccept={handleAccept}
          onDecline={handleDecline}
          language="he"
        />
      )}
    </div>
  );
}
```

### Manual Privacy Controls

```tsx
import { useAnalytics } from '@/lib/analytics';

export function PrivacySettings() {
  const { isEnabled, enable, disable, hasConsent } = useAnalytics();

  return (
    <div>
      <label>
        <input
          type="checkbox"
          checked={hasConsent}
          onChange={(e) => e.target.checked ? enable() : disable()}
        />
        Enable Analytics
      </label>
    </div>
  );
}
```

## Event Reference

### Accessibility-Specific Events

#### `accessibility_feature_used`
Tracks usage of accessibility features like screen readers, high contrast mode, or reduced motion.

```typescript
analytics.trackAccessibilityFeatureUsed({
  feature: 'screen_reader',
  enabled: true,
  user_agent_supports: true,
});
```

#### `language_changed`
Tracks language switching between Hebrew and English.

```typescript
analytics.trackLanguageChanged({
  from: 'en',
  to: 'he',
  method: 'manual'
});
```

#### `place_viewed`
Tracks when users view place details with accessibility information.

```typescript
analytics.trackPlaceViewed({
  place_id: 'place-123',
  place_name: 'Central Cafe',
  category: 'cafe',
  accessibility_status: 'accessible',
  confidence_score: 0.85,
  location: { latitude: 32.0853, longitude: 34.7818 },
  source: 'map_pin'
});
```

#### `report_submitted`
Tracks accessibility report submissions with trust weighting context.

```typescript
analytics.trackReportSubmitted({
  report_id: 'report-456',
  place_id: 'place-123',
  place_name: 'Central Cafe',
  category: 'cafe',
  accessibility_status: 'partial',
  previous_status: 'accessible',
  has_photo: true,
  note_length: 150,
  submission_method: 'online',
  // ... location and other fields
});
```

### Performance Events

#### `performance_metric`
Tracks Core Web Vitals and custom performance metrics.

```typescript
analytics.trackPerformanceMetric({
  metric_name: 'LCP',
  value: 1500,
  rating: 'good',
  navigation_type: 'navigate'
});
```

### Error Events

#### `error_occurred`
Tracks JavaScript errors and exceptions with context.

```typescript
analytics.trackErrorOccurred({
  error_type: 'javascript',
  error_message: 'Cannot read property of undefined',
  user_agent: navigator.userAgent,
  page_url: window.location.href,
  stack_trace: error.stack // Only in development
});
```

## Testing

### Unit Tests

```bash
npm run test -- tests/analytics/
```

### Integration Tests

```bash
npm run test:e2e -- tests/e2e/analytics/
```

### Privacy Compliance Tests

```bash
npm run test -- tests/analytics/privacy.test.ts
```

## Best Practices

### Event Naming
- Use descriptive, action-based names: `place_viewed`, `report_submitted`
- Include context: `map_interaction`, `accessibility_feature_used`
- Follow consistent naming patterns across the app

### Property Design
- Include relevant context but avoid PII
- Use structured data for complex properties
- Maintain consistent property names across events

### Privacy Considerations
- Always check consent before tracking
- Minimize data collection to what's necessary
- Regularly review and clean up old events
- Document all tracked data and its purpose

### Performance
- Use hooks for automatic tracking where possible
- Batch events when tracking multiple actions
- Consider sampling for high-frequency events
- Monitor analytics bundle size impact

## Monitoring & Observability

### Analytics Health Metrics
- Event delivery rate
- Error rates by event type
- Consent grant/decline rates
- Performance impact metrics

### Data Quality Checks
- Event schema validation
- Missing property detection
- Anomaly detection for event volumes
- User journey completeness

### Privacy Compliance Monitoring
- Consent coverage rates
- Data retention compliance
- PII detection in event properties
- Cross-border data transfer logging

## Troubleshooting

### Common Issues

1. **Events Not Appearing in Mixpanel**
   - Check environment variables
   - Verify consent has been granted
   - Check browser network tab for blocked requests
   - Validate Mixpanel project token

2. **Consent Banner Not Showing**
   - Check localStorage for existing consent
   - Verify AnalyticsProvider is wrapping the app
   - Check console for JavaScript errors

3. **Performance Impact**
   - Monitor bundle size after changes
   - Check for memory leaks in analytics tracking
   - Verify event batching is working correctly

### Debug Mode

Enable debug mode in development:

```env
NEXT_PUBLIC_ENVIRONMENT=development
```

This will:
- Log all events to console
- Show detailed analytics state
- Provide additional error information
- Skip consent requirements for easier testing

## Migration & Updates

### Version Updates
- Test analytics functionality after Mixpanel library updates
- Validate event schemas remain compatible
- Update TypeScript types as needed

### Schema Changes
- Add new properties gradually with fallbacks
- Maintain backward compatibility when possible
- Document all schema changes in changelog

### Privacy Regulation Updates
- Review consent mechanisms regularly
- Update retention policies as needed
- Audit event properties for compliance
- Update privacy documentation

## Support & Resources

- [Mixpanel Documentation](https://docs.mixpanel.com/)
- [GDPR Compliance Guide](https://gdpr.eu/)
- [Israel Privacy Protection Law](https://www.gov.il/en/departments/the_privacy_protection_authority)
- [Web Accessibility Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

For implementation questions or issues, refer to the analytics test files in `tests/analytics/` for comprehensive examples and edge cases.