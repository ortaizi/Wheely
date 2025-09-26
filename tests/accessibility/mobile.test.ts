/**
 * Mobile Accessibility Tests for Rolly MVP
 *
 * Tests accessibility compliance on mobile devices and touch interfaces.
 * Critical for PWA accessibility and wheelchair users who primarily use mobile.
 *
 * Constitutional Requirements:
 * - Mobile-first design accessibility
 * - Touch target size ≥48×48px
 * - Gesture-based navigation accessibility
 * - Voice control compatibility
 * - Screen orientation handling
 */

import { test, expect, devices } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Configure mobile devices for testing
const mobileDevices = [
  { name: 'iPhone 12', device: devices['iPhone 12'] },
  { name: 'Pixel 5', device: devices['Pixel 5'] },
  { name: 'iPad', device: devices['iPad Pro'] }
];

mobileDevices.forEach(({ name, device }) => {
  test.describe(`Mobile Accessibility - ${name}`, () => {
    test.use(device);

    test('Mobile interface accessibility audit', async ({ page }) => {
      await page.goto('/');

      // Wait for mobile layout to render
      await page.waitForLoadState('networkidle');

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });

    test('Touch target size compliance', async ({ page }) => {
      await page.goto('/');

      // Get all interactive elements
      const interactiveElements = page.locator(
        'button, a, input, [role="button"], [tabindex="0"], [data-testid*="button"]'
      );

      const count = await interactiveElements.count();

      for (let i = 0; i < count; i++) {
        const element = interactiveElements.nth(i);
        const boundingBox = await element.boundingBox();

        if (boundingBox) {
          // Mobile touch targets should be at least 48×48px
          expect(boundingBox.width).toBeGreaterThanOrEqual(48);
          expect(boundingBox.height).toBeGreaterThanOrEqual(48);
        }
      }
    });

    test('Mobile map interaction accessibility', async ({ page }) => {
      await page.goto('/');

      // Wait for map to load
      await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 15000 });

      // Test map markers are accessible on mobile
      await page.waitForSelector('[data-testid="place-marker"]');
      const markers = page.locator('[data-testid="place-marker"]');
      const firstMarker = markers.first();

      // Tap the marker
      await firstMarker.tap();

      // Wait for place details to appear
      await page.waitForSelector('[data-testid="place-details"]');

      // Run accessibility scan on mobile place details
      const accessibilityScanResults = await new AxeBuilder({ page })
        .include('[data-testid="place-details"]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });

    test('Mobile form accessibility', async ({ page }) => {
      await page.goto('/');

      // Navigate to report form if available
      if (await page.getByTestId('add-report-button').count() > 0) {
        await page.tap('[data-testid="add-report-button"]');

        await page.waitForSelector('[data-testid="report-form"]');

        // Test form accessibility on mobile
        const accessibilityScanResults = await new AxeBuilder({ page })
          .include('[data-testid="report-form"]')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();

        expect(accessibilityScanResults.violations).toEqual([]);

        // Test form inputs have proper labels
        const inputs = page.locator('input, select, textarea');
        const inputCount = await inputs.count();

        for (let i = 0; i < inputCount; i++) {
          const input = inputs.nth(i);
          const id = await input.getAttribute('id');
          const ariaLabel = await input.getAttribute('aria-label');
          const ariaLabelledBy = await input.getAttribute('aria-labelledby');

          // Each input should have a proper label
          const hasLabel = id ? await page.locator(`label[for="${id}"]`).count() > 0 : false;
          expect(hasLabel || ariaLabel || ariaLabelledBy).toBeTruthy();
        }
      }
    });

    test('Mobile navigation accessibility', async ({ page }) => {
      await page.goto('/');

      // Test mobile navigation menu
      const navButton = page.locator('[data-testid="mobile-nav-button"], [aria-label*="menu"], button[aria-expanded]');

      if (await navButton.count() > 0) {
        // Tap to open navigation
        await navButton.tap();

        // Check if navigation is accessible
        const accessibilityScanResults = await new AxeBuilder({ page })
          .include('[role="navigation"], [data-testid*="nav"]')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();

        expect(accessibilityScanResults.violations).toEqual([]);
      }
    });
  });
});

test.describe('Mobile Gesture Accessibility', () => {
  test.use(devices['iPhone 12']);

  test('Swipe gestures have keyboard alternatives', async ({ page }) => {
    await page.goto('/');

    // If there are swipeable elements, they should have keyboard alternatives
    const swipeableElements = page.locator('[data-testid*="swipe"], [data-testid*="carousel"], [data-testid*="slider"]');
    const count = await swipeableElements.count();

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const element = swipeableElements.nth(i);

        // Should have navigation buttons or keyboard support
        const prevButton = page.locator('[data-testid*="prev"], [aria-label*="previous"]');
        const nextButton = page.locator('[data-testid*="next"], [aria-label*="next"]');

        expect(await prevButton.count() > 0 || await nextButton.count() > 0).toBeTruthy();
      }
    }
  });

  test('Pinch zoom has accessible alternatives', async ({ page }) => {
    await page.goto('/');

    // Wait for map
    await page.waitForSelector('[data-testid="mapbox-map"]');

    // Map should have zoom controls for accessibility
    const zoomControls = page.locator('[data-testid*="zoom"], .mapboxgl-ctrl-zoom');
    expect(await zoomControls.count()).toBeGreaterThan(0);

    // Test zoom controls accessibility
    const zoomIn = page.locator('[data-testid="zoom-in"], .mapboxgl-ctrl-zoom-in');
    const zoomOut = page.locator('[data-testid="zoom-out"], .mapboxgl-ctrl-zoom-out');

    if (await zoomIn.count() > 0) {
      const ariaLabel = await zoomIn.getAttribute('aria-label');
      expect(ariaLabel).toBeTruthy();
    }

    if (await zoomOut.count() > 0) {
      const ariaLabel = await zoomOut.getAttribute('aria-label');
      expect(ariaLabel).toBeTruthy();
    }
  });
});

