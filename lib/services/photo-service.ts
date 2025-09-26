/**
 * PhotoService with Secure Upload
 *
 * Comprehensive photo management service for Rolly accessibility platform
 * with cryptographically secure storage, validation, and RLS enforcement.
 *
 * @fileoverview Photo service implementation with secure upload capabilities
 * @author Rolly Development Team
 * @version 1.0.0
 */

import { createClient } from '@supabase/supabase-js'
import {
  executeRLSSafeQuery,
  getUserContext,
  createAuthenticatedSupabaseClient
} from '@/lib/supabase/rls'
import type {
  Photo,
  PhotoUploadRequest,
  PhotoUploadResponse,
  PhotoDisplay,
  PhotoValidationError,
  PhotoQueryFilters,
  PhotoStats,
  PhotoBatchOperation,
  PhotoBatchResult,
  PhotoModeration,
  PhotoFileType,
  PHOTO_CONFIG
} from '@/lib/types/photo'
import {
  validatePhotoUpload,
  generateSecureStoragePath,
  isSupportedFileType
} from '@/lib/types/photo'

/**
 * Photo service error types
 */
class PhotoServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 400
  ) {
    super(message)
    this.name = 'PhotoServiceError'
  }
}

/**
 * Upload progress callback type
 */
type UploadProgressCallback = (progress: number) => void

/**
 * Core PhotoService class
 */
export class PhotoService {
  private readonly storageClient: ReturnType<typeof createClient>

