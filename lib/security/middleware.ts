/**
 * Security Middleware for Next.js
 *
 * Comprehensive security middleware that integrates rate limiting,
 * input validation, and DoS protection for the Rolly MVP.
 *
 * @fileoverview Security middleware
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { securityCheck } from './rate-limiting';

/**
 * Security headers to be added to all responses
 */
const SECURITY_HEADERS = {
  // XSS Protection
  'X-XSS-Protection': '1; mode=block',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',

  // Content Security Policy (strict for production)
  'Content-Security-Policy': process.env.NODE_ENV === 'production'
    ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' *.supabase.co *.mapbox.com; style-src 'self' 'unsafe-inline' *.mapbox.com; img-src 'self' data: blob: *.supabase.co *.mapbox.com; connect-src 'self' *.supabase.co *.mapbox.com wss: https:; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';"
    : "default-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self' * ws: wss:;",

  // HTTPS enforcement (in production)
  ...(process.env.NODE_ENV === 'production' && {
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  }),

  // Cache control for sensitive endpoints
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  'Pragma': 'no-cache',
  'Expires': '0',
} as const;

/**
 * API endpoint security configuration
 */
const API_SECURITY_CONFIG = {
  '/api/reports': { endpoint: 'reports' as const, requireAuth: true },
  '/api/photos': { endpoint: 'photos' as const, requireAuth: true },
  '/api/places': { endpoint: 'map' as const, requireAuth: false },
  '/api/search': { endpoint: 'search' as const, requireAuth: false },
  '/api/auth/signup': { endpoint: 'auth' as const, authAction: 'signup' as const, requireAuth: false },
  '/api/auth/signin': { endpoint: 'auth' as const, authAction: 'login' as const, requireAuth: false },
} as const;

/**
 * Check if request requires authentication
 */
function requiresAuth(pathname: string): boolean {
  for (const [path, config] of Object.entries(API_SECURITY_CONFIG)) {
    if (pathname.startsWith(path)) {
      return config.requireAuth;
    }
  }
  return false;
}

/**
 * Get security configuration for API endpoint
 */
function getSecurityConfig(pathname: string) {
  for (const [path, config] of Object.entries(API_SECURITY_CONFIG)) {
    if (pathname.startsWith(path)) {
      return config;
    }
  }
  return { endpoint: 'api' as const, requireAuth: false };
}

/**
 * Validate authentication token
 */
function validateAuthToken(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }

  // In a real implementation, validate the JWT token
  // For now, just check if it exists and has basic structure
  const token = authHeader.replace('Bearer ', '');
  return token.length > 20; // Basic validation
}

/**
 * Create error response with security headers
 */
function createErrorResponse(
  status: number,
  message: string,
  headers: Record<string, string> = {}
): NextResponse {
  const response = NextResponse.json(
    { error: message, timestamp: new Date().toISOString() },
    { status }
  );

  // Add security headers
  Object.entries({ ...SECURITY_HEADERS, ...headers }).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

/**
 * Main security middleware function
 */
export function securityMiddleware(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and internal Next.js routes
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/_') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return null;
  }

  // Apply security to API routes
  if (pathname.startsWith('/api/')) {
    const config = getSecurityConfig(pathname);

    // Check authentication if required
    if (config.requireAuth && !validateAuthToken(request)) {
      return createErrorResponse(401, 'Authentication required');
    }

    // Apply rate limiting and security checks
    const securityResult = securityCheck(
      request,
      config.endpoint,
      config.authAction
    );

    if (!securityResult.allowed) {
      const status = securityResult.suspiciousActivity?.isSuspicious ? 403 : 429;
      const message = securityResult.suspiciousActivity?.isSuspicious
        ? `Access denied: ${securityResult.suspiciousActivity.reason}`
        : 'Rate limit exceeded';

      return createErrorResponse(status, message, securityResult.headers);
    }

    // Continue to API handler with security headers
    const response = NextResponse.next();
    Object.entries({ ...SECURITY_HEADERS, ...securityResult.headers }).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }

  // Apply basic security headers to all other routes
  const response = NextResponse.next();
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

/**
 * Helper function to add security headers to API responses
 */
export function addSecurityHeaders(response: NextResponse): NextResponse {
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

/**
 * Create secure API response with proper headers
 */
export function createSecureResponse(
  data: any,
  status: number = 200,
  additionalHeaders: Record<string, string> = {}
): NextResponse {
  const response = NextResponse.json(data, { status });

  Object.entries({ ...SECURITY_HEADERS, ...additionalHeaders }).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

/**
 * Validate request origin (CSRF protection)
 */
export function validateOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  // In development, allow localhost
  if (process.env.NODE_ENV === 'development') {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ];

    if (origin && allowedOrigins.includes(origin)) {
      return true;
    }

    if (referer && allowedOrigins.some(allowed => referer.startsWith(allowed))) {
      return true;
    }
  }

  // In production, validate against actual domain
  const allowedDomains = process.env.ALLOWED_DOMAINS?.split(',') || [];
  if (process.env.NODE_ENV === 'production' && allowedDomains.length > 0) {
    if (origin && allowedDomains.includes(origin)) {
      return true;
    }

    if (referer && allowedDomains.some(domain => referer.startsWith(domain))) {
      return true;
    }

    return false;
  }

  // Default to allowing if no specific configuration
  return true;
}

/**
 * CSRF protection for state-changing operations
 */
export function validateCSRF(request: NextRequest): boolean {
  // Only check for POST, PUT, DELETE, PATCH
  if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
    return true;
  }

  return validateOrigin(request);
}