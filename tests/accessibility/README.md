# Accessibility Testing Suite for Rolly MVP

Comprehensive accessibility testing framework using axe-core and Playwright, specifically designed for the wheelchair accessibility platform Rolly MVP.

## Overview

This testing suite ensures WCAG 2.1 AA compliance and wheelchair-specific accessibility requirements across the entire platform, with special focus on:

- **Hebrew/RTL interface accessibility**
- **Mobile-first PWA accessibility**
- **Map interface accessibility**
- **Color-blind safe design verification**
- **Touch target size compliance**
- **Screen reader compatibility**

## Quick Start

### Running Accessibility Tests

```bash
# Run all accessibility tests
npm run test:a11y

# Run specific accessibility test suites
npx playwright test tests/accessibility/wcag.test.ts
npx playwright test tests/accessibility/hebrew-rtl.test.ts
npx playwright test tests/accessibility/mobile.test.ts

# Run with accessibility report generation
npx playwright test tests/accessibility/ --reporter=html
```

### Integration with Existing Tests

```typescript
import { runAccessibilityAudit, testHebrewAccessibility } from '../accessibility';

test('My component accessibility', async ({ page }) => {
  await page.goto('/my-component');

  // Run standard WCAG audit
  await runAccessibilityAudit(page);

  // Test Hebrew/RTL accessibility
  await testHebrewAccessibility(page);
});
```

## Test Files

### Core Test Files

- **`wcag.test.ts`** - Comprehensive WCAG 2.1 AA compliance tests
- **`hebrew-rtl.test.ts`** - Hebrew/RTL interface accessibility tests
- **`mobile.test.ts`** - Mobile and touch interface accessibility tests

### Configuration & Utilities

- **`accessibility.config.ts`** - axe-core configurations for different scenarios
- **`helpers.ts`** - Utility functions for common accessibility testing patterns
- **`index.ts`** - Main exports and common test patterns

## Test Configurations

### Standard WCAG 2.1 AA Configuration

```typescript
import { accessibilityConfig } from './accessibility.config';

// Includes all WCAG 2.1 AA rules with 4.5:1 contrast ratio
// Touch targets ≥48×48px, keyboard navigation, proper labeling
```

### Hebrew/RTL Configuration

```typescript
import { hebrewRTLConfig } from './accessibility.config';

// Hebrew language attributes, RTL layout validation
// Cultural appropriateness, Hebrew font rendering
```

### Mobile Configuration

```typescript
import { mobileAccessibilityConfig } from './accessibility.config';

// Stricter touch targets (48×48px), gesture alternatives
// Voice control compatibility, orientation handling
```

### Map Configuration

```typescript
import { mapAccessibilityConfig } from './accessibility.config';

// Keyboard map navigation, marker accessibility
// Zoom control alternatives, geographical content labeling
```

## Constitutional Compliance

This testing suite ensures compliance with Rolly's constitutional principles:

### ✅ Accessibility-First
- WCAG 2.1 AA compliance verification
- Color contrast ≥4.5:1 enforcement
- Touch targets ≥48×48px validation
- Screen reader compatibility testing

### ✅ Hebrew/RTL Support
- Right-to-left layout validation
- Hebrew font rendering verification
- Cultural appropriateness testing
- Language attribute compliance

### ✅ Mobile-First PWA
- Mobile accessibility compliance
- Touch interface validation
- Gesture alternative verification
- Responsive design accessibility

### ✅ Map & Community-Centric
- Map interface accessibility
- Community data accessibility
- Trust indicator accessibility
- Real-time update accessibility

## Usage Examples

### Basic WCAG Audit

```typescript
import { test, expect } from '@playwright/test';
import { runAccessibilityAudit } from '../accessibility';

test('Homepage accessibility', async ({ page }) => {
  await page.goto('/');

  // Comprehensive WCAG 2.1 AA audit
  await runAccessibilityAudit(page);
});
```

### Hebrew/RTL Testing

```typescript
import { testHebrewAccessibility } from '../accessibility';

test('Hebrew interface accessibility', async ({ page }) => {
  await page.goto('/');

  // Test Hebrew content and RTL layout
  await testHebrewAccessibility(page);
});
```

### Mobile Accessibility Testing

```typescript
import { test, devices } from '@playwright/test';
import { testMobileAccessibility } from '../accessibility';

test.use(devices['iPhone 12']);

test('Mobile accessibility', async ({ page }) => {
  await page.goto('/');

  // Test mobile-specific accessibility
  await testMobileAccessibility(page);
});
```

### Map Interface Testing