  constructor() {
    // For client-side operations, use createAuthenticatedSupabaseClient from RLS
    // Service role operations should only be done server-side
    if (typeof window !== 'undefined') {
      throw new Error('PhotoService should not be instantiated on the client side')
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY required for server-side PhotoService')
    }

    // Initialize storage client with service role for secure operations (server-side only)
    this.storageClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    )
  }

  /**
   * Upload photo with comprehensive security validation
   */
  async uploadPhoto(
    request: PhotoUploadRequest,
    progressCallback?: UploadProgressCallback
  ): Promise<PhotoUploadResponse> {
    try {
      // Validate upload request
      const validationErrors = validatePhotoUpload(request)
      if (validationErrors.length > 0) {
        throw new PhotoServiceError(
          `Validation failed: ${validationErrors.map(e => e.message).join(', ')}`,
          'VALIDATION_ERROR',
          400
        )
      }

      return await executeRLSSafeQuery(async (client, userContext) => {
        if (!userContext?.isAuthenticated) {
          throw new PhotoServiceError(
            'Authentication required for photo upload',
            'AUTH_REQUIRED',
            401
          )
        }

        // Verify user owns the report and get place_id
        const { data: report, error: reportError } = await client
          .from('reports')
          .select('user_id, place_id')
          .eq('id', request.report_id)
          .single()

        if (reportError) {
          throw new PhotoServiceError(
            'Report not found',
            'REPORT_NOT_FOUND',
            404
          )
        }

        if (report.user_id !== userContext.userId) {
          throw new PhotoServiceError(
            'Cannot upload photo for another user\'s report',
            'UNAUTHORIZED',
            403
          )
        }

        // Generate cryptographically secure storage path
        const storagePath = generateSecureStoragePath(
          userContext.userId,
          request.file.type as PhotoFileType
        )

        // Report upload progress
        progressCallback?.(10)

        // Upload file to Supabase Storage with RLS policies
        const { data: uploadData, error: uploadError } = await this.storageClient.storage
          .from(PHOTO_CONFIG.STORAGE_BUCKET)
          .upload(storagePath, request.file, {
            cacheControl: '3600',
            upsert: false, // Prevent overwrites for security
            contentType: request.file.type
          })

        if (uploadError) {
          throw new PhotoServiceError(
            `Upload failed: ${uploadError.message}`,
            'UPLOAD_ERROR',
            500
          )
        }

        progressCallback?.(70)

        // Create photo record in database
        const { data: photoData, error: photoError } = await client
          .from('photos')
          .insert({
            report_id: request.report_id,
            place_id: report.place_id,
            storage_path: storagePath,
            alt_text_he: request.alt_text_he.trim(),
            alt_text_en: request.alt_text_en.trim(),
            file_size: request.file.size,
          })
          .select()
          .single()

        if (photoError) {
          // Clean up uploaded file if database insert fails
          await this.storageClient.storage
            .from(PHOTO_CONFIG.STORAGE_BUCKET)
            .remove([storagePath])

          throw new PhotoServiceError(
            'Failed to create photo record',
            'DATABASE_ERROR',
            500
          )
        }

        progressCallback?.(90)

        // Generate thumbnail URL for optimization
        const { data: thumbnailData } = await this.storageClient.storage
          .from(PHOTO_CONFIG.STORAGE_BUCKET)
          .createSignedUrl(storagePath, 3600, {
            transform: {
              width: 300,
              height: 300,
              resize: 'cover'
            }
          })

        progressCallback?.(100)

        return {
          data: photoData as Photo,
          message: 'תמונה הועלתה בהצלחה',
          thumbnail_url: thumbnailData?.signedUrl
        }
      })
    } catch (error) {
      if (error instanceof PhotoServiceError) {
        throw error
      }

      throw new PhotoServiceError(
        'Photo upload failed',
        'UNKNOWN_ERROR',
        500
      )
    }
  }

  /**
   * Get photos with filtering and pagination
   */
  async getPhotos(filters: PhotoQueryFilters = {}): Promise<PhotoDisplay[]> {
    return executeRLSSafeQuery(async (client, userContext) => {
      let query = client
        .from('photos')
        .select(`
          *,
          reports!inner(
            id,
            status,
            created_at,
            user_id
          )
        `)

      // Apply filters
      if (filters.report_id) {
        query = query.eq('report_id', filters.report_id)
      }

      if (filters.place_id) {
        query = query.eq('place_id', filters.place_id)
      }

      // Only show user's own photos unless they're accessing report photos
      if (filters.user_id && userContext?.userId === filters.user_id) {
        query = query.eq('reports.user_id', filters.user_id)
      }

      // Apply ordering
      const orderBy = filters.order_by || 'created_at'
      const orderDirection = filters.order_direction || 'desc'
      query = query.order(orderBy, { ascending: orderDirection === 'asc' })

      // Apply pagination
      if (filters.limit) {
        query = query.limit(filters.limit)
      }
      if (filters.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)
      }

      const { data, error } = await query

      if (error) {
        throw new PhotoServiceError(
          'Failed to fetch photos',
          'FETCH_ERROR',
          500
        )
      }

      // Transform to PhotoDisplay format and generate signed URLs
      const photosWithUrls = await Promise.all(
        (data || []).map(async (photo) => {
          const { data: signedUrl } = await this.storageClient.storage
            .from(PHOTO_CONFIG.STORAGE_BUCKET)
            .createSignedUrl(photo.storage_path, 3600)

          const { data: thumbnailUrl } = await this.storageClient.storage
            .from(PHOTO_CONFIG.STORAGE_BUCKET)
            .createSignedUrl(photo.storage_path, 3600, {
              transform: {
                width: 300,
                height: 300,
                resize: 'cover'
              }
            })

          return {
            id: photo.id,
            storage_path: signedUrl?.signedUrl || '',
            alt_text_he: photo.alt_text_he,
            alt_text_en: photo.alt_text_en,
            created_at: photo.created_at,
            file_size: photo.file_size,
            thumbnail_url: thumbnailUrl?.signedUrl,
            report_info: photo.reports ? {
              id: photo.reports.id,
              status: photo.reports.status,
              created_at: photo.reports.created_at
            } : undefined
          } as PhotoDisplay
        })
      )

      return photosWithUrls
    })
  }

  /**
   * Get photo statistics for analytics
   */
  async getPhotoStats(userId?: string): Promise<PhotoStats> {
    return executeRLSSafeQuery(async (client, userContext) => {
      // Only allow users to view their own stats
      const targetUserId = userId || userContext?.userId
      if (!targetUserId || (userContext?.userId !== targetUserId)) {
        throw new PhotoServiceError(
          'Cannot access photo statistics',
          'UNAUTHORIZED',
          403
        )
      }

      const { data, error } = await client.rpc('get_user_photo_stats', {
        target_user_id: targetUserId
      })

      if (error) {
        throw new PhotoServiceError(
          'Failed to fetch photo statistics',
          'STATS_ERROR',
          500
        )
      }

      return data as PhotoStats
    })
  }

  /**
   * Delete photo with security validation
   */
  async deletePhoto(photoId: string): Promise<void> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.isAuthenticated) {
        throw new PhotoServiceError(
          'Authentication required for photo deletion',
          'AUTH_REQUIRED',
          401
        )
      }

      // Get photo and verify ownership through report
      const { data: photo, error: photoError } = await client
        .from('photos')
        .select(`
          storage_path,
          reports!inner(user_id)
        `)
        .eq('id', photoId)
        .single()

      if (photoError || !photo) {
        throw new PhotoServiceError(
          'Photo not found',
          'PHOTO_NOT_FOUND',
          404
        )
      }

      if (photo.reports.user_id !== userContext.userId) {
        throw new PhotoServiceError(
          'Cannot delete another user\'s photo',
          'UNAUTHORIZED',
          403
        )
      }

      // Delete from storage first
      const { error: storageError } = await this.storageClient.storage
        .from(PHOTO_CONFIG.STORAGE_BUCKET)
        .remove([photo.storage_path])

      if (storageError) {
        throw new PhotoServiceError(
          'Failed to delete photo from storage',
          'STORAGE_ERROR',
          500
        )
      }

      // Delete database record
      const { error: deleteError } = await client
        .from('photos')
        .delete()
        .eq('id', photoId)

      if (deleteError) {
        throw new PhotoServiceError(
          'Failed to delete photo record',
          'DATABASE_ERROR',
          500
        )
      }
    })
  }

  /**
   * Batch operations on photos
   */
  async batchOperation(operation: PhotoBatchOperation): Promise<PhotoBatchResult> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.isAuthenticated) {
        throw new PhotoServiceError(
          'Authentication required for batch operations',
          'AUTH_REQUIRED',
          401
        )
      }

      const results: PhotoBatchResult = {
        success_count: 0,
        failure_count: 0,
        errors: []
      }

      for (const photoId of operation.photo_ids) {
        try {
          switch (operation.operation) {
            case 'delete':
              await this.deletePhoto(photoId)
              results.success_count++
              break

            case 'update_alt_text':
              if (!operation.params?.alt_text_he || !operation.params?.alt_text_en) {
                throw new Error('Alt text parameters required')
              }

              const { error: updateError } = await client
                .from('photos')
                .update({
                  alt_text_he: operation.params.alt_text_he as string,
                  alt_text_en: operation.params.alt_text_en as string
                })
                .eq('id', photoId)

              if (updateError) throw updateError
              results.success_count++
              break

            default:
              throw new Error(`Unsupported operation: ${operation.operation}`)
          }
        } catch (error) {
          results.failure_count++
          results.errors.push({
            photo_id: photoId,
            error: error instanceof Error ? error.message : 'Unknown error'
          })
        }
      }

      return results
    })
  }

  /**
   * Content moderation for uploaded photos using AI services
   */
  async moderatePhoto(photoId: string): Promise<PhotoModeration> {
    return executeRLSSafeQuery(async (client, userContext) => {
      const { data: photo, error } = await client
        .from('photos')
        .select('*')
        .eq('id', photoId)
        .single()

      if (error || !photo) {
        throw new PhotoServiceError(
          'Photo not found for moderation',
          'PHOTO_NOT_FOUND',
          404
        )
      }

      try {
        // Get signed URL for AI moderation service
        const { data: signedUrlData } = await this.storageClient.storage
          .from(PHOTO_CONFIG.STORAGE_BUCKET)
          .createSignedUrl(photo.storage_path, 300) // 5 min for AI processing

        if (!signedUrlData?.signedUrl) {
          throw new Error('Failed to generate signed URL for moderation')
        }

        // Call AI content moderation service
        const moderationResult = await this.performAIModeration(signedUrlData.signedUrl)

        const moderation: PhotoModeration = {
          photo_id: photoId,
          moderation_status: moderationResult.status,
          confidence_score: moderationResult.confidence,
          detected_issues: moderationResult.issues,
          requires_human_review: moderationResult.requiresReview,
          moderated_at: new Date().toISOString()
        }

        // Store moderation result
        const { error: moderationError } = await client
          .from('photo_moderation')
          .upsert(moderation)

        if (moderationError) {
          throw new PhotoServiceError(
            'Failed to store moderation result',
            'MODERATION_ERROR',
            500
          )
        }

        // If photo is rejected, mark it as moderated in photos table
        if (moderation.moderation_status === 'rejected') {
          await client
            .from('photos')
            .update({ is_moderated: true, is_approved: false })
            .eq('id', photoId)
        } else if (moderation.moderation_status === 'approved') {
          await client
            .from('photos')
            .update({ is_moderated: true, is_approved: true })
            .eq('id', photoId)
        }

        return moderation

      } catch (error) {
        console.error('Content moderation failed:', error)

        // Fallback to manual review for safety
        const fallbackModeration: PhotoModeration = {
          photo_id: photoId,
          moderation_status: 'pending',
          confidence_score: 0.0,
          detected_issues: ['AI moderation service unavailable'],
          requires_human_review: true,
          moderated_at: new Date().toISOString()
        }

        await client
          .from('photo_moderation')
          .upsert(fallbackModeration)

        return fallbackModeration
      }
    })
  }

  /**
   * Perform AI-based content moderation using multiple services
   */
  private async performAIModeration(imageUrl: string): Promise<{
    status: 'approved' | 'rejected' | 'pending'
    confidence: number
    issues: string[]
    requiresReview: boolean
  }> {
    try {
      // Use OpenAI GPT-4 Vision for content analysis
      const openAIResult = await this.moderateWithOpenAI(imageUrl)

      // Additional checks for accessibility-specific content
      const accessibilityChecks = this.performAccessibilityChecks(openAIResult.description)

      // Combine results and make decision
      const combinedConfidence = (openAIResult.confidence + accessibilityChecks.confidence) / 2
      const allIssues = [...openAIResult.issues, ...accessibilityChecks.issues]

      // Decision logic
      let status: 'approved' | 'rejected' | 'pending' = 'approved'
      let requiresReview = false

      if (combinedConfidence < 0.7 || allIssues.length > 0) {
        if (allIssues.some(issue => issue.includes('inappropriate') || issue.includes('harmful'))) {
          status = 'rejected'
        } else {
          status = 'pending'
          requiresReview = true
        }
      }

      return {
        status,
        confidence: combinedConfidence,
        issues: allIssues,
        requiresReview
      }

    } catch (error) {
      console.error('AI moderation error:', error)
      throw error
    }
  }

  /**
   * Use OpenAI GPT-4 Vision for image analysis
   */
  private async moderateWithOpenAI(imageUrl: string): Promise<{
    confidence: number
    issues: string[]
    description: string
  }> {
    const openAIKey = process.env.OPENAI_API_KEY
    if (!openAIKey) {
      throw new Error('OpenAI API key not configured')
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openAIKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-4-vision-preview',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Analyze this image for content moderation in the context of a wheelchair accessibility app.
                  Check for:
                  1. Inappropriate or offensive content
                  2. Whether it shows accessibility features (ramps, elevators, restrooms, parking)
                  3. Image quality and clarity
                  4. If it's actually relevant to accessibility

                  Respond with JSON: {
                    "description": "brief description of what you see",
                    "isAppropriate": boolean,
                    "isAccessibilityRelated": boolean,
                    "confidence": number (0-1),
                    "issues": ["list of any concerns"]
                  }`
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: imageUrl
                  }
                }
              ]
            }
          ],
          max_tokens: 500
        })
      })

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`)
      }

      const data = await response.json()
      const content = data.choices[0]?.message?.content

      if (!content) {
        throw new Error('No content received from OpenAI')
      }

      // Parse the JSON response
      const analysis = JSON.parse(content)

      const issues: string[] = []
      if (!analysis.isAppropriate) {
        issues.push('Inappropriate content detected')
      }
      if (!analysis.isAccessibilityRelated) {
        issues.push('Image not related to accessibility features')
      }
      if (analysis.issues && Array.isArray(analysis.issues)) {
        issues.push(...analysis.issues)
      }

      return {
        confidence: analysis.confidence || 0.5,
        issues,
        description: analysis.description || 'Unable to analyze image'
      }

    } catch (error) {
      console.error('OpenAI moderation error:', error)
      throw new Error('AI content analysis failed')
    }
  }

  /**
   * Perform accessibility-specific content checks
   */
  private performAccessibilityChecks(description: string): {
    confidence: number
    issues: string[]
  } {
    const accessibilityKeywords = [
      'ramp', 'elevator', 'wheelchair', 'accessible', 'handicap', 'disabled',
      'restroom', 'bathroom', 'parking', 'entrance', 'door', 'stairs',
      'רמפה', 'מעלית', 'כיסא גלגלים', 'נגיש', 'נכה', 'שירותים', 'חניה', 'כניסה'
    ]

    const lowerDescription = description.toLowerCase()
    const hasAccessibilityContent = accessibilityKeywords.some(keyword =>
      lowerDescription.includes(keyword.toLowerCase())
    )

    const issues: string[] = []
    let confidence = 0.8 // Base confidence

    if (!hasAccessibilityContent) {
      issues.push('Image may not be related to accessibility features')
      confidence -= 0.3
    }

    // Check for signs of spam or irrelevant content
    const spamKeywords = ['advertisement', 'sale', 'buy', 'discount', 'offer']
    const hasSpamContent = spamKeywords.some(keyword =>
      lowerDescription.includes(keyword)
    )

    if (hasSpamContent) {
      issues.push('Image appears to contain advertising or spam content')
      confidence -= 0.4
    }

    return {
      confidence: Math.max(0, confidence),
      issues
    }
  }

  /**
   * Generate signed URL for secure photo access
   */
  async getSignedUrl(
    photoId: string,
    options: {
      expiresIn?: number
      transform?: {
        width?: number
        height?: number
        resize?: 'cover' | 'contain' | 'fill'
      }
    } = {}
  ): Promise<string> {
    return executeRLSSafeQuery(async (client, userContext) => {
      // Get photo storage path with permission check
      const { data: photo, error } = await client
        .from('photos')
        .select('storage_path')
        .eq('id', photoId)
        .single()

      if (error || !photo) {
        throw new PhotoServiceError(
          'Photo not found',
          'PHOTO_NOT_FOUND',
          404
        )
      }

      const expiresIn = options.expiresIn || 3600 // 1 hour default
      const { data: signedUrlData, error: urlError } = await this.storageClient.storage
        .from(PHOTO_CONFIG.STORAGE_BUCKET)
        .createSignedUrl(photo.storage_path, expiresIn, {
          transform: options.transform
        })

      if (urlError || !signedUrlData?.signedUrl) {
        throw new PhotoServiceError(
          'Failed to generate signed URL',
          'URL_GENERATION_ERROR',
          500
        )
      }

      return signedUrlData.signedUrl
    })
  }

  /**
   * Validate file before upload (client-side helper)
   */
  static validateFile(file: File): PhotoValidationError[] {
    const errors: PhotoValidationError[] = []

    // Check file type
    if (!isSupportedFileType(file.type)) {
      errors.push({
        code: 'INVALID_FILE_TYPE',
        message: 'Only JPEG and PNG files are supported',
        field: 'file'
      })
    }

    // Check file size
    if (file.size > PHOTO_CONFIG.MAX_FILE_SIZE) {
      errors.push({
        code: 'FILE_TOO_LARGE',
        message: `File size must be less than ${PHOTO_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB`,
        field: 'file'
      })
    }

    // Basic file name validation
    if (file.name.length > 255) {
      errors.push({
        code: 'INVALID_FILE_TYPE',
        message: 'File name too long',
        field: 'file'
      })
    }

    return errors
  }

  /**
   * Get storage usage for user
   */
  async getStorageUsage(userId?: string): Promise<{
    used_bytes: number
    total_photos: number
    average_size: number
  }> {
    return executeRLSSafeQuery(async (client, userContext) => {
      const targetUserId = userId || userContext?.userId
      if (!targetUserId || (userContext?.userId !== targetUserId)) {
        throw new PhotoServiceError(
          'Cannot access storage usage',
          'UNAUTHORIZED',
          403
        )
      }

      const { data, error } = await client.rpc('get_user_storage_usage', {
        target_user_id: targetUserId
      })

      if (error) {
        throw new PhotoServiceError(
          'Failed to fetch storage usage',
          'STATS_ERROR',
          500
        )
      }

      return data || { used_bytes: 0, total_photos: 0, average_size: 0 }
    })
  }
}

// Export singleton instance
export const photoService = new PhotoService()

// Export error types (PhotoService already exported as class)
export { PhotoServiceError }

// Re-export types for convenience
export type {
  PhotoUploadRequest,
  PhotoUploadResponse,
  PhotoDisplay,
  PhotoValidationError,
  PhotoQueryFilters,
  PhotoStats,
  PhotoBatchOperation,
  PhotoBatchResult,
  PhotoModeration
}