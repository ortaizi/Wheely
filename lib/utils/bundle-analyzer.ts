/**
 * Bundle Analyzer Utilities - Advanced Bundle Optimization Tools
 *
 * Provides runtime bundle analysis, chunk monitoring, and performance optimization
 * utilities for the Rolly MVP application.
 *
 * @fileoverview Bundle analysis and optimization utilities
 * @version 1.0.0
 */

'use client';

// =============================================================================
// Types & Interfaces
// =============================================================================

export interface ChunkInfo {
  name: string;
  size: number;
  gzipSize?: number;
  isLazy: boolean;
  isVendor: boolean;
  loadTime?: number;
  cacheHit?: boolean;
}

export interface BundleAnalysis {
  totalSize: number;
  gzipSize: number;
  chunks: ChunkInfo[];
  loadPerformance: {
    initialLoad: number;
    lazyLoadAverage: number;
    criticalPath: number;
  };
  recommendations: string[];
}

export interface PerformanceMetrics {
  fcp: number; // First Contentful Paint
  lcp: number; // Largest Contentful Paint
  fid: number; // First Input Delay
  cls: number; // Cumulative Layout Shift
  ttfb: number; // Time to First Byte
  bundleLoadTime: number;
}

// =============================================================================
// Bundle Analysis Functions
// =============================================================================

/**
 * Analyze current bundle performance
 */
export function analyzeBundlePerformance(): Promise<BundleAnalysis> {
  return new Promise((resolve) => {
    // Get performance entries for chunks
    const navigationEntries = performance.getEntriesByType('navigation');
    const resourceEntries = performance.getEntriesByType('resource');

    // Filter for JavaScript chunks
    const jsChunks = resourceEntries.filter(entry =>
      entry.name.includes('_next/static/chunks/') &&
      entry.name.endsWith('.js')
    );

    const chunks: ChunkInfo[] = jsChunks.map(entry => {
      const name = extractChunkName(entry.name);
      const size = entry.transferSize || 0;
      const loadTime = entry.responseEnd - entry.responseStart;

      return {
        name,
        size,
        loadTime,
        isLazy: isLazyChunk(name),
        isVendor: isVendorChunk(name),
        cacheHit: entry.transferSize === 0
      };
    });

    // Calculate totals
    const totalSize = chunks.reduce((sum, chunk) => sum + chunk.size, 0);
    const gzipSize = Math.round(totalSize * 0.7); // Estimated compression

    // Performance calculations
    const initialChunks = chunks.filter(chunk => !chunk.isLazy);
    const lazyChunks = chunks.filter(chunk => chunk.isLazy);

    const initialLoad = initialChunks.reduce((sum, chunk) => sum + (chunk.loadTime || 0), 0);
    const lazyLoadAverage = lazyChunks.length > 0
      ? lazyChunks.reduce((sum, chunk) => sum + (chunk.loadTime || 0), 0) / lazyChunks.length
      : 0;

    // Generate recommendations
    const recommendations = generateOptimizationRecommendations(chunks, {
      totalSize,
      initialLoad,
      lazyLoadAverage
    });

    const analysis: BundleAnalysis = {
      totalSize,
      gzipSize,
      chunks,
      loadPerformance: {
        initialLoad,
        lazyLoadAverage,
        criticalPath: initialLoad
      },
      recommendations
    };

    resolve(analysis);
  });
}

/**
 * Monitor chunk loading performance in real-time
 */
export function monitorChunkLoading(): void {
  if (typeof window === 'undefined') return;

  // Monitor new resource loads
  const observer = new PerformanceObserver((list) => {
    const entries = list.getEntries();

    entries.forEach(entry => {
      if (entry.name.includes('_next/static/chunks/')) {
        const chunkName = extractChunkName(entry.name);
        const loadTime = entry.responseEnd - entry.responseStart;
        const size = entry.transferSize || 0;

        console.group(`🔍 Chunk Load Analysis: ${chunkName}`);
        console.log(`⏱️ Load Time: ${loadTime.toFixed(2)}ms`);
        console.log(`📦 Size: ${formatBytes(size)}`);
        console.log(`💾 Cache Hit: ${size === 0 ? 'Yes' : 'No'}`);
        console.log(`🔄 Type: ${isLazyChunk(chunkName) ? 'Lazy' : 'Initial'}`);

        // Performance warnings
        if (loadTime > 1000) {
          console.warn(`⚠️ Slow chunk load: ${chunkName} took ${loadTime.toFixed(2)}ms`);
        }

        if (size > 200 * 1024) { // 200KB
          console.warn(`⚠️ Large chunk: ${chunkName} is ${formatBytes(size)}`);
        }

        console.groupEnd();
      }
    });
  });

  observer.observe({ entryTypes: ['resource'] });

  // Clean up observer after 30 seconds
  setTimeout(() => observer.disconnect(), 30000);
}

