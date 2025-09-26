/**
 * Security Utilities for Input Sanitization and Validation
 *
 * This module provides comprehensive security utilities for the Rolly platform,
 * focusing on input sanitization, XSS prevention, and secure data handling
 * in compliance with Zero Trust architecture principles.
 */

import DOMPurify from 'dompurify'

// Initialize DOMPurify for isomorphic usage (client/server)
let purify: any

if (typeof window !== 'undefined') {
  // Client-side: use browser window
  purify = DOMPurify(window)
} else {
  // Server-side: use JSDOM (only import when needed)
  const { JSDOM } = require('jsdom')
  const jsdomWindow = new JSDOM('').window
  purify = DOMPurify(jsdomWindow as any)
}

// Input validation patterns
const VALIDATION_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  hebrewText: /^[\u0590-\u05FF\u200F\u200E\s\p{P}\p{N}]+$/u,
  englishText: /^[a-zA-Z0-9\s\p{P}]+$/u,
  mixedText: /^[\u0590-\u05FF\u200F\u200E\sa-zA-Z0-9\p{P}\p{N}]+$/u,
  coordinates: /^-?(?:90(?:\.0+)?|[1-8]?\d(?:\.\d+)?)$/,
  url: /^https?:\/\/(?:[-\w.])+(?::[0-9]+)?(?:\/(?:[\w\/_.])*(?:\?(?:[\w&=%.])*)?(?:#(?:[\w.])*)?)?$/,
  phoneNumber: /^(?:\+972|0)(?:[23489]|5[0248]|77)[0-9]{7}$/,
  postalCode: /^[0-9]{7}$/,
}

// File type validation
const ALLOWED_FILE_TYPES = {
  images: ['image/jpeg', 'image/png', 'image/webp'],
  documents: ['application/pdf', 'text/plain'],
}

// Size limits (in bytes)
const SIZE_LIMITS = {
  reportNote: 500,
  placeName: 200,
  address: 300,
  altText: 150,
  photoFile: 5 * 1024 * 1024, // 5MB
  documentFile: 10 * 1024 * 1024, // 10MB
}

// Input sanitization configuration
interface SanitizationOptions {
  allowedTags?: string[]
  allowedAttributes?: string[]
  stripTags?: boolean
  maxLength?: number
  preserveLineBreaks?: boolean
}

// Validation result interface
interface ValidationResult {
  isValid: boolean
  sanitizedValue?: any
  errors: string[]
  warnings: string[]
}

/**
 * Core input sanitization functions
 */
export const InputSanitizer = {
  /**
   * Sanitize HTML content to prevent XSS attacks
   */
  sanitizeHTML(input: string, options: SanitizationOptions = {}): string {
    if (!input || typeof input !== 'string') {
      return ''
    }

    const config = {
      ALLOWED_TAGS: options.allowedTags || [],
      ALLOWED_ATTR: options.allowedAttributes || [],
      KEEP_CONTENT: !options.stripTags,
      RETURN_DOM: false,
      RETURN_DOM_FRAGMENT: false,
      RETURN_DOM_IMPORT: false,
    }

    let sanitized = purify.sanitize(input, config)

    // Apply length limits
    if (options.maxLength && sanitized.length > options.maxLength) {
      sanitized = sanitized.substring(0, options.maxLength)
    }

    // Preserve line breaks if requested
    if (options.preserveLineBreaks) {
      sanitized = sanitized.replace(/\n/g, '<br>')
    }

    return sanitized
  },

  /**
   * Sanitize plain text input (no HTML allowed)
   */
  sanitizePlainText(input: string, maxLength?: number): string {
    if (!input || typeof input !== 'string') {
      return ''
    }

    // Remove any HTML tags completely
    let sanitized = input.replace(/<[^>]*>/g, '')

    // Decode HTML entities
    sanitized = sanitized
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&#x2F;/g, '/')

    // Remove control characters except newlines and tabs
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')

    // Trim whitespace
    sanitized = sanitized.trim()

    // Apply length limit
    if (maxLength && sanitized.length > maxLength) {
      sanitized = sanitized.substring(0, maxLength).trim()
    }

    return sanitized
  },

  /**
   * Sanitize Hebrew text input
   */
  sanitizeHebrewText(input: string, maxLength?: number): ValidationResult {
    const sanitized = this.sanitizePlainText(input, maxLength)
    const errors: string[] = []
    const warnings: string[] = []

    // Validate Hebrew text pattern
    if (sanitized && !VALIDATION_PATTERNS.hebrewText.test(sanitized)) {
      errors.push('Text contains invalid characters for Hebrew input')
    }

    // Check for potential script injection in Hebrew context
    if (sanitized.includes('javascript:') || sanitized.includes('data:')) {
      errors.push('Potentially malicious content detected')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitized,
      errors,
      warnings,
    }
  },

  /**
   * Sanitize mixed Hebrew/English text
   */
  sanitizeMixedText(input: string, maxLength?: number): ValidationResult {
    const sanitized = this.sanitizePlainText(input, maxLength)
    const errors: string[] = []
    const warnings: string[] = []

    // Validate mixed text pattern
    if (sanitized && !VALIDATION_PATTERNS.mixedText.test(sanitized)) {
      errors.push('Text contains invalid characters')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitized,
      errors,
      warnings,
    }
  },

  /**
   * Sanitize geographic coordinates
   */
  sanitizeCoordinates(lat: any, lng: any): ValidationResult {
    const errors: string[] = []

    // Convert to numbers
    const latitude = parseFloat(lat)
    const longitude = parseFloat(lng)

    // Validate latitude
    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      errors.push('Invalid latitude value')
    }

    // Validate longitude
    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      errors.push('Invalid longitude value')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: errors.length === 0 ? { lat: latitude, lng: longitude } : null,
      errors,
      warnings: [],
    }
  },

  /**
   * Sanitize file upload
   */
  sanitizeFileUpload(file: File, allowedTypes: string[]): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      errors.push(`File type ${file.type} is not allowed`)
    }

    // Check file size
    const maxSize = allowedTypes.some(type => type.startsWith('image/'))
      ? SIZE_LIMITS.photoFile
      : SIZE_LIMITS.documentFile

    if (file.size > maxSize) {
      errors.push(`File size exceeds limit of ${maxSize / 1024 / 1024}MB`)
    }

    // Check file name
    const sanitizedName = this.sanitizePlainText(file.name, 100)
    if (sanitizedName !== file.name) {
      warnings.push('File name was sanitized')
    }

    // Basic file content validation for images
    if (file.type.startsWith('image/')) {
      // Additional image-specific validation could go here
      if (file.size < 100) {
        errors.push('Image file appears to be corrupted or too small')
      }
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: errors.length === 0 ? file : null,
      errors,
      warnings,
    }
  },
}

