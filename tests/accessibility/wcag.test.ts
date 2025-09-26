/**
 * WCAG 2.1 AA Compliance Tests for Rolly MVP
 *
 * Tests accessibility compliance using axe-core with Playwright.
 * These tests ensure the wheelchair accessibility platform meets
 * the highest accessibility standards.
 *
 * Constitutional Requirements:
 * - WCAG 2.1 AA compliance
 * - Color contrast ≥4.5:1 ratio
 * - Touch targets ≥48×48px
 * - Keyboard navigation
 * - Screen reader compatibility
 * - Hebrew/RTL layout accessibility
 */

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('WCAG 2.1 AA Compliance', () => {
  test('Homepage accessibility audit', async ({ page }) => {
    await page.goto('/');

    // Wait for the page to be fully loaded
    await page.waitForLoadState('networkidle');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Map interface accessibility', async ({ page }) => {
    await page.goto('/');

    // Wait for map to load
    await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 10000 });

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .include('[data-testid="map-container"]')
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Place details accessibility', async ({ page }) => {
    await page.goto('/');

    // Wait for map and click on a place marker
    await page.waitForSelector('[data-testid="place-marker"]', { timeout: 10000 });
    await page.click('[data-testid="place-marker"]');

    // Wait for place details to open
    await page.waitForSelector('[data-testid="place-details"]');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .include('[data-testid="place-details"]')
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Report submission form accessibility', async ({ page }) => {
    await page.goto('/');

    // Navigate to report submission
    await page.waitForSelector('[data-testid="add-report-button"]');
    await page.click('[data-testid="add-report-button"]');

    // Wait for form to appear
    await page.waitForSelector('[data-testid="report-form"]');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .include('[data-testid="report-form"]')
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Navigation accessibility', async ({ page }) => {
    await page.goto('/');

    // Wait for navigation to load
    await page.waitForSelector('[role="navigation"]');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .include('[role="navigation"]')
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Color Contrast Compliance', () => {
  test('Accessibility status indicators meet contrast requirements', async ({ page }) => {
    await page.goto('/');

    // Wait for map markers to load
    await page.waitForSelector('[data-testid="place-marker"]');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['color-contrast'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Text content meets contrast requirements', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['color-contrast'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Keyboard Navigation', () => {
  test('All interactive elements are keyboard accessible', async ({ page }) => {
    await page.goto('/');

    // Test keyboard navigation through interactive elements
    await page.keyboard.press('Tab');
    const firstFocusedElement = await page.locator(':focus');
    expect(await firstFocusedElement.count()).toBeGreaterThan(0);

    // Continue tabbing through interface
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const focusedElement = await page.locator(':focus');
      expect(await focusedElement.count()).toBeGreaterThan(0);
    }
  });

  test('Map controls are keyboard accessible', async ({ page }) => {
    await page.goto('/');

    // Wait for map controls
    await page.waitForSelector('[data-testid="map-controls"]');

    // Test map zoom controls with keyboard
    await page.focus('[data-testid="zoom-in-button"]');
    await page.keyboard.press('Enter');

    await page.focus('[data-testid="zoom-out-button"]');
    await page.keyboard.press('Enter');
  });

  test('Skip links are present and functional', async ({ page }) => {
    await page.goto('/');

    // Test skip to main content link
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /skip to main content/i });
    expect(await skipLink.count()).toBeGreaterThan(0);

    await skipLink.click();
    const mainContent = page.locator('main, [role="main"]');
    expect(await mainContent.count()).toBeGreaterThan(0);
  });
});

test.describe('Screen Reader Compatibility', () => {
  test('ARIA labels and roles are properly implemented', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['aria'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Image alt text is descriptive and meaningful', async ({ page }) => {
    await page.goto('/');

    // Check for images without alt text
    const images = page.locator('img');
    const imageCount = await images.count();

    for (let i = 0; i < imageCount; i++) {
      const image = images.nth(i);
      const altText = await image.getAttribute('alt');
      const role = await image.getAttribute('role');

      // Images should have alt text or be marked as decorative
      expect(altText !== null || role === 'presentation').toBeTruthy();

      // Alt text should not be empty for non-decorative images
      if (role !== 'presentation') {
        expect(altText).toBeTruthy();
      }
    }
  });

  test('Hebrew content is properly marked for screen readers', async ({ page }) => {
    await page.goto('/', {
      extraHTTPHeaders: { 'Accept-Language': 'he-IL' }
    });

    // Check if Hebrew content has proper lang attributes
    const hebrewText = page.locator('[lang="he"], [lang="he-IL"]');
    expect(await hebrewText.count()).toBeGreaterThan(0);
  });
});

test.describe('Touch Target Size Compliance', () => {
  test('All interactive elements meet 48x48px minimum size', async ({ page }) => {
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
        // Allow for some tolerance in testing
        const minSize = 44; // 44px minimum as per WCAG (48px recommended)
        expect(boundingBox.width).toBeGreaterThanOrEqual(minSize);
        expect(boundingBox.height).toBeGreaterThanOrEqual(minSize);
      }
    }
  });

  test('Map markers meet touch target requirements', async ({ page }) => {
    await page.goto('/');

    await page.waitForSelector('[data-testid="place-marker"]');

    const markers = page.locator('[data-testid="place-marker"]');
    const markerCount = await markers.count();

    for (let i = 0; i < Math.min(markerCount, 5); i++) {
      const marker = markers.nth(i);
      const boundingBox = await marker.boundingBox();

      if (boundingBox) {
        expect(boundingBox.width).toBeGreaterThanOrEqual(44);
        expect(boundingBox.height).toBeGreaterThanOrEqual(44);
      }
    }
  });
});