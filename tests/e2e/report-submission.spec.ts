/**
 * Integration Test: Report Submission Flow
 *
 * This test validates the complete user journey for submitting accessibility reports.
 * Based on User Story 3 from quickstart.md and constitutional requirements.
 *
 * CRITICAL: This test MUST FAIL initially (TDD requirement)
 * The actual UI components and pages are implemented later in Phases 3.9-3.12
 */

import { test, expect, Page, BrowserContext } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

// Test data for report submission
const testUser = {
  email: 'test.user@example.com',
  password: 'TestPassword123!'
}

const testPlace = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'בית קפה נגיש',
  address: 'רחוב בן יהודה 5, תל אביב'
}

const testReport = {
  status: 'accessible' as const,
  note: 'כניסה נגישה עם רמפה, שירותים מותאמים למשתמשי כיסא גלגלים',
  accessibilityFeatures: {
    entrance_accessible: true,
    toilet_accessible: true,
    parking_accessible: false,
    ramp_available: true,
    elevator_available: false
  }
}

const maliciousReport = {
  status: 'accessible' as const,
  note: '<script>alert("xss")</script>רק טקסט רגיל',
  xssAttempt: true
}

test.describe('Report Submission Flow - Integration Tests', () => {
  let page: Page
  let context: BrowserContext

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      // Simulate real user behavior
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 720 },
      // Enable location access for map functionality
      permissions: ['geolocation'],
      geolocation: { latitude: 32.0853, longitude: 34.7818 } // Tel Aviv coordinates
    })

    page = await context.newPage()

    // Note: In a real implementation, we would set up test database and auth
    console.log('Setting up integration test environment for report submission')
  })

  test.afterAll(async () => {
    await context.close()
    console.log('Cleaning up integration test environment')
  })

  test.describe('Authenticated User Flow', () => {
    test.beforeEach(async () => {
      // EXPECTED TO FAIL: Authentication pages not implemented yet
      await page.goto('/')

      // Mock authentication for testing
      // In real implementation, this would use actual auth flow
      await page.evaluate(() => {
        localStorage.setItem('supabase.auth.token', JSON.stringify({
          access_token: 'mock-token',
          user: { id: 'test-user-id', email: 'test.user@example.com' }
        }))
      })
    })

    test('should complete full report submission flow successfully', async () => {
      // EXPECTED TO FAIL: UI components not implemented yet

      // Step 1: Navigate to map and find a place
      await page.goto('/')
      await expect(page).toHaveTitle(/רולי|Rolly/)

      // Wait for map to load
      await page.waitForSelector('[data-testid="mapbox-map"]', { timeout: 10000 })

      // Step 2: Click on a place marker to open details
      const placeMarker = page.locator('[data-testid="place-marker"]').first()
      await expect(placeMarker).toBeVisible()
      await placeMarker.click()

      // Step 3: Verify place details modal opens
      const placeDetails = page.locator('[data-testid="place-details-modal"]')
      await expect(placeDetails).toBeVisible()

      // Verify place information is displayed
      await expect(placeDetails.locator('[data-testid="place-name"]')).toContainText(testPlace.name)
      await expect(placeDetails.locator('[data-testid="place-address"]')).toContainText('תל אביב')

      // Step 4: Click "Report Update" button
      const reportButton = placeDetails.locator('[data-testid="report-update-button"]')
      await expect(reportButton).toBeVisible()
      await expect(reportButton).toContainText('דווח עדכון') // Hebrew text
      await reportButton.click()

      // Step 5: Verify report form opens with ≤3 steps
      const reportForm = page.locator('[data-testid="report-form"]')
      await expect(reportForm).toBeVisible()

      // Check that form has 3 steps or less
      const formSteps = reportForm.locator('[data-testid="form-step"]')
      const stepCount = await formSteps.count()
      expect(stepCount).toBeLessThanOrEqual(3)

      // Step 6: Select accessibility status
      const statusSelector = reportForm.locator('[data-testid="accessibility-status-selector"]')
      await expect(statusSelector).toBeVisible()

      // Verify all status options are available with Hebrew labels
      const accessibleOption = statusSelector.locator('[data-value="accessible"]')
      const partialOption = statusSelector.locator('[data-value="partial"]')
      const notAccessibleOption = statusSelector.locator('[data-value="not_accessible"]')

      await expect(accessibleOption).toContainText('נגיש')
      await expect(partialOption).toContainText('נגיש חלקית')
      await expect(notAccessibleOption).toContainText('לא נגיש')

      await accessibleOption.click()

      // Step 7: Add optional note (with Hebrew text)
      const noteField = reportForm.locator('[data-testid="report-note-field"]')
      await expect(noteField).toBeVisible()
      await noteField.fill(testReport.note)

      // Verify character limit (500 chars)
      const charCounter = reportForm.locator('[data-testid="char-counter"]')
      await expect(charCounter).toContainText('500') // Should show remaining chars

      // Step 8: Upload photo (optional)
      const photoUpload = reportForm.locator('[data-testid="photo-upload"]')
      await expect(photoUpload).toBeVisible()

      // Simulate file upload
      const fileChooserPromise = page.waitForEvent('filechooser')
      await photoUpload.click()
      const fileChooser = await fileChooserPromise

      // Mock a valid image file
      // Note: In real test, this would upload an actual test image
      console.log('File chooser opened for photo upload')

      // Step 9: Submit the report
      const submitButton = reportForm.locator('[data-testid="submit-report-button"]')
      await expect(submitButton).toBeVisible()
      await expect(submitButton).toContainText('שלח דיווח') // Hebrew "Send Report"
      await submitButton.click()

      // Step 10: Verify submission success (< 1 second)
      const startTime = Date.now()

      const successMessage = page.locator('[data-testid="success-message"]')
      await expect(successMessage).toBeVisible({ timeout: 1000 })

      const submissionTime = Date.now() - startTime
      expect(submissionTime).toBeLessThan(1000) // Sub-second requirement

      // Verify Hebrew success message
      await expect(successMessage).toContainText('תודה! הדיווח שלך עוזר לקהילה')

      // Step 11: Verify immediate UI updates for current user
      // Map pin should update immediately
      await page.waitForSelector('[data-testid="updated-place-marker"]', { timeout: 1000 })

      // Place details should reflect the new report
      const updatedStatus = placeDetails.locator('[data-testid="current-status"]')
      await expect(updatedStatus).toContainText('נגיש')

      // Step 12: Verify form closes and returns to place details
      await expect(reportForm).not.toBeVisible()
      await expect(placeDetails).toBeVisible()
    })

    test('should handle validation errors gracefully', async () => {
      // EXPECTED TO FAIL: UI components not implemented yet

      await page.goto('/')

      // Navigate to report form
      await page.waitForSelector('[data-testid="place-marker"]')
      await page.locator('[data-testid="place-marker"]').first().click()
      await page.locator('[data-testid="report-update-button"]').click()

      const reportForm = page.locator('[data-testid="report-form"]')

      // Test 1: Submit without selecting status
      const submitButton = reportForm.locator('[data-testid="submit-report-button"]')
      await submitButton.click()

      const validationError = page.locator('[data-testid="validation-error"]')
      await expect(validationError).toBeVisible()
      await expect(validationError).toContainText('נדרש לבחור סטטוס נגישות') // Hebrew validation message

      // Test 2: Exceed character limit in note
      const noteField = reportForm.locator('[data-testid="report-note-field"]')
      const longNote = 'א'.repeat(501) // 501 Hebrew characters
      await noteField.fill(longNote)

      const charCounter = reportForm.locator('[data-testid="char-counter"]')
      await expect(charCounter).toHaveClass(/error/) // Should show error state

      await submitButton.click()
      await expect(validationError).toContainText('הערה לא יכולה להכיל יותר מ-500 תווים')

      // Test 3: Invalid file type upload
      const photoUpload = reportForm.locator('[data-testid="photo-upload"]')
      const fileChooserPromise = page.waitForEvent('filechooser')
      await photoUpload.click()
      const fileChooser = await fileChooserPromise

      // Mock invalid file type (would be rejected)
      console.log('Testing invalid file type upload')

      const fileError = page.locator('[data-testid="file-upload-error"]')
      // Should show error for non-JPEG/PNG files
      await expect(fileError).toContainText('רק קבצי JPEG ו-PNG מותרים')
    })

    test('should prevent XSS attacks in note field', async () => {
      // EXPECTED TO FAIL: Security measures not implemented yet

      await page.goto('/')

      // Navigate to report form
      await page.waitForSelector('[data-testid="place-marker"]')
      await page.locator('[data-testid="place-marker"]').first().click()
      await page.locator('[data-testid="report-update-button"]').click()

      const reportForm = page.locator('[data-testid="report-form"]')

      // Fill form with malicious content
      await reportForm.locator('[data-testid="accessibility-status-selector"] [data-value="accessible"]').click()
      await reportForm.locator('[data-testid="report-note-field"]').fill(maliciousReport.note)
      await reportForm.locator('[data-testid="submit-report-button"]').click()

      // Verify successful submission (content should be sanitized)
      const successMessage = page.locator('[data-testid="success-message"]')
      await expect(successMessage).toBeVisible()

      // Verify that script tags were removed but Hebrew text preserved
      // Check the submitted report in the UI
      const reportList = page.locator('[data-testid="recent-reports"]')
      const latestReport = reportList.locator('[data-testid="report-item"]').first()

      const reportNote = latestReport.locator('[data-testid="report-note"]')
      await expect(reportNote).toContainText('רק טקסט רגיל') // Hebrew text should remain
      await expect(reportNote).not.toContainText('<script>') // Script tags should be removed
      await expect(reportNote).not.toContainText('alert(') // JavaScript should be removed
    })

    test('should enforce rate limiting (one report per place per day)', async () => {
      // EXPECTED TO FAIL: Rate limiting not implemented yet

      await page.goto('/')

      // Submit first report
      await page.waitForSelector('[data-testid="place-marker"]')
      const placeMarker = page.locator('[data-testid="place-marker"]').first()
      await placeMarker.click()

      await page.locator('[data-testid="report-update-button"]').click()
      const reportForm = page.locator('[data-testid="report-form"]')

      await reportForm.locator('[data-testid="accessibility-status-selector"] [data-value="accessible"]').click()
      await reportForm.locator('[data-testid="submit-report-button"]').click()

      // Wait for success
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

      // Try to submit another report for the same place
      await page.locator('[data-testid="report-update-button"]').click()

      // Should show rate limit message instead of form
      const rateLimitMessage = page.locator('[data-testid="rate-limit-message"]')
      await expect(rateLimitMessage).toBeVisible()
      await expect(rateLimitMessage).toContainText('כבר דיווחת על מקום זה היום')

      // Submit button should be disabled
      const submitButton = page.locator('[data-testid="submit-report-button"]')
      await expect(submitButton).toBeDisabled()
    })
  })

  test.describe('Real-time Updates Validation', () => {
    test('should show updates to other users within 3 seconds', async () => {
      // EXPECTED TO FAIL: Real-time functionality not implemented yet

      // Simulate multiple users by opening multiple pages/contexts
      const userTwoContext = await context.browser()?.newContext({
        permissions: ['geolocation'],
        geolocation: { latitude: 32.0853, longitude: 34.7818 }
      })

      if (!userTwoContext) throw new Error('Could not create second user context')

      const userTwoPage = await userTwoContext.newPage()

      // User 1 submits a report
      await page.goto('/')
      await page.waitForSelector('[data-testid="place-marker"]')
      const placeMarker = page.locator('[data-testid="place-marker"]').first()
      const placeId = await placeMarker.getAttribute('data-place-id')

      await placeMarker.click()
      await page.locator('[data-testid="report-update-button"]').click()

      const reportForm = page.locator('[data-testid="report-form"]')
      await reportForm.locator('[data-testid="accessibility-status-selector"] [data-value="not_accessible"]').click()

      const submissionTime = Date.now()
      await reportForm.locator('[data-testid="submit-report-button"]').click()

      // User 2 should see the update within 3 seconds
      await userTwoPage.goto('/')
      await userTwoPage.waitForSelector('[data-testid="place-marker"]')

      const updatedMarker = userTwoPage.locator(`[data-place-id="${placeId}"]`)

      // Wait for real-time update with 3-second timeout
      await expect(updatedMarker).toHaveAttribute('data-status', 'not_accessible', { timeout: 3000 })

      const updateTime = Date.now() - submissionTime
      expect(updateTime).toBeLessThan(3000) // Real-time requirement

      await userTwoContext.close()
    })
  })

  test.describe('Accessibility Compliance', () => {
    test('should be fully accessible with screen readers', async () => {
      // EXPECTED TO FAIL: Accessibility features not implemented yet

      await page.goto('/')

      // Run automated accessibility scan
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()

      expect(accessibilityScanResults.violations).toEqual([])

      // Test keyboard navigation for report form
      await page.waitForSelector('[data-testid="place-marker"]')

      // Navigate using keyboard only
      await page.keyboard.press('Tab') // Should focus first interactive element
      await page.keyboard.press('Enter') // Should open place details

      const placeDetails = page.locator('[data-testid="place-details-modal"]')
      await expect(placeDetails).toBeVisible()

      // Continue keyboard navigation to report button
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter') // Should open report form

      const reportForm = page.locator('[data-testid="report-form"]')
      await expect(reportForm).toBeVisible()

      // Verify all form elements are keyboard accessible
      await page.keyboard.press('Tab') // Status selector
      await page.keyboard.press('Space') // Open status dropdown
      await page.keyboard.press('ArrowDown') // Navigate options
      await page.keyboard.press('Enter') // Select option

      await page.keyboard.press('Tab') // Note field
      await page.type('[data-testid="report-note-field"]', 'Keyboard input test')

      await page.keyboard.press('Tab') // Submit button
      await page.keyboard.press('Enter') // Submit form
    })

    test('should provide proper ARIA labels and roles', async () => {
      // EXPECTED TO FAIL: ARIA attributes not implemented yet

      await page.goto('/')
      await page.waitForSelector('[data-testid="place-marker"]')
      await page.locator('[data-testid="place-marker"]').first().click()
      await page.locator('[data-testid="report-update-button"]').click()

      const reportForm = page.locator('[data-testid="report-form"]')

      // Verify ARIA labels for screen readers
      await expect(reportForm).toHaveAttribute('role', 'form')
      await expect(reportForm).toHaveAttribute('aria-labelledby', 'report-form-title')

      const statusSelector = reportForm.locator('[data-testid="accessibility-status-selector"]')
      await expect(statusSelector).toHaveAttribute('role', 'combobox')
      await expect(statusSelector).toHaveAttribute('aria-label', 'בחר סטטוס נגישות') // Hebrew label

      const noteField = reportForm.locator('[data-testid="report-note-field"]')
      await expect(noteField).toHaveAttribute('aria-label', 'הערות נוספות')
      await expect(noteField).toHaveAttribute('aria-describedby', 'note-char-limit')

      const submitButton = reportForm.locator('[data-testid="submit-report-button"]')
      await expect(submitButton).toHaveAttribute('aria-describedby', 'submit-help-text')
    })
  })

  test.describe('Mobile Responsiveness', () => {
    test('should work correctly on mobile devices', async () => {
      // EXPECTED TO FAIL: Mobile UI not implemented yet

      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE

      await page.goto('/')

      // Verify map is responsive
      const map = page.locator('[data-testid="mapbox-map"]')
      await expect(map).toBeVisible()

      // Test touch interactions
      const placeMarker = page.locator('[data-testid="place-marker"]').first()
      await placeMarker.tap()

      // Verify mobile-optimized place details
      const placeDetails = page.locator('[data-testid="place-details-modal"]')
      await expect(placeDetails).toBeVisible()

      // Should be full-screen on mobile
      const viewport = page.viewportSize()
      if (viewport) {
        const detailsBox = await placeDetails.boundingBox()
        expect(detailsBox?.width).toBeCloseTo(viewport.width, 10) // Allow 10px tolerance
      }

      // Test mobile report form
      await page.locator('[data-testid="report-update-button"]').tap()

      const reportForm = page.locator('[data-testid="report-form"]')
      await expect(reportForm).toBeVisible()

      // Verify touch targets are at least 48x48px
      const touchTargets = reportForm.locator('button, input, select, [role="button"]')
      const count = await touchTargets.count()

      for (let i = 0; i < count; i++) {
        const target = touchTargets.nth(i)
        const box = await target.boundingBox()
        if (box) {
          expect(box.width).toBeGreaterThanOrEqual(48)
          expect(box.height).toBeGreaterThanOrEqual(48)
        }
      }
    })
  })

  test.describe('Hebrew/RTL Interface', () => {
    test('should display Hebrew interface with RTL layout', async () => {
      // EXPECTED TO FAIL: Hebrew/RTL support not implemented yet

      // Set Hebrew locale
      await page.goto('/', { waitUntil: 'domcontentloaded' })

      // Verify HTML dir attribute
      const htmlElement = page.locator('html')
      await expect(htmlElement).toHaveAttribute('dir', 'rtl')
      await expect(htmlElement).toHaveAttribute('lang', 'he')

      // Verify Hebrew font loading
      const bodyStyles = await page.locator('body').evaluate((el) => {
        return window.getComputedStyle(el).fontFamily
      })
      expect(bodyStyles).toContain('Noto Sans Hebrew')

      // Test RTL layout in report form
      await page.waitForSelector('[data-testid="place-marker"]')
      await page.locator('[data-testid="place-marker"]').first().click()
      await page.locator('[data-testid="report-update-button"]').click()

      const reportForm = page.locator('[data-testid="report-form"]')

      // Verify RTL text alignment
      const formElements = reportForm.locator('label, p, span')
      const elementsCount = await formElements.count()

      for (let i = 0; i < elementsCount; i++) {
        const element = formElements.nth(i)
        const textAlign = await element.evaluate((el) =>
          window.getComputedStyle(el).textAlign
        )
        expect(textAlign).toBe('right') // RTL alignment
      }

      // Verify RTL-aware margin/padding
      const submitButton = reportForm.locator('[data-testid="submit-report-button"]')
      const marginLeft = await submitButton.evaluate((el) =>
        window.getComputedStyle(el).marginLeft
      )
      const marginRight = await submitButton.evaluate((el) =>
        window.getComputedStyle(el).marginRight
      )

      // In RTL, logical properties should be used
      expect(marginLeft).not.toBe(marginRight) // Should be asymmetric for RTL
    })
  })

  test.describe('Performance Requirements', () => {
    test('should meet performance targets', async () => {
      // EXPECTED TO FAIL: Performance optimizations not implemented yet

      // Test initial page load
      const startTime = Date.now()
      await page.goto('/')
      await page.waitForSelector('[data-testid="mapbox-map"]')
      const loadTime = Date.now() - startTime

      expect(loadTime).toBeLessThan(3000) // Sub-3s requirement

      // Test report form interaction speed
      const interactionStart = Date.now()
      await page.locator('[data-testid="place-marker"]').first().click()
      await page.waitForSelector('[data-testid="place-details-modal"]')
      const interactionTime = Date.now() - interactionStart

      expect(interactionTime).toBeLessThan(1000) // Sub-second interactions

      // Test bundle size by checking network requests
      const responses: any[] = []
      page.on('response', response => {
        if (response.url().includes('.js') || response.url().includes('.css')) {
          responses.push({
            url: response.url(),
            size: response.headers()['content-length']
          })
        }
      })

      await page.reload()
      await page.waitForLoadState('networkidle')

      // Calculate total bundle size (should be < 200KB initial)
      const totalSize = responses.reduce((sum, response) => {
        return sum + (parseInt(response.size) || 0)
      }, 0)

      expect(totalSize).toBeLessThan(200 * 1024) // 200KB limit
    })
  })
})

/**
 * Test Configuration Notes:
 *
 * 1. These tests are designed to FAIL initially as per TDD requirements
 * 2. Tests cover the complete user journey from authentication to submission
 * 3. Includes accessibility, security, performance, and RTL testing
 * 4. Real-time functionality testing with multiple user contexts
 * 5. Mobile responsiveness and touch interaction validation
 *
 * Key User Story Requirements Tested:
 * - Authentication setup and user flow
 * - Form interaction with ≤3 steps
 * - Security validation (XSS, rate limiting, RLS)
 * - Real-time updates (< 1s submission, < 3s propagation)
 * - Hebrew/RTL interface support
 * - Accessibility compliance (WCAG 2.1 AA)
 * - Performance targets (< 3s load, < 1s interactions)
 *
 * Constitutional Compliance:
 * - Accessibility-first development
 * - Test-first approach (failing before implementation)
 * - Hebrew/RTL native support
 * - Security-first architecture
 * - Performance & offline requirements
 */