/**
 * Input validation functions
 */
export const InputValidator = {
  /**
   * Validate email address
   */
  validateEmail(email: string): ValidationResult {
    const sanitized = InputSanitizer.sanitizePlainText(email)
    const errors: string[] = []

    if (!VALIDATION_PATTERNS.email.test(sanitized)) {
      errors.push('Invalid email format')
    }

    if (sanitized.length > 254) {
      errors.push('Email address too long')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitized.toLowerCase(),
      errors,
      warnings: [],
    }
  },

  /**
   * Validate UUID
   */
  validateUUID(uuid: string): ValidationResult {
    const sanitized = InputSanitizer.sanitizePlainText(uuid)
    const errors: string[] = []

    if (!VALIDATION_PATTERNS.uuid.test(sanitized)) {
      errors.push('Invalid UUID format')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitized.toLowerCase(),
      errors,
      warnings: [],
    }
  },

  /**
   * Validate accessibility status
   */
  validateAccessibilityStatus(status: string): ValidationResult {
    const validStatuses = ['accessible', 'partial', 'not_accessible']
    const sanitized = InputSanitizer.sanitizePlainText(status)
    const errors: string[] = []

    if (!validStatuses.includes(sanitized)) {
      errors.push('Invalid accessibility status')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitized,
      errors,
      warnings: [],
    }
  },

  /**
   * Validate place category
   */
  validatePlaceCategory(categoryId: string): ValidationResult {
    return this.validateUUID(categoryId)
  },

  /**
   * Validate URL
   */
  validateURL(url: string): ValidationResult {
    const sanitized = InputSanitizer.sanitizePlainText(url)
    const errors: string[] = []

    if (!VALIDATION_PATTERNS.url.test(sanitized)) {
      errors.push('Invalid URL format')
    }

    // Ensure HTTPS for external URLs
    if (sanitized.startsWith('http://') && !sanitized.includes('localhost')) {
      errors.push('External URLs must use HTTPS')
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitized,
      errors,
      warnings: [],
    }
  },
}

