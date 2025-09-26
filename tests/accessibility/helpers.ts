/**
 * Accessibility Testing Helpers for Rolly MVP
 *
 * Utility functions and helpers for accessibility testing with axe-core.
 * Provides common testing patterns and wheelchair-specific accessibility checks.
 */

import { Page, Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {
  accessibilityConfig,
  hebrewRTLConfig,
  mobileAccessibilityConfig,
  mapAccessibilityConfig,
  ciAccessibilityConfig
} from './accessibility.config';

/**
 * Run a comprehensive accessibility audit on a page
 */
export async function runAccessibilityAudit(
  page: Page,
  config = accessibilityConfig,
  include?: string[],
  exclude?: string[]
): Promise<void> {
  const builder = new AxeBuilder({ page })
    .withTags(config.tags || ['wcag2a', 'wcag2aa', 'wcag21aa']);

  if (include) {
    include.forEach(selector => builder.include(selector));
  }

  if (exclude) {
    exclude.forEach(selector => builder.exclude(selector));
  }

  const results = await builder.analyze();

  if (results.violations.length > 0) {
    console.error('Accessibility violations found:');
    results.violations.forEach(violation => {
      console.error(`- ${violation.id}: ${violation.description}`);
      violation.nodes.forEach(node => {
        console.error(`  Target: ${node.target}`);
        console.error(`  HTML: ${node.html}`);
      });
    });
  }

  return results.violations.length === 0
    ? Promise.resolve()
    : Promise.reject(new Error(`${results.violations.length} accessibility violations found`));
}

/**
 * Test Hebrew/RTL specific accessibility
 */
export async function testHebrewAccessibility(page: Page, selector?: string): Promise<void> {
  // Set Hebrew locale
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'he-IL,he;q=0.9'
  });

  // Check for proper directionality
  const htmlDir = await page.locator('html').getAttribute('dir');
  if (htmlDir !== 'rtl') {
    throw new Error('HTML element should have dir="rtl" for Hebrew content');
  }

  // Check for Hebrew language attributes
  const hebrewElements = await page.locator('[lang="he"], [lang="he-IL"]').count();
  if (hebrewElements === 0) {
    throw new Error('No Hebrew language attributes found');
  }

  // Run RTL-specific accessibility audit
  return runAccessibilityAudit(
    page,
    hebrewRTLConfig,
    selector ? [selector] : undefined
  );
}

/**
 * Test mobile accessibility with touch targets
 */
export async function testMobileAccessibility(page: Page): Promise<void> {
  // Check touch target sizes
  await checkTouchTargetSizes(page);

  // Run mobile-specific accessibility audit
  return runAccessibilityAudit(page, mobileAccessibilityConfig);
}

/**
 * Test map accessibility
 */
export async function testMapAccessibility(page: Page): Promise<void> {
  // Wait for map to load
  await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 15000 });

  // Check for keyboard navigation alternatives
  await checkMapKeyboardAccess(page);

  // Check marker accessibility
  await checkMapMarkerAccessibility(page);

  // Run map-specific accessibility audit
  return runAccessibilityAudit(
    page,
    mapAccessibilityConfig,
    ['[data-testid="map-container"]']
  );
}

/**
 * Check touch target sizes meet accessibility requirements
 */
export async function checkTouchTargetSizes(
  page: Page,
  minSize = 48
): Promise<void> {
  const interactiveElements = page.locator(
    'button, a, input, [role="button"], [tabindex="0"], [data-testid*="button"]'
  );

  const count = await interactiveElements.count();

  for (let i = 0; i < count; i++) {
    const element = interactiveElements.nth(i);
    const boundingBox = await element.boundingBox();

    if (boundingBox) {
      if (boundingBox.width < minSize || boundingBox.height < minSize) {
        const elementInfo = await element.evaluate(el => ({
          tagName: el.tagName,
          className: el.className,
          id: el.id,
          text: el.textContent?.slice(0, 50)
        }));

        throw new Error(
          `Touch target too small: ${elementInfo.tagName}.${elementInfo.className} ` +
          `(${boundingBox.width}×${boundingBox.height}px, minimum ${minSize}×${minSize}px)`
        );
      }
    }
  }
}

/**
 * Check color contrast ratios
 */
export async function checkColorContrast(
  page: Page,
  selector?: string,
  minRatio = 4.5
): Promise<void> {
  const builder = new AxeBuilder({ page })
    .withTags(['color-contrast'])
    .withOptions({
      rules: {
        'color-contrast': {
          enabled: true,
          options: {
            contrastRatio: {
              normal: { expected: minRatio }
            }
          }
        }
      }
    });

  if (selector) {
    builder.include(selector);
  }

  const results = await builder.analyze();

  if (results.violations.length > 0) {
    const contrastViolations = results.violations.filter(v => v.id === 'color-contrast');
    if (contrastViolations.length > 0) {
      throw new Error(
        `Color contrast violations found: ${contrastViolations.length} elements ` +
        `below ${minRatio}:1 ratio`
      );
    }
  }
}

/**
 * Check accessibility status indicators use both color and non-color cues
 */