```typescript
import { testMapAccessibility } from '../accessibility';

test('Map accessibility', async ({ page }) => {
  await page.goto('/');

  // Test map interface accessibility
  await testMapAccessibility(page);
});
```

### Form Accessibility Testing

```typescript
import { checkFormAccessibility } from '../accessibility';

test('Report form accessibility', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-testid="add-report-button"]');

  // Test form accessibility
  await checkFormAccessibility(page, '[data-testid="report-form"]');
});
```

### Custom Accessibility Checks

```typescript
import { checkColorContrast, checkTouchTargetSizes } from '../accessibility';

test('Custom accessibility checks', async ({ page }) => {
  await page.goto('/');

  // Check color contrast (4.5:1 minimum)
  await checkColorContrast(page, '.accessibility-indicators', 4.5);

  // Check touch target sizes (48px minimum)
  await checkTouchTargetSizes(page, 48);
});
```

## Accessibility Indicators Testing

Special focus on wheelchair accessibility status indicators:

```typescript
import { checkAccessibilityIndicators } from '../accessibility';

test('Accessibility status indicators', async ({ page }) => {
  await page.goto('/');

  // Verify indicators use both color and non-color cues
  await checkAccessibilityIndicators(page);
});
```

This ensures accessibility status uses:
- **Color**: Trustworthy Teal (#008080), Cautionary Orange (#FF7F50), Alerting Red (#CD5C5C)
- **Shape**: Different pin shapes (rounded, triangular, square)
- **Icon**: Wheelchair symbols, checkmarks, X marks
- **Text**: Hebrew and English status labels

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Accessibility Tests
on: [push, pull_request]

jobs:
  accessibility:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run accessibility tests
        run: npx playwright test tests/accessibility/

      - name: Upload accessibility report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: accessibility-report
          path: playwright-report/
```

### Performance Considerations

For CI/CD, use the streamlined configuration:

```typescript
import { ciAccessibilityConfig } from './accessibility.config';

// Faster testing with essential rules only
await runAccessibilityAudit(page, ciAccessibilityConfig);
```

## Reporting and Debugging

### Generate Accessibility Reports

```typescript
import { generateAccessibilityReport } from '../accessibility';

test('Generate accessibility report', async ({ page }) => {
  await page.goto('/');

  const report = await generateAccessibilityReport(page, 'Homepage Audit');
  console.log(report); // JSON report with violations and passes
});
```

### Debug Accessibility Issues

```bash
# Run with headed browser for visual debugging
npx playwright test tests/accessibility/wcag.test.ts --headed

# Run with debug mode
npx playwright test tests/accessibility/wcag.test.ts --debug

# Generate HTML report
npx playwright test tests/accessibility/ --reporter=html
```

## Best Practices

### 1. Test Early and Often
- Run accessibility tests in development
- Include in CI/CD pipeline
- Test on real devices when possible

### 2. Progressive Enhancement
- Test core functionality without JavaScript
- Verify graceful degradation
- Ensure offline accessibility

### 3. Real User Testing
- Test with actual wheelchair users
- Verify Hebrew content with native speakers
- Use real assistive technologies

### 4. Continuous Monitoring
- Regular accessibility audits
- Monitor for regressions
- Update tests as features evolve

## Constitutional Alignment

This testing framework directly supports Rolly's constitutional principles:

| Principle | Testing Coverage |
|-----------|------------------|
| **Accessibility-First** | WCAG 2.1 AA compliance, color contrast, touch targets |
| **Test-First Development** | Comprehensive test suite, TDD approach |
| **Hebrew/RTL Support** | RTL layout testing, Hebrew font verification |
| **Mobile-First PWA** | Mobile accessibility, touch interface testing |
| **Map-Centric** | Map accessibility, keyboard navigation alternatives |
| **Security-First** | Accessible security features, safe color indicators |

## Contributing

When adding new accessibility tests:

1. Follow existing patterns in `helpers.ts`
2. Use appropriate configurations from `accessibility.config.ts`
3. Include both automated and manual testing guidance
4. Document constitutional compliance
5. Test across multiple devices and browsers

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [axe-core Documentation](https://www.deque.com/axe/axe-for-web/)
- [Playwright Accessibility Testing](https://playwright.dev/docs/accessibility-testing)
- [Hebrew Web Accessibility](https://www.w3.org/International/techniques/authoring-html#direction)
- [Mobile Accessibility](https://www.w3.org/WAI/mobile/)

---

*This accessibility testing suite ensures Rolly MVP meets the highest standards of accessibility for wheelchair users across all platforms and languages.*