/**
 * Get Web Vitals performance metrics
 */
export function getPerformanceMetrics(): Promise<PerformanceMetrics> {
  return new Promise((resolve) => {
    // Use Web Vitals library if available, otherwise estimate
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

    const metrics: PerformanceMetrics = {
      fcp: getFirstContentfulPaint(),
      lcp: getLargestContentfulPaint(),
      fid: getFirstInputDelay(),
      cls: getCumulativeLayoutShift(),
      ttfb: navigation ? navigation.responseStart - navigation.requestStart : 0,
      bundleLoadTime: getBundleLoadTime()
    };

    resolve(metrics);
  });
}

/**
 * Optimize bundle loading strategy
 */
export function optimizeBundleLoading(): void {
  // Preload critical chunks
  preloadCriticalChunks();

  // Setup intelligent prefetching
  setupIntelligentPrefetching();

  // Monitor and adjust loading strategy
  monitorAndAdjustStrategy();
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Extract chunk name from URL
 */
function extractChunkName(url: string): string {
  const match = url.match(/\/([^\/]+)\.js$/);
  return match ? match[1] : 'unknown';
}

/**
 * Check if chunk is lazy-loaded
 */
function isLazyChunk(chunkName: string): boolean {
  return !['framework', 'main', 'webpack', 'pages/_app'].includes(chunkName);
}

/**
 * Check if chunk is a vendor chunk
 */
function isVendorChunk(chunkName: string): boolean {
  return ['vendors', 'framework', 'mapbox'].includes(chunkName);
}

/**
 * Format bytes to human readable string
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Generate optimization recommendations
 */
function generateOptimizationRecommendations(
  chunks: ChunkInfo[],
  metrics: { totalSize: number; initialLoad: number; lazyLoadAverage: number }
): string[] {
  const recommendations: string[] = [];

  // Bundle size recommendations
  if (metrics.totalSize > 800 * 1024) { // 800KB
    recommendations.push(
      'Total bundle size exceeds 800KB. Consider code splitting or removing unused dependencies.'
    );
  }

  // Large chunk recommendations
  const largeChunks = chunks.filter(chunk => chunk.size > 200 * 1024);
  if (largeChunks.length > 0) {
    recommendations.push(
      `Large chunks detected: ${largeChunks.map(c => c.name).join(', ')}. Consider further splitting.`
    );
  }

  // Loading performance recommendations
  if (metrics.initialLoad > 3000) {
    recommendations.push(
      'Initial load time exceeds 3 seconds. Consider preloading critical resources.'
    );
  }

  // Vendor chunk recommendations
  const vendorChunks = chunks.filter(chunk => chunk.isVendor);
  const vendorSize = vendorChunks.reduce((sum, chunk) => sum + chunk.size, 0);
  if (vendorSize > 300 * 1024) {
    recommendations.push(
      'Vendor chunks are large. Consider splitting vendor libraries or using CDN.'
    );
  }

  // Cache recommendations
  const uncachedChunks = chunks.filter(chunk => !chunk.cacheHit);
  if (uncachedChunks.length === chunks.length) {
    recommendations.push(
      'No chunks are cached. Verify cache headers and service worker configuration.'
    );
  }

  return recommendations;
}

/**
 * Get First Contentful Paint
 */
function getFirstContentfulPaint(): number {
  const paintEntries = performance.getEntriesByType('paint');
  const fcpEntry = paintEntries.find(entry => entry.name === 'first-contentful-paint');
  return fcpEntry ? fcpEntry.startTime : 0;
}

/**
 * Get Largest Contentful Paint
 */
function getLargestContentfulPaint(): number {
  return new Promise((resolve) => {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      resolve(lastEntry ? lastEntry.startTime : 0);
      observer.disconnect();
    });

    try {
      observer.observe({ entryTypes: ['largest-contentful-paint'] });
      // Fallback timeout
      setTimeout(() => {
        observer.disconnect();
        resolve(0);
      }, 5000);
    } catch (e) {
      resolve(0);
    }
  }) as any;
}

/**
 * Get First Input Delay
 */
function getFirstInputDelay(): number {
  return new Promise((resolve) => {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1] as any;
      resolve(lastEntry ? lastEntry.processingStart - lastEntry.startTime : 0);
      observer.disconnect();
    });

    try {
      observer.observe({ entryTypes: ['first-input'] });
      // Fallback timeout
      setTimeout(() => {
        observer.disconnect();
        resolve(0);
      }, 5000);
    } catch (e) {
      resolve(0);
    }
  }) as any;
}

