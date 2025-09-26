/**
 * Accessibility Testing Suite for Rolly MVP
 *
 * Exports all accessibility testing utilities, configurations, and helpers.
 * Provides a comprehensive accessibility testing framework using axe-core.
 */

// Configuration exports
export {
  accessibilityConfig,
  hebrewRTLConfig,
  mobileAccessibilityConfig,
  mapAccessibilityConfig,
  ciAccessibilityConfig,
  testDataExclusions,
  globalExclusions
} from './accessibility.config';

// Helper function exports
export {
  runAccessibilityAudit,
  testHebrewAccessibility,
  testMobileAccessibility,
  testMapAccessibility,
  checkTouchTargetSizes,
  checkColorContrast,
  checkAccessibilityIndicators,
  checkMapKeyboardAccess,
  checkMapMarkerAccessibility,
  checkFormAccessibility,
  generateAccessibilityReport,
  waitForAccessibilityFeatures
} from './helpers';

// Re-export axe-core types for convenience
export type { AxeResults, Result as AxeViolation, NodeResult } from 'axe-core';

/**
 * Common accessibility test patterns
 */
export const commonTestPatterns = {
  // Standard WCAG 2.1 AA audit
  wcagAudit: async (page: any) => {
    const { runAccessibilityAudit, accessibilityConfig } = await import('./helpers');
    return runAccessibilityAudit(page, accessibilityConfig);
  },

  // Hebrew/RTL specific testing
  hebrewTest: async (page: any) => {
    const { testHebrewAccessibility } = await import('./helpers');
    return testHebrewAccessibility(page);
  },

  // Mobile accessibility testing
  mobileTest: async (page: any) => {
    const { testMobileAccessibility } = await import('./helpers');
    return testMobileAccessibility(page);
  },

  // Map interface testing
  mapTest: async (page: any) => {
    const { testMapAccessibility } = await import('./helpers');
    return testMapAccessibility(page);
  },

  // Form accessibility testing
  formTest: async (page: any, selector: string) => {
    const { checkFormAccessibility } = await import('./helpers');
    return checkFormAccessibility(page, selector);
  },

  // Color contrast testing
  contrastTest: async (page: any, minRatio = 4.5) => {
    const { checkColorContrast } = await import('./helpers');
    return checkColorContrast(page, undefined, minRatio);
  },

  // Touch target size testing
  touchTargetTest: async (page: any, minSize = 48) => {
    const { checkTouchTargetSizes } = await import('./helpers');
    return checkTouchTargetSizes(page, minSize);
  }
};

/**
 * Accessibility test configurations for different scenarios
 */
export const testScenarios = {
  // Full comprehensive audit
  comprehensive: {
    name: 'Comprehensive WCAG 2.1 AA Audit',
    tags: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'],
    includeExperimental: true
  },

  // Quick CI/CD audit
  ci: {
    name: 'CI/CD Quick Accessibility Check',
    tags: ['wcag2a', 'wcag2aa'],
    includeExperimental: false
  },

  // Mobile-specific audit
  mobile: {
    name: 'Mobile Accessibility Audit',
    tags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
    includeExperimental: true,
    viewport: { width: 375, height: 667 }
  },

  // Hebrew/RTL audit
  hebrew: {
    name: 'Hebrew/RTL Accessibility Audit',
    tags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
    locale: 'he-IL',
    direction: 'rtl'
  },

  // Map interface audit
  map: {
    name: 'Map Interface Accessibility Audit',
    tags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
    focus: 'interactive-elements'
  }
};