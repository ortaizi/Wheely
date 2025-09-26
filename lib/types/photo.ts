/**
 * Photo Model with Storage Security
 *
 * Visual evidence supporting accessibility reports with cryptographically secure
 * storage paths and comprehensive security validation.
 *
 * @fileoverview Photo types and interfaces for Rolly MVP
 * @author Rolly Development Team
 * @version 1.0.0
 */

/**
 * Core photo entity from database
 */
export interface Photo {
  /** Unique photo identifier */
  id: string;
  /** Reference to associated report */
  report_id: string;
  /** Reference to place (denormalized for queries) */
  place_id: string;
  /** Cryptographically secure filename in Supabase Storage */
  storage_path: string;
  /** Hebrew alt text for accessibility compliance */
  alt_text_he: string;
  /** English alt text for accessibility compliance */
  alt_text_en: string;
  /** Upload timestamp */
  created_at: string;
  /** File size in bytes */
  file_size: number;
}

/**
 * Photo upload request payload
 */
export interface PhotoUploadRequest {
  /** Target report identifier */
  report_id: string;
  /** Photo file (JPEG/PNG only) */
  file: File;
  /** Hebrew alt text for accessibility */
  alt_text_he: string;
  /** English alt text for accessibility */
  alt_text_en: string;
}

/**
 * Photo upload response from API
 */
export interface PhotoUploadResponse {
  /** Created photo entity */
  data: Photo;
  /** Success message */
  message: string;
  /** Generated thumbnail URL for optimization */
  thumbnail_url?: string;
}

/**
 * Photo display data for UI components
 */
export interface PhotoDisplay {
  /** Unique photo identifier */
  id: string;
  /** Secure storage path for image src */
  storage_path: string;
  /** Hebrew alt text for screen readers */
  alt_text_he: string;
  /** English alt text for screen readers */
  alt_text_en: string;
  /** Upload timestamp for sorting */
  created_at: string;
  /** File size for display */
  file_size: number;
  /** Generated thumbnail URL for performance */
  thumbnail_url?: string;
  /** Associated report information */
  report_info?: {
    id: string;
    status: 'accessible' | 'partial' | 'not_accessible';
    created_at: string;
  };
}

/**
 * Supported photo file types
 */
export type PhotoFileType = 'image/jpeg' | 'image/png';

/**
 * Photo validation errors
 */
export interface PhotoValidationError {
  /** Error code for programmatic handling */
  code: 'INVALID_FILE_TYPE' | 'FILE_TOO_LARGE' | 'MISSING_ALT_TEXT' | 'INVALID_REPORT';
  /** Human-readable error message */
  message: string;
  /** Field that failed validation */
  field?: keyof PhotoUploadRequest;
}

/**
 * Photo storage configuration constants
 */
export const PHOTO_CONFIG = {
  /** Maximum file size in bytes (5MB) */
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  /** Supported MIME types */
  ALLOWED_TYPES: ['image/jpeg', 'image/png'] as const,
  /** Maximum alt text length */
  MAX_ALT_TEXT_LENGTH: 200,
  /** Supabase storage bucket name */
  STORAGE_BUCKET: 'reports-photos',
  /** File extensions mapping */
  FILE_EXTENSIONS: {
    'image/jpeg': 'jpg',
    'image/png': 'png'
  }
} as const;

/**
 * Generate cryptographically secure storage path
 * Pattern: {user_id}/{timestamp}_{uuid}.{ext}
 */
export interface SecureStoragePath {
  /** User ID for folder isolation */
  user_id: string;
  /** Timestamp for uniqueness */
  timestamp: number;
  /** Random UUID for security */
  uuid: string;
  /** File extension based on MIME type */
  extension: string;
}

/**
 * Photo security policies interface
 */
export interface PhotoSecurityPolicy {
  /** RLS policy for user folder isolation */
  user_folder_isolation: boolean;
  /** Content moderation enabled */
  content_moderation: boolean;
  /** File type validation */
  file_type_validation: boolean;
  /** Size limit enforcement */
  size_limit_enforcement: boolean;
  /** Alt text requirement */
  alt_text_required: boolean;
}

/**
 * Photo metadata for content moderation
 */
export interface PhotoModeration {
  /** Photo identifier */
  photo_id: string;
  /** AI moderation status */
  moderation_status: 'pending' | 'approved' | 'rejected' | 'flagged';
  /** Confidence score from AI moderation */
  confidence_score: number;
  /** Detected issues if any */
  detected_issues?: string[];
  /** Human review required flag */
  requires_human_review: boolean;
  /** Moderation timestamp */
  moderated_at?: string;
}

/**
 * Validate photo upload request
 */
