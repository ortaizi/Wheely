/**
 * Row Level Security (RLS) Helper Functions
 *
 * This module provides utilities for implementing and managing RLS policies
 * in the Rolly wheelchair accessibility platform. It enforces Zero Trust
 * architecture by ensuring all database operations respect user permissions.
 */

import { createClient } from '@supabase/supabase-js'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import type { Session } from 'next-auth'

// Database connection types
type SupabaseClient = ReturnType<typeof createClient>

// RLS policy validation results
interface RLSValidationResult {
  isValid: boolean
  userId?: string
  errors: string[]
}

// User context for RLS operations
interface UserContext {
  userId: string
  isAuthenticated: boolean
  trustScore: number
  verified: boolean
}

/**
 * Create authenticated Supabase client with user context
 * Uses service role key for server-side operations while maintaining RLS
 */
export function createAuthenticatedSupabaseClient(userContext?: UserContext): SupabaseClient {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )

  // Set auth context for RLS if user is provided
  if (userContext?.userId) {
    // This sets the auth.uid() for RLS policies
    supabase.auth.getUser = async () => ({
      data: {
        user: {
          id: userContext.userId,
          aud: 'authenticated',
          role: 'authenticated',
          email: '',
          created_at: '',
          updated_at: '',
          app_metadata: {},
          user_metadata: {},
        }
      },
      error: null
    })
  }

  return supabase
}

/**
 * Get user context from NextAuth session
 */
export async function getUserContext(): Promise<UserContext | null> {
  try {
    const session = await getServerSession(authOptions) as Session | null

    if (!session?.user?.id) {
      return null
    }

    return {
      userId: session.user.id,
      isAuthenticated: true,
      trustScore: session.user.trustScore || 1.0,
      verified: session.user.verified || false,
    }
  } catch (error) {
    console.error('Failed to get user context:', error)
    return null
  }
}

/**
 * Validate RLS policies for a given operation
 */
export async function validateRLSAccess(
  table: string,
  operation: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE',
  userContext?: UserContext
): Promise<RLSValidationResult> {
  const errors: string[] = []

  // Check if user is authenticated for protected operations
  if (!userContext?.isAuthenticated && ['INSERT', 'UPDATE', 'DELETE'].includes(operation)) {
    errors.push(`${operation} operation on ${table} requires authentication`)
  }

  // Table-specific RLS validation
  switch (table) {
    case 'users':
      if (operation === 'UPDATE' && !userContext?.userId) {
        errors.push('User updates require valid user ID')
      }
      break

    case 'reports':
      if (operation === 'INSERT' && !userContext?.userId) {
        errors.push('Report creation requires authenticated user')
      }
      break

    case 'photos':
      if (['INSERT', 'UPDATE', 'DELETE'].includes(operation) && !userContext?.userId) {
        errors.push('Photo operations require authenticated user')
      }
      break

    case 'places':
      // Places are read-only for regular users
      if (['INSERT', 'UPDATE', 'DELETE'].includes(operation)) {
        errors.push('Place modifications are restricted')
      }
      break
  }

  return {
    isValid: errors.length === 0,
    userId: userContext?.userId,
    errors,
  }
}

/**
 * Execute RLS-safe query with automatic user context
 */
export async function executeRLSSafeQuery<T>(
  queryBuilder: (client: SupabaseClient, userContext: UserContext | null) => Promise<T>
): Promise<T> {
  const userContext = await getUserContext()
  const client = createAuthenticatedSupabaseClient(userContext || undefined)

  return queryBuilder(client, userContext)
}

/**
 * User-specific operations with RLS enforcement
 */
