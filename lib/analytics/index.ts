/**
 * Analytics Module Entry Point
 *
 * Exports all analytics functionality for the Rolly MVP
 * Provides centralized access to tracking capabilities
 */

// Core analytics service
export { analytics, MixpanelAnalytics } from './mixpanel';

// React hooks for component tracking
export {
  usePageTracking,
  usePlaceTracking,
  useReportTracking,
  useMapTracking,
  useAccessibilityTracking,
  usePWATracking,
  useUserTracking,
  useErrorTracking,
  useTrustTracking,
  useAccessibilityPreferences,
} from './hooks';

// Provider and privacy components
export {
  AnalyticsProvider,
  ConsentBanner,
  useAnalytics,
  useConsentBanner,
} from './provider';

// TypeScript types
export type {
  UserProperties,
  PlaceEvent,
  ReportEvent,
  MapEvent,
  PerformanceEvent,
} from './mixpanel';

/**
 * Quick setup guide:
 *
 * 1. Add environment variables:
 *    NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN=your_token
 *    NEXT_PUBLIC_ENABLE_ANALYTICS=true
 *
 * 2. Wrap your app with AnalyticsProvider:
 *    ```tsx
 *    import { AnalyticsProvider } from '@/lib/analytics';
 *
 *    export default function RootLayout({ children }) {
 *      return (
 *        <AnalyticsProvider requireConsent={true}>
 *          {children}
 *        </AnalyticsProvider>
 *      );
 *    }
 *    ```
 *
 * 3. Use hooks in components:
 *    ```tsx
 *    import { usePlaceTracking } from '@/lib/analytics';
 *
 *    export function PlaceCard({ place }) {
 *      const { trackPlaceViewed } = usePlaceTracking();
 *
 *      const handleClick = () => {
 *        trackPlaceViewed(place, 'list');
 *      };
 *
 *      return <div onClick={handleClick}>...</div>;
 *    }
 *    ```
 */