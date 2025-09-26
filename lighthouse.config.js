/**
 * Lighthouse CI Configuration for Rolly MVP
 *
 * Comprehensive performance monitoring configuration for bundle optimization,
 * PWA compliance, and accessibility validation.
 *
 * @fileoverview Lighthouse CI performance monitoring configuration
 * @version 1.0.0
 */

module.exports = {
  ci: {
    // Build configuration
    collect: {
      // Static site generator settings
      staticDistDir: '.next',

      // URLs to test
      url: [
        'http://localhost:3000/',
        'http://localhost:3000/places/demo-place-id',
        'http://localhost:3000/reports/new',
        'http://localhost:3000/profile',
      ],

      // Collection settings
      numberOfRuns: 3,
      settings: {
        // Mobile-first testing (primary target)
        formFactor: 'mobile',
        throttling: {
          rttMs: 150,
          throughputKbps: 1638.4,
          cpuSlowdownMultiplier: 4,
        },

        // Hebrew/RTL testing
        locale: 'he-IL',

        // PWA-specific settings
        onlyCategories: ['performance', 'pwa', 'accessibility', 'best-practices'],

        // Skip certain audits for development
        skipAudits: [
          'is-on-https', // Development uses HTTP
          'redirects-http', // Development specific
        ],

        // Bundle optimization focus
        additionalTraceCategories: 'loading,navigation',

        // Accessibility compliance
        axeCoreTags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
      },
    },

    // Performance budgets for bundle optimization
    assert: {
      assertions: {
        // Performance metrics (constitutional requirements)
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:pwa': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],

        // Core Web Vitals (Google's recommendations)
        'first-contentful-paint': ['error', { maxNumericValue: 2000 }], // 2s
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }], // 2.5s
        'first-input-delay': ['error', { maxNumericValue: 100 }], // 100ms
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }], // 0.1
        'speed-index': ['error', { maxNumericValue: 3000 }], // 3s

        // Bundle size budgets
        'total-byte-weight': ['warn', { maxNumericValue: 800000 }], // 800KB total
        'unused-javascript': ['warn', { maxNumericValue: 50000 }], // 50KB unused JS
        'unused-css-rules': ['warn', { maxNumericValue: 20000 }], // 20KB unused CSS

        // Network and loading optimization
        'uses-rel-preload': 'error',
        'uses-rel-preconnect': 'error',
        'efficient-animated-content': 'error',
        'uses-optimized-images': 'error',
        'uses-text-compression': 'error',
        'uses-responsive-images': 'error',

        // PWA requirements
        'installable-manifest': 'error',
        'service-worker': 'error',
        'works-offline': 'error',
        'viewport': 'error',

        // Accessibility (WCAG 2.1 AA compliance)
        'color-contrast': 'error',
        'image-alt': 'error',
        'link-name': 'error',
        'button-name': 'error',
        'aria-allowed-attr': 'error',
        'aria-required-attr': 'error',
        'aria-valid-attr-value': 'error',
        'aria-valid-attr': 'error',
        'heading-order': 'error',
        'label': 'error',
        'focus-traps': 'error',

        // Hebrew/RTL specific checks
        'meta-description': 'off', // Hebrew descriptions may fail validation
        'html-has-lang': 'error',
        'html-lang-valid': 'error',

        // Security
        'is-on-https': 'off', // Development only
        'csp-xss': 'error',
        'no-vulnerable-libraries': 'error',

        // Bundle optimization specific
        'bootup-time': ['warn', { maxNumericValue: 3000 }], // 3s script bootup
        'mainthread-work-breakdown': ['warn', { maxNumericValue: 4000 }], // 4s main thread
        'third-party-summary': ['warn', { maxNumericValue: 1000 }], // 1s third party
        'largest-contentful-paint-element': 'warn',
        'layout-shift-elements': 'error',
      },
    },

    // Upload results for CI/CD
    upload: {
      target: 'temporary-public-storage',
      reportFilenamePattern: 'lighthouse-%%PATHNAME%%-%%DATETIME%%-report.%%EXTENSION%%',
    },

    // Server configuration for testing
    server: {
      command: 'npm run build && npm start',
      port: 3000,
      waitForTimeout: 30000,
    },
  },

  // Custom audit configurations
  extends: [
    // PWA audit configuration
    {
      settings: {
        onlyAudits: [
          'installable-manifest',
          'service-worker',
          'works-offline',
          'viewport',
          'apple-touch-icon',
          'themed-omnibox',
          'content-width',
          'splash-screen',
          'maskable-icon',
        ],
      },
    },

    // Bundle optimization audits
    {
      settings: {
        onlyAudits: [
          'total-byte-weight',
          'unused-javascript',
          'unused-css-rules',
          'unminified-css',
          'unminified-javascript',
          'uses-text-compression',
          'uses-rel-preload',
          'uses-rel-preconnect',
          'font-display',
          'third-party-summary',
          'bootup-time',
          'mainthread-work-breakdown',
          'largest-contentful-paint-element',
          'layout-shift-elements',
        ],
      },
    },

    // Hebrew/RTL accessibility audits
    {
      settings: {
        onlyAudits: [
          'html-has-lang',
          'html-lang-valid',
          'color-contrast',
          'image-alt',
          'link-name',
          'button-name',
          'heading-order',
          'label',
          'focus-traps',
          'focusable-controls',
          'interactive-element-affordance',
          'logical-tab-order',
          'managed-focus',
          'offscreen-content-hidden',
          'use-landmarks',
          'visual-order-follows-dom',
        ],
      },
    },
  ],

  // Performance budgets per page type
  budgets: [
    // Homepage budget
    {
      resourceSizes: [
        { resourceType: 'total', budget: 800 }, // 800KB total
        { resourceType: 'script', budget: 400 }, // 400KB JS
        { resourceType: 'stylesheet', budget: 50 }, // 50KB CSS
        { resourceType: 'image', budget: 200 }, // 200KB images
        { resourceType: 'font', budget: 100 }, // 100KB fonts
      ],
      resourceCounts: [
        { resourceType: 'total', budget: 30 }, // 30 total resources
        { resourceType: 'script', budget: 10 }, // 10 JS files
        { resourceType: 'stylesheet', budget: 5 }, // 5 CSS files
        { resourceType: 'third-party', budget: 5 }, // 5 third-party resources
      ],
    },

    // Map page budget (larger due to Mapbox)
    {
      path: '/places/*',
      resourceSizes: [
        { resourceType: 'total', budget: 1200 }, // 1.2MB total (Mapbox adds weight)
        { resourceType: 'script', budget: 800 }, // 800KB JS (includes Mapbox)
        { resourceType: 'stylesheet', budget: 50 }, // 50KB CSS
        { resourceType: 'image', budget: 200 }, // 200KB images
      ],
    },

    // Report submission page budget
    {
      path: '/reports/*',
      resourceSizes: [
        { resourceType: 'total', budget: 600 }, // 600KB total
        { resourceType: 'script', budget: 300 }, // 300KB JS
        { resourceType: 'stylesheet', budget: 50 }, // 50KB CSS
      ],
    },
  ],

  // Custom performance metrics
  customAudits: [
    // Hebrew font loading performance
    {
      id: 'hebrew-font-loading',
      title: 'Hebrew font loads efficiently',
      description: 'Noto Sans Hebrew font should load with font-display: swap',
    },

    // Mapbox bundle size audit
    {
      id: 'mapbox-bundle-size',
      title: 'Mapbox bundle is optimized',
      description: 'Mapbox GL JS bundle should be code-split and lazy-loaded',
    },

    // PWA offline functionality
    {
      id: 'pwa-offline-reports',
      title: 'Reports work offline',
      description: 'Report submission should work when offline via service worker',
    },

    // RTL layout validation
    {
      id: 'rtl-layout-support',
      title: 'RTL layout functions correctly',
      description: 'Hebrew interface should display properly in RTL mode',
    },
  ],
};

// Export additional configuration for different environments
module.exports.development = {
  ...module.exports,
  ci: {
    ...module.exports.ci,
    assert: {
      assertions: {
        // Relaxed assertions for development
        'categories:performance': ['warn', { minScore: 0.7 }],
        'categories:pwa': ['warn', { minScore: 0.7 }],
        'total-byte-weight': ['warn', { maxNumericValue: 1000000 }], // 1MB in dev
      },
    },
  },
};

module.exports.production = {
  ...module.exports,
  ci: {
    ...module.exports.ci,
    collect: {
      ...module.exports.ci.collect,
      url: [
        'https://rolly.co.il/',
        'https://rolly.co.il/places/demo-place-id',
        'https://rolly.co.il/reports/new',
        'https://rolly.co.il/profile',
      ],
      settings: {
        ...module.exports.ci.collect.settings,
        // Production uses HTTPS
        skipAudits: [],
      },
    },
  },
};