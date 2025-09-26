/**
 * Rate Limiting and DoS Protection
 *
 * Implements comprehensive rate limiting and abuse prevention for Rolly MVP.
 * Works alongside database-level rate limiting for defense in depth.
 *
 * @fileoverview Rate limiting and DoS protection utilities
 * @version 1.0.0
 */

import { NextRequest } from 'next/server';

// Rate limiting configuration
export const RATE_LIMITS = {
  // API endpoints
  REPORTS_PER_HOUR: 10,
  REPORTS_PER_DAY: 50,
  API_REQUESTS_PER_MINUTE: 60,
  API_REQUESTS_PER_HOUR: 1000,

  // File uploads
  PHOTO_UPLOADS_PER_HOUR: 20,
  PHOTO_UPLOADS_PER_DAY: 100,

  // Authentication
  LOGIN_ATTEMPTS_PER_HOUR: 10,
  SIGNUP_ATTEMPTS_PER_HOUR: 5,

  // Geographic queries
  MAP_QUERIES_PER_MINUTE: 30,

  // Search operations
  SEARCH_REQUESTS_PER_MINUTE: 20,
} as const;

// In-memory rate limit store (for development/simple deployment)
// In production, use Redis or similar distributed cache
class RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();

  // Clean up expired entries every 5 minutes
  private cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, value] of this.store.entries()) {
      if (now > value.resetTime) {
        this.store.delete(key);
      }
    }
  }, 5 * 60 * 1000);

  get(key: string): { count: number; resetTime: number } | undefined {
    const entry = this.store.get(key);
    if (entry && Date.now() > entry.resetTime) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  set(key: string, value: { count: number; resetTime: number }): void {
    this.store.set(key, value);
  }

  increment(key: string, windowMs: number): { count: number; resetTime: number } {
    const now = Date.now();
    const existing = this.get(key);

    if (!existing) {
      const entry = { count: 1, resetTime: now + windowMs };
      this.set(key, entry);
      return entry;
    }

    existing.count++;
    this.set(key, existing);
    return existing;
  }

  clear(): void {
    this.store.clear();
  }

  // Cleanup on process exit
  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.clear();
  }
}

const rateLimitStore = new RateLimitStore();

// Graceful cleanup - temporarily disabled to fix server crash
// TODO: Re-enable after fixing Edge Runtime compatibility
/*
if (typeof window === 'undefined' &&
    typeof process !== 'undefined' &&
    process.on &&
    typeof process.versions?.node !== 'undefined') {
  try {
    process.on('SIGTERM', () => rateLimitStore.destroy());
    process.on('SIGINT', () => rateLimitStore.destroy());
  } catch (error) {
    // Silently fail in Edge Runtime or other environments
  }
}
*/

/**
 * Get client identifier for rate limiting
 */
function getClientId(request: NextRequest): string {
  // Priority: User ID > IP address > User-Agent hash
  const userId = request.headers.get('x-user-id');
  if (userId) {
    return `user:${userId}`;
  }

  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() :
             request.headers.get('x-real-ip') ||
             request.ip ||
             'unknown';

  return `ip:${ip}`;
}

/**
 * Rate limiting result
 */
export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}

/**
 * Generic rate limiter
 */
export function rateLimit(
  request: NextRequest,
  limit: number,
  windowMs: number,
  keyPrefix: string = 'general'
): RateLimitResult {
  const clientId = getClientId(request);
  const key = `${keyPrefix}:${clientId}`;

  const result = rateLimitStore.increment(key, windowMs);

  return {
    success: result.count <= limit,
    limit,
    remaining: Math.max(0, limit - result.count),
    resetTime: result.resetTime,
    retryAfter: result.count > limit ? Math.ceil((result.resetTime - Date.now()) / 1000) : undefined,
  };
}

/**
 * Report submission rate limiting
 */
export function reportRateLimit(request: NextRequest): RateLimitResult {
  return rateLimit(
    request,
    RATE_LIMITS.REPORTS_PER_HOUR,
    60 * 60 * 1000, // 1 hour
    'reports'
  );
}

/**
 * Photo upload rate limiting
 */
export function photoUploadRateLimit(request: NextRequest): RateLimitResult {
  return rateLimit(
    request,
    RATE_LIMITS.PHOTO_UPLOADS_PER_HOUR,
    60 * 60 * 1000, // 1 hour
    'photos'
  );
}

/**
 * General API rate limiting
 */
export function apiRateLimit(request: NextRequest): RateLimitResult {
  return rateLimit(
    request,
    RATE_LIMITS.API_REQUESTS_PER_MINUTE,
    60 * 1000, // 1 minute
    'api'
  );
}

/**
 * Authentication rate limiting
 */
export function authRateLimit(request: NextRequest, action: 'login' | 'signup'): RateLimitResult {
  const limit = action === 'login'
    ? RATE_LIMITS.LOGIN_ATTEMPTS_PER_HOUR
    : RATE_LIMITS.SIGNUP_ATTEMPTS_PER_HOUR;

  return rateLimit(
    request,
    limit,
    60 * 60 * 1000, // 1 hour
    `auth:${action}`
  );
}

