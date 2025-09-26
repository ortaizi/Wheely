/**
 * UserService - User Profile Management and Trust Scoring
 *
 * This service handles all user-related operations including profile management,
 * trust score calculation, and user statistics. Implements secure user data
 * handling with RLS policies and trust-based reputation system.
 */

import { executeRLSSafeQuery } from '../supabase/rls'
import { InputSanitizer } from '../utils/security'
import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  User,
  UserProfile,
  CreateUserRequest,
  UpdateUserRequest,
  RecentActivity,
  TrustScoreBreakdown,
  TrustBadge,
  AccessibilityStatus,
} from '../types/user'
import {
  TrustScoreCalculator,
  UserValidator,
  UserUtils,
  TRUST_SCORE_CONSTRAINTS,
} from '../types/user'

// User search and filter parameters
interface UserSearchParams {
  email_query?: string
  verified_only?: boolean
  min_trust_score?: number
  min_report_count?: number
  sort_by?: 'trust_score' | 'report_count' | 'created_at'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
  include_recent_activity?: boolean
}

// User statistics for admin dashboard
interface UserStats {
  total_users: number
  by_trust_badge: {
    new: number
    experienced: number
    verified: number
  }
  by_trust_score: {
    high: number // >= 2.0
    medium: number // 1.0 - 2.0
    low: number // < 1.0
  }
  recent_registrations: number // Last 7 days
  active_contributors: number // Users with reports in last 30 days
  avg_trust_score: number
  total_reports_submitted: number
}

// User activity summary
interface UserActivitySummary {
  user_id: string
  total_reports: number
  accessibility_breakdown: {
    accessible: number
    partial: number
    not_accessible: number
  }
  first_report_date?: string
  last_report_date?: string
  places_reported: number
  avg_trust_contribution: number
}

/**
 * UserService - Core user management operations
 */
