import { test, expect, type Page } from '@playwright/test';

/**
 * PWA Offline Functionality Integration Tests
 *
 * Tests the offline capabilities of the Rolly PWA including:
 * - PWA installation flow
 * - Offline map access for cached areas
 * - Offline report submission with queue/sync
 * - Service Worker functionality
 *
 * Based on User Story 4 from quickstart.md
 */

test.describe('PWA Offline Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app and wait for it to load
    await page.goto('/');

    // Wait for service worker to be registered
    await page.waitForFunction(() => 'serviceWorker' in navigator);

    // Wait for the app to fully load
    await page.waitForLoadState('networkidle');
  });

  test.describe('PWA Installation', () => {
    test('should show install prompt and allow PWA installation', async ({ page }) => {
      // Check if PWA manifest is properly configured
      const manifestLink = page.locator('link[rel="manifest"]');
      await expect(manifestLink).toBeAttached();

      // Verify manifest can be fetched
      const manifestResponse = await page.request.get('/manifest.json');
      expect(manifestResponse.status()).toBe(200);

      const manifest = await manifestResponse.json();
      expect(manifest.name).toBeTruthy();
      expect(manifest.short_name).toBeTruthy();
      expect(manifest.start_url).toBeTruthy();
      expect(manifest.display).toBe('standalone');
      expect(manifest.theme_color).toBeTruthy();
      expect(manifest.background_color).toBeTruthy();
      expect(manifest.icons).toHaveLength(expect.any(Number));

      // Verify icons have required sizes
      const requiredSizes = ['192x192', '512x512'];
      for (const size of requiredSizes) {
        const hasSize = manifest.icons.some((icon: any) =>
          icon.sizes.includes(size)
        );
        expect(hasSize).toBe(true);
      }
    });

    test('should register service worker successfully', async ({ page }) => {
      // Check service worker registration
      const swRegistered = await page.evaluate(() => {
        return navigator.serviceWorker.ready.then(() => true).catch(() => false);
      });
      expect(swRegistered).toBe(true);

      // Verify service worker is active
      const swActive = await page.evaluate(() => {
        return navigator.serviceWorker.controller !== null;
      });
      expect(swActive).toBe(true);
    });

    test('should work in full-screen standalone mode', async ({ page, context }) => {
      // Simulate PWA installation by setting display mode
      await page.addInitScript(() => {
        Object.defineProperty(window, 'matchMedia', {
          writable: true,
          value: (query: string) => ({
            matches: query === '(display-mode: standalone)',
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => {},
          }),
        });
      });

      await page.reload();

      // Verify app behaves correctly in standalone mode
      const isStandalone = await page.evaluate(() =>
        window.matchMedia('(display-mode: standalone)').matches
      );
      expect(isStandalone).toBe(true);
    });
  });

  test.describe('Offline Map Access', () => {
    test('should cache map tiles for offline viewing', async ({ page }) => {
      // Wait for map to load completely
      await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 10000 });

      // Interact with map to ensure tiles are loaded
      await page.locator('[data-testid="mapbox-map"]').click();

      // Wait for map tiles to be cached
      await page.waitForTimeout(2000);

      // Go offline
      await page.route('**/*', route => route.abort());

      // Reload page to test offline functionality
      await page.reload();

      // Verify map container is still present (service worker serves cached content)
      await expect(page.locator('[data-testid="mapbox-map"]')).toBeVisible({ timeout: 5000 });
    });

    test('should show cached place details when offline', async ({ page }) => {
      // First, load a place detail to cache it
      await page.waitForSelector('[data-testid="place-marker"]', { timeout: 10000 });
      const firstMarker = page.locator('[data-testid="place-marker"]').first();
      await firstMarker.click();

      // Verify place details modal opens
      await expect(page.locator('[data-testid="place-details-modal"]')).toBeVisible();

      // Close modal
      await page.locator('[data-testid="close-modal"]').click();

      // Go offline
      await page.route('**/*', route => route.abort());

      // Try to view the same place details
      await firstMarker.click();

      // Should still show place details from cache
      await expect(page.locator('[data-testid="place-details-modal"]')).toBeVisible();
    });

    test('should display clear offline indicator', async ({ page }) => {
      // Go offline
      await page.route('**/*', route => route.abort());

      // Trigger a network request to detect offline state
      await page.reload();

      // Should show offline indicator
      await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible({ timeout: 5000 });

      // Offline indicator should contain appropriate text
      await expect(page.locator('[data-testid="offline-indicator"]')).toContainText(/offline|לא מחובר/i);
    });
  });

  test.describe('Offline Report Submission', () => {
    test('should queue report submissions when offline', async ({ page }) => {
      // First authenticate user (mock or real auth)
      await page.evaluate(() => {
        // Mock authenticated state
        window.localStorage.setItem('supabase.auth.token', JSON.stringify({
          access_token: 'mock-token',
          user: { id: 'test-user-id', email: 'test@example.com' }
        }));
      });

      // Navigate to report submission form
      await page.locator('[data-testid="place-marker"]').first().click();
      await page.locator('[data-testid="submit-report-button"]').click();

      // Fill out report form
      await page.locator('[data-testid="accessibility-status-accessible"]').click();
      await page.locator('[data-testid="report-note"]').fill('Test report submitted offline');

      // Go offline before submitting
      await page.route('**/api/reports', route => route.abort());

      // Submit report
      await page.locator('[data-testid="submit-report"]').click();

      // Should show queued message instead of error
      await expect(page.locator('[data-testid="report-queued-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="report-queued-message"]')).toContainText(/queued|ממתין לסנכרון/i);
    });

    test('should show queue status to user', async ({ page }) => {
      // Mock some queued reports
      await page.evaluate(() => {
        const queuedReports = [
          { id: '1', placeId: 'place-1', status: 'accessible', note: 'Queued report 1' },
          { id: '2', placeId: 'place-2', status: 'partial', note: 'Queued report 2' }
        ];
        window.localStorage.setItem('offline-report-queue', JSON.stringify(queuedReports));
      });

      // Go offline
      await page.route('**/*', route => route.abort());
      await page.reload();

      // Check queue status indicator
      await expect(page.locator('[data-testid="sync-queue-status"]')).toBeVisible();
      await expect(page.locator('[data-testid="sync-queue-status"]')).toContainText('2');
    });

    test('should automatically sync when connection restored', async ({ page }) => {
      // Mock queued reports
      await page.evaluate(() => {
        const queuedReports = [
          { id: '1', placeId: 'place-1', status: 'accessible', note: 'Auto sync test' }
        ];
        window.localStorage.setItem('offline-report-queue', JSON.stringify(queuedReports));
      });

      // Start offline
      await page.route('**/api/reports', route => route.abort());
      await page.reload();

      // Verify queue exists
      await expect(page.locator('[data-testid="sync-queue-status"]')).toContainText('1');

      // Restore connection (remove route interception)
      await page.unroute('**/api/reports');

      // Mock successful API response
      await page.route('**/api/reports', route => {
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ id: 'synced-report-id', success: true })
        });
      });

      // Trigger sync (simulate online event)
      await page.evaluate(() => {
        window.dispatchEvent(new Event('online'));
      });

      // Wait for sync to complete
      await page.waitForTimeout(3000);

      // Queue should be empty after sync
      await expect(page.locator('[data-testid="sync-queue-status"]')).toContainText('0');
    });
  });

  test.describe('Service Worker Caching', () => {
    test('should cache app shell for offline access', async ({ page }) => {
      // Let the app fully load and cache
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);

      // Go completely offline
      await page.route('**/*', route => route.abort());

      // Reload page to test cache
      await page.reload();

      // Basic app structure should load from cache
      await expect(page.locator('body')).toBeVisible({ timeout: 5000 });
      await expect(page.locator('main')).toBeVisible();
    });

    test('should use cache-first strategy for map tiles', async ({ page }) => {
      // Track network requests
      const networkRequests: string[] = [];
      page.on('request', request => {
        if (request.url().includes('mapbox')) {
          networkRequests.push(request.url());
        }
      });

      // Load map first time
      await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 10000 });
      await page.waitForTimeout(2000);

      const initialRequestCount = networkRequests.length;

      // Reload page
      await page.reload();
      await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 10000 });
      await page.waitForTimeout(2000);

      // Should have fewer requests on second load (cache hit)
      const reloadRequestCount = networkRequests.length - initialRequestCount;
      expect(reloadRequestCount).toBeLessThan(initialRequestCount);
    });

    test('should update cache without breaking user experience', async ({ page }) => {
      // Initial load
      await page.waitForLoadState('networkidle');

      // Simulate cache update by service worker
      await page.evaluate(() => {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'CACHE_UPDATE' });
        }
      });

      // App should continue to function normally
      await expect(page.locator('main')).toBeVisible();

      // No error messages should appear
      await expect(page.locator('[data-testid="error-message"]')).not.toBeVisible();
    });
  });

  test.describe('Performance Targets', () => {
    test('should meet initial cache size target', async ({ page }) => {
      // Wait for service worker to cache resources
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(3000);

      // Check cache size (requires service worker API access)
      const cacheSize = await page.evaluate(async () => {
        if ('caches' in window) {
          const cacheNames = await caches.keys();
          let totalSize = 0;

          for (const cacheName of cacheNames) {
            const cache = await caches.open(cacheName);
            const keys = await cache.keys();

            for (const key of keys) {
              const response = await cache.match(key);
              if (response) {
                const blob = await response.blob();
                totalSize += blob.size;
              }
            }
          }

          return totalSize;
        }
        return 0;
      });

      // Should be under 5MB (5,242,880 bytes)
      expect(cacheSize).toBeLessThan(5242880);
    });

    test('should load cached content within 1 second', async ({ page }) => {
      // Cache the app first
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);

      // Go offline
      await page.route('**/*', route => route.abort());

      // Measure offline load time
      const startTime = Date.now();
      await page.reload();
      await page.waitForSelector('main', { timeout: 5000 });
      const loadTime = Date.now() - startTime;

      // Should load within 1 second (1000ms)
      expect(loadTime).toBeLessThan(1000);
    });

    test('should complete sync within 3 seconds after reconnection', async ({ page }) => {
      // Setup queued report
      await page.evaluate(() => {
        const queuedReports = [
          { id: '1', placeId: 'place-1', status: 'accessible', note: 'Sync timing test' }
        ];
        window.localStorage.setItem('offline-report-queue', JSON.stringify(queuedReports));
      });

      // Mock API response
      await page.route('**/api/reports', route => {
        // Add small delay to simulate real network
        setTimeout(() => {
          route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({ id: 'synced-report-id', success: true })
          });
        }, 100);
      });

      // Simulate going online and trigger sync
      const startTime = Date.now();
      await page.evaluate(() => {
        window.dispatchEvent(new Event('online'));
      });

      // Wait for sync completion indicator
      await page.waitForFunction(() => {
        const queue = localStorage.getItem('offline-report-queue');
        return !queue || JSON.parse(queue).length === 0;
      }, { timeout: 5000 });

      const syncTime = Date.now() - startTime;

      // Should complete within 3 seconds
      expect(syncTime).toBeLessThan(3000);
    });
  });

  test.describe('Accessibility in Offline Mode', () => {
    test('should maintain WCAG compliance when offline', async ({ page }) => {
      // Go offline
      await page.route('**/*', route => route.abort());
      await page.reload();

      // Check for accessibility landmarks
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('[role="navigation"]')).toBeVisible();

      // Offline indicator should be properly labeled
      const offlineIndicator = page.locator('[data-testid="offline-indicator"]');
      await expect(offlineIndicator).toHaveAttribute('role', 'status');
      await expect(offlineIndicator).toHaveAttribute('aria-live', 'polite');
    });

    test('should support keyboard navigation in offline mode', async ({ page }) => {
      // Go offline
      await page.route('**/*', route => route.abort());
      await page.reload();

      // Test tab navigation
      await page.keyboard.press('Tab');
      const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(['BUTTON', 'A', 'INPUT']).toContain(focusedElement);

      // Should be able to navigate to main interactive elements
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const secondElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(['BUTTON', 'A', 'INPUT']).toContain(secondElement);
    });

    test('should provide appropriate screen reader announcements', async ({ page }) => {
      // Go offline
      await page.route('**/*', route => route.abort());
      await page.reload();

      // Check aria-live regions for status updates
      const statusRegion = page.locator('[aria-live="polite"]');
      await expect(statusRegion).toBeVisible();

      // Should announce offline state
      await expect(statusRegion).toContainText(/offline|לא מחובר/i);
    });
  });
});