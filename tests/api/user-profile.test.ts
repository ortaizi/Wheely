import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createSupabaseTestClient } from '../utils/supabase-test-client';
import { SupabaseClient } from '@supabase/supabase-js';

describe('GET /api/user/profile - Contract Tests', () => {
  let supabase: SupabaseClient;
  let authUser: any;
  let testUserId: string;

  beforeAll(async () => {
    // Initialize test client
    supabase = createSupabaseTestClient();

    // Create test user
    const { data: { user }, error } = await supabase.auth.signUp({
      email: 'test-user-profile@example.com',
      password: 'test-password-123',
    });

    if (error) throw error;
    if (!user) throw new Error('User creation failed');

    authUser = user;
    testUserId = user.id;

    // Insert user into our users table with specific trust data
    await supabase.from('users').insert({
      id: testUserId,
      email: 'test-user-profile@example.com',
      trust_score: 1.5,
      report_count: 5,
      verified: false,
      created_at: new Date('2025-01-01').toISOString(),
    });
  });

  afterAll(async () => {
    // Cleanup test data
    if (testUserId) {
      await supabase.from('users').delete().eq('id', testUserId);
      await supabase.auth.admin.deleteUser(testUserId);
    }
  });

  beforeEach(async () => {
    // Ensure user is authenticated for each test
    await supabase.auth.setSession({
      access_token: authUser.access_token || 'mock-token',
      refresh_token: authUser.refresh_token || 'mock-refresh-token',
    });
  });

  describe('Authentication Requirements', () => {
    it('should require authentication', async () => {
      // Sign out to test unauthenticated access
      await supabase.auth.signOut();

      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect(response.status).toBe(401);

      const errorData = await response.json();
      expect(errorData).toHaveProperty('error');
      expect(errorData.error).toHaveProperty('code');
      expect(errorData.error).toHaveProperty('message');
    });

    it('should reject invalid JWT tokens', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer invalid-jwt-token',
        },
      });

      expect(response.status).toBe(401);
    });
  });

  describe('Response Schema Validation', () => {
    it('should return valid user profile schema', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');

      const responseData = await response.json();

      // Validate top-level structure
      expect(responseData).toHaveProperty('data');
      expect(responseData.data).toBeTypeOf('object');

      const profile = responseData.data;

      // Validate required fields
      expect(profile).toHaveProperty('id');
      expect(profile).toHaveProperty('email');
      expect(profile).toHaveProperty('trust_score');
      expect(profile).toHaveProperty('report_count');

      // Validate field types and formats
      expect(profile.id).toBeTypeOf('string');
      expect(profile.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

      expect(profile.email).toBeTypeOf('string');
      expect(profile.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

      expect(profile.trust_score).toBeTypeOf('number');
      expect(profile.trust_score).toBeGreaterThanOrEqual(0.1);
      expect(profile.trust_score).toBeLessThanOrEqual(3.0);

      expect(profile.report_count).toBeTypeOf('number');
      expect(profile.report_count).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(profile.report_count)).toBe(true);
    });

    it('should include optional fields when present', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();
      const profile = responseData.data;

      // Check optional fields exist
      expect(profile).toHaveProperty('created_at');
      expect(profile).toHaveProperty('verified');
      expect(profile).toHaveProperty('trust_badge');

      // Validate optional field types
      if (profile.created_at) {
        expect(profile.created_at).toBeTypeOf('string');
        expect(() => new Date(profile.created_at)).not.toThrow();
      }

      if (profile.verified !== undefined) {
        expect(profile.verified).toBeTypeOf('boolean');
      }

      if (profile.trust_badge) {
        expect(profile.trust_badge).toBeTypeOf('string');
        expect(['new', 'experienced', 'verified']).toContain(profile.trust_badge);
      }
    });
  });

  describe('Trust Badge Logic', () => {
    it('should return "new" badge for users with < 10 reports and not verified', async () => {
      // Update user to have low report count
      await supabase.from('users')
        .update({ report_count: 3, verified: false })
        .eq('id', testUserId);

      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();
      expect(responseData.data.trust_badge).toBe('new');
    });

    it('should return "experienced" badge for users with >= 10 reports and not verified', async () => {
      // Update user to have high report count but not verified
      await supabase.from('users')
        .update({ report_count: 15, verified: false })
        .eq('id', testUserId);

      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();
      expect(responseData.data.trust_badge).toBe('experienced');
    });

    it('should return "verified" badge for verified users regardless of report count', async () => {
      // Update user to be verified
      await supabase.from('users')
        .update({ verified: true, report_count: 2 })
        .eq('id', testUserId);

      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();
      expect(responseData.data.trust_badge).toBe('verified');
    });
  });

  describe('Security Validation', () => {
    it('should only return data for the authenticated user', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();

      // Should return data for the authenticated user only
      expect(responseData.data.id).toBe(testUserId);
      expect(responseData.data.email).toBe('test-user-profile@example.com');
    });

    it('should not expose sensitive internal data', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();
      const profile = responseData.data;

      // Should not include sensitive fields
      expect(profile).not.toHaveProperty('password');
      expect(profile).not.toHaveProperty('internal_notes');
      expect(profile).not.toHaveProperty('admin_flags');
    });

    it('should enforce RLS (Row Level Security)', async () => {
      // This test ensures that RLS policies are working
      // The profile endpoint should only return the authenticated user's data
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      expect(response.status).toBe(200);

      const responseData = await response.json();

      // Verify that only one user profile is returned (the authenticated user)
      expect(responseData.data).toBeTypeOf('object');
      expect(responseData.data.id).toBe(testUserId);
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed Authorization headers', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'InvalidFormat',
        },
      });

      expect(response.status).toBe(401);
    });

    it('should handle missing user data gracefully', async () => {
      // Create a JWT for a user that doesn't exist in our users table
      const { data: { user }, error } = await supabase.auth.signUp({
        email: 'nonexistent@example.com',
        password: 'password123',
      });

      if (!error && user) {
        const response = await fetch('http://localhost:3000/api/user/profile', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${user.access_token}`,
          },
        });

        // Should handle gracefully - either 404 or create default profile
        expect([200, 404]).toContain(response.status);

        // Cleanup
        await supabase.auth.admin.deleteUser(user.id);
      }
    });
  });

  describe('Performance Requirements', () => {
    it('should respond within 1 second', async () => {
      const startTime = Date.now();

      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.status).toBe(200);
      expect(responseTime).toBeLessThan(1000); // Less than 1 second
    });

    it('should handle concurrent requests', async () => {
      const promises = Array.from({ length: 5 }, () =>
        fetch('http://localhost:3000/api/user/profile', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authUser.access_token}`,
          },
        })
      );

      const responses = await Promise.all(promises);

      // All requests should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });
  });

  describe('HTTP Headers and Caching', () => {
    it('should return appropriate security headers', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      // Should include security headers
      expect(response.headers.get('content-type')).toContain('application/json');

      // May include cache control headers for user data
      const cacheControl = response.headers.get('cache-control');
      if (cacheControl) {
        expect(cacheControl).toContain('private'); // User data should be private
      }
    });

    it('should support HEAD requests', async () => {
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'HEAD',
        headers: {
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');
    });
  });

  describe('Data Consistency', () => {
    it('should reflect real-time changes to user data', async () => {
      // Update user data
      await supabase.from('users')
        .update({ report_count: 99 })
        .eq('id', testUserId);

      // Fetch profile
      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();

      // Should reflect the updated data
      expect(responseData.data.report_count).toBe(99);
    });

    it('should calculate trust badge based on current data', async () => {
      // Set user to experienced threshold
      await supabase.from('users')
        .update({ report_count: 10, verified: false })
        .eq('id', testUserId);

      const response = await fetch('http://localhost:3000/api/user/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
        },
      });

      const responseData = await response.json();
      expect(responseData.data.trust_badge).toBe('experienced');
    });
  });
});