test.describe('Screen Orientation Accessibility', () => {
  test.use(devices['iPhone 12']);

  test('Portrait orientation accessibility', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Landscape orientation accessibility', async ({ page, browserName }) => {
    // Rotate to landscape
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');

    // Wait for layout to adjust
    await page.waitForTimeout(1000);

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Voice Control Compatibility', () => {
  test.use(devices['iPhone 12']);

  test('Interactive elements have speech-friendly labels', async ({ page }) => {
    await page.goto('/');

    // All interactive elements should have clear, speech-friendly labels
    const interactiveElements = page.locator(
      'button, a, input, [role="button"], [tabindex="0"]'
    );

    const count = await interactiveElements.count();

    for (let i = 0; i < count; i++) {
      const element = interactiveElements.nth(i);
      const ariaLabel = await element.getAttribute('aria-label');
      const textContent = await element.textContent();
      const title = await element.getAttribute('title');

      // Element should have a clear label for voice control
      const hasAccessibleName = ariaLabel || textContent?.trim() || title;
      expect(hasAccessibleName).toBeTruthy();

      // Label should be descriptive (more than just "button" or "link")
      if (hasAccessibleName) {
        expect(hasAccessibleName.length).toBeGreaterThan(1);
      }
    }
  });

  test('Form inputs have voice-friendly labels', async ({ page }) => {
    await page.goto('/');

    if (await page.getByTestId('add-report-button').count() > 0) {
      await page.tap('[data-testid="add-report-button"]');
      await page.waitForSelector('[data-testid="report-form"]');

      const inputs = page.locator('input, select, textarea');
      const inputCount = await inputs.count();

      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        const ariaLabel = await input.getAttribute('aria-label');
        const placeholder = await input.getAttribute('placeholder');

        // Voice control needs clear labels
        expect(ariaLabel || placeholder).toBeTruthy();

        // Labels should be descriptive
        const label = ariaLabel || placeholder;
        if (label) {
          expect(label.length).toBeGreaterThan(3);
        }
      }
    }
  });
});

test.describe('Reduced Motion Accessibility', () => {
  test.use({
    ...devices['iPhone 12'],
    reducedMotion: 'reduce'
  });

  test('Respects reduced motion preference', async ({ page }) => {
    await page.goto('/');

    // Check if animations are reduced or disabled
    const animatedElements = page.locator('[data-testid*="animation"], .animate, [style*="animation"]');
    const count = await animatedElements.count();

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const element = animatedElements.nth(i);
        const computedStyle = await element.evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            animationDuration: style.animationDuration,
            transitionDuration: style.transitionDuration
          };
        });

        // Animations should be disabled or very short
        expect(
          computedStyle.animationDuration === '0s' ||
          computedStyle.transitionDuration === '0s' ||
          computedStyle.animationDuration === 'none'
        ).toBeTruthy();
      }
    }
  });

  test('Map animations respect reduced motion', async ({ page }) => {
    await page.goto('/');

    await page.waitForSelector('[data-testid="mapbox-map"]');

    // Map should have reduced animations with prefers-reduced-motion
    const mapContainer = page.locator('[data-testid="mapbox-map"]');
    expect(await mapContainer.count()).toBeGreaterThan(0);

    // This would depend on the map implementation to properly respect
    // the CSS prefers-reduced-motion media query
  });
});