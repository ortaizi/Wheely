/**
 * Security Module Index
 *
 * Central exports for all security-related utilities in Rolly MVP.
 * Implements comprehensive Zero Trust security architecture.
 *
 * @fileoverview Security module exports
 * @version 1.0.0
 */

// Validation utilities
export {
  sanitizeInput,
  validateReportNote,
  validateAccessibilityStatus,
  validateUUID,
  validatePhotoUpload,
  generateSecureFilename,
  checkReportRateLimit,
  validateEmail,
  getSecurityHeaders,
  validateCoordinates,
  validatePlaceName,
  SECURITY_LIMITS,
} from './validation';

// Rate limiting and DoS protection
export {
  rateLimit,
  reportRateLimit,
  photoUploadRateLimit,
  apiRateLimit,
  authRateLimit,
  mapQueryRateLimit,
  searchRateLimit,
  detectSuspiciousActivity,
  securityCheck,
  clearRateLimit,
  getRateLimitStatus,
  RATE_LIMITS,
  type RateLimitResult,
} from './rate-limiting';

// Middleware utilities
export {
  securityMiddleware,
  addSecurityHeaders,
  createSecureResponse,
  validateOrigin,
  validateCSRF,
} from './middleware';

/**
 * Security configuration summary for documentation
 */
export const SECURITY_CONFIG = {
  // Database level security
  RLS_ENABLED: true,
  TRUST_SCORING: true,
  AUDIT_LOGGING: true,

  // Rate limiting
  REPORTS_PER_HOUR: 10,
  PHOTOS_PER_HOUR: 20,
  API_CALLS_PER_MINUTE: 60,

  // File upload security
  MAX_PHOTO_SIZE_MB: 5,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],

  // Input validation
  MAX_NOTE_LENGTH: 500,
  MAX_PLACE_NAME_LENGTH: 200,

  // Security headers
  XSS_PROTECTION: true,
  CONTENT_TYPE_OPTIONS: true,
  FRAME_OPTIONS: 'DENY',
  CSP_ENABLED: true,
} as const;