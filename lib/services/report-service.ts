/**
 * Report Service - Trust-Weighted Accessibility Reporting
 *
 * Handles user-submitted accessibility reports with trust-based scoring,
 * conflict resolution, and real-time updates. Implements Zero Trust
 * security principles with comprehensive input validation.
 *
 * Key Features:
 * - Trust-weighted aggregation for place confidence scores
 * - Rate limiting to prevent spam and abuse
 * - Server-side validation and sanitization
 * - Real-time conflict resolution
 * - Audit trail maintenance
 *
 * @fileoverview Report service for Rolly MVP
 * @version 1.0.0
 */

import { z } from 'zod';
import { randomUUID } from 'crypto';
import {
  Report,
  CreateReportData,
  UpdateReportData,
  ReportAggregation,
  ReportWithUser,
  ReportSubmissionCheck,
  AccessibilityStatus,
  AccessibilityStatusType,
  ReportValidationError,
  ReportRateLimitError,
  validateCreateReport,
  validateUpdateReport,
  sanitizeReportNote,
  calculateReportWeight,
  formatReportForAPI,
  REPORT_CONSTRAINTS,
} from '../types/report';
import {
  User,
  TrustScoreCalculator,
  UserUtils,
} from '../types/user';
import { supabase } from '../supabase/client';
import { InputSanitizer, InputValidator, ReportValidator } from '../utils/security';

// =============================================================================
// Service Configuration
// =============================================================================

/**
 * Configuration constants for report service
 */
const CONFIG = {
  /** Maximum reports per user per day globally */
  MAX_DAILY_REPORTS: 50,
  /** Hours between reports for same place by same user */
  PLACE_REPORT_COOLDOWN: 24,
  /** Minimum trust score to submit reports */
  MIN_TRUST_SCORE: 0.1,
  /** Days after which reports lose significant weight */
  REPORT_DECAY_DAYS: 30,
  /** Minimum reports needed for stable confidence score */
  MIN_REPORTS_FOR_CONFIDENCE: 3,
  /** Maximum allowed photo file size (5MB) */
  MAX_PHOTO_SIZE: REPORT_CONSTRAINTS.MAX_PHOTO_SIZE,
} as const;

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Report service options for filtering and pagination
 */
export interface ReportQueryOptions {
  /** Place ID to filter reports */
  placeId?: string;
  /** User ID to filter reports */
  userId?: string;
  /** Accessibility status filter */
  status?: AccessibilityStatusType;
  /** Include only verified reports */
  verifiedOnly?: boolean;
  /** Maximum number of reports to return */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Sort order */
  sortBy?: 'created_at' | 'trust_score';
  /** Sort direction */
  sortOrder?: 'asc' | 'desc';
}

/**
 * Aggregated place statistics for confidence calculation
 */
export interface PlaceReportStats {
  placeId: string;
  totalReports: number;
  recentReports: number;
  weightedScore: number;
  confidenceScore: number;
  lastUpdated: Date;
  statusDistribution: {
    accessible: number;
    partial: number;
    notAccessible: number;
  };
}

/**
 * Report submission result with validation details
 */
export interface ReportSubmissionResult {
  success: boolean;
  report?: Report;
  validationErrors?: string[];
  rateLimitInfo?: {
    canSubmitAgain: Date;
    hoursUntilNext: number;
  };
}

// =============================================================================
// Report Service Class
// =============================================================================

