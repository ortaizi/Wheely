// This file configures the initialization of Sentry on the browser/client side.
// The config you add here will be used whenever a user loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

// Only initialize Sentry in production
if (process.env.NODE_ENV === 'production') {
  Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Performance Monitoring
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  // Release Health
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE || 'development',
  environment: process.env.NODE_ENV || 'development',

  // Session Replay
  replaysSessionSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 0.2,
  replaysOnErrorSampleRate: 1.0,

  // Debug mode for development - only enable with debug builds
  debug: process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_SENTRY_DEBUG === 'true',

  // Privacy and PII protection
  beforeSend(event, hint) {
    // Filter out sensitive information
    if (event.request?.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.cookie;
    }

    // Filter out non-essential errors in production
    if (process.env.NODE_ENV === 'production') {
      // Skip ResizeObserver errors (common browser quirk)
      if (event.exception?.values?.[0]?.value?.includes('ResizeObserver')) {
        return null;
      }

      // Skip non-actionable network errors
      if (event.exception?.values?.[0]?.type === 'NetworkError') {
        return null;
      }
    }

    return event;
  },

  // Enhanced error filtering
  ignoreErrors: [
    // Browser quirks and extensions
    'ResizeObserver loop limit exceeded',
    'ResizeObserver loop completed with undelivered notifications',
    'ChunkLoadError',
    'Loading chunk',
    'Loading CSS chunk',

    // Network issues
    'NetworkError',
    'Failed to fetch',
    'ERR_NETWORK',
    'ERR_INTERNET_DISCONNECTED',

    // Browser extensions
    'extension',
    'chrome-extension',
    'moz-extension',

    // Third-party scripts
    'google',
    'facebook',
    'twitter',

    // Common user errors
    'Non-Error promise rejection',
    'AbortError',
  ],

  // User context (privacy-safe)
  initialScope: {
    tags: {
      component: 'client',
      platform: 'web',
      accessibility: 'enabled',
      rtl_support: 'hebrew',
    },
  },

  // Integration configuration
  integrations: [
    // Note: Replay and BrowserTracing integrations are automatically included in v10+
    // No need to manually configure them unless customization is needed
  ],
  });
}

// Export router hook as required by Sentry (only when Sentry is available)
export const onRouterTransitionStart = process.env.NODE_ENV === 'production'
  ? Sentry.captureRouterTransitionStart
  : undefined;