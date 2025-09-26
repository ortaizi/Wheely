/**
 * Advanced Webpack Optimizations for Rolly MVP
 *
 * This configuration provides enhanced bundle splitting, code optimization,
 * and performance improvements beyond the base Next.js configuration.
 *
 * @fileoverview Advanced webpack optimizations for bundle splitting
 * @version 1.0.0
 */

const path = require('path');

// =============================================================================
// Bundle Splitting Configuration
// =============================================================================

/**
 * Enhanced cache groups for optimal bundle splitting
 */
const CACHE_GROUPS = {
  // Core React libraries
  react: {
    test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
    name: 'react',
    priority: 30,
    chunks: 'all',
    enforce: true,
  },

  // Next.js framework
  nextjs: {
    test: /[\\/]node_modules[\\/]next[\\/]/,
    name: 'nextjs',
    priority: 25,
    chunks: 'all',
    enforce: true,
  },

  // Mapbox - Large external library
  mapbox: {
    test: /[\\/]node_modules[\\/]mapbox-gl[\\/]/,
    name: 'mapbox',
    priority: 20,
    chunks: 'all',
    enforce: true,
  },

  // Supabase libraries
  supabase: {
    test: /[\\/]node_modules[\\/]@supabase[\\/]/,
    name: 'supabase',
    priority: 15,
    chunks: 'all',
    enforce: true,
  },

  // UI libraries (Headless UI, Heroicons)
  ui: {
    test: /[\\/]node_modules[\\/](@headlessui|@heroicons)[\\/]/,
    name: 'ui-libs',
    priority: 12,
    chunks: 'all',
    enforce: true,
  },

  // Auth libraries
  auth: {
    test: /[\\/]node_modules[\\/](next-auth|@auth)[\\/]/,
    name: 'auth',
    priority: 10,
    chunks: 'all',
    enforce: true,
  },

  // Utility libraries
  utils: {
    test: /[\\/]node_modules[\\/](clsx|class-variance-authority|tailwind-merge|dompurify|zod)[\\/]/,
    name: 'utils',
    priority: 8,
    chunks: 'all',
    enforce: true,
  },

  // Shared application code
  shared: {
    test: /[\\/](lib|components)[\\/]/,
    name: 'shared',
    priority: 5,
    chunks: 'all',
    minSize: 20000,
    minChunks: 2,
  },

  // Default vendor bundle for remaining node_modules
  vendor: {
    test: /[\\/]node_modules[\\/]/,
    name: 'vendor',
    priority: 1,
    chunks: 'all',
    maxSize: 200000, // 200KB max for vendor chunks
  },
};

/**
 * Runtime optimization configuration
 */
const RUNTIME_OPTIMIZATION = {
  // Separate runtime chunk for better caching
  runtimeChunk: {
    name: 'runtime'
  },

  // Tree shaking optimization
  usedExports: true,
  sideEffects: false,

  // Module concatenation for smaller bundles
  concatenateModules: true,

  // Minimize configuration
  minimize: true,
  minimizer: [], // Will be populated by Next.js
};

// =============================================================================
// Performance Optimizations
// =============================================================================

/**
 * Module resolution optimizations
 */
const MODULE_OPTIMIZATIONS = {
  // Faster module resolution
  resolve: {
    // Prioritize certain file extensions
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],

    // Module resolution optimization
    modules: ['node_modules', path.resolve(__dirname, '../..')],

    // Alias for faster imports
    alias: {
      // React optimization for production
      'react-dom$': process.env.NODE_ENV === 'production'
        ? 'react-dom/profiling'
        : 'react-dom',

      // Lodash tree shaking
      'lodash': 'lodash-es',

      // Fast path for common utilities
      '@/lib/utils$': path.resolve(__dirname, '../utils/index.ts'),
      '@/lib/types$': path.resolve(__dirname, '../types/index.ts'),
    },

    // Fallback for Node.js modules
    fallback: {
      fs: false,
      path: false,
      crypto: false,
    },
  },

  // Module rules for optimization
  module: {
    rules: [
      // Tree shaking for ES modules
      {
        test: /\.m?js$/,
        resolve: {
          fullySpecified: false,
        },
      },

      // Optimize imports from barrel files
      {
        test: /[\\/]node_modules[\\/].*\.js$/,
        sideEffects: false,
      },
    ],
  },
};

/**
 * Build performance optimizations
 */
const BUILD_OPTIMIZATIONS = {
  // Improve build performance
  cache: {
    type: 'filesystem',
    buildDependencies: {
      config: [__filename],
    },
  },

  // Parallel processing
  parallelism: require('os').cpus().length,

  // Statistics configuration
  stats: {
    // Reduce output verbosity
    chunks: false,
    modules: false,
    children: false,
    warnings: true,
    errors: true,
    errorDetails: true,

    // Useful for bundle analysis
    chunkGroups: true,
    chunkModules: true,
    chunkOrigins: true,
  },
};

// =============================================================================
// Advanced Code Splitting Strategies
// =============================================================================

/**
 * Route-based code splitting configuration
 */