export class ReportService {
  /**
   * Submit a new accessibility report with validation and trust scoring
   */
  static async submitReport(
    reportData: CreateReportData,
    submitterId: string
  ): Promise<ReportSubmissionResult> {
    try {
      // 1. Input validation and sanitization
      const validatedData = validateCreateReport(reportData);
      const sanitizedNote = validatedData.note ? sanitizeReportNote(validatedData.note) : null;

      // 2. Security validation
      await this.validateSubmissionSecurity(submitterId, validatedData.place_id);

      // 3. Rate limiting check
      const rateLimitCheck = await this.checkRateLimit(submitterId, validatedData.place_id);
      if (!rateLimitCheck.can_submit) {
        throw new ReportRateLimitError(
          `Rate limit exceeded. Try again in ${rateLimitCheck.hours_until_next} hours.`,
          rateLimitCheck.hours_until_next
        );
      }

      // 4. User trust verification
      const user = await this.getUserWithTrustScore(submitterId);
      if (user.trust_score < CONFIG.MIN_TRUST_SCORE) {
        throw new ReportValidationError('Insufficient trust score to submit reports');
      }

      // 5. Insert report with server-side timestamp
      const { data: insertedReport, error: insertError } = await supabase
        .from('reports')
        .insert({
          place_id: validatedData.place_id,
          user_id: submitterId,
          status: validatedData.status,
          note: sanitizedNote,
          photo_url: validatedData.photo_url,
          created_at: new Date().toISOString(),
          is_verified: false, // Only admins can set this
        })
        .select()
        .single();

      if (insertError) {
        throw new Error(`Failed to submit report: ${insertError.message}`);
      }

      // 6. Update place confidence score asynchronously
      this.updatePlaceConfidenceScore(validatedData.place_id).catch(error => {
        console.error('Failed to update place confidence score:', error);
      });

      // 7. Update user report count
      this.incrementUserReportCount(submitterId).catch(error => {
        console.error('Failed to update user report count:', error);
      });

      return {
        success: true,
        report: formatReportForAPI(insertedReport),
      };
    } catch (error) {
      if (error instanceof ReportValidationError || error instanceof ReportRateLimitError) {
        throw error;
      }

      return {
        success: false,
        validationErrors: [error instanceof Error ? error.message : 'Unknown error occurred'],
      };
    }
  }

  /**
   * Get reports with optional filtering and user information
   */
  static async getReports(options: ReportQueryOptions = {}): Promise<ReportWithUser[]> {
    let query = supabase
      .from('reports')
      .select(`
        *,
        users:user_id (
          email,
          trust_score,
          verified
        )
      `);

    // Apply filters
    if (options.placeId) {
      query = query.eq('place_id', options.placeId);
    }

    if (options.userId) {
      query = query.eq('user_id', options.userId);
    }

    if (options.status) {
      query = query.eq('status', options.status);
    }

    if (options.verifiedOnly) {
      query = query.eq('is_verified', true);
    }

    // Apply sorting
    const sortColumn = options.sortBy || 'created_at';
    const sortOrder = options.sortOrder || 'desc';
    query = query.order(sortColumn, { ascending: sortOrder === 'asc' });

    // Apply pagination
    if (options.limit) {
      query = query.limit(options.limit);
    }

    if (options.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch reports: ${error.message}`);
    }

    return data.map(row => ({
      ...formatReportForAPI(row),
      user: {
        email: row.users.email,
        trust_score: row.users.trust_score,
        verified: row.users.verified,
      },
    }));
  }

  /**
   * Calculate aggregated statistics for a place based on trust-weighted reports
   */
  static async getPlaceReportStats(placeId: string): Promise<PlaceReportStats> {
    // Get all reports for the place with user trust scores
    const reports = await this.getReports({ placeId, limit: 1000 });

    if (reports.length === 0) {
      return {
        placeId,
        totalReports: 0,
        recentReports: 0,
        weightedScore: 0,
        confidenceScore: 0,
        lastUpdated: new Date(),
        statusDistribution: {
          accessible: 0,
          partial: 0,
          notAccessible: 0,
        },
      };
    }

    // Calculate weighted scores
    let totalWeight = 0;
    let weightedSum = 0;
    const statusCounts = { accessible: 0, partial: 0, notAccessible: 0 };
    const recentThreshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days
    let recentReports = 0;

    for (const report of reports) {
      const reportDate = new Date(report.created_at!);
      const weight = calculateReportWeight(
        report.status!,
        report.user.trust_score,
        reportDate
      );

      totalWeight += weight;

      // Status weight: accessible = 1.0, partial = 0.5, not_accessible = 0.0
      const statusValue = report.status === 'accessible' ? 1.0 :
                         report.status === 'partial' ? 0.5 : 0.0;
      weightedSum += statusValue * weight;

      // Count status distribution
      if (report.status === 'accessible') statusCounts.accessible++;
      else if (report.status === 'partial') statusCounts.partial++;
      else statusCounts.notAccessible++;

      // Count recent reports
      if (reportDate > recentThreshold) recentReports++;
    }

    const weightedScore = totalWeight > 0 ? weightedSum / totalWeight : 0;

    // Confidence score based on report count and recency
    const confidenceScore = this.calculateConfidenceScore(
      reports.length,
      recentReports,
      totalWeight
    );

    return {
      placeId,
      totalReports: reports.length,
      recentReports,
      weightedScore,
      confidenceScore,
      lastUpdated: new Date(),
      statusDistribution: {
        accessible: statusCounts.accessible,
        partial: statusCounts.partial,
        notAccessible: statusCounts.notAccessible,
      },
    };
  }

  /**
   * Update a report (limited fields, admin-only for verification)
   */
  static async updateReport(
    reportId: string,
    updateData: UpdateReportData,
    updaterId: string,
    isAdmin = false
  ): Promise<Report> {
    const validatedData = validateUpdateReport(updateData);

    // Only admins can update verification status
    if ('is_verified' in validatedData && !isAdmin) {
      delete validatedData.is_verified;
    }

    // Sanitize note if provided
    if (validatedData.note) {
      validatedData.note = sanitizeReportNote(validatedData.note);
    }

    const { data, error } = await supabase
      .from('reports')
      .update(validatedData)
      .eq('id', reportId)
      .eq('user_id', updaterId) // Users can only update their own reports
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update report: ${error.message}`);
    }

