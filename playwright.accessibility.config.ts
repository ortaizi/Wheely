import { defineConfig, devices } from '@playwright/test';
import { config } from 'dotenv';

// Load environment variables from .env.local
config({ path: '.env.local' });

/**
 * Playwright configuration specifically for accessibility testing
 * Optimized for comprehensive WCAG 2.1 AA compliance testing
 */
export default defineConfig({
  testDir: './tests/accessibility',

  /* Run tests in files in parallel */
  fullyParallel: true,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,

  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,

  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['html', { outputFolder: 'playwright-accessibility-report' }],
    ['json', { outputFile: 'accessibility-results.json' }],
    ['list']
  ],

  /* Shared settings for all the projects below. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. */
    trace: 'on-first-retry',

    /* Screenshot settings */
    screenshot: 'only-on-failure',

    /* Video settings */
    video: 'retain-on-failure',

    /* Accessibility testing specific settings */
    ignoreHTTPSErrors: true,

    /* Longer timeouts for accessibility scans */
    actionTimeout: 30000,
    navigationTimeout: 30000,
  },

  /* Configure projects for comprehensive accessibility testing */
  projects: [
    {
      name: 'accessibility-desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
        // Force focus indicators for testing
        launchOptions: {
          args: ['--force-prefers-reduced-motion']
        }
      },
    },

    {
      name: 'accessibility-desktop-firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    /* Mobile accessibility testing */
    {
      name: 'accessibility-mobile-chrome',
      use: {
        ...devices['Pixel 5'],
        // Test mobile accessibility specifically
        hasTouch: true,
      },
    },

    {
      name: 'accessibility-mobile-safari',
      use: {
        ...devices['iPhone 12'],
        hasTouch: true,
      },
    },

    /* Hebrew/RTL accessibility testing */
    {
      name: 'accessibility-rtl-chrome',
      use: {
        ...devices['Desktop Chrome'],
        locale: 'he-IL',
        timezoneId: 'Asia/Jerusalem',
        extraHTTPHeaders: {
          'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8'
        }
      },
    },

    /* High contrast mode testing */
    {
      name: 'accessibility-high-contrast',
      use: {
        ...devices['Desktop Chrome'],
        colorScheme: 'dark',
        forcedColors: 'active',
      },
    },

    /* Reduced motion testing */
    {
      name: 'accessibility-reduced-motion',
      use: {
        ...devices['Desktop Chrome'],
        reducedMotion: 'reduce',
      },
    },

    /* Large text testing (zoom simulation) */
    {
      name: 'accessibility-zoom-150',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 853, height: 720 }, // Simulates 150% zoom
      },
    },

    /* Small screen testing */
    {
      name: 'accessibility-small-screen',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 320, height: 568 }, // Small mobile screen
      },
    },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000, // Longer timeout for accessibility testing setup
  },

  /* Global setup for accessibility testing */
  globalSetup: './tests/accessibility/global-setup.ts',
  globalTeardown: './tests/accessibility/global-teardown.ts',

  /* Test timeout for accessibility scans */
  timeout: 60000,

  /* Expect timeout for accessibility assertions */
  expect: {
    timeout: 10000,
  },
});