export class UserService {
  /**
   * Get user profile by ID with trust score and recent activity
   */
  static async getUserProfile(userId: string): Promise<UserProfile> {
    return executeRLSSafeQuery(async (client, userContext) => {
      // Ensure user can only access their own profile or is admin
      if (userContext?.id !== userId && !userContext?.verified) {
        throw new Error('Unauthorized access to user profile')
      }

      const { data: user, error: userError } = await client
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (userError) {
        console.error('User profile fetch error:', userError)
        throw new Error('Failed to fetch user profile')
      }

      if (!user) {
        throw new Error('User not found')
      }

      // Get recent activity
      const { data: recentActivity } = await client
        .from('reports')
        .select(`
          id,
          status,
          created_at,
          places!inner (
            name
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10)

      const formattedActivity: RecentActivity[] = recentActivity?.map(report => ({
        report_id: report.id,
        place_name: report.places.name,
        status: report.status as AccessibilityStatus,
        created_at: report.created_at,
      })) || []

      return UserUtils.toUserProfile(user, formattedActivity)
    })
  }

  /**
   * Create a new user with default trust score
   */
  static async createUser(userData: CreateUserRequest): Promise<User> {
    return executeRLSSafeQuery(async (client) => {
      // Validate input
      const validation = UserValidator.validateUser(userData)
      if (validation.length > 0) {
        throw new Error(`Invalid user data: ${validation.join(', ')}`)
      }

      // Sanitize email
      const sanitizedEmail = InputSanitizer.sanitizePlainText(userData.email.toLowerCase().trim())

      if (!UserValidator.isValidEmail(sanitizedEmail)) {
        throw new Error('Invalid email format')
      }

      // Check if user already exists
      const { data: existingUser } = await client
        .from('users')
        .select('id')
        .eq('email', sanitizedEmail)
        .single()

      if (existingUser) {
        throw new Error('User with this email already exists')
      }

      // Create new user with default values
      const newUserData = UserUtils.createNewUser(sanitizedEmail, userData.verified || false)

      const { data: user, error } = await client
        .from('users')
        .insert({
          ...newUserData,
          created_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        console.error('User creation error:', error)
        throw new Error('Failed to create user')
      }

      return user
    })
  }

  /**
   * Update user profile information
   */
  static async updateUserProfile(
    userId: string,
    updates: UpdateUserRequest
  ): Promise<UserProfile> {
    return executeRLSSafeQuery(async (client, userContext) => {
      // Ensure user can only update their own profile or is admin
      if (userContext?.id !== userId && !userContext?.verified) {
        throw new Error('Unauthorized access to update user profile')
      }

      // Validate updates
      const validation = UserValidator.validateUser(updates)
      if (validation.length > 0) {
        throw new Error(`Invalid update data: ${validation.join(', ')}`)
      }

      const sanitizedUpdates: Partial<User> = {}

      // Only allow email updates for the user themselves or admins
      if (updates.email && (userContext?.id === userId || userContext?.verified)) {
        const sanitizedEmail = InputSanitizer.sanitizePlainText(updates.email.toLowerCase().trim())
        if (!UserValidator.isValidEmail(sanitizedEmail)) {
          throw new Error('Invalid email format')
        }
        sanitizedUpdates.email = sanitizedEmail
      }

      // Only admins can update verification status
      if (updates.verified !== undefined && userContext?.verified) {
        sanitizedUpdates.verified = updates.verified
      }

      if (Object.keys(sanitizedUpdates).length === 0) {
        throw new Error('No valid updates provided')
      }

      const { data: updatedUser, error } = await client
        .from('users')
        .update(sanitizedUpdates)
        .eq('id', userId)
        .select()
        .single()

      if (error) {
        console.error('User update error:', error)
        throw new Error('Failed to update user profile')
      }

      // Recalculate trust score if verification status changed
      if (updates.verified !== undefined) {
        await this.recalculateUserTrustScore(userId)
      }

      return this.getUserProfile(userId)
    })
  }

  /**
   * Recalculate and update user's trust score based on current metrics
   */
  static async recalculateUserTrustScore(userId: string): Promise<number> {
    return executeRLSSafeQuery(async (client) => {
      // Get current user data
      const { data: user, error: userError } = await client
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (userError || !user) {
        throw new Error('User not found for trust score calculation')
      }

      // Calculate new trust score
      const newTrustScore = UserUtils.recalculateTrustScore(user)

      // Update user's trust score
      const { error: updateError } = await client
        .from('users')
        .update({ trust_score: newTrustScore })
        .eq('id', userId)

      if (updateError) {
        console.error('Trust score update error:', updateError)
        throw new Error('Failed to update trust score')
      }

      return newTrustScore
    })
  }

  /**
   * Get detailed trust score breakdown for transparency
   */
  static async getTrustScoreBreakdown(userId: string): Promise<TrustScoreBreakdown> {
    return executeRLSSafeQuery(async (client, userContext) => {
      // Ensure user can only access their own breakdown or is admin
      if (userContext?.id !== userId && !userContext?.verified) {
        throw new Error('Unauthorized access to trust score breakdown')
      }

      const { data: user, error } = await client
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (error || !user) {
        throw new Error('User not found')
      }

      const createdAt = new Date(user.created_at)

      const components = {
        accountAgeFactor: TrustScoreCalculator.calculateAccountAgeFactor(createdAt),
        reportCountFactor: TrustScoreCalculator.calculateReportCountFactor(user.report_count),
        verificationFactor: TrustScoreCalculator.calculateVerificationFactor(user.verified),
        communityFeedbackFactor: TrustScoreCalculator.calculateCommunityFeedbackFactor(),
      }

      return {
        account_age_factor: components.accountAgeFactor,
        report_count_factor: components.reportCountFactor,
        verification_factor: components.verificationFactor,
        community_feedback_factor: components.communityFeedbackFactor,
        final_score: TrustScoreCalculator.calculateTrustScore(components),
      }
    })
  }

  /**
   * Get user activity summary for profile display
   */
  static async getUserActivitySummary(userId: string): Promise<UserActivitySummary> {
    return executeRLSSafeQuery(async (client, userContext) => {
      // Ensure user can only access their own summary or is admin
      if (userContext?.id !== userId && !userContext?.verified) {
        throw new Error('Unauthorized access to user activity')
      }

      // Get all user reports with place information
      const { data: reports, error: reportsError } = await client
        .from('reports')
        .select(`
          id,
          status,
          created_at,
          place_id,
          places!inner (name)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (reportsError) {
        console.error('Reports fetch error:', reportsError)
        throw new Error('Failed to fetch user activity')
      }

      const reportsData = reports || []

      // Calculate accessibility breakdown
      const accessibilityBreakdown = {
        accessible: 0,
        partial: 0,
        not_accessible: 0,
      }

      const uniquePlaces = new Set<string>()
      let firstReportDate: string | undefined
      let lastReportDate: string | undefined

      reportsData.forEach((report, index) => {
        // Track accessibility breakdown
        if (report.status in accessibilityBreakdown) {
          accessibilityBreakdown[report.status as keyof typeof accessibilityBreakdown]++
        }

        // Track unique places
        uniquePlaces.add(report.place_id)

        // Track first and last report dates
        if (index === 0) {
          firstReportDate = report.created_at
        }
        if (index === reportsData.length - 1) {
          lastReportDate = report.created_at
        }
      })

      // Get user trust score for contribution calculation
      const { data: user } = await client
        .from('users')
        .select('trust_score')
        .eq('id', userId)
        .single()

      const avgTrustContribution = user?.trust_score || TRUST_SCORE_CONSTRAINTS.DEFAULT

      return {
        user_id: userId,
        total_reports: reportsData.length,
        accessibility_breakdown: accessibilityBreakdown,
        first_report_date: firstReportDate,
        last_report_date: lastReportDate,
        places_reported: uniquePlaces.size,
        avg_trust_contribution: avgTrustContribution,
      }
    })
  }

  /**
   * Search users with filtering and pagination (admin only)
   */
  static async searchUsers(params: UserSearchParams): Promise<{
    users: UserProfile[]
    total_count: number
  }> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.verified) {
        throw new Error('Admin access required for user search')
      }