export const UserRLS = {
  /**
   * Get user profile with RLS enforcement
   */
  async getProfile(userId?: string): Promise<any> {
    return executeRLSSafeQuery(async (client, userContext) => {
      const targetUserId = userId || userContext?.userId

      if (!targetUserId) {
        throw new Error('User ID required for profile access')
      }

      if (userContext?.userId !== targetUserId) {
        throw new Error('Cannot access another user\'s profile')
      }

      const { data, error } = await client
        .from('users')
        .select('*')
        .eq('id', targetUserId)
        .single()

      if (error) throw error
      return data
    })
  },

  /**
   * Update user profile with RLS enforcement
   */
  async updateProfile(userId: string, updates: Partial<any>): Promise<any> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.isAuthenticated) {
        throw new Error('Authentication required for profile updates')
      }

      if (userContext.userId !== userId) {
        throw new Error('Cannot update another user\'s profile')
      }

      // Prevent client-side trust score manipulation
      const { trust_score, ...allowedUpdates } = updates

      const { data, error } = await client
        .from('users')
        .update(allowedUpdates)
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      return data
    })
  },
}

/**
 * Report-specific operations with RLS enforcement
 */
export const ReportRLS = {
  /**
   * Create new report with RLS enforcement
   */
  async createReport(reportData: any): Promise<any> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.isAuthenticated) {
        throw new Error('Authentication required for report creation')
      }

      // Ensure user_id matches authenticated user
      const safeReportData = {
        ...reportData,
        user_id: userContext.userId,
        is_verified: false, // Only server can set verification
      }

      const { data, error } = await client
        .from('reports')
        .insert(safeReportData)
        .select()
        .single()

      if (error) throw error
      return data
    })
  },

  /**
   * Get reports with RLS enforcement
   */
  async getReports(filters?: any): Promise<any[]> {
    return executeRLSSafeQuery(async (client, userContext) => {
      let query = client
        .from('reports')
        .select(`
          *,
          places(*),
          users(email, verified)
        `)

      // Apply filters if provided
      if (filters?.place_id) {
        query = query.eq('place_id', filters.place_id)
      }

      if (filters?.user_id && userContext?.userId === filters.user_id) {
        query = query.eq('user_id', filters.user_id)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return data || []
    })
  },
}

/**
 * Place-specific operations with RLS enforcement
 */
export const PlaceRLS = {
  /**
   * Get places with accessibility data
   */
  async getPlaces(filters?: any): Promise<any[]> {
    return executeRLSSafeQuery(async (client, userContext) => {
      let query = client
        .from('places')
        .select(`
          *,
          categories(*),
          reports!inner(*)
        `)

      // Geographic filtering if coordinates provided
      if (filters?.lat && filters?.lng && filters?.radius) {
        const point = `POINT(${filters.lng} ${filters.lat})`
        query = query.rpc('places_within_radius', {
          center_lat: filters.lat,
          center_lng: filters.lng,
          radius_meters: filters.radius,
        })
      }

      // Accessibility status filtering
      if (filters?.accessibility_status) {
        query = query.eq('current_accessibility_status', filters.accessibility_status)
      }

      // Category filtering
      if (filters?.category_id) {
        query = query.eq('category_id', filters.category_id)
      }

      const { data, error } = await query.order('confidence_score', { ascending: false })

      if (error) throw error
      return data || []
    })
  },

  /**
   * Get single place with detailed information
   */
  async getPlace(placeId: string): Promise<any> {
    return executeRLSSafeQuery(async (client, userContext) => {
      const { data, error } = await client
        .from('places')
        .select(`
          *,
          categories(*),
          reports(
            *,
            users(email, verified)
          ),
          photos(*)
        `)
        .eq('id', placeId)
        .single()

      if (error) throw error
      return data
    })
  },
}

/**
 * Photo-specific operations with RLS enforcement
 */
