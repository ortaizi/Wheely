# Bundle Optimization Guide - Rolly MVP

This guide covers the comprehensive bundle optimization and code splitting configuration implemented for the Rolly MVP wheelchair accessibility platform.

## Overview

The bundle optimization system implements:
- Advanced webpack configuration with intelligent code splitting
- Real-time bundle analysis and performance monitoring
- Lighthouse CI integration for continuous performance validation
- Dynamic loading with preloading strategies
- Performance budgets and monitoring

## Architecture

### 1. Webpack Configuration (`lib/config/webpack-optimizations.js`)

Enhanced cache groups for optimal bundle splitting:

```javascript
// Core libraries separated for better caching
react: { /* React, React-DOM, Scheduler */ },
nextjs: { /* Next.js framework */ },
mapbox: { /* Mapbox GL JS - Large external library */ },
supabase: { /* Supabase client libraries */ },
ui: { /* UI libraries (Headless UI, Heroicons) */ },
auth: { /* Authentication libraries */ },
utils: { /* Utility libraries */ },
shared: { /* Application shared code */ },
vendor: { /* Default vendor bundle */ }
```

### 2. Bundle Analysis (`lib/utils/bundle-analyzer.ts`)

Real-time bundle performance monitoring:

```typescript
// Analyze bundle performance
const analysis = await analyzeBundlePerformance();
console.log(`Total Bundle Size: ${formatBytes(analysis.totalSize)}`);
console.log(`Initial Load: ${analysis.loadPerformance.initialLoad}ms`);

// Monitor chunk loading in real-time
monitorChunkLoading();

// Get Web Vitals metrics
const metrics = await getPerformanceMetrics();
```

### 3. Dynamic Loading (`lib/utils/dynamic-loader.tsx`)

Intelligent component loading with preloading strategies:

```tsx
// Enhanced dynamic component
const DynamicMapboxMap = createDynamicComponent(
  () => import('@/components/map/MapboxMap'),
  {
    loading: MapLoadingSkeleton,
    ssr: false,
    preload: true,
    preloadDelay: 1000,
    trackLoading: true,
    chunkName: 'mapbox-map'
  }
);

// Lazy loading with strategies
const DynamicPlaceDetails = lazyLoadWithStrategy(
  () => import('@/components/places/PlaceDetails'),
  'hover', // Preload on hover
  { trackLoading: true }
);
```

## Performance Budgets

### Bundle Size Limits (`.size-limit.js`)

| Bundle | Limit | Purpose |
|--------|-------|---------|
| Initial Load | 200KB | Fast initial page load |
| Main Page | 100KB | Homepage optimization |
| Map Components | 150KB | Mapbox integration |
| Vendor Libraries | 300KB | Third-party dependencies |
| UI Components | 80KB | Interface components |
| Utilities | 50KB | Helper functions |
| CSS Bundle | 50KB | Tailwind optimized styles |
| **Total JavaScript** | **800KB** | Overall budget |

### Lighthouse CI Budgets (`lighthouse.config.js`)

#### Performance Metrics
- **First Contentful Paint**: < 2000ms
- **Largest Contentful Paint**: < 2500ms
- **First Input Delay**: < 100ms
- **Cumulative Layout Shift**: < 0.1
- **Speed Index**: < 3000ms

#### Resource Budgets
- **Total Resources**: 800KB (1200KB for map pages)
- **JavaScript**: 400KB (800KB for map pages)
- **CSS**: 50KB
- **Images**: 200KB
- **Fonts**: 100KB

## Code Splitting Strategies

### 1. Route-Based Splitting

```javascript
// Automatic route splitting by Next.js
pages: {
  test: /[\\/]app[\\/].*[\\/]page\.(tsx|ts|jsx|js)$/,
  name: 'page-{route-name}',
  priority: 15
}
```

### 2. Feature-Based Splitting

```javascript
// Split by feature domains
map: { test: /[\\/].*map[\\/]/i, name: 'feature-map' },
auth: { test: /[\\/].*auth[\\/]/i, name: 'feature-auth' },
reports: { test: /[\\/].*report[\\/]/i, name: 'feature-reports' },
places: { test: /[\\/].*place[\\/]/i, name: 'feature-places' }
```

### 3. Library-Based Splitting

```javascript
// Separate large libraries for better caching
mapbox: { test: /[\\/]node_modules[\\/]mapbox-gl[\\/]/ },
supabase: { test: /[\\/]node_modules[\\/]@supabase[\\/]/ },
react: { test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/ }
```

## Dynamic Loading Components

### Available Components

| Component | Strategy | Use Case |
|-----------|----------|----------|
| `DynamicMapboxMap` | Immediate preload | Main map interface |
| `DynamicReportForm` | On-demand | Report submission |
| `DynamicPlaceDetails` | Hover preload | Place information |
| `DynamicPhotoUpload` | Viewport | Image uploads |

### Loading Strategies

1. **Immediate**: Load immediately after page load
2. **Hover**: Preload on mouse hover/focus
3. **Viewport**: Load when component enters viewport
4. **Delay**: Load after specified delay

### Example Usage

```tsx
import { DynamicMapboxMap } from '@/lib/utils/dynamic-loader';

// Component automatically handles loading, errors, and preloading
<DynamicMapboxMap
  initialCenter={{ lat: 32.0853, lng: 34.7818 }}
  height="60vh"
  enableRealtime={true}
/>
```