export async function checkAccessibilityIndicators(page: Page): Promise<void> {
  const markers = page.locator('[data-testid="place-marker"]');
  const count = await markers.count();

  for (let i = 0; i < Math.min(count, 10); i++) {
    const marker = markers.nth(i);

    // Check for color indication
    const style = await marker.evaluate(el => getComputedStyle(el));
    const hasColorIndicator = style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
                             style.color !== 'rgb(0, 0, 0)';

    // Check for non-color indication (icon or text)
    const hasIcon = await marker.locator('svg, .icon, [role="img"]').count() > 0;
    const ariaLabel = await marker.getAttribute('aria-label');
    const hasTextIndicator = ariaLabel?.includes('נגיש') ||
                           ariaLabel?.includes('accessible') ||
                           ariaLabel?.includes('partial') ||
                           ariaLabel?.includes('not accessible');

    if (hasColorIndicator && !(hasIcon || hasTextIndicator)) {
      throw new Error(
        'Accessibility status indicator relies only on color - ' +
        'add icon or text indicator for color-blind accessibility'
      );
    }
  }
}

/**
 * Check map keyboard accessibility
 */
export async function checkMapKeyboardAccess(page: Page): Promise<void> {
  // Check for zoom controls
  const zoomControls = page.locator('[data-testid*="zoom"], .mapboxgl-ctrl-zoom');
  const hasZoomControls = await zoomControls.count() > 0;

  // Check if map container is focusable
  const mapContainer = page.locator('[data-testid="mapbox-map"]');
  const tabIndex = await mapContainer.getAttribute('tabindex');
  const isFocusable = tabIndex !== null && tabIndex !== '-1';

  if (!hasZoomControls && !isFocusable) {
    throw new Error(
      'Map must provide keyboard alternatives - add zoom controls or make map focusable'
    );
  }
}

/**
 * Check map marker accessibility
 */
export async function checkMapMarkerAccessibility(page: Page): Promise<void> {
  const markers = page.locator('[data-testid="place-marker"]');
  const count = await markers.count();

  if (count === 0) {
    return; // No markers to test
  }

  for (let i = 0; i < Math.min(count, 5); i++) {
    const marker = markers.nth(i);

    // Check for accessible name
    const ariaLabel = await marker.getAttribute('aria-label');
    const title = await marker.getAttribute('title');
    const textContent = await marker.textContent();

    if (!ariaLabel && !title && !textContent?.trim()) {
      throw new Error(
        `Map marker ${i + 1} missing accessible name - add aria-label, title, or text content`
      );
    }

    // Check touch target size
    const boundingBox = await marker.boundingBox();
    if (boundingBox && (boundingBox.width < 44 || boundingBox.height < 44)) {
      throw new Error(
        `Map marker ${i + 1} too small: ${boundingBox.width}×${boundingBox.height}px ` +
        '(minimum 44×44px for touch accessibility)'
      );
    }
  }
}

/**
 * Check form accessibility
 */
export async function checkFormAccessibility(page: Page, formSelector: string): Promise<void> {
  const form = page.locator(formSelector);

  if (await form.count() === 0) {
    throw new Error(`Form not found: ${formSelector}`);
  }

  // Check all inputs have labels
  const inputs = form.locator('input, select, textarea');
  const inputCount = await inputs.count();

  for (let i = 0; i < inputCount; i++) {
    const input = inputs.nth(i);
    const id = await input.getAttribute('id');
    const ariaLabel = await input.getAttribute('aria-label');
    const ariaLabelledBy = await input.getAttribute('aria-labelledby');

    // Check for associated label
    const hasLabel = id ? await page.locator(`label[for="${id}"]`).count() > 0 : false;

    if (!hasLabel && !ariaLabel && !ariaLabelledBy) {
      const inputType = await input.getAttribute('type');
      const inputName = await input.getAttribute('name');
      throw new Error(
        `Input missing label: type="${inputType}" name="${inputName}" - ` +
        'add label element, aria-label, or aria-labelledby'
      );
    }
  }

  // Run form-specific accessibility audit
  return runAccessibilityAudit(page, accessibilityConfig, [formSelector]);
}

/**
 * Generate accessibility report
 */
export async function generateAccessibilityReport(
  page: Page,
  testName: string
): Promise<string> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();

  const report = {
    testName,
    url: page.url(),
    timestamp: new Date().toISOString(),
    violations: results.violations.length,
    passes: results.passes.length,
    incomplete: results.incomplete.length,
    inapplicable: results.inapplicable.length,
    violationDetails: results.violations.map(violation => ({
      id: violation.id,
      impact: violation.impact,
      description: violation.description,
      help: violation.help,
      helpUrl: violation.helpUrl,
      nodeCount: violation.nodes.length
    }))
  };

  return JSON.stringify(report, null, 2);
}

/**
 * Wait for accessibility improvements to load
 */
export async function waitForAccessibilityFeatures(page: Page): Promise<void> {
  // Wait for skip links
  await page.waitForSelector('a[href="#main"], [data-testid="skip-link"]', {
    timeout: 5000,
    state: 'attached'
  }).catch(() => {
    console.warn('Skip link not found - consider adding for keyboard navigation');
  });

  // Wait for ARIA landmarks
  await page.waitForSelector('main, [role="main"]', {
    timeout: 5000,
    state: 'attached'
  }).catch(() => {
    console.warn('Main landmark not found - consider adding for screen readers');
  });

  // Wait for focus indicators
  await page.addStyleTag({
    content: `
      *:focus {
        outline: 2px solid #0066cc !important;
        outline-offset: 2px !important;
      }
    `
  });
}