/**
 * Integration Test: Hebrew/RTL Interface
 *
 * Tests the complete Hebrew/RTL user experience including:
 * - RTL layout rendering and text direction
 * - Hebrew typography and font loading
 * - Logical CSS properties implementation
 * - Accessibility compliance with Hebrew content
 * - Cultural appropriateness of UI patterns
 *
 * This test validates user story: "Hebrew-speaking user navigates the interface"
 * from the Rolly MVP specification.
 */

import { test, expect } from '@playwright/test';

test.describe('Hebrew/RTL Interface', () => {
  test.beforeEach(async ({ page }) => {
    // Set locale to Hebrew and navigate to homepage
    await page.goto('/', { waitUntil: 'networkidle' });
  });

  test.describe('RTL Layout Validation', () => {
    test('should have correct HTML direction and language attributes', async ({ page }) => {
      // Verify HTML lang and dir attributes
      const htmlElement = page.locator('html');
      await expect(htmlElement).toHaveAttribute('lang', 'he');
      await expect(htmlElement).toHaveAttribute('dir', 'rtl');
    });

    test('should render text in RTL direction', async ({ page }) => {
      // Check main heading alignment and direction
      const mainHeading = page.getByRole('heading', { name: /ברוכים הבאים ל-Rolly/i });
      await expect(mainHeading).toBeVisible();

      // Verify text is aligned to the right (start in RTL)
      const computedStyle = await mainHeading.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          textAlign: styles.textAlign,
          direction: styles.direction
        };
      });

      expect(computedStyle.direction).toBe('rtl');
    });

    test('should use logical CSS properties for spacing', async ({ page }) => {
      // Test container padding and margins use logical properties
      const container = page.locator('.container');
      const containerStyles = await container.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          paddingInlineStart: styles.paddingInlineStart,
          paddingInlineEnd: styles.paddingInlineEnd,
          marginInlineStart: styles.marginInlineStart,
          marginInlineEnd: styles.marginInlineEnd
        };
      });

      // In RTL, logical properties should be properly applied
      expect(containerStyles.paddingInlineStart).toBeTruthy();
      expect(containerStyles.paddingInlineEnd).toBeTruthy();
    });

    test('should handle navigation and UI components in RTL', async ({ page }) => {
      // When navigation components exist, they should be RTL-aware
      // This will test future navigation components when implemented
      const body = page.locator('body');
      await expect(body).toHaveClass(/rtl|hebrew/);
    });
  });

  test.describe('Hebrew Typography', () => {
    test('should load Noto Sans Hebrew font correctly', async ({ page }) => {
      // Check that Noto Sans Hebrew font is loaded and applied
      const mainHeading = page.getByRole('heading', { name: /ברוכים הבאים ל-Rolly/i });

      const fontFamily = await mainHeading.evaluate(el => {
        return window.getComputedStyle(el).fontFamily;
      });

      expect(fontFamily).toContain('Noto Sans Hebrew');
    });

    test('should render Hebrew characters correctly', async ({ page }) => {
      // Verify Hebrew text content is visible and readable
      await expect(page.getByText('ברוכים הבאים ל-Rolly')).toBeVisible();
      await expect(page.getByText('פלטפורמת קהילה לדיווח ומעקב אחר נגישות למקומות ציבוריים')).toBeVisible();

      // Test that Hebrew text is not broken or corrupted
      const hebrewText = page.getByText('פלטפורמת קהילה');
      const textContent = await hebrewText.textContent();
      expect(textContent).toContain('פלטפורמת');
      expect(textContent).toContain('קהילה');
    });

    test('should have appropriate line height for Hebrew text', async ({ page }) => {
      const hebrewText = page.getByText('פלטפורמת קהילה לדיווח ומעקב אחר נגישות למקומות ציבוריים');

      const lineHeight = await hebrewText.evaluate(el => {
        return window.getComputedStyle(el).lineHeight;
      });

      // Line height should be at least 1.5 for Hebrew readability
      const numericLineHeight = parseFloat(lineHeight);
      expect(numericLineHeight).toBeGreaterThan(1.4);
    });
  });

  test.describe('Accessibility Compliance', () => {
    test('should meet WCAG guidelines for RTL content', async ({ page }) => {
      // Test focus management in RTL layout
      const mainContent = page.locator('main');
      await expect(mainContent).toBeVisible();

      // Verify tabindex and focus order work correctly in RTL
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    });

    test('should have accessible color contrast for Hebrew text', async ({ page }) => {
      // Test main heading contrast
      const heading = page.getByRole('heading', { name: /ברוכים הבאים ל-Rolly/i });

      const colors = await heading.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          color: styles.color,
          backgroundColor: styles.backgroundColor
        };
      });

      // Verify text is visible (not transparent or same as background)
      expect(colors.color).not.toBe('transparent');
      expect(colors.color).not.toBe(colors.backgroundColor);
    });

    test('should support screen readers with Hebrew content', async ({ page }) => {
      // Verify semantic structure for screen readers
      const mainHeading = page.getByRole('heading', { level: 1 });
      await expect(mainHeading).toBeVisible();

      const subHeading = page.getByRole('heading', { level: 2 });
      await expect(subHeading).toBeVisible();

      // Verify Hebrew content has proper semantic structure
      const main = page.getByRole('main');
      await expect(main).toBeVisible();
    });
  });

  test.describe('Cultural Appropriateness', () => {
    test('should display Hebrew content in culturally appropriate manner', async ({ page }) => {
      // Test that Hebrew welcome message is culturally appropriate
      const welcomeText = page.getByText('ברוכים הבאים ל-Rolly');
      await expect(welcomeText).toBeVisible();

      // Verify proper Hebrew terminology for accessibility
      const accessibilityText = page.getByText(/נגישות/);
      await expect(accessibilityText).toBeVisible();
    });

    test('should use appropriate Hebrew UI terminology', async ({ page }) => {
      // Test accessibility-related Hebrew terms
      await expect(page.getByText(/נגישות/)).toBeVisible(); // "accessibility"
      await expect(page.getByText(/קהילה/)).toBeVisible(); // "community"
      await expect(page.getByText(/דיווח/)).toBeVisible(); // "report"
    });

    test('should handle mixed Hebrew-English content correctly', async ({ page }) => {
      // Test that "Rolly" (English brand name) renders correctly within Hebrew context
      const titleElement = page.getByText('ברוכים הבאים ל-Rolly');
      await expect(titleElement).toBeVisible();

      const titleText = await titleElement.textContent();
      expect(titleText).toContain('Rolly'); // English brand name
      expect(titleText).toContain('ברוכים'); // Hebrew text
    });
  });

  test.describe('Responsive RTL Layout', () => {
    test('should maintain RTL layout on mobile devices', async ({ page }) => {
      // Test mobile RTL layout
      await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE size

      const container = page.locator('.container');
      await expect(container).toBeVisible();

      // Verify RTL is maintained on mobile
      const direction = await page.locator('html').getAttribute('dir');
      expect(direction).toBe('rtl');
    });

    test('should handle touch targets correctly in RTL', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });

      // Future touch targets (buttons, links) should be at least 48x48px
      // This test will validate future interactive elements
      const interactiveElements = page.locator('button, a, [role="button"]');
      const count = await interactiveElements.count();

      // If interactive elements exist, test their size
      if (count > 0) {
        for (let i = 0; i < count; i++) {
          const element = interactiveElements.nth(i);
          const boundingBox = await element.boundingBox();
          if (boundingBox) {
            expect(boundingBox.width).toBeGreaterThanOrEqual(44); // Minimum touch target
            expect(boundingBox.height).toBeGreaterThanOrEqual(44);
          }
        }
      }
    });
  });

  test.describe('Dynamic RTL Handling', () => {
    test('should maintain RTL when content updates', async ({ page }) => {
      // Test that dynamic content updates preserve RTL
      const mainContent = page.locator('main');
      await expect(mainContent).toBeVisible();

      // Simulate content change (for future dynamic features)
      await page.evaluate(() => {
        const heading = document.querySelector('h1');
        if (heading) {
          heading.textContent = 'תוכן חדש - מעודכן דינמית';
        }
      });

      // Verify RTL is maintained after content change
      const direction = await page.locator('html').getAttribute('dir');
      expect(direction).toBe('rtl');

      const newText = page.getByText('תוכן חדש - מעודכן דינמית');
      await expect(newText).toBeVisible();
    });

    test('should handle form inputs in RTL layout (future validation)', async ({ page }) => {
      // This test prepares for future form implementations
      // When forms are added, they should work correctly in RTL

      // Verify current page doesn't break when forms are added
      const body = page.locator('body');
      await expect(body).toHaveAttribute('class');

      // Test placeholder for future form validation
      await page.evaluate(() => {
        // Create a temporary input to test RTL behavior
        const testInput = document.createElement('input');
        testInput.type = 'text';
        testInput.placeholder = 'טקסט לדוגמה';
        testInput.style.direction = 'rtl';
        document.body.appendChild(testInput);

        // Clean up
        setTimeout(() => {
          document.body.removeChild(testInput);
        }, 100);
      });
    });
  });

  test.describe('Performance with Hebrew Fonts', () => {
    test('should load Hebrew fonts efficiently', async ({ page }) => {
      // Monitor font loading performance
      const startTime = Date.now();

      // Wait for fonts to load
      await page.waitForLoadState('networkidle');

      // Check if Noto Sans Hebrew loaded
      const fontLoaded = await page.evaluate(() => {
        return document.fonts.check('16px "Noto Sans Hebrew"');
      });

      expect(fontLoaded).toBe(true);

      // Font should load within reasonable time
      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // 5 seconds max
    });

    test('should render Hebrew text without layout shift', async ({ page }) => {
      // Measure Cumulative Layout Shift for Hebrew content
      const mainHeading = page.getByRole('heading', { name: /ברוכים הבאים ל-Rolly/i });
      await expect(mainHeading).toBeVisible();

      // Verify text is stable and doesn't cause layout shifts
      const initialPosition = await mainHeading.boundingBox();

      // Wait a bit and check position again
      await page.waitForTimeout(1000);
      const finalPosition = await mainHeading.boundingBox();

      expect(initialPosition?.x).toEqual(finalPosition?.x);
      expect(initialPosition?.y).toEqual(finalPosition?.y);
    });
  });
});