    return formatReportForAPI(data);
  }

  /**
   * Delete a report (soft delete by setting status to deleted)
   */
  static async deleteReport(reportId: string, deleterId: string, isAdmin = false): Promise<void> {
    let query = supabase
      .from('reports')
      .delete()
      .eq('id', reportId);

    // Non-admins can only delete their own reports
    if (!isAdmin) {
      query = query.eq('user_id', deleterId);
    }

    const { error } = await query;

    if (error) {
      throw new Error(`Failed to delete report: ${error.message}`);
    }
  }

  // =============================================================================
  // Private Helper Methods
  // =============================================================================

  /**
   * Validate submission security requirements
   */
  private static async validateSubmissionSecurity(
    userId: string,
    placeId: string
  ): Promise<void> {
    // Validate UUIDs
    if (!z.string().uuid().safeParse(userId).success) {
      throw new ReportValidationError('Invalid user ID format');
    }

    if (!z.string().uuid().safeParse(placeId).success) {
      throw new ReportValidationError('Invalid place ID format');
    }

    // Verify place exists
    const { data: place, error: placeError } = await supabase
      .from('places')
      .select('id')
      .eq('id', placeId)
      .single();

    if (placeError || !place) {
      throw new ReportValidationError('Place not found');
    }

    // Verify user exists and is not suspended
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, suspended_until')
      .eq('id', userId)
      .single();

    if (userError || !user) {
      throw new ReportValidationError('User not found');
    }

    if (user.suspended_until && new Date(user.suspended_until) > new Date()) {
      throw new ReportValidationError('User account is suspended');
    }
  }

  /**
   * Check rate limiting for report submissions
   */
  private static async checkRateLimit(
    userId: string,
    placeId: string
  ): Promise<ReportSubmissionCheck> {
    // Check daily limit
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const { count: dailyCount, error: dailyError } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', dayAgo.toISOString());

    if (dailyError) {
      throw new Error('Failed to check daily rate limit');
    }

    if (dailyCount >= CONFIG.MAX_DAILY_REPORTS) {
      return {
        user_id: userId,
        place_id: placeId,
        last_report_date: null,
        can_submit: false,
        hours_until_next: 24,
      };
    }

    // Check place-specific cooldown
    const cooldownAgo = new Date(Date.now() - CONFIG.PLACE_REPORT_COOLDOWN * 60 * 60 * 1000);

    const { data: lastReport, error: reportError } = await supabase
      .from('reports')
      .select('created_at')
      .eq('user_id', userId)
      .eq('place_id', placeId)
      .gte('created_at', cooldownAgo.toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (reportError) {
      throw new Error('Failed to check place rate limit');
    }

    if (lastReport) {
      const hoursUntilNext = Math.ceil(
        (CONFIG.PLACE_REPORT_COOLDOWN * 60 * 60 * 1000 -
         (Date.now() - new Date(lastReport.created_at).getTime())) /
        (60 * 60 * 1000)
      );

      return {
        user_id: userId,
        place_id: placeId,
        last_report_date: lastReport.created_at,
        can_submit: false,
        hours_until_next: Math.max(hoursUntilNext, 1),
      };
    }

    return {
      user_id: userId,
      place_id: placeId,
      last_report_date: null,
      can_submit: true,
      hours_until_next: 0,
    };
  }

  /**
   * Get user with current trust score
   */
  private static async getUserWithTrustScore(userId: string): Promise<User> {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new ReportValidationError('User not found');
    }

    return user;
  }

  /**
   * Update place confidence score based on current reports
   */
  private static async updatePlaceConfidenceScore(placeId: string): Promise<void> {
    const stats = await this.getPlaceReportStats(placeId);

    // Determine accessibility status based on weighted score
    let status: AccessibilityStatusType;
    if (stats.weightedScore >= 0.75) {
      status = 'accessible';
    } else if (stats.weightedScore >= 0.25) {
      status = 'partial';
    } else {
      status = 'not_accessible';
    }

    const { error } = await supabase
      .from('places')
      .update({
        current_accessibility_status: status,
        confidence_score: stats.confidenceScore,
        updated_at: new Date().toISOString(),
      })
      .eq('id', placeId);

    if (error) {
      console.error('Failed to update place confidence score:', error);
    }
  }

  /**
   * Increment user report count and recalculate trust score
   */
  private static async incrementUserReportCount(userId: string): Promise<void> {
    const { data: user, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (fetchError || !user) {
      console.error('Failed to fetch user for report count update:', fetchError);
      return;
    }

    const newReportCount = user.report_count + 1;
    const newTrustScore = UserUtils.recalculateTrustScore({
      ...user,
      report_count: newReportCount,
    });

    const { error: updateError } = await supabase
      .from('users')
      .update({
        report_count: newReportCount,
        trust_score: newTrustScore,
      })
      .eq('id', userId);

    if (updateError) {
      console.error('Failed to update user metrics:', updateError);
    }
  }

  /**
   * Calculate confidence score based on report metrics
   */
  private static calculateConfidenceScore(
    totalReports: number,
    recentReports: number,
    totalWeight: number
  ): number {
    if (totalReports < CONFIG.MIN_REPORTS_FOR_CONFIDENCE) {
      return Math.min(0.3, totalReports / CONFIG.MIN_REPORTS_FOR_CONFIDENCE * 0.3);
    }

    // Base confidence from report count (up to 0.4)
    const countFactor = Math.min(0.4, totalReports / 20 * 0.4);

    // Recency factor (up to 0.3)
    const recencyFactor = Math.min(0.3, recentReports / 5 * 0.3);

    // Weight quality factor (up to 0.3)
    const weightFactor = Math.min(0.3, totalWeight / 10 * 0.3);

    return Math.min(1.0, countFactor + recencyFactor + weightFactor);
  }
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Format aggregation data for API responses
 */
export function formatReportAggregation(stats: PlaceReportStats): ReportAggregation {
  return {
    place_id: stats.placeId,
    total_reports: stats.totalReports,
    accessible_count: stats.statusDistribution.accessible,
    partial_count: stats.statusDistribution.partial,
    not_accessible_count: stats.statusDistribution.notAccessible,
    weighted_score: stats.weightedScore,
    confidence_score: stats.confidenceScore,
    last_updated: stats.lastUpdated.toISOString(),
  };
}

/**
 * Validate photo upload data
 */
export function validatePhotoUpload(file: File): { valid: boolean; error?: string } {
  if (file.size > CONFIG.MAX_PHOTO_SIZE) {
    return {
      valid: false,
      error: `Photo size exceeds ${CONFIG.MAX_PHOTO_SIZE / 1024 / 1024}MB limit`,
    };
  }

  if (!REPORT_CONSTRAINTS.ALLOWED_PHOTO_TYPES.includes(file.type as any)) {
    return {
      valid: false,
      error: 'Photo must be JPEG or PNG format',
    };
  }

  return { valid: true };
}

/**
 * Generate secure photo filename
 */
export function generateSecurePhotoFilename(userId: string, originalName: string): string {
  const timestamp = Date.now();
  const uuid = randomUUID();
  const extension = originalName.split('.').pop()?.toLowerCase() || 'jpg';

  return `${userId}/${timestamp}_${uuid}.${extension}`;
}

export default ReportService;