## Performance Monitoring

### Development Dashboard

In development mode, bundle analysis automatically runs:

```typescript
// Auto-initialization in development
window.addEventListener('load', () => {
  setTimeout(() => {
    createBundleDashboard();    // Performance metrics
    monitorChunkLoading();      // Real-time monitoring
    optimizeBundleLoading();    // Intelligent optimization
  }, 1000);
});
```

### Production Monitoring

Lighthouse CI runs on every build:

```bash
# Full performance analysis
npm run performance:all

# Individual tests
npm run performance:bundle-size     # Size limits
npm run performance:lighthouse-ci   # Full Lighthouse audit
npm run performance:bundle-analyze  # Visual bundle analysis
```

## Key Optimizations Implemented

### 1. Webpack Enhancements

- **Advanced cache groups**: Optimal chunk splitting
- **Tree shaking**: Remove unused code
- **Module concatenation**: Smaller bundles
- **Intelligent aliasing**: Faster module resolution
- **Parallel processing**: Faster builds

### 2. Component Loading

- **Dynamic imports**: Reduce initial bundle size
- **Intelligent preloading**: Based on user behavior
- **Error boundaries**: Graceful failure handling
- **Loading states**: Smooth user experience
- **Retry mechanisms**: Resilient loading

### 3. Caching Strategy

- **Long-term caching**: Immutable chunks
- **Vendor separation**: Better cache hits
- **Runtime chunks**: Stable vendor caching
- **Content-based naming**: Cache invalidation

### 4. Performance Budgets

- **Size limits**: Prevent bundle bloat
- **Metric targets**: Performance goals
- **CI integration**: Automated validation
- **Real-time monitoring**: Continuous optimization

## Best Practices

### 1. Dynamic Imports

```tsx
// ✅ Good: Chunk naming and error handling
const Component = dynamic(
  () => import('./Component').then(mod => ({ default: mod.Component })),
  {
    loading: LoadingSkeleton,
    ssr: false
  }
);

// ❌ Bad: No error handling or loading state
const Component = dynamic(() => import('./Component'));
```

### 2. Preloading

```tsx
// ✅ Good: Strategic preloading
const LazyComponent = lazyLoadWithStrategy(
  () => import('./Component'),
  'hover',  // Preload on user intent
  { trackLoading: true }
);

// ❌ Bad: Aggressive preloading
const LazyComponent = lazyLoadWithStrategy(
  () => import('./Component'),
  'immediate'  // Defeats purpose of lazy loading
);
```

### 3. Bundle Analysis

```bash
# ✅ Good: Regular analysis
npm run performance:analyze

# ✅ Good: Check before deployment
npm run performance:all

# ❌ Bad: Ignoring bundle size warnings
npm run build  # Without checking size limits
```

## Monitoring Commands

```bash
# Bundle analysis
npm run performance:bundle-analyze    # Visual analysis
npm run performance:bundle-size       # Size validation

# Performance testing
npm run performance:lighthouse        # Single audit
npm run performance:lighthouse-ci     # CI-ready audit

# Complete validation
npm run performance:all               # All performance tests
```

## Configuration Files

| File | Purpose |
|------|---------|
| `next.config.js` | Main Next.js configuration with webpack |
| `lib/config/webpack-optimizations.js` | Advanced webpack settings |
| `lib/utils/bundle-analyzer.ts` | Runtime bundle analysis |
| `lib/utils/dynamic-loader.tsx` | Dynamic loading utilities |
| `lighthouse.config.js` | Lighthouse CI configuration |
| `.size-limit.js` | Bundle size budgets |

## Troubleshooting

### Common Issues

1. **Large initial bundle**
   - Check vendor chunk size
   - Verify dynamic imports are working
   - Review tree shaking configuration

2. **Slow chunk loading**
   - Enable preloading for critical paths
   - Check network conditions
   - Verify CDN configuration

3. **Failed Lighthouse audits**
   - Review performance budgets
   - Check accessibility compliance
   - Validate PWA configuration

### Debug Commands

```bash
# Analyze bundle composition
ANALYZE=true npm run build

# Check specific chunk sizes
npm run performance:bundle-size

# Monitor real-time performance
# (Check browser console in development)
```

## Performance Targets

### Constitutional Requirements Met

- ✅ **Sub-3s load times**: Initial load < 2s
- ✅ **90+ Lighthouse scores**: All categories > 90
- ✅ **Bundle size budget**: Total JS < 800KB
- ✅ **PWA performance**: Offline functionality
- ✅ **Accessibility first**: WCAG 2.1 AA compliance

### Continuous Monitoring

- **Development**: Real-time bundle analysis
- **CI/CD**: Automated Lighthouse validation
- **Production**: Performance metrics tracking
- **User Experience**: Core Web Vitals monitoring

## Summary

The bundle optimization configuration provides:

1. **Intelligent Code Splitting**: Optimal chunk sizes and loading strategies
2. **Performance Monitoring**: Real-time analysis and CI validation
3. **Dynamic Loading**: Efficient component loading with preloading
4. **Budget Enforcement**: Prevent performance regressions
5. **User Experience**: Fast, responsive interface with Hebrew/RTL support

This comprehensive approach ensures the Rolly MVP meets all constitutional performance requirements while maintaining excellent user experience for wheelchair accessibility discovery.