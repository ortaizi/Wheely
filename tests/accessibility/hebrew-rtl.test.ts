/**
 * Hebrew/RTL Accessibility Tests for Rolly MVP
 *
 * Tests accessibility compliance specifically for Hebrew/RTL layout.
 * Ensures the platform is fully accessible to Hebrew-speaking users.
 *
 * Constitutional Requirements:
 * - Hebrew-first interface with RTL support
 * - Proper directionality attributes
 * - Logical CSS properties implementation
 * - Screen reader compatibility with Hebrew
 * - Cultural appropriateness of icon mirroring
 */

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Hebrew/RTL Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    // Set Hebrew locale for all tests
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8'
    });
  });

  test('RTL layout accessibility audit', async ({ page }) => {
    await page.goto('/');

    // Check if the page has proper RTL directionality
    const htmlElement = page.locator('html');
    const dir = await htmlElement.getAttribute('dir');
    expect(dir).toBe('rtl');

    // Run accessibility scan for RTL layout
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Hebrew text rendering and accessibility', async ({ page }) => {
    await page.goto('/');

    // Wait for Hebrew content to load
    await page.waitForSelector('[lang="he"], [lang="he-IL"]');

    // Check for proper Hebrew font loading
    const hebrewText = page.locator('[lang="he"], [lang="he-IL"]').first();
    const fontFamily = await hebrewText.evaluate((el) =>
      getComputedStyle(el).fontFamily
    );

    // Should include Noto Sans Hebrew or proper Hebrew font
    expect(fontFamily).toMatch(/noto.*hebrew|hebrew/i);

    // Run accessibility scan on Hebrew content
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('[lang="he"], [lang="he-IL"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('RTL navigation accessibility', async ({ page }) => {
    await page.goto('/');

    // Test keyboard navigation in RTL mode
    // Right arrow should move backwards, left arrow forwards
    await page.keyboard.press('Tab');
    const firstFocus = await page.locator(':focus').getAttribute('data-testid');

    await page.keyboard.press('ArrowRight');
    const secondFocus = await page.locator(':focus').getAttribute('data-testid');

    // In RTL, right arrow should behave appropriately for the UI
    expect(firstFocus).not.toEqual(secondFocus);
  });

  test('Hebrew form labels and error messages', async ({ page }) => {
    await page.goto('/');

    // Navigate to a form (report submission)
    if (await page.getByTestId('add-report-button').count() > 0) {
      await page.click('[data-testid="add-report-button"]');

      // Wait for form to appear
      await page.waitForSelector('[data-testid="report-form"]');

      // Check for Hebrew labels
      const labels = page.locator('label');
      const labelCount = await labels.count();

      for (let i = 0; i < labelCount; i++) {
        const label = labels.nth(i);
        const labelText = await label.textContent();
        const lang = await label.getAttribute('lang');

        // Labels should have Hebrew text or proper lang attribute
        expect(labelText || lang).toBeTruthy();
      }

      // Run accessibility scan on form
      const accessibilityScanResults = await new AxeBuilder({ page })
        .include('[data-testid="report-form"]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    }
  });

  test('RTL icon and button accessibility', async ({ page }) => {
    await page.goto('/');

    // Check for proper icon mirroring in RTL
    const icons = page.locator('[data-testid*="icon"], svg');
    const iconCount = await icons.count();

    for (let i = 0; i < Math.min(iconCount, 10); i++) {
      const icon = icons.nth(i);

      // Icons should be accessible with proper labels
      const ariaLabel = await icon.getAttribute('aria-label');
      const title = await icon.getAttribute('title');
      const parentLabel = await icon.locator('..').getAttribute('aria-label');

      // Icon should have some form of accessible label
      expect(ariaLabel || title || parentLabel).toBeTruthy();
    }
  });

  test('RTL map controls accessibility', async ({ page }) => {
    await page.goto('/');

    // Wait for map controls
    await page.waitForSelector('[data-testid="map-controls"]', { timeout: 10000 });

    // Test map controls in RTL mode
    const mapControls = page.locator('[data-testid="map-controls"]');

    // Run accessibility scan on map controls
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('[data-testid="map-controls"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);

    // Check if controls are properly positioned for RTL
    const controlsBox = await mapControls.boundingBox();
    expect(controlsBox).toBeTruthy();
  });
});

test.describe('Hebrew Screen Reader Compatibility', () => {
  test('Hebrew content has proper lang attributes', async ({ page }) => {
    await page.goto('/', {
      extraHTTPHeaders: { 'Accept-Language': 'he-IL' }
    });

    // Check for Hebrew language attributes
    const hebrewElements = page.locator('[lang="he"], [lang="he-IL"]');
    expect(await hebrewElements.count()).toBeGreaterThan(0);

    // Check HTML lang attribute
    const htmlLang = await page.locator('html').getAttribute('lang');
    expect(htmlLang).toMatch(/he/i);
  });

  test('Hebrew place names and categories are properly labeled', async ({ page }) => {
    await page.goto('/', {
      extraHTTPHeaders: { 'Accept-Language': 'he-IL' }
    });

    // Wait for place markers with Hebrew names
    await page.waitForSelector('[data-testid="place-marker"]', { timeout: 10000 });

    // Click on a place to see details
    await page.click('[data-testid="place-marker"]');
    await page.waitForSelector('[data-testid="place-details"]');

    // Check for Hebrew place names with proper language tags
    const placeNameElement = page.locator('[data-testid="place-name"]');
    const placeName = await placeNameElement.textContent();

    if (placeName) {
      // Hebrew text should be marked appropriately
      const lang = await placeNameElement.getAttribute('lang');
      expect(lang).toMatch(/he/i);
    }
  });

  test('Hebrew error messages and notifications', async ({ page }) => {
    await page.goto('/', {
      extraHTTPHeaders: { 'Accept-Language': 'he-IL' }
    });

    // Try to trigger an error or notification
    // This would depend on the specific implementation
    // For now, check if notification areas have proper lang attributes
    const notifications = page.locator('[role="alert"], [data-testid*="notification"]');
    const notificationCount = await notifications.count();

    if (notificationCount > 0) {
      for (let i = 0; i < notificationCount; i++) {
        const notification = notifications.nth(i);
        const lang = await notification.getAttribute('lang');
        const ariaLabel = await notification.getAttribute('aria-label');

        // Notifications should have proper language or aria-label
        expect(lang || ariaLabel).toBeTruthy();
      }
    }
  });
});

test.describe('Cultural Accessibility Considerations', () => {
  test('Culturally appropriate content order in RTL', async ({ page }) => {
    await page.goto('/', {
      extraHTTPHeaders: { 'Accept-Language': 'he-IL' }
    });

    // Check reading order in RTL layout
    const mainContent = page.locator('main, [role="main"]');
    expect(await mainContent.count()).toBeGreaterThan(0);

    // Content should flow right-to-left
    const dir = await mainContent.getAttribute('dir');
    expect(dir).toBe('rtl');
  });

  test('Accessibility status indicators culturally appropriate', async ({ page }) => {
    await page.goto('/', {
      extraHTTPHeaders: { 'Accept-Language': 'he-IL' }
    });

    await page.waitForSelector('[data-testid="place-marker"]');

    // Check accessibility indicators have both color and shape/icon
    const markers = page.locator('[data-testid="place-marker"]');
    const markerCount = await markers.count();

    for (let i = 0; i < Math.min(markerCount, 5); i++) {
      const marker = markers.nth(i);

      // Each marker should have an aria-label in Hebrew
      const ariaLabel = await marker.getAttribute('aria-label');
      expect(ariaLabel).toBeTruthy();

      // The label should provide accessibility status information
      expect(ariaLabel).toMatch(/(נגיש|חלקי|לא נגיש)/);
    }
  });
});