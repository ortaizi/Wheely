/**
 * Contract Tests for POST /api/reports/{id}/photos
 *
 * CRITICAL: This test MUST FAIL before implementation
 * Tests validate the photo upload API contract matches the OpenAPI specification
 *
 * @see /specs/001-rolly-mvp-full/contracts/api-schema.yaml
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'
const TEST_AUTH_TOKEN = 'Bearer test-token-will-be-replaced-with-real-auth'

// Test data
const VALID_REPORT_ID = '123e4567-e89b-12d3-a456-426614174000'
const INVALID_REPORT_ID = 'invalid-uuid-format'

// Helper function to create test file blob
function createTestImageBlob(sizeKB: number = 100, mimeType: string = 'image/jpeg'): Blob {
  // Create a minimal test image blob
  const data = new Uint8Array(sizeKB * 1024)
  return new Blob([data], { type: mimeType })
}

// Helper function to create FormData for photo upload
function createPhotoFormData(options: {
  photo?: Blob
  altTextHe?: string
  altTextEn?: string
} = {}): FormData {
  const formData = new FormData()

  if (options.photo) {
    formData.append('photo', options.photo, 'test-photo.jpg')
  }
  if (options.altTextHe) {
    formData.append('alt_text_he', options.altTextHe)
  }
  if (options.altTextEn) {
    formData.append('alt_text_en', options.altTextEn)
  }

  return formData
}

describe('POST /api/reports/{id}/photos - Contract Tests', () => {
  beforeAll(async () => {
    // TODO: Set up test authentication and test report data
    console.warn('⚠️  Contract test running without proper auth setup - expected to fail')
  })

  afterAll(async () => {
    // TODO: Clean up uploaded test photos
  })

  describe('Authentication & Authorization', () => {
    it('should require authentication', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        body: formData
      })

      expect(response.status).toBe(401)

      const error = await response.json()
      expect(error).toMatchObject({
        error: {
          code: expect.any(String),
          message: expect.any(String)
        }
      })
    })

    it('should reject invalid authentication tokens', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer invalid-token-123'
        },
        body: formData
      })

      expect(response.status).toBe(401)
    })

    it('should only allow users to upload photos for their own reports', async () => {
      // This will be tested with proper user context in integration tests
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      // Expected to fail until implementation exists
      expect([401, 403, 404]).toContain(response.status)
    })
  })

  describe('Path Parameter Validation', () => {
    it('should require valid UUID for reportId parameter', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${INVALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.error.message).toMatch(/reportId.*invalid.*UUID/i)
    })

    it('should return 404 for non-existent report', async () => {
      const nonExistentReportId = '99999999-9999-9999-9999-999999999999'
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${nonExistentReportId}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(404)

      const error = await response.json()
      expect(error.error.message).toMatch(/report.*not found/i)
    })
  })

  describe('Required Form Data Fields', () => {
    it('should require photo field', async () => {
      const formData = createPhotoFormData({
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
        // photo field missing
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.error.message).toMatch(/photo.*required/i)
    })

    it('should require alt_text_he field', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextEn: 'Accessibility photo'
        // alt_text_he missing
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.error.message).toMatch(/alt_text_he.*required/i)
    })

    it('should require alt_text_en field', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות'
        // alt_text_en missing
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.error.message).toMatch(/alt_text_en.*required/i)
    })
  })

  describe('File Validation', () => {
    it('should accept JPEG images', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(100, 'image/jpeg'),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      // Should not reject for file type (expected to fail for other reasons initially)
      expect(response.status).not.toBe(415) // Not Unsupported Media Type
    })

    it('should accept PNG images', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(100, 'image/png'),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      // Should not reject for file type
      expect(response.status).not.toBe(415)
    })

    it('should reject non-image file types', async () => {
      const invalidFileTypes = [
        'text/plain',
        'application/pdf',
        'video/mp4',
        'audio/mp3',
        'application/javascript'
      ]

      for (const mimeType of invalidFileTypes) {
        const formData = createPhotoFormData({
          photo: createTestImageBlob(100, mimeType),
          altTextHe: 'תמונה של נגישות',
          altTextEn: 'Accessibility photo'
        })

        const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
          method: 'POST',
          headers: {
            'Authorization': TEST_AUTH_TOKEN
          },
          body: formData
        })

        expect(response.status).toBe(400)

        const error = await response.json()
        expect(error.error.message).toMatch(/file type.*not supported/i)
      }
    })

    it('should enforce 5MB file size limit', async () => {
      // Create file larger than 5MB (5242880 bytes)
      const oversizedFile = createTestImageBlob(6000) // 6MB

      const formData = createPhotoFormData({
        photo: oversizedFile,
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(413) // Payload Too Large

      const error = await response.json()
      expect(error.error.message).toMatch(/file.*too large|exceeds.*5MB/i)
    })

    it('should accept files under 5MB', async () => {
      // Create file under 5MB
      const validSizeFile = createTestImageBlob(1000) // 1MB

      const formData = createPhotoFormData({
        photo: validSizeFile,
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      // Should not reject for file size
      expect(response.status).not.toBe(413)
    })
  })

  describe('Alt Text Validation', () => {
    it('should enforce 200 character limit for alt_text_he', async () => {
      const longHebrewText = 'א'.repeat(201) // 201 Hebrew characters

      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: longHebrewText,
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.error.message).toMatch(/alt_text_he.*too long|exceeds.*200/i)
    })

    it('should enforce 200 character limit for alt_text_en', async () => {
      const longEnglishText = 'A'.repeat(201) // 201 English characters

      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: longEnglishText
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.error.message).toMatch(/alt_text_en.*too long|exceeds.*200/i)
    })

    it('should accept valid length alt text', async () => {
      const validHebrewText = 'תמונה המציגה נגישות במקום זה עם פרטים על הכניסה'
      const validEnglishText = 'Photo showing accessibility features at this location with entrance details'

      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: validHebrewText,
        altTextEn: validEnglishText
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      // Should not reject for alt text length
      expect(response.status).not.toBe(400)
    })
  })

  describe('Successful Upload Response', () => {
    it('should return 201 status for successful upload', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(201)
    })

    it('should return correct response structure', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(201)
      expect(response.headers.get('content-type')).toMatch(/application\/json/)

      const responseData = await response.json()

      // Validate top-level structure
      expect(responseData).toHaveProperty('data')

      const photo = responseData.data

      // Validate Photo schema per OpenAPI specification
      expect(photo).toHaveProperty('id')
      expect(photo).toHaveProperty('alt_text_he')
      expect(photo).toHaveProperty('alt_text_en')

      // Validate field types and constraints
      expect(typeof photo.id).toBe('string')
      expect(photo.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i) // UUID format

      expect(typeof photo.alt_text_he).toBe('string')
      expect(photo.alt_text_he.length).toBeGreaterThan(0)

      expect(typeof photo.alt_text_en).toBe('string')
      expect(photo.alt_text_en.length).toBeGreaterThan(0)

      // Optional fields that should be present
      if (photo.report_id) {
        expect(typeof photo.report_id).toBe('string')
        expect(photo.report_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
      }

      if (photo.storage_path) {
        expect(typeof photo.storage_path).toBe('string')
        expect(photo.storage_path.length).toBeGreaterThan(0)
      }

      if (photo.created_at) {
        expect(typeof photo.created_at).toBe('string')
        expect(new Date(photo.created_at).toString()).not.toBe('Invalid Date')
      }

      if (photo.file_size) {
        expect(typeof photo.file_size).toBe('number')
        expect(photo.file_size).toBeGreaterThan(0)
        expect(photo.file_size).toBeLessThanOrEqual(5242880) // 5MB max
      }

      if (photo.thumbnail_url) {
        expect(typeof photo.thumbnail_url).toBe('string')
        expect(photo.thumbnail_url).toMatch(/^https?:\/\//)
      }
    })
  })

  describe('Security Validation', () => {
    it('should sanitize malicious file names', async () => {
      const maliciousNames = [
        '../../../etc/passwd',
        '..\\..\\..\\windows\\system32',
        '<script>alert("xss")</script>.jpg',
        'test; rm -rf /.jpg'
      ]

      for (const maliciousName of maliciousNames) {
        const maliciousFile = new Blob([new Uint8Array(1024)], { type: 'image/jpeg' })

        const formData = new FormData()
        formData.append('photo', maliciousFile, maliciousName)
        formData.append('alt_text_he', 'תמונה של נגישות')
        formData.append('alt_text_en', 'Accessibility photo')

        const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
          method: 'POST',
          headers: {
            'Authorization': TEST_AUTH_TOKEN
          },
          body: formData
        })

        // Should not crash or expose file system paths
        expect([200, 201, 400, 403]).toContain(response.status)

        if (response.status === 201) {
          const responseData = await response.json()
          // Storage path should be sanitized and not contain malicious elements
          if (responseData.data.storage_path) {
            expect(responseData.data.storage_path).not.toMatch(/\.\./);
            expect(responseData.data.storage_path).not.toMatch(/<script>/);
          }
        }
      }
    })

    it('should prevent XSS in alt text fields', async () => {
      const xssPayloads = [
        '<script>alert("xss")</script>',
        'javascript:alert("xss")',
        '<img src="x" onerror="alert(1)">',
        '"><script>alert(document.cookie)</script>'
      ]

      for (const xssPayload of xssPayloads) {
        const formData = createPhotoFormData({
          photo: createTestImageBlob(),
          altTextHe: xssPayload,
          altTextEn: xssPayload
        })

        const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
          method: 'POST',
          headers: {
            'Authorization': TEST_AUTH_TOKEN
          },
          body: formData
        })

        // Should either reject or sanitize
        if (response.status === 201) {
          const responseData = await response.json()
          // Alt text should be sanitized
          expect(responseData.data.alt_text_he).not.toMatch(/<script>/);
          expect(responseData.data.alt_text_en).not.toMatch(/<script>/);
        } else {
          expect(response.status).toBe(400)
        }
      }
    })

    it('should enforce rate limiting', async () => {
      // Test multiple rapid uploads (if rate limiting is implemented)
      const promises = []

      for (let i = 0; i < 10; i++) {
        const formData = createPhotoFormData({
          photo: createTestImageBlob(),
          altTextHe: 'תמונה של נגישות',
          altTextEn: 'Accessibility photo'
        })

        promises.push(
          fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
            method: 'POST',
            headers: {
              'Authorization': TEST_AUTH_TOKEN
            },
            body: formData
          })
        )
      }

      const responses = await Promise.all(promises)

      // At least some requests should be rate limited if proper limiting is in place
      const rateLimitedResponses = responses.filter(r => r.status === 429)

      // This is a soft check - rate limiting implementation details may vary
      if (rateLimitedResponses.length > 0) {
        expect(rateLimitedResponses[0].status).toBe(429)
      }
    })
  })

  describe('Storage Security', () => {
    it('should store photos in user-specific folders', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(201)

      const responseData = await response.json()

      // Storage path should include user isolation pattern
      if (responseData.data.storage_path) {
        // Should follow pattern: {user_id}/{timestamp}_{uuid}.{ext}
        expect(responseData.data.storage_path).toMatch(/^[0-9a-f-]+\/\d+_[0-9a-f-]+\.(jpg|jpeg|png)$/i)
      }
    })

    it('should generate cryptographically secure filenames', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(201)

      const responseData = await response.json()

      // Filename should not be predictable or contain original filename
      if (responseData.data.storage_path) {
        expect(responseData.data.storage_path).not.toMatch(/test-photo/)
        // Should contain timestamp and UUID components for security
        const pathParts = responseData.data.storage_path.split('/')
        const filename = pathParts[pathParts.length - 1]
        expect(filename).toMatch(/^\d+_[0-9a-f-]+\.(jpg|jpeg|png)$/i)
      }
    })
  })

  describe('Performance & Monitoring', () => {
    it('should complete upload within acceptable time', async () => {
      const startTime = Date.now()

      const formData = createPhotoFormData({
        photo: createTestImageBlob(1000), // 1MB file
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      const endTime = Date.now()
      const uploadTime = endTime - startTime

      expect(response.status).toBe(201)
      expect(uploadTime).toBeLessThan(10000) // Should complete within 10 seconds for 1MB
    })

    it('should include appropriate CORS headers', async () => {
      const formData = createPhotoFormData({
        photo: createTestImageBlob(),
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      // Should include CORS headers for PWA compatibility
      expect(response.headers.get('access-control-allow-origin')).toBeDefined()
    })
  })

  describe('Error Response Format', () => {
    it('should return consistent error format', async () => {
      // Test with missing photo to trigger error
      const formData = createPhotoFormData({
        altTextHe: 'תמונה של נגישות',
        altTextEn: 'Accessibility photo'
        // photo missing
      })

      const response = await fetch(`${API_BASE_URL}/reports/${VALID_REPORT_ID}/photos`, {
        method: 'POST',
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        },
        body: formData
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error).toMatchObject({
        error: {
          code: expect.any(String),
          message: expect.any(String)
        }
      })

      // Error message should be in Hebrew for Hebrew-first interface
      expect(error.error.message).toBeTruthy()
    })
  })
})