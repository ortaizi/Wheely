/**
 * Contract Tests for GET /api/categories
 *
 * CRITICAL: This test MUST FAIL before implementation
 * Tests validate the API contract matches the OpenAPI specification
 *
 * @see /specs/001-rolly-mvp-full/contracts/supabase-rpc.sql
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'
const TEST_AUTH_TOKEN = 'Bearer test-token-will-be-replaced-with-real-auth'

describe('GET /api/categories - Contract Tests', () => {
  beforeAll(async () => {
    // TODO: Set up test authentication and test data
    console.warn('⚠️  Contract test running without proper auth setup - expected to fail')
  })

  afterAll(async () => {
    // TODO: Clean up test data
  })

  describe('Authentication & Authorization', () => {
    it('should allow access for authenticated users', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        }
      })

      // Categories are public data, should work with valid auth
      expect(response.status).toBe(200)
    })

    it('should allow access for unauthenticated users (public data)', async () => {
      // Categories are public reference data per data model
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)
    })

    it('should reject invalid authentication tokens gracefully', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': 'Bearer invalid-token-123'
        }
      })

      // Should either succeed (public) or return 401, but not crash
      expect([200, 401]).toContain(response.status)
    })
  })

  describe('Response Schema Validation', () => {
    it('should return correct response structure', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': TEST_AUTH_TOKEN,
          'Content-Type': 'application/json'
        }
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/application\/json/)

      const responseData = await response.json()

      // Validate top-level structure
      expect(responseData).toHaveProperty('data')
      expect(Array.isArray(responseData.data)).toBe(true)
    })

    it('should return categories with correct schema', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        }
      })

      expect(response.status).toBe(200)

      const responseData = await response.json()

      // Should return at least the default categories
      expect(responseData.data.length).toBeGreaterThan(0)

      // Validate each category structure
      responseData.data.forEach((category: any) => {
        // Required fields per data model
        expect(category).toHaveProperty('id')
        expect(category).toHaveProperty('name_he')
        expect(category).toHaveProperty('name_en')
        expect(category).toHaveProperty('icon')
        expect(category).toHaveProperty('color')

        // Validate field types and constraints
        expect(typeof category.id).toBe('string')
        expect(category.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i) // UUID format

        // Hebrew name validation
        expect(typeof category.name_he).toBe('string')
        expect(category.name_he.length).toBeGreaterThan(0)

        // English name validation
        expect(typeof category.name_en).toBe('string')
        expect(category.name_en.length).toBeGreaterThan(0)

        // Icon validation
        expect(typeof category.icon).toBe('string')
        expect(category.icon.length).toBeGreaterThan(0)

        // Color validation (must be valid hex color)
        expect(typeof category.color).toBe('string')
        expect(category.color).toMatch(/^#[0-9A-Fa-f]{6}$/) // Hex color format
      })
    })

    it('should include default categories per data model', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        }
      })

      expect(response.status).toBe(200)

      const responseData = await response.json()

      // Convert to lookup for easier testing
      const categoriesByEnglishName = responseData.data.reduce((acc: any, cat: any) => {
        acc[cat.name_en] = cat
        return acc
      }, {})

      // Validate required default categories from data-model.md
      const expectedCategories = [
        { name_en: 'Cafe', name_he: 'בית קפה', icon: 'coffee', color: '#8B4513' },
        { name_en: 'Hospital', name_he: 'בית חולים', icon: 'hospital', color: '#FF4444' },
        { name_en: 'Library', name_he: 'ספרייה', icon: 'book', color: '#4169E1' },
        { name_en: 'Train Station', name_he: 'תחנת רכבת', icon: 'train', color: '#228B22' },
        { name_en: 'Shopping Center', name_he: 'מרכז קניות', icon: 'shopping', color: '#FF69B4' },
        { name_en: 'Park', name_he: 'פארק', icon: 'tree', color: '#32CD32' }
      ]

      expectedCategories.forEach((expected) => {
        expect(categoriesByEnglishName).toHaveProperty(expected.name_en)

        const category = categoriesByEnglishName[expected.name_en]
        expect(category.name_he).toBe(expected.name_he)
        expect(category.icon).toBe(expected.icon)
        expect(category.color).toBe(expected.color)
      })
    })
  })

  describe('Data Consistency', () => {
    it('should have consistent category data structure', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        }
      })

      expect(response.status).toBe(200)

      const responseData = await response.json()

      // All categories should have unique IDs
      const ids = responseData.data.map((cat: any) => cat.id)
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)

      // All categories should have unique English names
      const englishNames = responseData.data.map((cat: any) => cat.name_en)
      const uniqueEnglishNames = new Set(englishNames)
      expect(uniqueEnglishNames.size).toBe(englishNames.length)

      // All categories should have unique Hebrew names
      const hebrewNames = responseData.data.map((cat: any) => cat.name_he)
      const uniqueHebrewNames = new Set(hebrewNames)
      expect(uniqueHebrewNames.size).toBe(hebrewNames.length)
    })

    it('should have valid icon identifiers', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      const responseData = await response.json()

      // Define valid icon set (based on common icon libraries)
      const validIcons = [
        'coffee', 'hospital', 'book', 'train', 'shopping', 'tree',
        'restaurant', 'hotel', 'school', 'gas-station', 'pharmacy',
        'bank', 'gym', 'cinema', 'museum', 'church', 'mosque'
      ]

      responseData.data.forEach((category: any) => {
        expect(validIcons).toContain(category.icon)
      })
    })

    it('should have Hebrew text in Hebrew names', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      const responseData = await response.json()

      responseData.data.forEach((category: any) => {
        // Hebrew text should contain Hebrew characters (Unicode range)
        const hebrewRegex = /[\u0590-\u05FF]/
        expect(hebrewRegex.test(category.name_he)).toBe(true)
      })
    })
  })

  describe('Performance & Caching', () => {
    it('should respond within acceptable time limits', async () => {
      const startTime = Date.now()

      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': TEST_AUTH_TOKEN
        }
      })

      const endTime = Date.now()
      const responseTime = endTime - startTime

      expect(response.status).toBe(200)
      expect(responseTime).toBeLessThan(1000) // Categories should load quickly (<1s)
    })

    it('should include appropriate caching headers', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      // Categories are relatively static, should have cache headers
      const cacheControl = response.headers.get('cache-control')
      expect(cacheControl).toBeDefined()

      // Should allow caching for reasonable time (categories don't change often)
      if (cacheControl) {
        expect(cacheControl).toMatch(/max-age=\d+/)
      }
    })

    it('should support conditional requests with ETag', async () => {
      const firstResponse = await fetch(`${API_BASE_URL}/categories`)
      expect(firstResponse.status).toBe(200)

      const etag = firstResponse.headers.get('etag')

      if (etag) {
        // Make conditional request with If-None-Match
        const conditionalResponse = await fetch(`${API_BASE_URL}/categories`, {
          headers: {
            'If-None-Match': etag
          }
        })

        // Should return 304 Not Modified if data hasn't changed
        expect([200, 304]).toContain(conditionalResponse.status)
      }
    })
  })

  describe('Security & Validation', () => {
    it('should include security headers', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      // Should include CORS headers for public API
      expect(response.headers.get('access-control-allow-origin')).toBeDefined()
    })

    it('should handle malformed requests gracefully', async () => {
      // Test with invalid headers
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': 'InvalidAuthFormat',
          'Content-Type': 'invalid/content-type'
        }
      })

      // Should not crash, should handle gracefully
      expect([200, 400, 401]).toContain(response.status)
    })

    it('should not expose sensitive information in responses', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      const responseData = await response.json()

      // Categories should not contain any sensitive information
      responseData.data.forEach((category: any) => {
        // Should not have database implementation details
        expect(category).not.toHaveProperty('created_by')
        expect(category).not.toHaveProperty('internal_id')
        expect(category).not.toHaveProperty('database_version')

        // Should not have system metadata exposed
        expect(category).not.toHaveProperty('_metadata')
        expect(category).not.toHaveProperty('_system')
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      // This test validates the error response structure
      // The actual database error will be simulated in integration tests

      // For now, ensure the endpoint exists and doesn't crash
      const response = await fetch(`${API_BASE_URL}/categories`)

      // Should return success or proper error format, but not crash
      expect([200, 500, 502, 503]).toContain(response.status)

      if (response.status >= 500) {
        const error = await response.json()
        expect(error).toHaveProperty('error')
        expect(error.error).toHaveProperty('message')
      }
    })

    it('should return proper error format for server errors', async () => {
      // This will be expanded when we can simulate server errors
      // For now, just validate that successful responses have correct format

      const response = await fetch(`${API_BASE_URL}/categories`)

      if (response.status === 200) {
        const data = await response.json()
        expect(data).toHaveProperty('data')
        expect(Array.isArray(data.data)).toBe(true)
      } else {
        const error = await response.json()
        expect(error).toHaveProperty('error')
        expect(error.error).toHaveProperty('code')
        expect(error.error).toHaveProperty('message')
      }
    })
  })

  describe('Internationalization (i18n)', () => {
    it('should provide Hebrew RTL support in category names', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      const responseData = await response.json()

      responseData.data.forEach((category: any) => {
        // Hebrew names should be suitable for RTL display
        expect(category.name_he.length).toBeGreaterThan(0)

        // Should not contain LTR characters mixed inappropriately
        // (This is a basic check - full RTL validation would be more complex)
        expect(category.name_he).not.toMatch(/[a-zA-Z].*[\u0590-\u05FF].*[a-zA-Z]/) // No LTR-Hebrew-LTR mixing
      })
    })

    it('should maintain consistency between Hebrew and English names', async () => {
      const response = await fetch(`${API_BASE_URL}/categories`)

      expect(response.status).toBe(200)

      const responseData = await response.json()

      // Verify that each category has both languages and they're logically paired
      responseData.data.forEach((category: any) => {
        expect(category.name_he.trim()).not.toBe('')
        expect(category.name_en.trim()).not.toBe('')

        // Hebrew and English names should not be identical (they're different languages)
        expect(category.name_he).not.toBe(category.name_en)
      })
    })
  })
})