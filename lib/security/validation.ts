/**
 * Security Validation Utilities
 *
 * Client-side security validation and sanitization for Rolly MVP.
 * Implements Zero Trust principles with comprehensive input validation.
 *
 * @fileoverview Security validation utilities
 * @version 1.0.0
 */

import DOMPurify from 'dompurify';

// Security configuration constants
export const SECURITY_LIMITS = {
  REPORT_NOTE_MAX_LENGTH: 500,
  PLACE_NAME_MAX_LENGTH: 200,
  MAX_REPORTS_PER_HOUR: 10,
  MAX_PHOTOS_PER_REPORT: 3,
  MAX_PHOTO_SIZE_MB: 5,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

/**
 * Sanitize user input to prevent XSS attacks
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') {
    return '';
  }

  // Configure DOMPurify for strict sanitization
  const cleanHTML = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No HTML tags allowed
    ALLOWED_ATTR: [], // No HTML attributes allowed
    KEEP_CONTENT: true, // Keep text content
  });

  // Additional cleanup
  return cleanHTML
    .trim()
    .replace(/\s+/g, ' ') // Normalize whitespace
    .substring(0, SECURITY_LIMITS.REPORT_NOTE_MAX_LENGTH);
}

/**
 * Validate report note input
 */
export function validateReportNote(note: string): {
  isValid: boolean;
  sanitized: string;
  errors: string[];
} {
  const errors: string[] = [];

  if (!note || typeof note !== 'string') {
    return {
      isValid: true,
      sanitized: '',
      errors: [],
    };
  }

  // Length validation
  if (note.length > SECURITY_LIMITS.REPORT_NOTE_MAX_LENGTH) {
    errors.push(`Note must be ${SECURITY_LIMITS.REPORT_NOTE_MAX_LENGTH} characters or less`);
  }

  // Content validation - check for suspicious patterns
  const suspiciousPatterns = [
    /<script[^>]*>/i,
    /javascript:/i,
    /vbscript:/i,
    /onload=/i,
    /onerror=/i,
    /onclick=/i,
  ];

  const hasSuspiciousContent = suspiciousPatterns.some(pattern =>
    pattern.test(note)
  );

  if (hasSuspiciousContent) {
    errors.push('Note contains invalid content');
  }

  const sanitized = sanitizeInput(note);

  return {
    isValid: errors.length === 0,
    sanitized,
    errors,
  };
}

/**
 * Validate accessibility status
 */
export function validateAccessibilityStatus(status: string): boolean {
  const validStatuses = ['accessible', 'partial', 'not_accessible'];
  return validStatuses.includes(status);
}

/**
 * Validate place ID format (UUID)
 */
export function validateUUID(id: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

/**
 * Validate file upload security
 */
export function validatePhotoUpload(file: File): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // File type validation
  if (!SECURITY_LIMITS.ALLOWED_IMAGE_TYPES.includes(file.type)) {
    errors.push(`File type ${file.type} not allowed. Only JPEG, PNG, and WebP images are permitted.`);
  }

  // File size validation
  const maxSizeBytes = SECURITY_LIMITS.MAX_PHOTO_SIZE_MB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    errors.push(`File size ${(file.size / 1024 / 1024).toFixed(2)}MB exceeds maximum of ${SECURITY_LIMITS.MAX_PHOTO_SIZE_MB}MB`);
  }

  // File name validation (basic security check)
  const fileName = file.name;
  const suspiciousExtensions = ['.exe', '.php', '.js', '.html', '.htm', '.svg'];
  const hasSuspiciousExtension = suspiciousExtensions.some(ext =>
    fileName.toLowerCase().endsWith(ext)
  );

  if (hasSuspiciousExtension) {
    errors.push('File name contains suspicious extension');
  }

  // Check for null bytes or path traversal attempts
  if (fileName.includes('\0') || fileName.includes('..') || fileName.includes('/')) {
    errors.push('File name contains invalid characters');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Generate cryptographically secure filename for upload
 */
export function generateSecureFilename(originalFile: File, userId: string): string {
  const timestamp = Date.now();
  const randomId = crypto.randomUUID();
  const extension = originalFile.name.split('.').pop()?.toLowerCase() || 'jpg';

  // Format: {userId}/{timestamp}_{uuid}.{ext}
  return `${userId}/${timestamp}_${randomId}.${extension}`;
}

/**
 * Rate limiting check (client-side validation)
 * Note: Server-side enforcement is primary, this is for UX
 */
export function checkReportRateLimit(lastReportTimes: number[]): {
  canSubmit: boolean;
  waitTimeMinutes?: number;
} {
  const now = Date.now();
  const oneHourAgo = now - (60 * 60 * 1000);

  // Filter reports from last hour
  const recentReports = lastReportTimes.filter(time => time > oneHourAgo);

  if (recentReports.length >= SECURITY_LIMITS.MAX_REPORTS_PER_HOUR) {
    const oldestRecentReport = Math.min(...recentReports);
    const waitTimeMs = (oldestRecentReport + (60 * 60 * 1000)) - now;
    const waitTimeMinutes = Math.ceil(waitTimeMs / (60 * 1000));

    return {
      canSubmit: false,
      waitTimeMinutes,
    };
  }

  return {
    canSubmit: true,
  };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  return emailRegex.test(email);
}

/**
 * Security headers for API requests
 */
export function getSecurityHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Client-Info': 'rolly-webapp',
    'X-Requested-With': 'XMLHttpRequest',
  };
}

/**
 * Validate geographic coordinates
 */
export function validateCoordinates(lat: number, lng: number): boolean {
  // Basic coordinate validation
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return false;
  }

  // Valid latitude range: -90 to 90
  if (lat < -90 || lat > 90) {
    return false;
  }

  // Valid longitude range: -180 to 180
  if (lng < -180 || lng > 180) {
    return false;
  }

  return true;
}

/**
 * Sanitize place name input
 */
export function validatePlaceName(name: string): {
  isValid: boolean;
  sanitized: string;
  errors: string[];
} {
  const errors: string[] = [];

  if (!name || typeof name !== 'string') {
    errors.push('Place name is required');
    return {
      isValid: false,
      sanitized: '',
      errors,
    };
  }

  // Length validation
  if (name.length > SECURITY_LIMITS.PLACE_NAME_MAX_LENGTH) {
    errors.push(`Place name must be ${SECURITY_LIMITS.PLACE_NAME_MAX_LENGTH} characters or less`);
  }

  const sanitized = sanitizeInput(name);

  if (sanitized.length === 0) {
    errors.push('Place name cannot be empty after sanitization');
  }

  return {
    isValid: errors.length === 0,
    sanitized,
    errors,
  };
}