export function validatePhotoUpload(request: PhotoUploadRequest): PhotoValidationError[] {
  const errors: PhotoValidationError[] = [];

  // Validate file type
  if (!PHOTO_CONFIG.ALLOWED_TYPES.includes(request.file.type as PhotoFileType)) {
    errors.push({
      code: 'INVALID_FILE_TYPE',
      message: 'Only JPEG and PNG files are allowed',
      field: 'file'
    });
  }

  // Validate file size
  if (request.file.size > PHOTO_CONFIG.MAX_FILE_SIZE) {
    errors.push({
      code: 'FILE_TOO_LARGE',
      message: `File size must be less than ${PHOTO_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB`,
      field: 'file'
    });
  }

  // Validate Hebrew alt text
  if (!request.alt_text_he || request.alt_text_he.trim().length === 0) {
    errors.push({
      code: 'MISSING_ALT_TEXT',
      message: 'Hebrew alt text is required for accessibility',
      field: 'alt_text_he'
    });
  } else if (request.alt_text_he.length > PHOTO_CONFIG.MAX_ALT_TEXT_LENGTH) {
    errors.push({
      code: 'MISSING_ALT_TEXT',
      message: `Hebrew alt text must be less than ${PHOTO_CONFIG.MAX_ALT_TEXT_LENGTH} characters`,
      field: 'alt_text_he'
    });
  }

  // Validate English alt text
  if (!request.alt_text_en || request.alt_text_en.trim().length === 0) {
    errors.push({
      code: 'MISSING_ALT_TEXT',
      message: 'English alt text is required for accessibility',
      field: 'alt_text_en'
    });
  } else if (request.alt_text_en.length > PHOTO_CONFIG.MAX_ALT_TEXT_LENGTH) {
    errors.push({
      code: 'MISSING_ALT_TEXT',
      message: `English alt text must be less than ${PHOTO_CONFIG.MAX_ALT_TEXT_LENGTH} characters`,
      field: 'alt_text_en'
    });
  }

  // Validate report ID format (basic UUID check)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!request.report_id || !uuidRegex.test(request.report_id)) {
    errors.push({
      code: 'INVALID_REPORT',
      message: 'Valid report ID is required',
      field: 'report_id'
    });
  }

  return errors;
}

/**
 * Generate secure storage path for photo upload
 */
export function generateSecureStoragePath(
  userId: string,
  fileType: PhotoFileType
): string {
  const timestamp = Date.now();
  const uuid = crypto.randomUUID();
  const extension = PHOTO_CONFIG.FILE_EXTENSIONS[fileType];

  return `${userId}/${timestamp}_${uuid}.${extension}`;
}

/**
 * Extract file extension from MIME type
 */
export function getFileExtension(mimeType: string): string {
  return PHOTO_CONFIG.FILE_EXTENSIONS[mimeType as PhotoFileType] || 'bin';
}

/**
 * Check if file type is supported
 */
export function isSupportedFileType(mimeType: string): mimeType is PhotoFileType {
  return PHOTO_CONFIG.ALLOWED_TYPES.includes(mimeType as PhotoFileType);
}

/**
 * Photo query filters for database operations
 */
export interface PhotoQueryFilters {
  /** Filter by report ID */
  report_id?: string;
  /** Filter by place ID */
  place_id?: string;
  /** Filter by user ID (for RLS) */
  user_id?: string;
  /** Limit number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Order by field */
  order_by?: 'created_at' | 'file_size';
  /** Order direction */
  order_direction?: 'asc' | 'desc';
}

/**
 * Photo statistics for analytics
 */
export interface PhotoStats {
  /** Total photos uploaded */
  total_photos: number;
  /** Total storage used in bytes */
  total_storage_bytes: number;
  /** Photos uploaded this month */
  photos_this_month: number;
  /** Average file size */
  average_file_size: number;
  /** Most common file type */
  most_common_type: PhotoFileType;
}

/**
 * Batch photo operations
 */
export interface PhotoBatchOperation {
  /** Operation type */
  operation: 'delete' | 'moderate' | 'update_alt_text';
  /** Photo IDs to operate on */
  photo_ids: string[];
  /** Additional parameters based on operation */
  params?: Record<string, unknown>;
}

/**
 * Photo batch operation result
 */
export interface PhotoBatchResult {
  /** Number of successful operations */
  success_count: number;
  /** Number of failed operations */
  failure_count: number;
  /** Error details for failed operations */
  errors: Array<{
    photo_id: string;
    error: string;
  }>;
}

/**
 * Export all photo-related types
 */
export type {
  PhotoFileType,
  SecureStoragePath,
  PhotoSecurityPolicy,
  PhotoModeration
};

/**
 * Export photo configuration constants
 */
// PHOTO_CONFIG already exported as const above

/**
 * Export validation and utility functions
 */
// Functions already exported above - removing duplicate exports
// generateSecureStoragePath, getFileExtension, isSupportedFileType already exported