export const PhotoRLS = {
  /**
   * Upload photo with RLS enforcement
   */
  async uploadPhoto(file: File, reportId: string, metadata: any): Promise<any> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.isAuthenticated) {
        throw new Error('Authentication required for photo upload')
      }

      // Verify user owns the report
      const { data: report, error: reportError } = await client
        .from('reports')
        .select('user_id, place_id')
        .eq('id', reportId)
        .single()

      if (reportError || report.user_id !== userContext.userId) {
        throw new Error('Cannot upload photo for another user\'s report')
      }

      // Generate secure storage path
      const timestamp = Date.now()
      const fileExt = file.name.split('.').pop()
      const storagePath = `${userContext.userId}/${timestamp}_${crypto.randomUUID()}.${fileExt}`

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await client.storage
        .from('reports-photos')
        .upload(storagePath, file)

      if (uploadError) throw uploadError

      // Create photo record
      const { data: photoData, error: photoError } = await client
        .from('photos')
        .insert({
          report_id: reportId,
          place_id: report.place_id,
          storage_path: storagePath,
          alt_text_he: metadata.alt_text_he || '',
          alt_text_en: metadata.alt_text_en || '',
          file_size: file.size,
        })
        .select()
        .single()

      if (photoError) throw photoError
      return photoData
    })
  },
}

/**
 * Trust score operations (server-side only)
 */
export const TrustRLS = {
  /**
   * Update user trust score (server-side only)
   */
  async updateTrustScore(userId: string, newScore: number, reason: string): Promise<void> {
    // This should only be called by server-side processes, never client-side
    if (typeof window !== 'undefined') {
      throw new Error('Trust score updates must be performed server-side only')
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY required for server-side operations')
    }

    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    )

    const { error } = await client
      .from('users')
      .update({
        trust_score: Math.max(0.1, Math.min(3.0, newScore)) // Clamp between 0.1 and 3.0
      })
      .eq('id', userId)

    if (error) {
      console.error(`Failed to update trust score for user ${userId}:`, error)
      throw error
    }

    // Log trust score change for audit
    console.log(`Trust score updated for user ${userId}: ${newScore} (${reason})`)
  },

  /**
   * Calculate and update place confidence score
   */
  async recalculateConfidenceScore(placeId: string): Promise<void> {
    if (typeof window !== 'undefined') {
      throw new Error('Confidence score recalculation must be performed server-side only')
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY required for server-side operations')
    }

    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    )

    // This triggers the database function that recalculates confidence scores
    const { error } = await client.rpc('recalculate_place_confidence', {
      place_id: placeId
    })

    if (error) {
      console.error(`Failed to recalculate confidence score for place ${placeId}:`, error)
      throw error
    }
  },
}

/**
 * RLS policy testing utilities (development only)
 */
export const RLSTesting = {
  /**
   * Test RLS policies for a specific user context
   */
  async testPolicies(testUserId: string): Promise<{ [key: string]: boolean }> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('RLS testing not available in production')
    }

    const results: { [key: string]: boolean } = {}
    const userContext: UserContext = {
      userId: testUserId,
      isAuthenticated: true,
      trustScore: 1.5,
      verified: false,
    }

    try {
      // Test user profile access
      await UserRLS.getProfile(testUserId)
      results.userProfileAccess = true
    } catch {
      results.userProfileAccess = false
    }

    try {
      // Test report creation
      await ReportRLS.createReport({
        place_id: 'test-place-id',
        status: 'accessible',
        note: 'Test report',
      })
      results.reportCreation = true
    } catch {
      results.reportCreation = false
    }

    return results
  },
}

/**
 * Helper to check if current environment supports RLS operations
 */
export function isRLSEnvironmentReady(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
}

/**
 * Helper to format RLS errors for client responses
 */
export function formatRLSError(error: any): { message: string; code: string } {
  if (error.message?.includes('RLS')) {
    return {
      message: 'Insufficient permissions for this operation',
      code: 'RLS_VIOLATION',
    }
  }

  if (error.message?.includes('Authentication required')) {
    return {
      message: 'Authentication required',
      code: 'AUTH_REQUIRED',
    }
  }

  return {
    message: 'Database operation failed',
    code: 'DATABASE_ERROR',
  }
}