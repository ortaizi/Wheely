/**
 * Report Model - User-submitted accessibility information for places
 *
 * Based on data-model.md specification for Rolly MVP
 * Implements validation rules and TypeScript types for report entities
 */

import { z } from 'zod';

// Accessibility status enum matching database constraint
export const AccessibilityStatus = {
  ACCESSIBLE: 'accessible',
  PARTIAL: 'partial',
  NOT_ACCESSIBLE: 'not_accessible'
} as const;

export type AccessibilityStatusType = typeof AccessibilityStatus[keyof typeof AccessibilityStatus];

// Zod schema for report validation
export const reportSchema = z.object({
  id: z.string().uuid().optional(), // Optional for new reports
  place_id: z.string().uuid({
    message: 'Place ID must be a valid UUID'
  }),
  user_id: z.string().uuid({
    message: 'User ID must be a valid UUID'
  }),
  status: z.enum(['accessible', 'partial', 'not_accessible'], {
    message: 'Status must be accessible, partial, or not_accessible'
  }),
  note: z.string()
    .max(500, 'Note cannot exceed 500 characters')
    .optional()
    .nullable()
    .transform(val => val || null), // Convert empty string to null
  photo_url: z.string().url().optional().nullable(),
  created_at: z.string().datetime().optional(), // ISO string from database
  is_verified: z.boolean().default(false)
});

// Type derived from schema
export type Report = z.infer<typeof reportSchema>;

// Schema for creating new reports (excludes auto-generated fields)
export const createReportSchema = reportSchema.omit({
  id: true,
  created_at: true,
  is_verified: true
});

export type CreateReportData = z.infer<typeof createReportSchema>;

// Schema for report updates (very limited - reports are mostly append-only)
export const updateReportSchema = z.object({
  note: z.string().max(500).optional(),
  is_verified: z.boolean().optional() // Only admins can modify this
});

export type UpdateReportData = z.infer<typeof updateReportSchema>;

// Validation functions
export const validateReport = (data: unknown): Report => {
  return reportSchema.parse(data);
};

export const validateCreateReport = (data: unknown): CreateReportData => {
  return createReportSchema.parse(data);
};

export const validateUpdateReport = (data: unknown): UpdateReportData => {
  return updateReportSchema.parse(data);
};

// Input sanitization for note field
export const sanitizeReportNote = (note: string): string => {
  if (typeof note !== 'string') {
    return '';
  }

  // Remove HTML tags and limit length
  return note
    .replace(/<[^>]*>/g, '') // Strip HTML tags
    .replace(/[<>&"']/g, '') // Remove potential XSS characters
    .trim()
    .slice(0, 500); // Enforce max length
};

// Type guard functions
export const isValidAccessibilityStatus = (status: string): status is AccessibilityStatusType => {
  return Object.values(AccessibilityStatus).includes(status as AccessibilityStatusType);
};

export const isReport = (obj: unknown): obj is Report => {
  try {
    reportSchema.parse(obj);
    return true;
  } catch {
    return false;
  }
};

// Database interface types
export interface ReportRow {
  id: string;
  place_id: string;
  user_id: string;
  status: AccessibilityStatusType;
  note: string | null;
  photo_url: string | null;
  created_at: string;
  is_verified: boolean;
}

// API response types
export interface ReportWithUser extends Report {
  user: {
    email: string;
    trust_score: number;
    verified: boolean;
  };
}

export interface ReportWithPlace extends Report {
  place: {
    name: string;
    address: string;
  };
}

// Aggregation types for place confidence scoring
export interface ReportAggregation {
  place_id: string;
  total_reports: number;
  accessible_count: number;
  partial_count: number;
  not_accessible_count: number;
  weighted_score: number;
  confidence_score: number;
  last_updated: string;
}

// Rate limiting validation
export interface ReportSubmissionCheck {
  user_id: string;
  place_id: string;
  last_report_date: string | null;
  can_submit: boolean;
  hours_until_next: number;
}

// Error types
export class ReportValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ReportValidationError';
  }
}

export class ReportRateLimitError extends Error {
  constructor(message: string, public hoursUntilNext: number) {
    super(message);
    this.name = 'ReportRateLimitError';
  }
}

// Constants
export const REPORT_CONSTRAINTS = {
  MAX_NOTE_LENGTH: 500,
  MAX_PHOTO_SIZE: 5 * 1024 * 1024, // 5MB in bytes
  RATE_LIMIT_HOURS: 24, // One report per place per 24 hours
  ALLOWED_PHOTO_TYPES: ['image/jpeg', 'image/png'],
  PHOTO_UPLOAD_PATH_PATTERN: /^[a-f0-9-]{36}\/\d+_[a-f0-9-]{36}\.(jpg|jpeg|png)$/i
} as const;

// Helper functions for business logic
export const calculateReportWeight = (
  status: AccessibilityStatusType,
  userTrustScore: number,
  reportAge: Date
): number => {
  // Status weight: accessible = 1.0, partial = 0.5, not_accessible = 0.0
  const statusWeight = status === 'accessible' ? 1.0 :
                      status === 'partial' ? 0.5 : 0.0;

  // Time decay: reports lose weight over 30 days
  const daysSinceReport = (Date.now() - reportAge.getTime()) / (1000 * 60 * 60 * 24);
  const timeDecay = Math.exp(-daysSinceReport / 30);

  return statusWeight * userTrustScore * timeDecay;
};

export const formatReportForAPI = (report: ReportRow): Report => {
  return {
    id: report.id,
    place_id: report.place_id,
    user_id: report.user_id,
    status: report.status,
    note: report.note,
    photo_url: report.photo_url,
    created_at: report.created_at,
    is_verified: report.is_verified
  };
};

// Hebrew translations for accessibility status (for RTL interface)
export const AccessibilityStatusHebrew = {
  [AccessibilityStatus.ACCESSIBLE]: 'נגיש',
  [AccessibilityStatus.PARTIAL]: 'נגיש חלקית',
  [AccessibilityStatus.NOT_ACCESSIBLE]: 'לא נגיש'
} as const;

export const getAccessibilityStatusInHebrew = (status: AccessibilityStatusType): string => {
  return AccessibilityStatusHebrew[status] || status;
};