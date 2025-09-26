import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Integration Test: Map Discovery & Place Viewing
 *
 * This test validates the core user story:
 * "Dana opens the app to find wheelchair accessible cafes nearby"
 *
 * Test Requirements (from quickstart.md):
 * - Map loads within 2 seconds
 * - Current location detected (or defaults to Tel Aviv)
 * - Color-blind safe accessibility indicators
 * - Place details with progressive disclosure
 * - Real-time filtering functionality
 * - WCAG 2.1 AA compliance
 */

test.describe('Map Discovery & Place Viewing', () => {

  test.beforeEach(async ({ page }) => {
    // Navigate to the home page (map interface)
    await page.goto('/');
  });

  test('should load map interface within performance requirements', async ({ page }) => {
    const startTime = Date.now();

    // Wait for map container to be visible
    const mapContainer = page.locator('[data-testid="map-container"]');
    await expect(mapContainer).toBeVisible({ timeout: 2000 });

    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(2000); // Map must load within 2 seconds

    // Verify map initialization
    await expect(page.locator('[data-testid="mapbox-canvas"]')).toBeVisible();
  });

  test('should display current location or default to Tel Aviv', async ({ page }) => {
    // Mock geolocation to test default behavior
    await page.context().setGeolocation({ latitude: 32.0853, longitude: 34.7818 }); // Tel Aviv

    // Check if location is detected/set
    const locationIndicator = page.locator('[data-testid="current-location"]');
    await expect(locationIndicator).toBeVisible();

    // Verify map is centered on a valid location
    const mapCenter = await page.locator('[data-testid="map-center-coordinates"]');
    await expect(mapCenter).toContainText(/32\.08|34\.78/); // Tel Aviv coordinates
  });

  test('should display accessibility pins with color-blind safe indicators', async ({ page }) => {
    // Wait for places to load
    await page.waitForSelector('[data-testid="place-pin"]', { timeout: 5000 });

    // Test Trustworthy Teal pins (fully accessible)
    const accessiblePins = page.locator('[data-testid="place-pin"][data-status="accessible"]');
    await expect(accessiblePins.first()).toBeVisible();

    // Verify color-blind safe design: shape + icon combination (not just color)
    const accessiblePin = accessiblePins.first();
    await expect(accessiblePin).toHaveAttribute('data-shape', 'circle'); // Rounded pin
    await expect(accessiblePin.locator('[data-testid="wheelchair-icon"]')).toBeVisible();

    // Test Cautionary Orange pins (partially accessible)
    const partialPins = page.locator('[data-testid="place-pin"][data-status="partial"]');
    if (await partialPins.count() > 0) {
      await expect(partialPins.first()).toHaveAttribute('data-shape', 'triangle'); // Triangular pin
      await expect(partialPins.first().locator('[data-testid="broken-wheelchair-icon"]')).toBeVisible();
    }

    // Test Alerting Red pins (not accessible)
    const notAccessiblePins = page.locator('[data-testid="place-pin"][data-status="not_accessible"]');
    if (await notAccessiblePins.count() > 0) {
      await expect(notAccessiblePins.first()).toHaveAttribute('data-shape', 'square'); // Square pin
      await expect(notAccessiblePins.first().locator('[data-testid="x-icon"]')).toBeVisible();
    }
  });

  test('should open place details with progressive disclosure', async ({ page }) => {
    // Wait for at least one place pin to be available
    await page.waitForSelector('[data-testid="place-pin"]', { timeout: 5000 });

    // Click on the first place pin
    const firstPin = page.locator('[data-testid="place-pin"]').first();
    await firstPin.click();

    // Verify place detail card opens
    const placeDetailCard = page.locator('[data-testid="place-detail-card"]');
    await expect(placeDetailCard).toBeVisible({ timeout: 2000 });

    // Essential accessibility info shown first (progressive disclosure)
    await expect(placeDetailCard.locator('[data-testid="accessibility-status"]')).toBeVisible();
    await expect(placeDetailCard.locator('[data-testid="place-name"]')).toBeVisible();
    await expect(placeDetailCard.locator('[data-testid="place-address"]')).toBeVisible();

    // Trust badge displayed (Community/Verified)
    const trustBadge = placeDetailCard.locator('[data-testid="trust-badge"]');
    await expect(trustBadge).toBeVisible();
    const trustBadgeText = await trustBadge.textContent();
    expect(trustBadgeText).toMatch(/(Community|Verified)/);

    // Distance calculation
    await expect(placeDetailCard.locator('[data-testid="distance-from-user"]')).toBeVisible();

    // Recent reports section
    await expect(placeDetailCard.locator('[data-testid="recent-reports"]')).toBeVisible();
  });

  test('should support real-time filtering by accessibility status', async ({ page }) => {
    // Wait for initial places to load
    await page.waitForSelector('[data-testid="place-pin"]', { timeout: 5000 });
    const initialPinCount = await page.locator('[data-testid="place-pin"]').count();

    // Apply "Fully Accessible Only" filter
    const filterButton = page.locator('[data-testid="accessibility-filter"]');
    await filterButton.click();

    const fullyAccessibleFilter = page.locator('[data-testid="filter-accessible-only"]');
    await fullyAccessibleFilter.check();

    // Verify filter applies within 1 second
    const startTime = Date.now();
    await page.waitForFunction(() => {
      const pins = document.querySelectorAll('[data-testid="place-pin"]');
      return Array.from(pins).every(pin => pin.getAttribute('data-status') === 'accessible');
    }, {}, { timeout: 1000 });

    const filterTime = Date.now() - startTime;
    expect(filterTime).toBeLessThan(1000); // Filter must apply within 1 second

    // Verify only accessible pins are visible
    const accessiblePins = page.locator('[data-testid="place-pin"][data-status="accessible"]');
    const allVisiblePins = page.locator('[data-testid="place-pin"]:visible');
    expect(await accessiblePins.count()).toBe(await allVisiblePins.count());
  });

  test('should support filtering by place category', async ({ page }) => {
    // Wait for places to load
    await page.waitForSelector('[data-testid="place-pin"]', { timeout: 5000 });

    // Open category filter
    const categoryFilter = page.locator('[data-testid="category-filter"]');
    await categoryFilter.click();

    // Select "Café" category (Hebrew: בית קפה)
    const cafeFilter = page.locator('[data-testid="category-cafe"]');
    await cafeFilter.check();

    // Verify only cafe pins are visible
    await page.waitForFunction(() => {
      const pins = document.querySelectorAll('[data-testid="place-pin"]:visible');
      return Array.from(pins).every(pin =>
        pin.getAttribute('data-category') === 'cafe' || pins.length === 0
      );
    });

    // Verify cafe icon is displayed on filtered pins
    const visiblePins = page.locator('[data-testid="place-pin"]:visible');
    if (await visiblePins.count() > 0) {
      await expect(visiblePins.first().locator('[data-testid="coffee-icon"]')).toBeVisible();
    }
  });

  test('should support place name search functionality', async ({ page }) => {
    // Wait for places to load
    await page.waitForSelector('[data-testid="place-pin"]', { timeout: 5000 });

    // Use search functionality
    const searchInput = page.locator('[data-testid="place-search"]');
    await searchInput.fill('בית קפה'); // Hebrew for "café"

    // Verify search results update dynamically
    await page.waitForFunction(() => {
      const pins = document.querySelectorAll('[data-testid="place-pin"]:visible');
      return pins.length >= 0; // Allow for empty results
    });

    // If results exist, verify they match search term
    const searchResults = page.locator('[data-testid="place-pin"]:visible');
    if (await searchResults.count() > 0) {
      // Click first result to verify it contains the search term
      await searchResults.first().click();
      const placeDetailCard = page.locator('[data-testid="place-detail-card"]');
      await expect(placeDetailCard).toBeVisible();

      const placeName = await placeDetailCard.locator('[data-testid="place-name"]').textContent();
      expect(placeName?.toLowerCase()).toContain('קפה'); // Contains "café" in Hebrew
    }
  });

  test('should maintain smooth performance during interactions', async ({ page }) => {
    // Monitor performance during map interactions
    const performanceEntries: any[] = [];

    page.on('metrics', (metrics) => {
      performanceEntries.push(metrics);
    });

    // Wait for initial load
    await page.waitForSelector('[data-testid="place-pin"]', { timeout: 5000 });

    // Perform various interactions
    const filterButton = page.locator('[data-testid="accessibility-filter"]');
    await filterButton.click();

    const fullyAccessibleFilter = page.locator('[data-testid="filter-accessible-only"]');
    await fullyAccessibleFilter.check();

    // Click on a place pin
    const firstPin = page.locator('[data-testid="place-pin"]').first();
    await firstPin.click();

    // Verify transitions are smooth (no long blocking operations)
    const longTasks = await page.evaluate(() => {
      return new Promise(resolve => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          resolve(entries.filter((entry: any) => entry.duration > 50)); // Tasks over 50ms
        }).observe({ entryTypes: ['longtask'] });

        setTimeout(() => resolve([]), 1000); // Timeout after 1 second
      });
    });

    expect(Array.isArray(longTasks) ? longTasks.length : 0).toBe(0); // No long tasks
  });

  test('should be accessible according to WCAG 2.1 AA standards', async ({ page }) => {
    // Wait for content to load
    await page.waitForSelector('[data-testid="map-container"]', { timeout: 5000 });

    // Run accessibility scan
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);

    // Verify specific accessibility requirements

    // Touch targets are at least 48x48px
    const touchTargets = page.locator('[data-testid="place-pin"], button, [role="button"]');
    const touchTargetCount = await touchTargets.count();

    for (let i = 0; i < Math.min(touchTargetCount, 5); i++) { // Test first 5 targets
      const target = touchTargets.nth(i);
      const boundingBox = await target.boundingBox();
      if (boundingBox) {
        expect(boundingBox.width).toBeGreaterThanOrEqual(48);
        expect(boundingBox.height).toBeGreaterThanOrEqual(48);
      }
    }

    // Color contrast validation (automated by axe-core)
    // Keyboard navigation support
    await page.keyboard.press('Tab');
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();
  });

  test('should handle offline state gracefully', async ({ page }) => {
    // Load the page normally first
    await page.waitForSelector('[data-testid="map-container"]', { timeout: 5000 });

    // Simulate offline state
    await page.context().setOffline(true);

    // Verify offline indicator appears
    const offlineIndicator = page.locator('[data-testid="offline-indicator"]');
    await expect(offlineIndicator).toBeVisible({ timeout: 3000 });

    // Verify previously loaded content remains accessible
    const mapContainer = page.locator('[data-testid="map-container"]');
    await expect(mapContainer).toBeVisible();

    // Try to interact with cached place data
    const placePins = page.locator('[data-testid="place-pin"]');
    if (await placePins.count() > 0) {
      await placePins.first().click();
      // Should still show place details from cache
      const placeDetailCard = page.locator('[data-testid="place-detail-card"]');
      await expect(placeDetailCard).toBeVisible();
    }
  });

  test('should support Hebrew/RTL interface correctly', async ({ page }) => {
    // Set Hebrew locale
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'language', {
        get: () => 'he-IL'
      });
      Object.defineProperty(navigator, 'languages', {
        get: () => ['he-IL', 'he']
      });
    });

    await page.reload();
    await page.waitForSelector('[data-testid="map-container"]', { timeout: 5000 });

    // Verify RTL layout
    const body = page.locator('body');
    await expect(body).toHaveAttribute('dir', 'rtl');

    // Verify Hebrew typography
    const hebrewText = page.locator('text=בית קפה').first(); // Hebrew for "café"
    if (await hebrewText.isVisible()) {
      // Verify Noto Sans Hebrew font is loaded
      const fontFamily = await hebrewText.evaluate(el =>
        getComputedStyle(el).fontFamily
      );
      expect(fontFamily).toContain('Noto Sans Hebrew');
    }

    // Verify navigation menu aligned to right
    const navigationMenu = page.locator('[data-testid="navigation-menu"]');
    if (await navigationMenu.isVisible()) {
      const styles = await navigationMenu.evaluate(el =>
        getComputedStyle(el).textAlign
      );
      expect(styles).toBe('right');
    }

    // Verify icons are properly mirrored for RTL
    const directionalIcons = page.locator('[data-testid*="arrow"], [data-testid*="chevron"]');
    if (await directionalIcons.count() > 0) {
      const transform = await directionalIcons.first().evaluate(el =>
        getComputedStyle(el).transform
      );
      // Should have scale(-1, 1) transformation for RTL
      expect(transform).toMatch(/matrix\(-1,\s*0,\s*0,\s*1/);
    }
  });

  test('should track real-time updates within 3 seconds', async ({ page }) => {
    // This test simulates the real-time requirement but will initially fail
    // since real-time infrastructure isn't implemented yet

    await page.waitForSelector('[data-testid="map-container"]', { timeout: 5000 });

    // Mock a real-time update
    await page.evaluate(() => {
      // Simulate Supabase real-time subscription
      const mockUpdate = {
        eventType: 'UPDATE',
        table: 'places',
        old: { confidence_score: 0.5 },
        new: { confidence_score: 0.8, current_accessibility_status: 'accessible' }
      };

      // This would trigger the real-time update handler
      window.dispatchEvent(new CustomEvent('place-update', { detail: mockUpdate }));
    });

    // Verify update propagates within 3 seconds
    const startTime = Date.now();

    // This will initially fail since real-time infrastructure isn't implemented
    await expect(async () => {
      const updateTime = Date.now() - startTime;
      expect(updateTime).toBeLessThan(3000);

      // Look for visual indication of update
      const updatedPin = page.locator('[data-testid="place-pin"][data-recently-updated="true"]');
      await expect(updatedPin).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 3000 });
  });
});

/**
 * Expected Test Results:
 *
 * THESE TESTS MUST FAIL INITIALLY (TDD Approach)
 *
 * 1. ❌ Map loading - No map container implemented yet
 * 2. ❌ Location detection - No geolocation service implemented
 * 3. ❌ Accessibility pins - No place data or pin rendering
 * 4. ❌ Place details - No detail component implemented
 * 5. ❌ Filtering - No filter functionality implemented
 * 6. ❌ Search - No search functionality implemented
 * 7. ❌ Performance - No optimization implemented yet
 * 8. ❌ Accessibility - No WCAG compliance implemented
 * 9. ❌ Offline support - No PWA/service worker implemented
 * 10. ❌ Hebrew/RTL - No i18n implemented
 * 11. ❌ Real-time updates - No Supabase real-time implemented
 *
 * These failing tests will guide implementation and ensure all requirements are met.
 */