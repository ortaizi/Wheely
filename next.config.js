/** @type {import('next').NextConfig} */
const { withSentryConfig } = require('@sentry/nextjs');
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: false, // Enable PWA in all environments
  runtimeCaching: [
    // Static images - cache first
    {
      urlPattern: /^https?.*\.(png|jpg|jpeg|svg|gif|webp|ico)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-images',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
      },
    },
    // Mapbox tiles - cache first with longer expiration
    {
      urlPattern: /^https:\/\/api\.mapbox\.com\/.*\.(png|jpg|pbf)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'mapbox-tiles',
        expiration: {
          maxEntries: 500,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    // Mapbox API (styles, geocoding) - network first
    {
      urlPattern: /^https:\/\/api\.mapbox\.com\/.*\.json$/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'mapbox-api',
        networkTimeoutSeconds: 3,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 24 * 60 * 60, // 1 day
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    // Supabase API - network first for fresh data
    {
      urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'supabase-api',
        networkTimeoutSeconds: 5,
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 5 * 60, // 5 minutes
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    // Supabase realtime - network only
    {
      urlPattern: /^wss:\/\/.*\.supabase\.co\/.*/,
      handler: 'NetworkOnly',
    },
    // Google Fonts - cache first
    {
      urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts',
        expiration: {
          maxEntries: 30,
          maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    // Next.js static assets
    {
      urlPattern: /^\/_next\/static\/.*/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'next-static',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
        },
      },
    },
    // API routes - network first
    {
      urlPattern: /^\/api\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        networkTimeoutSeconds: 10,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 5 * 60, // 5 minutes
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
  ],
});

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig = {
  experimental: {
    // Optimize bundle splitting and loading
    optimizePackageImports: ['@heroicons/react', '@headlessui/react'],
    // Enable modern bundling features
    webVitalsAttribution: ['CLS', 'LCP'],
    // Enable instrumentation for Sentry
    instrumentationHook: true,
  },

  // Production optimizations
  productionBrowserSourceMaps: false, // Disable source maps in production for smaller bundles
  poweredByHeader: false, // Remove X-Powered-By header for security
  reactStrictMode: true,
  swcMinify: true,
  eslint: {
    ignoreDuringBuilds: true, // Ignore ESLint errors during build for now
  },
  typescript: {
    ignoreBuildErrors: true, // Ignore TypeScript errors during build for now
  },

  // Bundle analyzer and size optimization
  transpilePackages: ['mapbox-gl'], // Transpile external packages for better tree shaking

  // Compiler optimizations
  compiler: {
    // Remove console.log in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn']
    } : false,
  },

  // Image optimization configuration
  images: {
    // External image domains for Supabase storage and Mapbox
    domains: [
      'supabase.co',
      'api.mapbox.com',
      'tiles.mapbox.com',
      'fonts.gstatic.com',
      'localhost'
    ],
    // Additional remote patterns for Supabase projects
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: '*.mapbox.com',
        pathname: '/**',
      }
    ],
    // Image formats for WebP/AVIF support
    formats: ['image/webp', 'image/avif'],
    // Device sizes for responsive images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    // Image sizes for different breakpoints
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Optimize images at build time
    minimumCacheTTL: 31536000, // 1 year cache for optimized images
    // Disable static optimization for uploaded images
    dangerouslyAllowSVG: true, // Allow SVG images (for map markers)
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Hebrew/RTL support with PWA compatibility
  i18n: {
    locales: ['he', 'en'],
    defaultLocale: 'he',
    localeDetection: false, // Disabled for PWA consistency
    // Domain-based routing support (for future deployment)
    domains: [
      {
        domain: 'rolly.co.il',
        defaultLocale: 'he',
      },
      {
        domain: 'en.rolly.co.il',
        defaultLocale: 'en',
      }
    ]
  },

  // Webpack configuration for optimization and Hebrew font loading
  webpack: (config, { dev, isServer }) => {
    // Add Node.js polyfills for client-side compatibility
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        url: require.resolve('url'),
        crypto: require.resolve('crypto-browserify'),
        stream: require.resolve('stream-browserify'),
        buffer: require.resolve('buffer'),
        util: require.resolve('util'),
      };
    }

    // Apply advanced webpack optimizations (if file exists)
    try {
      const { applyAdvancedOptimizations } = require('./lib/config/webpack-optimizations');
      config = applyAdvancedOptimizations(config, { dev, isServer });
    } catch (e) {
      // File doesn't exist, continue without optimizations
    }

    // Production optimizations (enhanced)
    if (!dev && !isServer) {
      // Additional bundle analysis
      if (process.env.ANALYZE === 'true') {
        const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
        config.plugins.push(
          new BundleAnalyzerPlugin({
            analyzerMode: 'static',
            openAnalyzer: false,
            reportFilename: 'bundle-analysis.html',
            generateStatsFile: true,
            statsFilename: 'bundle-stats.json',
          })
        );
      }
    }

    // Optimize Hebrew font loading
    config.module.rules.push({
      test: /\.(woff|woff2|eot|ttf|otf)$/,
      use: {
        loader: 'file-loader',
        options: {
          name: '[name].[hash].[ext]',
          outputPath: 'static/fonts/',
        },
      },
    });

    // Optimize large libraries (only for JS files, not CSS)
    config.resolve.alias = {
      ...config.resolve.alias,
    };

    // Ignore development-only and server-only modules in client bundles
    if (!isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        'jsdom': 'commonjs jsdom',
        'playwright': 'commonjs playwright',
        '@playwright/test': 'commonjs @playwright/test',
      });
    }

    return config;
  },

  // Security headers including comprehensive CSP
  async headers() {
    const isDevelopment = process.env.NODE_ENV === 'development';

    // Content Security Policy configuration
    const cspDirectives = {
      'default-src': ["'self'", "https://fonts.googleapis.com", "https://fonts.gstatic.com"],
      'script-src': [
        "'self'",
        "'unsafe-eval'", // Required for Next.js development
        "'unsafe-inline'", // Required for Next.js and Mapbox
        isDevelopment ? "'unsafe-eval'" : "",
        "https://api.mapbox.com",
        "https://worker.mux.com", // For potential video content
        "https://*.supabase.co",
        "https://*.google-analytics.com",
        "https://*.googletagmanager.com"
      ].filter(Boolean),
      'style-src': [
        "'self'",
        "'unsafe-inline'", // Required for CSS-in-JS and Tailwind
        "https://api.mapbox.com",
        "https://fonts.googleapis.com"
      ],
      'style-src-elem': [
        "'self'",
        "'unsafe-inline'",
        "https://fonts.googleapis.com"
      ],
      'img-src': [
        "'self'",
        "data:", // For base64 images
        "blob:", // For uploaded images
        "https://*.supabase.co", // Supabase storage
        "https://api.mapbox.com", // Map tiles
        "https://*.mapbox.com", // Map resources
        "https://*.google-analytics.com",
        "https://*.googletagmanager.com"
      ],
      'font-src': [
        "'self'",
        "https://fonts.gstatic.com",
        "https://api.mapbox.com"
      ],
      'connect-src': [
        "'self'",
        "https://*.supabase.co", // Supabase API
        "https://api.mapbox.com", // Mapbox API
        "https://events.mapbox.com", // Mapbox analytics
        "https://*.google-analytics.com",
        "https://*.analytics.google.com",
        "https://*.googletagmanager.com",
        "https://*.sentry.io", // Sentry error tracking
        "https://sentry.io", // Sentry error tracking
        "wss://*.supabase.co", // Supabase real-time WebSocket
        isDevelopment ? "ws://localhost:*" : "", // Development WebSocket
        isDevelopment ? "http://localhost:*" : "" // Development server
      ].filter(Boolean),
      'frame-src': [
        "'none'" // No iframes allowed for security
      ],
      'object-src': [
        "'none'" // No plugins allowed
      ],
      'media-src': [
        "'self'",
        "blob:", // For audio/video uploads
        "https://*.supabase.co" // Supabase storage for media
      ],
      'worker-src': [
        "'self'",
        "blob:" // For service workers
      ],
      'child-src': [
        "'self'",
        "blob:" // For service workers
      ],
      'base-uri': [
        "'self'" // Restrict base tag
      ],
      'form-action': [
        "'self'" // Only allow forms to submit to same origin
      ],
      'frame-ancestors': [
        "'none'" // Prevent embedding in frames
      ],
      'manifest-src': [
        "'self'" // PWA manifest
      ]
    };

    // Convert CSP object to string
    const cspString = Object.entries(cspDirectives)
      .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
      .join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          // Content Security Policy
          {
            key: 'Content-Security-Policy',
            value: cspString,
          },
          // Additional security headers
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self), payment=()',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          // PWA and accessibility headers
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // API routes specific headers
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex',
          },
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, max-age=0, must-revalidate',
          },
        ],
      },
      // Static assets optimized caching
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Images and media files - static image assets
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400', // 1 day for images
          },
        ],
      },
      // Public static assets
      {
        source: '/:filename\\.(png|jpg|jpeg|gif|webp|svg|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400', // 1 day for images
          },
        ],
      },
      // PWA manifest
      {
        source: '/manifest.json',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/manifest+json',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
        ],
      },
    ];
  },
};