      let query = client
        .from('users')
        .select('*', { count: 'exact' })

      // Apply email search
      if (params.email_query) {
        const searchTerm = InputSanitizer.sanitizePlainText(params.email_query.trim())
        query = query.ilike('email', `%${searchTerm}%`)
      }

      // Apply verified filter
      if (params.verified_only) {
        query = query.eq('verified', true)
      }

      // Apply trust score filter
      if (params.min_trust_score !== undefined) {
        query = query.gte('trust_score', params.min_trust_score)
      }

      // Apply report count filter
      if (params.min_report_count !== undefined) {
        query = query.gte('report_count', params.min_report_count)
      }

      // Apply sorting
      const sortBy = params.sort_by || 'created_at'
      const sortOrder = params.sort_order === 'asc' ? true : false
      query = query.order(sortBy, { ascending: sortOrder })

      // Apply pagination
      const limit = Math.min(params.limit || 50, 100)
      const offset = params.offset || 0
      query = query.range(offset, offset + limit - 1)

      const { data, error, count } = await query

      if (error) {
        console.error('User search error:', error)
        throw new Error('Failed to search users')
      }

      // Convert to UserProfile format
      const userProfiles = await Promise.all(
        (data || []).map(async user => {
          if (params.include_recent_activity) {
            return this.getUserProfile(user.id)
          } else {
            return UserUtils.toUserProfile(user)
          }
        })
      )

