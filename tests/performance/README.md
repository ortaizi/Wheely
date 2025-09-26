# Performance Tests - Lighthouse CI

Comprehensive performance testing for the Rolly MVP wheelchair accessibility platform using Lighthouse CI.

## Overview

These tests validate constitutional performance requirements:
- Core Web Vitals compliance (LCP <2.5s, FID <100ms, CLS <0.1)
- PWA performance standards (90+ scores)
- Bundle optimization targets (<800KB total)
- Hebrew/RTL interface performance
- Accessibility compliance (WCAG 2.1 AA)
- Mobile-first performance optimization

## Running Performance Tests

### Prerequisites

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Start the production server**:
   ```bash
   npm start
   ```

3. **Run in a separate terminal**:

### Test Commands

```bash
# Run all performance tests
npm run test:performance

# Run with browser visible (debugging)
npm run test:performance:headed

# Run with step-by-step debugging
npm run test:performance:debug

# Run Lighthouse CI directly
npm run performance:lighthouse-ci

# Run all performance tools
npm run performance:all
```

## Test Coverage

### Core Tests

1. **Homepage Performance** - Overall app performance
2. **Map Page Performance** - Performance with Mapbox GL JS
3. **PWA Compliance** - Service worker, manifest, offline functionality
4. **Hebrew/RTL Performance** - Localized interface performance
5. **Report Page Performance** - Form submission optimization
6. **Mobile Performance** - Slow network conditions
7. **Bundle Optimization** - Code splitting and unused code detection
8. **Accessibility Compliance** - WCAG 2.1 AA validation
9. **Security & Best Practices** - CSP, vulnerability scanning

### Performance Budgets

| Page Type | Total Size | Performance Score | PWA Score | Accessibility Score |
|-----------|------------|-------------------|-----------|---------------------|
| Homepage | <800KB | 90+ | 90+ | 90+ |
| Map Page | <1.2MB | 85+ | 90+ | 90+ |
| Report Page | <600KB | 90+ | 90+ | 90+ |

### Core Web Vitals Targets

- **First Contentful Paint (FCP)**: <2.0s
- **Largest Contentful Paint (LCP)**: <2.5s
- **First Input Delay (FID)**: <100ms
- **Cumulative Layout Shift (CLS)**: <0.1
- **Speed Index**: <3.0s

## Configuration

Performance tests use the Lighthouse CI configuration in `lighthouse.config.js` with:

- **Mobile-first testing** (primary target)
- **Hebrew locale** (`he-IL`)
- **3G throttling** for realistic conditions
- **PWA-focused audits**
- **WCAG 2.1 AA compliance**

## Output and Reports

### Test Results

Tests generate detailed reports in `.lighthouseci/` directory:
- Individual JSON reports for each test
- Performance summary markdown file
- HTML reports for visual review

### Continuous Integration

Performance tests are designed to run in CI/CD pipelines:
- Fails build if performance budgets are exceeded
- Generates reports for performance monitoring
- Tracks performance regression over time

## Troubleshooting

### Common Issues

1. **"Server not running" error**:
   ```bash
   npm run build && npm start
   # Wait for server to start, then run tests
   ```

2. **Performance budget failures**:
   - Check bundle size with `npm run performance:bundle-analyze`
   - Review Lighthouse recommendations in generated reports

3. **PWA tests failing**:
   - Ensure service worker is registered
   - Verify manifest.json is valid
   - Check offline functionality

### Performance Optimization

If tests fail, consider these optimizations:

1. **Bundle Size**:
   - Enable code splitting
   - Remove unused dependencies
   - Optimize images and fonts

2. **Runtime Performance**:
   - Minimize main thread work
   - Optimize re-renders
   - Use performance profiling

3. **PWA Features**:
   - Implement service worker caching
   - Add offline queue for reports
   - Optimize critical rendering path

## Integration with Development Workflow

### Pre-commit Checks

Add performance validation to your workflow:

```bash
# Add to package.json scripts
"pre-commit": "npm run validate && npm run test:performance"
```

### Performance Monitoring

Regular performance audits:
- Run weekly performance reports
- Monitor Core Web Vitals in production
- Set up alerts for performance regression

## Constitutional Compliance

These tests ensure compliance with Rolly's constitutional principles:

- ✅ **Performance & Offline-First**: <3s loads, 90+ Lighthouse scores
- ✅ **PWA Excellence**: S-Tier PWA requirements
- ✅ **Simple, Minimalist, RTL-Optimized**: Hebrew interface performance
- ✅ **Test-First & Data Accuracy**: Comprehensive validation
- ✅ **Accessibility-First**: WCAG 2.1 AA compliance

For detailed requirements, see `/context/design-principles.md` and the project constitution.