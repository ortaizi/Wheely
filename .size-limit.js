// Size Limit Configuration for Rolly MVP Bundle Optimization
// This configuration enforces bundle size limits per constitutional requirements

module.exports = [
  // Main application bundle (initial load)
  {
    name: "Initial Load",
    path: ".next/static/chunks/pages/_app-*.js",
    limit: "200 KB", // Target < 200KB for initial load
    webpack: false,
    gzip: true
  },

  // Main page bundle
  {
    name: "Main Page",
    path: ".next/static/chunks/pages/index-*.js",
    limit: "100 KB",
    webpack: false,
    gzip: true
  },

  // Map component bundle (largest expected component)
  {
    name: "Map Components",
    path: ".next/static/chunks/mapbox-*.js",
    limit: "150 KB", // Mapbox is large but essential
    webpack: false,
    gzip: true
  },

  // Vendor libraries bundle
  {
    name: "Vendor Libraries",
    path: ".next/static/chunks/vendors-*.js",
    limit: "300 KB", // Allow larger vendor bundle for React, Supabase, etc.
    webpack: false,
    gzip: true
  },

  // UI components bundle
  {
    name: "UI Components",
    path: ".next/static/chunks/ui-*.js",
    limit: "80 KB",
    webpack: false,
    gzip: true
  },

  // Utilities bundle
  {
    name: "Utilities",
    path: ".next/static/chunks/utils-*.js",
    limit: "50 KB",
    webpack: false,
    gzip: true
  },

  // CSS bundle
  {
    name: "CSS Bundle",
    path: ".next/static/css/*.css",
    limit: "50 KB", // Tailwind CSS optimized
    webpack: false,
    gzip: true
  },

  // Total JavaScript (all chunks)
  {
    name: "Total JavaScript",
    path: ".next/static/chunks/**/*.js",
    limit: "800 KB", // Total JS budget for PWA performance
    webpack: false,
    gzip: true
  }
];

// Performance budgets based on constitutional requirements:
// - PWA-first: Bundle size affects offline performance
// - Sub-3s load times: Smaller bundles load faster on mobile
// - Accessibility-first: Smaller bundles reduce barrier to entry
// - Hebrew/RTL: Font loading adds overhead, so JS must be optimized