      return {
        users: userProfiles,
        total_count: count || 0,
      }
    })
  }

  /**
   * Get comprehensive user statistics for admin dashboard
   */
  static async getUserStatistics(): Promise<UserStats> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.verified) {
        throw new Error('Admin access required for user statistics')
      }

      // Get all users
      const { data: users, error: usersError } = await client
        .from('users')
        .select('trust_score, report_count, verified, created_at')

      if (usersError) {
        throw new Error('Failed to fetch user statistics')
      }

      const usersData = users || []

      // Get total reports count
      const { count: totalReports, error: reportsError } = await client
        .from('reports')
        .select('*', { count: 'exact', head: true })

      if (reportsError) {
        console.warn('Could not fetch total reports count:', reportsError)
      }

      // Calculate statistics
      const stats: UserStats = {
        total_users: usersData.length,
        by_trust_badge: {
          new: 0,
          experienced: 0,
          verified: 0,
        },
        by_trust_score: {
          high: 0,
          medium: 0,
          low: 0,
        },
        recent_registrations: 0,
        active_contributors: 0,
        avg_trust_score: 0,
        total_reports_submitted: totalReports || 0,
      }

      if (usersData.length === 0) {
        return stats
      }

      let totalTrustScore = 0
      const recentThreshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago

      usersData.forEach(user => {
        // Trust badge breakdown
        const badge = TrustScoreCalculator.getTrustBadge(user)
        stats.by_trust_badge[badge]++

        // Trust score breakdown
        if (user.trust_score >= 2.0) {
          stats.by_trust_score.high++
        } else if (user.trust_score >= 1.0) {
          stats.by_trust_score.medium++
        } else {
          stats.by_trust_score.low++
        }

        // Recent registrations
        if (new Date(user.created_at) > recentThreshold) {
          stats.recent_registrations++
        }

        // Active contributors (users with reports)
        if (user.report_count > 0) {
          stats.active_contributors++
        }

        totalTrustScore += user.trust_score
      })

      stats.avg_trust_score = totalTrustScore / usersData.length

      return stats
    })
  }

  /**
   * Update user report count (called when reports are added/removed)
   */
  static async updateUserReportCount(userId: string): Promise<void> {
    return executeRLSSafeQuery(async (client) => {
      // Count user's reports
      const { count, error: countError } = await client
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)

      if (countError) {
        throw new Error('Failed to count user reports')
      }

      // Update user's report count
      const { error: updateError } = await client
        .from('users')
        .update({ report_count: count || 0 })
        .eq('id', userId)

      if (updateError) {
        console.error('Report count update error:', updateError)
        throw new Error('Failed to update user report count')
      }

      // Recalculate trust score based on new report count
      await this.recalculateUserTrustScore(userId)
    })
  }

  /**
   * Get users with high trust scores (for featuring/highlighting)
   */
  static async getHighTrustUsers(limit: number = 20): Promise<UserProfile[]> {
    return executeRLSSafeQuery(async (client) => {
      const { data, error } = await client
        .from('users')
        .select('*')
        .gte('trust_score', 2.0)
        .order('trust_score', { ascending: false })
        .limit(limit)

      if (error) {
        throw new Error('Failed to fetch high trust users')
      }

      return Promise.all(
        (data || []).map(user => UserUtils.toUserProfile(user))
      )
    })
  }

  /**
   * Delete user and all associated data (admin only, GDPR compliance)
   */
  static async deleteUser(userId: string): Promise<void> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.verified) {
        throw new Error('Admin access required for user deletion')
      }

      // Delete in order of dependencies (photos -> reports -> user)
      const { error: photosError } = await client
        .from('photos')
        .delete()
        .in('report_id',
          client.from('reports').select('id').eq('user_id', userId)
        )

      if (photosError) {
        console.error('Photos deletion error:', photosError)
      }

      const { error: reportsError } = await client
        .from('reports')
        .delete()
        .eq('user_id', userId)

      if (reportsError) {
        console.error('Reports deletion error:', reportsError)
      }

      const { error: userError } = await client
        .from('users')
        .delete()
        .eq('id', userId)

      if (userError) {
        console.error('User deletion error:', userError)
        throw new Error('Failed to delete user')
      }
    })
  }

  /**
   * Validate user exists and is active
   */
  static async validateUser(userId: string): Promise<boolean> {
    return executeRLSSafeQuery(async (client) => {
      const { data, error } = await client
        .from('users')
        .select('id')
        .eq('id', userId)
        .single()

      if (error || !data) {
        return false
      }

      return true
    })
  }
}

/**
 * Export the service and types
 */
export default UserService
export type {
  UserSearchParams,
  UserStats,
  UserActivitySummary,
}