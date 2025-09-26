/**
 * Accessibility Testing Configuration for Rolly MVP
 *
 * Configuration for axe-core accessibility testing with custom rules
 * and standards specific to wheelchair accessibility platform.
 */

import { AxeConfig } from 'axe-core';

/**
 * Custom axe-core configuration for Rolly MVP
 * Includes WCAG 2.1 AA standards and wheelchair-specific accessibility requirements
 */
export const accessibilityConfig: Partial<AxeConfig> = {
  // Include all WCAG 2.1 AA rules
  tags: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'],

  // Custom rules configuration
  rules: {
    // Color contrast must be at least 4.5:1 for normal text
    'color-contrast': {
      enabled: true,
      options: {
        contrastRatio: {
          normal: {
            expected: 4.5
          },
          large: {
            expected: 3.0
          }
        }
      }
    },

    // All images must have alt text (critical for place photos)
    'image-alt': {
      enabled: true
    },

    // Form elements must have labels (critical for report submission)
    'label': {
      enabled: true
    },

    // Interactive elements must be keyboard accessible
    'keyboard': {
      enabled: true
    },

    // Touch targets must be large enough (48x48px minimum)
    'target-size': {
      enabled: true,
      options: {
        size: 48
      }
    },

    // Page must have a main landmark
    'page-has-heading-one': {
      enabled: true
    },

    // Skip links should be present
    'skip-link': {
      enabled: true
    },

    // Language must be specified for Hebrew content
    'html-has-lang': {
      enabled: true
    },

    // Zoom functionality must work up to 200%
    'meta-viewport': {
      enabled: true,
      options: {
        scaleMaximum: 2.0
      }
    }
  },

  // Custom checks for wheelchair accessibility
  checks: [
    {
      id: 'accessibility-status-indicators',
      evaluate: function (node: any) {
        // Check if accessibility status indicators use both color and shape/icon
        const hasColorIndicator = node.style.backgroundColor || node.style.color;
        const hasShapeIndicator = node.querySelector('svg, .icon, [role="img"]');
        const hasTextIndicator = node.textContent?.includes('נגיש') ||
                               node.textContent?.includes('accessible') ||
                               node.getAttribute('aria-label')?.includes('accessible');

        return hasColorIndicator && (hasShapeIndicator || hasTextIndicator);
      },
      metadata: {
        impact: 'critical',
        messages: {
          pass: 'Accessibility status uses both color and non-color indicators',
          fail: 'Accessibility status relies only on color - add shape or text indicators'
        }
      }
    }
  ]
};

/**
 * Hebrew/RTL specific configuration
 */
export const hebrewRTLConfig: Partial<AxeConfig> = {
  ...accessibilityConfig,

  rules: {
    ...accessibilityConfig.rules,

    // Hebrew content must have proper language attributes
    'valid-lang': {
      enabled: true,
      options: {
        attributes: ['he', 'he-IL', 'iw']
      }
    }
  }
};

/**
 * Mobile accessibility configuration
 */
export const mobileAccessibilityConfig: Partial<AxeConfig> = {
  ...accessibilityConfig,

  rules: {
    ...accessibilityConfig.rules,

    // Stricter touch target requirements for mobile
    'target-size': {
      enabled: true,
      options: {
        size: 48,
        spacing: 8 // Minimum spacing between touch targets
      }
    },

    // Mobile viewport must allow zooming
    'meta-viewport': {
      enabled: true,
      options: {
        scaleMaximum: 5.0, // Allow up to 500% zoom on mobile
        userScalable: true
      }
    }
  }
};

/**
 * Map-specific accessibility configuration
 */
export const mapAccessibilityConfig: Partial<AxeConfig> = {
  ...accessibilityConfig,

  rules: {
    ...accessibilityConfig.rules,

    // Map controls must be keyboard accessible
    'keyboard': {
      enabled: true
    },

    // Map markers must have proper labels
    'button-name': {
      enabled: true
    },

    // Alternative text for map content
    'area-alt': {
      enabled: true
    }
  },

  // Custom checks for map accessibility
  checks: [
    ...accessibilityConfig.checks || [],
    {
      id: 'map-keyboard-navigation',
      evaluate: function (node: any) {
        // Check if map has keyboard navigation alternatives
        const hasZoomControls = node.querySelector('[data-testid*="zoom"], .mapboxgl-ctrl-zoom');
        const hasKeyboardSupport = node.getAttribute('tabindex') !== null;

        return hasZoomControls || hasKeyboardSupport;
      },
      metadata: {
        impact: 'serious',
        messages: {
          pass: 'Map provides keyboard navigation alternatives',
          fail: 'Map must provide keyboard alternatives to mouse/touch interaction'
        }
      }
    }
  ]
};

/**
 * Performance-aware accessibility configuration
 * For use in CI/CD where test speed matters
 */
export const ciAccessibilityConfig: Partial<AxeConfig> = {
  tags: ['wcag2a', 'wcag2aa'], // Reduced tag set for faster testing

  rules: {
    // Only the most critical rules for CI
    'color-contrast': { enabled: true },
    'image-alt': { enabled: true },
    'label': { enabled: true },
    'keyboard': { enabled: true },
    'html-has-lang': { enabled: true }
  }
};

/**
 * Test data attributes that should be ignored during accessibility testing
 */
export const testDataExclusions = [
  '[data-testid]', // Test attributes don't need to be accessible
  '[data-test]',
  '[data-cy]',
  '.test-only' // Test-only elements
];

/**
 * Selectors that should be excluded from accessibility testing
 */
export const globalExclusions = [
  '.mapboxgl-marker', // Mapbox markers handled separately
  '.mapboxgl-popup-tip', // Decorative elements
  '[aria-hidden="true"]', // Already hidden from screen readers
  '.sr-only' // Screen reader only content
];