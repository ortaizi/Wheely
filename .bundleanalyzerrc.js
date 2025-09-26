// Bundle Analyzer Configuration for Rolly MVP
// Used to analyze bundle size and optimize code splitting

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: true,
});

module.exports = {
  // Bundle analyzer specific settings
  analyzer: {
    // Generate report in CI/CD
    analyzerMode: process.env.CI ? 'static' : 'server',

    // Report configuration
    reportFilename: 'bundle-analysis.html',
    defaultSizes: 'gzip',

    // Exclude source maps from analysis
    excludeAssets: [/\.map$/],

    // Bundle size thresholds (bytes)
    budgets: [
      {
        type: 'initial',
        maximumWarning: 204800, // 200KB warning
        maximumError: 262144,   // 256KB error
      },
      {
        type: 'allScript',
        maximumWarning: 512000, // 500KB warning for all JS
        maximumError: 1048576,  // 1MB error for all JS
      },
      {
        type: 'anyComponentStyle',
        maximumWarning: 102400, // 100KB warning for styles
        maximumError: 204800,   // 200KB error for styles
      }
    ]
  },

  // Performance budgets for Lighthouse CI
  lighthouse: {
    performance: 90,
    accessibility: 90,
    'best-practices': 90,
    seo: 90,
    pwa: 90
  }
};