/**
 * Report-specific validation
 */
export const ReportValidator = {
  /**
   * Validate complete report data
   */
  validateReportData(reportData: any): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []
    const sanitizedData: any = {}

    // Validate place ID
    const placeValidation = InputValidator.validateUUID(reportData.place_id)
    if (!placeValidation.isValid) {
      errors.push(...placeValidation.errors)
    } else {
      sanitizedData.place_id = placeValidation.sanitizedValue
    }

    // Validate accessibility status
    const statusValidation = InputValidator.validateAccessibilityStatus(reportData.status)
    if (!statusValidation.isValid) {
      errors.push(...statusValidation.errors)
    } else {
      sanitizedData.status = statusValidation.sanitizedValue
    }

    // Validate optional note
    if (reportData.note) {
      const noteValidation = InputSanitizer.sanitizeHebrewText(reportData.note, SIZE_LIMITS.reportNote)
      if (!noteValidation.isValid) {
        errors.push(...noteValidation.errors)
      } else {
        sanitizedData.note = noteValidation.sanitizedValue
        warnings.push(...noteValidation.warnings)
      }
    }

    // Validate optional photo URL
    if (reportData.photo_url) {
      const urlValidation = InputValidator.validateURL(reportData.photo_url)
      if (!urlValidation.isValid) {
        errors.push(...urlValidation.errors)
      } else {
        sanitizedData.photo_url = urlValidation.sanitizedValue
      }
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitizedData,
      errors,
      warnings,
    }
  },
}

/**
 * Place-specific validation
 */
export const PlaceValidator = {
  /**
   * Validate place search parameters
   */
  validateSearchParams(params: any): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []
    const sanitizedParams: any = {}

    // Validate coordinates
    if (params.lat !== undefined && params.lng !== undefined) {
      const coordValidation = InputSanitizer.sanitizeCoordinates(params.lat, params.lng)
      if (!coordValidation.isValid) {
        errors.push(...coordValidation.errors)
      } else {
        Object.assign(sanitizedParams, coordValidation.sanitizedValue)
      }
    }

    // Validate radius
    if (params.radius !== undefined) {
      const radius = parseInt(params.radius)
      if (isNaN(radius) || radius < 100 || radius > 10000) {
        errors.push('Radius must be between 100 and 10000 meters')
      } else {
        sanitizedParams.radius = radius
      }
    }

    // Validate accessibility filter
    if (params.accessibility_filter) {
      const statusValidation = InputValidator.validateAccessibilityStatus(params.accessibility_filter)
      if (!statusValidation.isValid) {
        errors.push(...statusValidation.errors)
      } else {
        sanitizedParams.accessibility_filter = statusValidation.sanitizedValue
      }
    }

    // Validate category filter
    if (params.category_id) {
      const categoryValidation = InputValidator.validateUUID(params.category_id)
      if (!categoryValidation.isValid) {
        errors.push(...categoryValidation.errors)
      } else {
        sanitizedParams.category_id = categoryValidation.sanitizedValue
      }
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitizedParams,
      errors,
      warnings,
    }
  },
}

/**
 * Photo-specific validation
 */