// Compose all the configurations: PWA -> Bundle Analyzer -> Sentry -> Next.js
const composedConfig = withBundleAnalyzer(withPWA(nextConfig));

// Sentry configuration
const sentryWebpackPluginOptions = {
  // Additional Sentry webpack plugin options
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Authentication token for uploading source maps
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Source maps configuration
  silent: process.env.NODE_ENV === 'production', // Hide Sentry logs in production
  hideSourceMaps: true, // Hide source maps from generated bundle
  disableLogger: true, // Disable Sentry logger

  // Upload source maps only in production builds
  dryRun: process.env.NODE_ENV !== 'production',

  // Release configuration
  release: {
    name: process.env.SENTRY_RELEASE || `wheelchair-accessibility-platform@${Date.now()}`,
    create: true,
    finalize: true,
    setCommits: {
      auto: true,
    },
  },

  // Error monitoring configuration
  errorHandler: (err, invokeErr, compilation) => {
    compilation.warnings.push('Sentry CLI Plugin: ' + err.message);
  },

  // Webpack plugin options
  include: [
    {
      paths: ['.next'],
      ignore: ['node_modules'],
    },
  ],

  // Additional configuration for wheelchair accessibility platform
  deploy: {
    env: process.env.NODE_ENV || 'development',
  },
};

module.exports = withSentryConfig(composedConfig, sentryWebpackPluginOptions);