const ROUTE_SPLITTING = {
  // Split by route patterns
  pages: {
    test: /[\\/]app[\\/].*[\\/]page\.(tsx|ts|jsx|js)$/,
    name(module) {
      // Extract route name from path
      const path = module.context.match(/app[\\/](.+)[\\/]/);
      return path ? `page-${path[1].replace(/[\\/]/g, '-')}` : 'page-unknown';
    },
    priority: 15,
    chunks: 'all',
    minSize: 10000,
  },

  // API routes
  api: {
    test: /[\\/]app[\\/]api[\\/]/,
    name: 'api-routes',
    priority: 12,
    chunks: 'all',
    minSize: 5000,
  },
};

/**
 * Feature-based code splitting
 */
const FEATURE_SPLITTING = {
  // Map-related components
  map: {
    test: /[\\/](components|lib)[\\/].*map[\\/]/i,
    name: 'feature-map',
    priority: 10,
    chunks: 'all',
    minSize: 15000,
  },

  // Authentication features
  auth: {
    test: /[\\/](components|lib)[\\/].*auth[\\/]/i,
    name: 'feature-auth',
    priority: 10,
    chunks: 'all',
    minSize: 10000,
  },

  // Reports features
  reports: {
    test: /[\\/](components|lib)[\\/].*report[\\/]/i,
    name: 'feature-reports',
    priority: 10,
    chunks: 'all',
    minSize: 10000,
  },

  // Places features
  places: {
    test: /[\\/](components|lib)[\\/].*place[\\/]/i,
    name: 'feature-places',
    priority: 10,
    chunks: 'all',
    minSize: 10000,
  },
};

// =============================================================================
// Integration Functions
// =============================================================================

/**
 * Apply advanced webpack optimizations to Next.js config
 */
function applyAdvancedOptimizations(config, { dev, isServer }) {
  // Only apply optimizations in production client builds
  if (dev || isServer) return config;

  // Enhanced cache groups
  config.optimization.splitChunks = {
    chunks: 'all',
    cacheGroups: {
      ...CACHE_GROUPS,
      ...ROUTE_SPLITTING,
      ...FEATURE_SPLITTING,
    },
    // Global chunk size limits
    maxSize: 250000, // 250KB max chunk size
    minSize: 20000,  // 20KB min chunk size
    maxAsyncRequests: 30,
    maxInitialRequests: 25,
  };

  // Apply runtime optimization
  Object.assign(config.optimization, RUNTIME_OPTIMIZATION);

  // Apply module optimizations
  config.resolve = {
    ...config.resolve,
    ...MODULE_OPTIMIZATIONS.resolve,
  };

  // Apply build optimizations
  Object.assign(config, BUILD_OPTIMIZATIONS);

  // Plugin optimizations
  applyPluginOptimizations(config);

  return config;
}

/**
 * Apply plugin-based optimizations
 */
function applyPluginOptimizations(config) {
  const webpack = require('webpack');

  // Add useful plugins for optimization
  config.plugins.push(
    // Provide better chunk names (webpack 5 compatible)
    new webpack.ids.NamedChunkIdsPlugin({
      delimiter: '~',
      context: config.context,
    }),

    // Optimize module IDs (webpack 5 compatible)
    new webpack.ids.HashedModuleIdsPlugin(),

    // Provide global constants for optimization
    new webpack.DefinePlugin({
      'process.env.BUNDLE_ANALYZE': JSON.stringify(process.env.ANALYZE === 'true'),
      'process.env.PERFORMANCE_MONITORING': JSON.stringify(process.env.NODE_ENV === 'development'),
    })
  );
}

/**
 * Generate bundle analysis report
 */
function generateBundleReport(stats) {
  if (process.env.ANALYZE !== 'true') return;

  const fs = require('fs');
  const path = require('path');

  // Extract chunk information
  const chunks = stats.compilation.chunks;
  const chunkData = Array.from(chunks).map(chunk => ({
    name: chunk.name || chunk.id,
    size: chunk.size,
    modules: chunk.getNumberOfModules(),
    files: Array.from(chunk.files),
    isInitial: chunk.isOnlyInitial(),
    isAsync: !chunk.isOnlyInitial(),
  }));

  // Generate report
  const report = {
    timestamp: new Date().toISOString(),
    totalChunks: chunkData.length,
    totalSize: chunkData.reduce((sum, chunk) => sum + chunk.size, 0),
    initialChunks: chunkData.filter(chunk => chunk.isInitial),
    asyncChunks: chunkData.filter(chunk => chunk.isAsync),
    chunks: chunkData,
  };

  // Write report to file
  const reportPath = path.join(process.cwd(), 'bundle-analysis.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(`📊 Bundle analysis report generated: ${reportPath}`);
}

// =============================================================================
// Export Configuration
// =============================================================================

module.exports = {
  applyAdvancedOptimizations,
  generateBundleReport,
  CACHE_GROUPS,
  ROUTE_SPLITTING,
  FEATURE_SPLITTING,
  MODULE_OPTIMIZATIONS,
  BUILD_OPTIMIZATIONS,

  // Legacy compatibility
  cacheGroups: CACHE_GROUPS,
  routeSplitting: ROUTE_SPLITTING,
  featureSplitting: FEATURE_SPLITTING,
};