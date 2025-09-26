// Next.js instrumentation file for Sentry integration
// This file is used to register Sentry for server-side and edge runtime

export async function register() {
  // Only initialize Sentry in production
  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Import and initialize Sentry for server-side
    const Sentry = await import('@sentry/nextjs');

    Sentry.init({
      dsn: process.env.SENTRY_DSN,

      // Performance Monitoring
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

      // Release Health
      release: process.env.SENTRY_RELEASE || 'development',
      environment: process.env.NODE_ENV || 'development',

      // Debug mode for development - only enable with debug builds
      debug: process.env.NODE_ENV === 'development' && process.env.SENTRY_DEBUG === 'true',

      // Server-specific configuration
      initialScope: {
        tags: {
          component: 'server',
          platform: 'nodejs',
          feature: 'wheelchair_accessibility',
        },
      },

      // Enhanced error filtering for server
      beforeSend(event, hint) {
        // Filter out sensitive information
        if (event.request?.headers) {
          delete event.request.headers.authorization;
          delete event.request.headers.cookie;
          delete event.request.headers['x-api-key'];
        }

        // Sanitize request data
        if (event.request?.data) {
          const sanitizedData = { ...event.request.data };
          delete sanitizedData.password;
          delete sanitizedData.token;
          delete sanitizedData.apiKey;
          event.request.data = sanitizedData;
        }

        // Context for wheelchair accessibility platform
        event.contexts = {
          ...event.contexts,
          app: {
            name: 'Rolly - Wheelchair Accessibility Platform',
            version: process.env.SENTRY_RELEASE || 'development',
          },
          accessibility: {
            target_audience: 'wheelchair_users',
            language_support: 'hebrew_rtl',
            compliance: 'WCAG_2_1_AA',
          },
        };

        return event;
      },

      // Server-specific error filtering
      ignoreErrors: [
        // Database connection issues (temporary)
        'Connection refused',
        'ECONNREFUSED',
        'ETIMEDOUT',

        // Supabase temporary issues
        'rest-js',
        'supabase-js',

        // Next.js specific
        'Module not found',
        'ChunkLoadError',

        // User input validation errors (expected)
        'ValidationError',
        'ZodError',
      ],

      // Error sampling in production
      beforeSendTransaction(event) {
        // Sample routine transactions in production
        if (process.env.NODE_ENV === 'production') {
          // Always capture critical accessibility-related transactions
          if (event.transaction?.includes('/api/reports') ||
              event.transaction?.includes('/api/places') ||
              event.transaction?.includes('accessibility')) {
            return event;
          }

          // Sample other transactions at lower rate
          if (Math.random() > 0.1) {
            return null;
          }
        }

        return event;
      },
    });
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    // Import and initialize Sentry for edge runtime
    const Sentry = await import('@sentry/nextjs');

    Sentry.init({
      dsn: process.env.SENTRY_DSN,

      // Performance Monitoring for edge functions
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.05 : 1.0,

      // Release Health
      release: process.env.SENTRY_RELEASE || 'development',
      environment: process.env.NODE_ENV || 'development',

      // Debug mode for development - only enable with debug builds
      debug: process.env.NODE_ENV === 'development' && process.env.SENTRY_DEBUG === 'true',

      // Edge-specific configuration
      initialScope: {
        tags: {
          component: 'edge',
          platform: 'edge-runtime',
          feature: 'middleware_security',
        },
      },

      // Minimal error processing for edge (performance-critical)
      beforeSend(event, hint) {
        // Essential security header sanitization only
        if (event.request?.headers) {
          delete event.request.headers.authorization;
          delete event.request.headers.cookie;
        }

        return event;
      },

      // Edge-specific error filtering (minimal overhead)
      ignoreErrors: [
        // Network timeouts in edge
        'ETIMEDOUT',
        'ECONNRESET',

        // Edge runtime limitations
        'TextEncoder',
        'TextDecoder',

        // Geolocation edge cases
        'GeolocationPositionError',
      ],
    });
  }
}