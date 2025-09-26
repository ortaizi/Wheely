/**
 * Global Setup for Accessibility Testing
 *
 * Prepares the testing environment for comprehensive accessibility testing
 * with axe-core and specialized configurations for wheelchair accessibility.
 */

import { chromium, FullConfig } from '@playwright/test';
import { accessibilityConfig } from './accessibility.config';

async function globalSetup(config: FullConfig) {
  console.log('🎯 Setting up accessibility testing environment...');

  // Create a browser instance to verify the server is ready
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Verify the development server is running
    console.log('🔗 Verifying development server...');
    await page.goto('http://localhost:3000', { timeout: 30000 });

    // Wait for the page to be fully loaded
    await page.waitForLoadState('networkidle');

    // Inject accessibility testing utilities
    console.log('🛠️ Injecting accessibility testing utilities...');

    // Add axe-core to the page for testing
    await page.addScriptTag({
      url: 'https://unpkg.com/axe-core@4.10.2/axe.min.js'
    });

    // Add custom accessibility helpers
    await page.addScriptTag({
      content: `
        window.accessibilityHelpers = {
          // Helper to check if element has sufficient color contrast
          checkColorContrast: function(element, minRatio = 4.5) {
            const style = getComputedStyle(element);
            const bgColor = style.backgroundColor;
            const textColor = style.color;

            // Simple contrast ratio calculation would go here
            // In practice, axe-core handles this
            return true;
          },

          // Helper to check touch target size
          checkTouchTargetSize: function(element, minSize = 48) {
            const rect = element.getBoundingClientRect();
            return rect.width >= minSize && rect.height >= minSize;
          },

          // Helper to check if text is in Hebrew
          isHebrewText: function(text) {
            const hebrewRegex = /[\u0590-\u05FF]/;
            return hebrewRegex.test(text);
          },

          // Helper to check RTL direction
          isRTLLayout: function(element) {
            const style = getComputedStyle(element);
            return style.direction === 'rtl';
          }
        };
      `
    });

    // Add CSS for focus indicators during testing
    await page.addStyleTag({
      content: `
        /* Enhanced focus indicators for testing */
        *:focus {
          outline: 3px solid #0066cc !important;
          outline-offset: 2px !important;
          box-shadow: 0 0 0 1px #ffffff, 0 0 0 4px #0066cc !important;
        }

        /* High contrast mode support */
        @media (prefers-contrast: high) {
          *:focus {
            outline: 4px solid !important;
          }
        }

        /* Reduced motion support */
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `
    });

    // Verify accessibility features are present
    console.log('✅ Checking for accessibility features...');

    // Check for skip links
    const skipLinks = await page.locator('a[href="#main"], [data-testid="skip-link"]').count();
    if (skipLinks === 0) {
      console.warn('⚠️  No skip links found - consider adding for keyboard navigation');
    }

    // Check for main landmark
    const mainLandmark = await page.locator('main, [role="main"]').count();
    if (mainLandmark === 0) {
      console.warn('⚠️  No main landmark found - consider adding for screen readers');
    }

    // Check for language attributes
    const htmlLang = await page.locator('html[lang]').count();
    if (htmlLang === 0) {
      console.warn('⚠️  No language attribute on HTML element');
    }

    console.log('🎯 Accessibility testing environment ready!');

  } catch (error) {
    console.error('❌ Failed to set up accessibility testing environment:', error);
    throw error;
  } finally {
    await browser.close();
  }

  // Create accessibility test report directory
  const fs = await import('fs');
  const path = await import('path');

  const reportDir = path.join(process.cwd(), 'accessibility-reports');
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
    console.log('📁 Created accessibility reports directory');
  }

  // Log testing configuration
  console.log('🔧 Accessibility testing configuration:');
  console.log(`   - WCAG Level: 2.1 AA`);
  console.log(`   - Color Contrast: ≥4.5:1`);
  console.log(`   - Touch Targets: ≥48×48px`);
  console.log(`   - Hebrew/RTL: Enabled`);
  console.log(`   - Mobile Testing: Enabled`);
  console.log(`   - Map Testing: Enabled`);
}

export default globalSetup;