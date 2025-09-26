import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';

/**
 * Contract Test: GET /api/places/{id}
 *
 * This test validates the API contract for the place details endpoint.
 * It MUST FAIL before implementation according to TDD principles.
 *
 * Expected Contract:
 * - Endpoint: GET /api/places/{id}
 * - Authentication: Required
 * - Response: Detailed place information with reports and photos
 * - Error Handling: 404 for non-existent places, 401 for unauthenticated
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'test-key';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Test data setup
const TEST_PLACE_ID = '550e8400-e29b-41d4-a716-446655440001'; // Sample UUID
const INVALID_PLACE_ID = '550e8400-e29b-41d4-a716-446655440002';

let supabaseClient: any;
let authToken: string;

describe('GET /api/places/{id} - Contract Tests', () => {
  beforeAll(async () => {
    // Initialize Supabase client
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Set up authentication for tests
    // This will fail until auth is implemented
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'testpassword123'
    });

    if (error) {
      console.warn('Authentication setup failed - this is expected before implementation');
    }

    authToken = data?.session?.access_token || '';
  });

  afterAll(async () => {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
  });

  describe('Authentication Requirements', () => {
    it('should return 401 for unauthenticated requests', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`);

      expect(response.status).toBe(401);

      const errorData = await response.json();
      expect(errorData).toHaveProperty('error');
      expect(errorData.error).toContain('Authentication required');
    });

    it('should accept authenticated requests with valid token', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      // Should not be 401 for authenticated requests
      expect(response.status).not.toBe(401);
    });
  });

  describe('Response Contract Validation', () => {
    it('should return place details with correct schema for valid place ID', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');

      const placeData = await response.json();

      // Validate required fields from contract (get_place_details function)
      expect(placeData).toHaveProperty('id');
      expect(placeData).toHaveProperty('name');
      expect(placeData).toHaveProperty('address');
      expect(placeData).toHaveProperty('lat');
      expect(placeData).toHaveProperty('lng');
      expect(placeData).toHaveProperty('current_accessibility_status');
      expect(placeData).toHaveProperty('confidence_score');
      expect(placeData).toHaveProperty('category_name_he');
      expect(placeData).toHaveProperty('category_icon');
      expect(placeData).toHaveProperty('updated_at');
      expect(placeData).toHaveProperty('recent_reports');
      expect(placeData).toHaveProperty('photos');
      expect(placeData).toHaveProperty('accessibility_features');

      // Validate data types
      expect(typeof placeData.id).toBe('string');
      expect(typeof placeData.name).toBe('string');
      expect(typeof placeData.address).toBe('string');
      expect(typeof placeData.lat).toBe('number');
      expect(typeof placeData.lng).toBe('number');
      expect(typeof placeData.confidence_score).toBe('number');
      expect(Array.isArray(placeData.recent_reports)).toBe(true);
      expect(Array.isArray(placeData.photos)).toBe(true);
      expect(typeof placeData.accessibility_features).toBe('object');

      // Validate accessibility status enum
      expect(['accessible', 'partial', 'not_accessible']).toContain(
        placeData.current_accessibility_status
      );

      // Validate confidence score range
      expect(placeData.confidence_score).toBeGreaterThanOrEqual(0.0);
      expect(placeData.confidence_score).toBeLessThanOrEqual(1.0);
    });

    it('should return recent reports with correct schema', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const placeData = await response.json();
      const reports = placeData.recent_reports;

      // Should be an array (even if empty)
      expect(Array.isArray(reports)).toBe(true);

      // If reports exist, validate schema
      if (reports.length > 0) {
        const report = reports[0];
        expect(report).toHaveProperty('id');
        expect(report).toHaveProperty('status');
        expect(report).toHaveProperty('note');
        expect(report).toHaveProperty('created_at');
        expect(report).toHaveProperty('is_verified');
        expect(report).toHaveProperty('trust_badge');

        // Validate trust badge values
        expect(['verified', 'community']).toContain(report.trust_badge);

        // Validate status enum
        expect(['accessible', 'partial', 'not_accessible']).toContain(report.status);
      }
    });

    it('should return photos with correct schema', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const placeData = await response.json();
      const photos = placeData.photos;

      // Should be an array (even if empty)
      expect(Array.isArray(photos)).toBe(true);

      // If photos exist, validate schema
      if (photos.length > 0) {
        const photo = photos[0];
        expect(photo).toHaveProperty('id');
        expect(photo).toHaveProperty('storage_path');
        expect(photo).toHaveProperty('alt_text_he');
        expect(photo).toHaveProperty('alt_text_en');
        expect(photo).toHaveProperty('created_at');

        // Validate required fields are strings
        expect(typeof photo.storage_path).toBe('string');
        expect(typeof photo.alt_text_he).toBe('string');
        expect(typeof photo.alt_text_en).toBe('string');
      }
    });

    it('should return accessibility features with correct schema', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const placeData = await response.json();
      const features = placeData.accessibility_features;

      // Should be an object
      expect(typeof features).toBe('object');
      expect(features).not.toBeNull();

      // Validate expected accessibility features
      expect(features).toHaveProperty('entrance_accessible');
      expect(features).toHaveProperty('toilet_accessible');
      expect(features).toHaveProperty('parking_accessible');
      expect(features).toHaveProperty('ramp_available');
      expect(features).toHaveProperty('elevator_available');

      // All features should be boolean
      expect(typeof features.entrance_accessible).toBe('boolean');
      expect(typeof features.toilet_accessible).toBe('boolean');
      expect(typeof features.parking_accessible).toBe('boolean');
      expect(typeof features.ramp_available).toBe('boolean');
      expect(typeof features.elevator_available).toBe('boolean');
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent place ID', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${INVALID_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      expect(response.status).toBe(404);

      const errorData = await response.json();
      expect(errorData).toHaveProperty('error');
      expect(errorData.error).toContain('Place not found');
    });

    it('should return 400 for invalid UUID format', async () => {
      // This test MUST FAIL until the API route is implemented
      const invalidUuid = 'invalid-uuid-format';
      const response = await fetch(`${BASE_URL}/api/places/${invalidUuid}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      expect(response.status).toBe(400);

      const errorData = await response.json();
      expect(errorData).toHaveProperty('error');
      expect(errorData.error).toContain('Invalid place ID format');
    });
  });

  describe('Performance Requirements', () => {
    it('should respond within 2 seconds for valid requests', async () => {
      // This test MUST FAIL until the API route is implemented
      const startTime = Date.now();

      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      // Should respond within 2 seconds (2000ms) as per requirements
      expect(responseTime).toBeLessThan(2000);
      expect(response.status).toBe(200);
    });
  });

  describe('Security Requirements', () => {
    it('should not expose sensitive user data in responses', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const placeData = await response.json();

      // Should not expose sensitive user information
      expect(placeData).not.toHaveProperty('user_email');
      expect(placeData).not.toHaveProperty('user_trust_score');
      expect(placeData).not.toHaveProperty('internal_id');

      // Reports should not expose user emails or sensitive data
      if (placeData.recent_reports && placeData.recent_reports.length > 0) {
        const report = placeData.recent_reports[0];
        expect(report).not.toHaveProperty('user_email');
        expect(report).not.toHaveProperty('user_id');
        expect(report).not.toHaveProperty('internal_user_data');
      }
    });

    it('should sanitize any user-generated content', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const placeData = await response.json();

      // Check that reports notes don't contain HTML/script tags
      if (placeData.recent_reports && placeData.recent_reports.length > 0) {
        placeData.recent_reports.forEach((report: any) => {
          if (report.note) {
            expect(report.note).not.toMatch(/<script[^>]*>/i);
            expect(report.note).not.toMatch(/<iframe[^>]*>/i);
            expect(report.note).not.toMatch(/javascript:/i);
          }
        });
      }

      // Check photo alt texts are sanitized
      if (placeData.photos && placeData.photos.length > 0) {
        placeData.photos.forEach((photo: any) => {
          expect(photo.alt_text_he).not.toMatch(/<script[^>]*>/i);
          expect(photo.alt_text_en).not.toMatch(/<script[^>]*>/i);
        });
      }
    });
  });

  describe('Hebrew/RTL Support', () => {
    it('should include Hebrew content in appropriate fields', async () => {
      // This test MUST FAIL until the API route is implemented
      const response = await fetch(`${BASE_URL}/api/places/${TEST_PLACE_ID}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const placeData = await response.json();

      // Category name should be in Hebrew
      expect(placeData.category_name_he).toBeDefined();
      expect(typeof placeData.category_name_he).toBe('string');

      // Photo alt texts should include Hebrew versions
      if (placeData.photos && placeData.photos.length > 0) {
        const photo = placeData.photos[0];
        expect(photo.alt_text_he).toBeDefined();
        expect(typeof photo.alt_text_he).toBe('string');
        expect(photo.alt_text_en).toBeDefined();
        expect(typeof photo.alt_text_en).toBe('string');
      }
    });
  });
});