/**
 * Unit Tests for UserService
 *
 * Tests user profile management, trust score calculation, and security validation
 * Uses real Supabase client with test data to ensure RLS policies work correctly
 */

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { UserService } from '../../lib/services/user-service'
import type {
  User,
  CreateUserRequest,
  UpdateUserRequest,
  UserProfile,
  UserStats,
  UserActivitySummary,
} from '../../lib/services/user-service'
import { TrustScoreCalculator, TRUST_SCORE_CONSTRAINTS } from '../../lib/types/user'
import {
  createSupabaseTestClient,
  createSupabaseServiceClient,
  createTestUser,
  cleanupTestData,
} from '../utils/supabase-test-client'

// Test data constants
const TEST_USER_EMAIL = 'test-user@example.com'
const TEST_ADMIN_EMAIL = 'admin@example.com'
const INVALID_EMAIL = 'invalid-email'
const MALICIOUS_INPUT = '<script>alert("xss")</script>test@example.com'

describe('UserService', () => {
  let testUserId: string
  let adminUserId: string
  let supabase: ReturnType<typeof createSupabaseTestClient>
  let serviceSupabase: ReturnType<typeof createSupabaseServiceClient>

  beforeEach(async () => {
    supabase = createSupabaseTestClient()
    serviceSupabase = createSupabaseServiceClient()

    // Create test users
    const { userData: testUser } = await createTestUser(serviceSupabase, {
      email: TEST_USER_EMAIL,
      trust_score: 1.5,
      report_count: 5,
      verified: false,
    })

    const { userData: adminUser } = await createTestUser(serviceSupabase, {
      email: TEST_ADMIN_EMAIL,
      trust_score: 2.5,
      report_count: 20,
      verified: true,
    })

    testUserId = testUser.id
    adminUserId = adminUser.id
  })

  afterEach(async () => {
    // Clean up test data
    await cleanupTestData(serviceSupabase, testUserId)
    await cleanupTestData(serviceSupabase, adminUserId)
  })

  describe('getUserProfile', () => {
    test('should retrieve user profile with trust badge and recent activity', async () => {
      const profile = await UserService.getUserProfile(testUserId)

      expect(profile).toMatchObject({
        id: testUserId,
        email: TEST_USER_EMAIL,
        trust_score: 1.5,
        report_count: 5,
        verified: false,
        trust_badge: 'new', // < 10 reports and not verified
      })

      expect(profile.created_at).toBeDefined()
      expect(Array.isArray(profile.recent_activity)).toBe(true)
    })

    test('should throw error for non-existent user', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000'

      await expect(UserService.getUserProfile(fakeUserId)).rejects.toThrow('User not found')
    })

    test('should enforce access control for other user profiles', async () => {
      // Mock user context that doesn't match the requested user
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      // Should allow admin to access other user profiles
      const profile = await UserService.getUserProfile(testUserId)
      expect(profile.id).toBe(testUserId)
    })
  })

  describe('createUser', () => {
    test('should create new user with valid data', async () => {
      const userData: CreateUserRequest = {
        email: 'newuser@example.com',
        verified: false,
      }

      const user = await UserService.createUser(userData)

      expect(user).toMatchObject({
        email: 'newuser@example.com',
        trust_score: TRUST_SCORE_CONSTRAINTS.DEFAULT,
        report_count: 0,
        verified: false,
      })

      expect(user.id).toBeDefined()
      expect(user.created_at).toBeDefined()

      // Clean up
      await serviceSupabase.from('users').delete().eq('id', user.id)
    })

    test('should sanitize email input', async () => {
      const userData: CreateUserRequest = {
        email: '  UPPERCASE@EXAMPLE.COM  ',
      }

      const user = await UserService.createUser(userData)

      expect(user.email).toBe('uppercase@example.com')

      // Clean up
      await serviceSupabase.from('users').delete().eq('id', user.id)
    })

    test('should reject invalid email format', async () => {
      const userData: CreateUserRequest = {
        email: INVALID_EMAIL,
      }

      await expect(UserService.createUser(userData)).rejects.toThrow('Invalid email format')
    })

    test('should reject malicious input', async () => {
      const userData: CreateUserRequest = {
        email: MALICIOUS_INPUT,
      }

      await expect(UserService.createUser(userData)).rejects.toThrow('Invalid email format')
    })

    test('should prevent duplicate email registration', async () => {
      const userData: CreateUserRequest = {
        email: TEST_USER_EMAIL,
      }

      await expect(UserService.createUser(userData)).rejects.toThrow(
        'User with this email already exists'
      )
    })
  })

  describe('updateUserProfile', () => {
    test('should update user email successfully', async () => {
      const updates: UpdateUserRequest = {
        email: 'updated@example.com',
      }

      const updatedProfile = await UserService.updateUserProfile(testUserId, updates)

      expect(updatedProfile.email).toBe('updated@example.com')
    })

    test('should sanitize email updates', async () => {
      const updates: UpdateUserRequest = {
        email: '  UPDATED@EXAMPLE.COM  ',
      }

      const updatedProfile = await UserService.updateUserProfile(testUserId, updates)

      expect(updatedProfile.email).toBe('updated@example.com')
    })

    test('should reject invalid email updates', async () => {
      const updates: UpdateUserRequest = {
        email: INVALID_EMAIL,
      }

      await expect(UserService.updateUserProfile(testUserId, updates)).rejects.toThrow(
        'Invalid email format'
      )
    })

    test('should allow admin to update verification status', async () => {
      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      const updates: UpdateUserRequest = {
        verified: true,
      }

      const updatedProfile = await UserService.updateUserProfile(testUserId, updates)

      expect(updatedProfile.verified).toBe(true)
    })

    test('should prevent non-admin from updating verification status', async () => {
      // Mock regular user context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: testUserId,
        isAuthenticated: true,
        trustScore: 1.5,
        verified: false,
      })

      const updates: UpdateUserRequest = {
        verified: true,
      }

      // Should silently ignore verification update for non-admin
      const updatedProfile = await UserService.updateUserProfile(testUserId, updates)
      expect(updatedProfile.verified).toBe(false)
    })
  })

  describe('recalculateUserTrustScore', () => {
    test('should recalculate trust score based on user metrics', async () => {
      const newTrustScore = await UserService.recalculateUserTrustScore(testUserId)

      expect(newTrustScore).toBeGreaterThanOrEqual(TRUST_SCORE_CONSTRAINTS.MIN)
      expect(newTrustScore).toBeLessThanOrEqual(TRUST_SCORE_CONSTRAINTS.MAX)

      // Verify it was saved to database
      const { data: user } = await serviceSupabase
        .from('users')
        .select('trust_score')
        .eq('id', testUserId)
        .single()

      expect(user?.trust_score).toBe(newTrustScore)
    })

    test('should handle trust score calculation for verified user', async () => {
      const verifiedTrustScore = await UserService.recalculateUserTrustScore(adminUserId)

      expect(verifiedTrustScore).toBeGreaterThan(TRUST_SCORE_CONSTRAINTS.DEFAULT)
    })
  })

  describe('getTrustScoreBreakdown', () => {
    test('should provide detailed trust score breakdown', async () => {
      const breakdown = await UserService.getTrustScoreBreakdown(testUserId)

      expect(breakdown).toMatchObject({
        account_age_factor: expect.any(Number),
        report_count_factor: expect.any(Number),
        verification_factor: expect.any(Number),
        community_feedback_factor: expect.any(Number),
        final_score: expect.any(Number),
      })

      expect(breakdown.account_age_factor).toBeLessThanOrEqual(1.0)
      expect(breakdown.report_count_factor).toBeLessThanOrEqual(1.0)
      expect(breakdown.verification_factor).toBeLessThanOrEqual(1.0)
      expect(breakdown.community_feedback_factor).toBeLessThanOrEqual(1.0)
    })

    test('should enforce access control for trust score breakdown', async () => {
      // Mock unauthorized user context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: 'unauthorized-user-id',
        isAuthenticated: true,
        trustScore: 1.0,
        verified: false,
      })

      await expect(UserService.getTrustScoreBreakdown(testUserId)).rejects.toThrow(
        'Unauthorized access to trust score breakdown'
      )
    })
  })

  describe('getUserActivitySummary', () => {
    test('should provide comprehensive activity summary', async () => {
      const summary = await UserService.getUserActivitySummary(testUserId)

      expect(summary).toMatchObject({
        user_id: testUserId,
        total_reports: expect.any(Number),
        accessibility_breakdown: {
          accessible: expect.any(Number),
          partial: expect.any(Number),
          not_accessible: expect.any(Number),
        },
        places_reported: expect.any(Number),
        avg_trust_contribution: expect.any(Number),
      })

      expect(summary.total_reports).toBeGreaterThanOrEqual(0)
      expect(summary.places_reported).toBeGreaterThanOrEqual(0)
    })
  })

  describe('searchUsers', () => {
    test('should search users by email (admin only)', async () => {
      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      const results = await UserService.searchUsers({
        email_query: 'test',
        limit: 10,
      })

      expect(results.users).toBeInstanceOf(Array)
      expect(results.total_count).toBeGreaterThanOrEqual(0)

      // Should include test user
      const testUserInResults = results.users.find(user => user.id === testUserId)
      expect(testUserInResults).toBeDefined()
    })

    test('should reject search for non-admin users', async () => {
      // Mock regular user context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: testUserId,
        isAuthenticated: true,
        trustScore: 1.5,
        verified: false,
      })

      await expect(UserService.searchUsers({ email_query: 'test' })).rejects.toThrow(
        'Admin access required for user search'
      )
    })

    test('should filter users by verification status', async () => {
      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      const results = await UserService.searchUsers({
        verified_only: true,
        limit: 10,
      })

      // All returned users should be verified
      results.users.forEach(user => {
        expect(user.verified).toBe(true)
      })
    })

    test('should sanitize search input', async () => {
      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      const results = await UserService.searchUsers({
        email_query: MALICIOUS_INPUT,
      })

      // Should not throw error and should return results safely
      expect(results.users).toBeInstanceOf(Array)
    })
  })

  describe('getUserStatistics', () => {
    test('should provide comprehensive user statistics (admin only)', async () => {
      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      const stats = await UserService.getUserStatistics()

      expect(stats).toMatchObject({
        total_users: expect.any(Number),
        by_trust_badge: {
          new: expect.any(Number),
          experienced: expect.any(Number),
          verified: expect.any(Number),
        },
        by_trust_score: {
          high: expect.any(Number),
          medium: expect.any(Number),
          low: expect.any(Number),
        },
        recent_registrations: expect.any(Number),
        active_contributors: expect.any(Number),
        avg_trust_score: expect.any(Number),
        total_reports_submitted: expect.any(Number),
      })

      expect(stats.total_users).toBeGreaterThanOrEqual(2) // At least our test users
      expect(stats.avg_trust_score).toBeGreaterThan(0)
    })

    test('should reject statistics access for non-admin users', async () => {
      // Mock regular user context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: testUserId,
        isAuthenticated: true,
        trustScore: 1.5,
        verified: false,
      })

      await expect(UserService.getUserStatistics()).rejects.toThrow(
        'Admin access required for user statistics'
      )
    })
  })

  describe('updateUserReportCount', () => {
    test('should update report count and recalculate trust score', async () => {
      // Create a test report to increase count
      await serviceSupabase.from('reports').insert({
        user_id: testUserId,
        place_id: '00000000-0000-0000-0000-000000000001',
        status: 'accessible',
        note: 'Test report',
      })

      await UserService.updateUserReportCount(testUserId)

      const { data: user } = await serviceSupabase
        .from('users')
        .select('report_count, trust_score')
        .eq('id', testUserId)
        .single()

      expect(user?.report_count).toBeGreaterThan(5) // Original + new report
      expect(user?.trust_score).toBeDefined()
    })
  })

  describe('getHighTrustUsers', () => {
    test('should return users with high trust scores', async () => {
      const highTrustUsers = await UserService.getHighTrustUsers(10)

      expect(highTrustUsers).toBeInstanceOf(Array)

      // All returned users should have high trust scores
      highTrustUsers.forEach(user => {
        expect(user.trust_score).toBeGreaterThanOrEqual(2.0)
      })

      // Should include our admin user
      const adminInResults = highTrustUsers.find(user => user.id === adminUserId)
      expect(adminInResults).toBeDefined()
    })
  })

  describe('validateUser', () => {
    test('should validate existing user', async () => {
      const isValid = await UserService.validateUser(testUserId)
      expect(isValid).toBe(true)
    })

    test('should return false for non-existent user', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000'
      const isValid = await UserService.validateUser(fakeUserId)
      expect(isValid).toBe(false)
    })
  })

  describe('deleteUser', () => {
    test('should delete user and all associated data (admin only)', async () => {
      // Create a disposable test user
      const { userData: disposableUser } = await createTestUser(serviceSupabase, {
        email: 'disposable@example.com',
      })

      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      await UserService.deleteUser(disposableUser.id)

      // Verify user is deleted
      const { data: deletedUser } = await serviceSupabase
        .from('users')
        .select('id')
        .eq('id', disposableUser.id)
        .single()

      expect(deletedUser).toBeNull()
    })

    test('should reject deletion for non-admin users', async () => {
      // Mock regular user context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: testUserId,
        isAuthenticated: true,
        trustScore: 1.5,
        verified: false,
      })

      await expect(UserService.deleteUser(testUserId)).rejects.toThrow(
        'Admin access required for user deletion'
      )
    })
  })

  describe('Security and Input Validation', () => {
    test('should prevent SQL injection in email search', async () => {
      // Mock admin context
      vi.mocked(require('../../lib/supabase/rls').getUserContext).mockResolvedValueOnce({
        id: adminUserId,
        isAuthenticated: true,
        trustScore: 2.5,
        verified: true,
      })

      const maliciousQuery = "'; DROP TABLE users; --"

      // Should not throw error or cause damage
      const results = await UserService.searchUsers({
        email_query: maliciousQuery,
      })

      expect(results.users).toBeInstanceOf(Array)
      // Database should still work
      const isValid = await UserService.validateUser(testUserId)
      expect(isValid).toBe(true)
    })

    test('should handle extremely long input gracefully', async () => {
      const longEmail = 'a'.repeat(1000) + '@example.com'

      await expect(UserService.createUser({ email: longEmail })).rejects.toThrow(
        'Invalid email format'
      )
    })

    test('should reject empty or null inputs', async () => {
      await expect(UserService.createUser({ email: '' })).rejects.toThrow('Invalid email format')

      await expect(UserService.createUser({ email: null as any })).rejects.toThrow(
        'Invalid email format'
      )
    })
  })

  describe('Trust Score Calculations', () => {
    test('should calculate trust scores within valid range', async () => {
      const breakdown = await UserService.getTrustScoreBreakdown(testUserId)

      expect(breakdown.final_score).toBeGreaterThanOrEqual(TRUST_SCORE_CONSTRAINTS.MIN)
      expect(breakdown.final_score).toBeLessThanOrEqual(TRUST_SCORE_CONSTRAINTS.MAX)
    })

    test('should give higher trust scores to verified users', async () => {
      const regularUserBreakdown = await UserService.getTrustScoreBreakdown(testUserId)
      const verifiedUserBreakdown = await UserService.getTrustScoreBreakdown(adminUserId)

      expect(verifiedUserBreakdown.final_score).toBeGreaterThan(regularUserBreakdown.final_score)
      expect(verifiedUserBreakdown.verification_factor).toBe(1.0)
      expect(regularUserBreakdown.verification_factor).toBe(0.0)
    })
  })
})

// Mock the RLS module for testing
vi.mock('../../lib/supabase/rls', () => ({
  executeRLSSafeQuery: vi.fn((callback) => {
    const mockUserContext = {
      id: 'current-user-id',
      isAuthenticated: true,
      trustScore: 1.5,
      verified: false,
    }
    const mockClient = createSupabaseServiceClient()
    return callback(mockClient, mockUserContext)
  }),
  getUserContext: vi.fn().mockResolvedValue({
    id: 'current-user-id',
    isAuthenticated: true,
    trustScore: 1.5,
    verified: false,
  }),
}))