/**
 * Map/geographic query rate limiting
 */
export function mapQueryRateLimit(request: NextRequest): RateLimitResult {
  return rateLimit(
    request,
    RATE_LIMITS.MAP_QUERIES_PER_MINUTE,
    60 * 1000, // 1 minute
    'map'
  );
}

/**
 * Search rate limiting
 */
export function searchRateLimit(request: NextRequest): RateLimitResult {
  return rateLimit(
    request,
    RATE_LIMITS.SEARCH_REQUESTS_PER_MINUTE,
    60 * 1000, // 1 minute
    'search'
  );
}

/**
 * DoS protection - detect suspicious patterns
 */
export function detectSuspiciousActivity(request: NextRequest): {
  isSuspicious: boolean;
  reason?: string;
} {
  const userAgent = request.headers.get('user-agent') || '';
  const referer = request.headers.get('referer') || '';

  // Check for bot patterns
  const botPatterns = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    /curl/i,
    /wget/i,
    /python/i,
    /http/i,
  ];

  const isBotUserAgent = botPatterns.some(pattern => pattern.test(userAgent));

  // Check for missing required headers
  const hasValidHeaders = request.headers.get('accept') &&
                         request.headers.get('accept-language');

  // Check for suspicious referrers
  const suspiciousReferrers = [
    'http://localhost', // Requests from localhost (except in dev)
    'file://',
    'data:',
  ];

  const hasSuspiciousReferrer = suspiciousReferrers.some(pattern =>
    referer.startsWith(pattern)
  );

  // Check for excessively long headers (potential attack)
  const maxHeaderLength = 2048;
  const hasLongHeaders = Array.from(request.headers.entries()).some(
    ([, value]) => value.length > maxHeaderLength
  );

  if (isBotUserAgent) {
    return { isSuspicious: true, reason: 'Bot user agent detected' };
  }

  if (!hasValidHeaders && process.env.NODE_ENV === 'production') {
    return { isSuspicious: true, reason: 'Missing required headers' };
  }

  if (hasSuspiciousReferrer && process.env.NODE_ENV === 'production') {
    return { isSuspicious: true, reason: 'Suspicious referrer' };
  }

  if (hasLongHeaders) {
    return { isSuspicious: true, reason: 'Excessively long headers' };
  }

  return { isSuspicious: false };
}

/**
 * Comprehensive security check combining rate limiting and DoS protection
 */
export function securityCheck(
  request: NextRequest,
  endpoint: 'api' | 'reports' | 'photos' | 'auth' | 'map' | 'search',
  authAction?: 'login' | 'signup'
): {
  allowed: boolean;
  rateLimitResult: RateLimitResult;
  suspiciousActivity?: { isSuspicious: boolean; reason?: string };
  headers: Record<string, string>;
} {
  // Check for suspicious activity first
  const suspiciousActivity = detectSuspiciousActivity(request);

  if (suspiciousActivity.isSuspicious) {
    return {
      allowed: false,
      rateLimitResult: {
        success: false,
        limit: 0,
        remaining: 0,
        resetTime: Date.now() + 3600000, // 1 hour
        retryAfter: 3600,
      },
      suspiciousActivity,
      headers: {},
    };
  }

  // Apply appropriate rate limiting
  let rateLimitResult: RateLimitResult;

  switch (endpoint) {
    case 'reports':
      rateLimitResult = reportRateLimit(request);
      break;
    case 'photos':
      rateLimitResult = photoUploadRateLimit(request);
      break;
    case 'auth':
      rateLimitResult = authRateLimit(request, authAction || 'login');
      break;
    case 'map':
      rateLimitResult = mapQueryRateLimit(request);
      break;
    case 'search':
      rateLimitResult = searchRateLimit(request);
      break;
    default:
      rateLimitResult = apiRateLimit(request);
  }

  // Prepare response headers
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': rateLimitResult.limit.toString(),
    'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
    'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
  };

  if (!rateLimitResult.success && rateLimitResult.retryAfter) {
    headers['Retry-After'] = rateLimitResult.retryAfter.toString();
  }

  return {
    allowed: rateLimitResult.success,
    rateLimitResult,
    suspiciousActivity,
    headers,
  };
}

/**
 * Clear rate limit for a specific client (for testing or admin override)
 */
export function clearRateLimit(clientId: string, keyPrefix?: string): void {
  if (keyPrefix) {
    rateLimitStore.clear();
  } else {
    // Clear specific entries - not implemented in this simple store
    console.warn('Specific client rate limit clearing not implemented in memory store');
  }
}

/**
 * Get current rate limit status without incrementing
 */
export function getRateLimitStatus(
  request: NextRequest,
  keyPrefix: string = 'general'
): { count: number; resetTime: number } | null {
  const clientId = getClientId(request);
  const key = `${keyPrefix}:${clientId}`;

  return rateLimitStore.get(key) || null;
}