export const PhotoValidator = {
  /**
   * Validate photo upload data
   */
  validatePhotoData(file: File, metadata: any): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []
    const sanitizedData: any = {}

    // Validate file
    const fileValidation = InputSanitizer.sanitizeFileUpload(file, ALLOWED_FILE_TYPES.images)
    if (!fileValidation.isValid) {
      errors.push(...fileValidation.errors)
    } else {
      sanitizedData.file = fileValidation.sanitizedValue
      warnings.push(...fileValidation.warnings)
    }

    // Validate Hebrew alt text
    if (metadata.alt_text_he) {
      const hebrewAltValidation = InputSanitizer.sanitizeHebrewText(metadata.alt_text_he, SIZE_LIMITS.altText)
      if (!hebrewAltValidation.isValid) {
        errors.push(...hebrewAltValidation.errors)
      } else {
        sanitizedData.alt_text_he = hebrewAltValidation.sanitizedValue
      }
    }

    // Validate English alt text
    if (metadata.alt_text_en) {
      const englishAltValidation = InputSanitizer.sanitizeMixedText(metadata.alt_text_en, SIZE_LIMITS.altText)
      if (!englishAltValidation.isValid) {
        errors.push(...englishAltValidation.errors)
      } else {
        sanitizedData.alt_text_en = englishAltValidation.sanitizedValue
      }
    }

    return {
      isValid: errors.length === 0,
      sanitizedValue: sanitizedData,
      errors,
      warnings,
    }
  },
}

/**
 * Rate limiting utilities
 */
export const RateLimiter = {
  /**
   * Check if operation is within rate limits
   */
  checkRateLimit(identifier: string, operation: string, limit: number, windowMs: number): boolean {
    // This would typically use Redis or similar, but for MVP we'll use in-memory
    // In production, implement proper distributed rate limiting

    const key = `${identifier}:${operation}`
    const now = Date.now()

    // This is a simplified in-memory implementation
    // In production, use Redis with sliding window or token bucket algorithm
    return true // Placeholder for now
  },
}

/**
 * Security headers utilities
 */
export const SecurityHeaders = {
  /**
   * Generate secure response headers
   */
  getSecurityHeaders(): Record<string, string> {
    return {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
    }
  },

  /**
   * Generate CSP header for PWA
   */
  getCSPHeader(): string {
    return `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline' https://api.mapbox.com;
      style-src 'self' 'unsafe-inline' https://api.mapbox.com https://fonts.googleapis.com;
      img-src 'self' blob: data: https: https://api.mapbox.com *.googleapis.com *.gstatic.com;
      font-src 'self' https://fonts.gstatic.com;
      connect-src 'self' https://api.mapbox.com https://*.supabase.co wss://*.supabase.co;
      worker-src 'self' blob:;
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      frame-ancestors 'none';
    `.replace(/\s+/g, ' ').trim()
  },
}

/**
 * Utility functions for security operations
 */
export const SecurityUtils = {
  /**
   * Generate cryptographically secure random string
   */
  generateSecureId(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let result = ''
    const array = new Uint8Array(length)

    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(array)
    } else {
      // Fallback for Node.js
      const nodeCrypto = require('crypto')
      nodeCrypto.randomFillSync(array)
    }

    for (let i = 0; i < length; i++) {
      result += chars[array[i] % chars.length]
    }

    return result
  },

  /**
   * Hash sensitive data for logging
   */
  hashForLogging(data: string): string {
    // Use a simple hash for logging purposes (not for passwords!)
    let hash = 0
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36)
  },

  /**
   * Check if string contains potential malicious patterns
   */
  containsMaliciousPatterns(input: string): boolean {
    const maliciousPatterns = [
      /javascript:/i,
      /data:.*base64/i,
      /<script/i,
      /on\w+\s*=/i,
      /eval\s*\(/i,
      /expression\s*\(/i,
      /vbscript:/i,
      /livescript:/i,
    ]

    return maliciousPatterns.some(pattern => pattern.test(input))
  },
}

/**
 * Export all validators and sanitizers
 */
export default {
  InputSanitizer,
  InputValidator,
  ReportValidator,
  PlaceValidator,
  PhotoValidator,
  RateLimiter,
  SecurityHeaders,
  SecurityUtils,
}