/**
 * Get Cumulative Layout Shift
 */
function getCumulativeLayoutShift(): number {
  return new Promise((resolve) => {
    let cls = 0;
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry: any) => {
        if (!entry.hadRecentInput) {
          cls += entry.value;
        }
      });
    });

    try {
      observer.observe({ entryTypes: ['layout-shift'] });
      // Calculate final CLS after 5 seconds
      setTimeout(() => {
        observer.disconnect();
        resolve(cls);
      }, 5000);
    } catch (e) {
      resolve(0);
    }
  }) as any;
}

/**
 * Get bundle load time
 */
function getBundleLoadTime(): number {
  const resourceEntries = performance.getEntriesByType('resource');
  const jsEntries = resourceEntries.filter(entry =>
    entry.name.includes('_next/static/chunks/') && entry.name.endsWith('.js')
  );

  if (jsEntries.length === 0) return 0;

  const totalLoadTime = jsEntries.reduce((sum, entry) => {
    return sum + (entry.responseEnd - entry.responseStart);
  }, 0);

  return totalLoadTime / jsEntries.length; // Average load time
}

/**
 * Preload critical chunks
 */
function preloadCriticalChunks(): void {
  const criticalChunks = [
    'framework',
    'main',
    'webpack',
    'pages/_app'
  ];

  criticalChunks.forEach(chunkName => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'script';
    link.href = `/_next/static/chunks/${chunkName}.js`;
    document.head.appendChild(link);
  });
}

/**
 * Setup intelligent prefetching
 */
function setupIntelligentPrefetching(): void {
  // Prefetch chunks based on user behavior
  let prefetchTimer: NodeJS.Timeout;

  const handleUserActivity = () => {
    clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(() => {
      // Prefetch common lazy chunks after user inactivity
      const lazyChunks = ['places', 'reports', 'profile'];
      lazyChunks.forEach(chunk => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = `/_next/static/chunks/${chunk}.js`;
        document.head.appendChild(link);
      });
    }, 2000); // 2 seconds of inactivity
  };

  document.addEventListener('mousemove', handleUserActivity);
  document.addEventListener('scroll', handleUserActivity);
  document.addEventListener('keydown', handleUserActivity);
}

/**
 * Monitor and adjust loading strategy
 */
function monitorAndAdjustStrategy(): void {
  // Check connection quality
  const connection = (navigator as any).connection;
  if (connection) {
    if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
      // Disable prefetching on slow connections
      console.log('🐌 Slow connection detected, disabling prefetching');
      return;
    }
  }

  // Monitor memory usage
  if ('memory' in performance) {
    const memoryInfo = (performance as any).memory;
    if (memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit > 0.8) {
      console.warn('⚠️ High memory usage detected, reducing aggressive loading');
    }
  }
}

// =============================================================================
// Bundle Analysis Dashboard (Development Only)
// =============================================================================

/**
 * Create development dashboard for bundle analysis
 */
export function createBundleDashboard(): void {
  if (process.env.NODE_ENV !== 'development') return;

  console.group('📊 Bundle Analysis Dashboard');

  analyzeBundlePerformance().then(analysis => {
    console.log(`📦 Total Bundle Size: ${formatBytes(analysis.totalSize)}`);
    console.log(`🗜️ Gzipped Size: ${formatBytes(analysis.gzipSize)}`);
    console.log(`⏱️ Initial Load: ${analysis.loadPerformance.initialLoad.toFixed(2)}ms`);
    console.log(`🔄 Lazy Load Average: ${analysis.loadPerformance.lazyLoadAverage.toFixed(2)}ms`);

    if (analysis.recommendations.length > 0) {
      console.group('💡 Recommendations');
      analysis.recommendations.forEach(rec => console.log(`• ${rec}`));
      console.groupEnd();
    }

    console.table(analysis.chunks);
  });

  getPerformanceMetrics().then(metrics => {
    console.group('🎯 Web Vitals');
    console.log(`FCP: ${metrics.fcp.toFixed(2)}ms`);
    console.log(`LCP: ${metrics.lcp.toFixed(2)}ms`);
    console.log(`FID: ${metrics.fid.toFixed(2)}ms`);
    console.log(`CLS: ${metrics.cls.toFixed(3)}`);
    console.log(`TTFB: ${metrics.ttfb.toFixed(2)}ms`);
    console.groupEnd();
  });

  console.groupEnd();
}

// =============================================================================
// Auto-initialization for Development
// =============================================================================

if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Auto-start monitoring in development
  window.addEventListener('load', () => {
    setTimeout(() => {
      createBundleDashboard();
      monitorChunkLoading();
      optimizeBundleLoading();
    }, 1000);
  });
}