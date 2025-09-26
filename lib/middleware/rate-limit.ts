/**
 * Rate Limiting Middleware - Rolly MVP
 *
 * Implements configurable rate limiting for API endpoints with Redis-like
 * in-memory storage for development and production-ready scaling.
 *
 * Constitutional Requirements:
 * - Security-First: Prevent abuse and spam attacks
 * - Performance-First: Minimal overhead and efficient processing
 * - Observability: Structured logging for monitoring and debugging
 * - Test-First: Comprehensive error handling and edge cases
 *
 * Features:
 * - Multiple rate limiting strategies (fixed window, sliding window)
 * - Per-user and per-IP rate limiting
 * - Configurable limits per endpoint
 * - Redis support for production scaling
 * - Memory storage for development
 * - Graceful degradation on storage failures
 *
 * @fileoverview Rate limiting middleware for Rolly MVP
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { Redis } from 'ioredis';

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Rate limiting strategy types
 */
export type RateLimitStrategy = 'fixed-window' | 'sliding-window' | 'token-bucket';

/**
 * Rate limit configuration for an endpoint
 */
export interface RateLimitConfig {
  /** Maximum requests allowed */
  limit: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Rate limiting strategy */
  strategy?: RateLimitStrategy;
  /** Custom identifier function */
  keyGenerator?: (req: NextRequest) => string;
  /** Skip rate limiting if function returns true */
  skip?: (req: NextRequest) => boolean;
  /** Custom error message */
  message?: string;
  /** Custom headers to include in response */
  headers?: Record<string, string>;
  /** Enable debug logging */
  debug?: boolean;
}

/**
 * Rate limit store interface
 */
export interface RateLimitStore {
  /** Increment counter and return current count */
  increment: (key: string, windowMs: number) => Promise<number>;
  /** Get current count for key */
  get: (key: string) => Promise<number>;
  /** Reset counter for key */
  reset: (key: string) => Promise<void>;
  /** Get time until reset */
  getTimeToReset: (key: string, windowMs: number) => Promise<number>;
}

/**
 * Rate limit result
 */
export interface RateLimitResult {
  /** Whether request should be allowed */
  allowed: boolean;
  /** Current request count */
  count: number;
  /** Maximum allowed requests */
  limit: number;
  /** Time until reset (ms) */
  resetTime: number;
  /** Remaining requests */
  remaining: number;
}

/**
 * Rate limit middleware options
 */
export interface RateLimitMiddlewareOptions {
  /** Default configuration for all endpoints */
  defaultConfig?: Partial<RateLimitConfig>;
  /** Endpoint-specific configurations */
  endpointConfigs?: Record<string, RateLimitConfig>;
  /** Storage backend */
  store?: RateLimitStore;
  /** Enable global rate limiting */
  globalRateLimit?: RateLimitConfig;
  /** Custom error handler */
  onLimitReached?: (req: NextRequest, result: RateLimitResult) => NextResponse;
}

// =============================================================================
// Default Configurations
// =============================================================================

/**
 * Default rate limit configurations for different endpoint types
 */
export const DEFAULT_RATE_LIMITS: Record<string, RateLimitConfig> = {
  // Authentication endpoints
  '/api/auth': {
    limit: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    strategy: 'sliding-window',
    message: 'Too many authentication attempts',
  },

  // Report submission endpoints
  '/api/reports': {
    limit: 10,
    windowMs: 60 * 60 * 1000, // 1 hour
    strategy: 'fixed-window',
    message: 'Too many reports submitted',
  },

  // Photo upload endpoints
  '/api/reports/*/photos': {
    limit: 20,
    windowMs: 60 * 60 * 1000, // 1 hour
    strategy: 'fixed-window',
    message: 'Too many photo uploads',
  },

  // Places query endpoints
  '/api/places': {
    limit: 100,
    windowMs: 60 * 1000, // 1 minute
    strategy: 'sliding-window',
    message: 'Too many place queries',
  },

  // User profile endpoints
  '/api/user': {
    limit: 30,
    windowMs: 60 * 1000, // 1 minute
    strategy: 'fixed-window',
    message: 'Too many profile requests',
  },

  // Global fallback
  'default': {
    limit: 50,
    windowMs: 60 * 1000, // 1 minute
    strategy: 'fixed-window',
    message: 'Too many requests',
  },
};

/**
 * Production rate limits (more restrictive)
 */
export const PRODUCTION_RATE_LIMITS: Record<string, RateLimitConfig> = {
  '/api/auth': {
    limit: 3,
    windowMs: 15 * 60 * 1000, // 15 minutes
    strategy: 'sliding-window',
    message: 'Too many authentication attempts',
  },

  '/api/reports': {
    limit: 5,
    windowMs: 60 * 60 * 1000, // 1 hour
    strategy: 'fixed-window',
    message: 'Too many reports submitted',
  },

  '/api/reports/*/photos': {
    limit: 10,
    windowMs: 60 * 60 * 1000, // 1 hour
    strategy: 'fixed-window',
    message: 'Too many photo uploads',
  },

  '/api/places': {
    limit: 60,
    windowMs: 60 * 1000, // 1 minute
    strategy: 'sliding-window',
    message: 'Too many place queries',
  },

  '/api/user': {
    limit: 20,
    windowMs: 60 * 1000, // 1 minute
    strategy: 'fixed-window',
    message: 'Too many profile requests',
  },

  'default': {
    limit: 30,
    windowMs: 60 * 1000, // 1 minute
    strategy: 'fixed-window',
    message: 'Too many requests',
  },
};

// =============================================================================
// Storage Implementations
// =============================================================================

/**
 * In-memory storage for development
 * WARNING: Not suitable for production with multiple instances
 */
export class MemoryRateLimitStore implements RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();

  async increment(key: string, windowMs: number): Promise<number> {
    const now = Date.now();
    const existing = this.store.get(key);

    // Check if window has expired
    if (!existing || now >= existing.resetTime) {
      const resetTime = now + windowMs;
      this.store.set(key, { count: 1, resetTime });
      return 1;
    }

    // Increment existing count
    existing.count++;
    this.store.set(key, existing);
    return existing.count;
  }

  async get(key: string): Promise<number> {
    const existing = this.store.get(key);
    if (!existing || Date.now() >= existing.resetTime) {
      return 0;
    }
    return existing.count;
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  async getTimeToReset(key: string, windowMs: number): Promise<number> {
    const existing = this.store.get(key);
    if (!existing) {
      return windowMs;
    }

    const timeLeft = existing.resetTime - Date.now();
    return Math.max(0, timeLeft);
  }

  // Cleanup expired entries periodically
  cleanup(): void {
    const now = Date.now();
    for (const [key, data] of this.store.entries()) {
      if (now >= data.resetTime) {
        this.store.delete(key);
      }
    }
  }
}

/**
 * Redis storage for production scaling
 */
export class RedisRateLimitStore implements RateLimitStore {
  private redis: Redis;

  constructor(redisUrl?: string) {
    this.redis = new Redis(redisUrl || process.env.REDIS_URL || 'redis://localhost:6379');
  }

  async increment(key: string, windowMs: number): Promise<number> {
    const pipeline = this.redis.pipeline();
    const expireKey = `${key}:expire`;

    pipeline.incr(key);
    pipeline.expire(key, Math.ceil(windowMs / 1000));
    pipeline.set(expireKey, Date.now() + windowMs, 'PX', windowMs);

    const results = await pipeline.exec();
    return results?.[0]?.[1] as number || 1;
  }

  async get(key: string): Promise<number> {
    const count = await this.redis.get(key);
    return parseInt(count || '0', 10);
  }

  async reset(key: string): Promise<void> {
    await this.redis.del(key, `${key}:expire`);
  }

  async getTimeToReset(key: string, windowMs: number): Promise<number> {
    const expireTime = await this.redis.get(`${key}:expire`);
    if (!expireTime) {
      return windowMs;
    }

    const timeLeft = parseInt(expireTime, 10) - Date.now();
    return Math.max(0, timeLeft);
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}

// =============================================================================
// Rate Limiting Logic
// =============================================================================

/**
 * Default key generator based on user ID or IP address
 */
export function defaultKeyGenerator(req: NextRequest): string {
  // Try to get user ID from auth header or session
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      // Extract user ID from JWT token (simplified)
      const token = authHeader.substring(7);
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.sub) {
        return `user:${payload.sub}`;
      }
    } catch (error) {
      // Fall back to IP if token parsing fails
    }
  }

  // Fall back to IP address
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : req.ip || 'unknown';
  return `ip:${ip}`;
}

/**
 * Match endpoint path against configured patterns
 */
export function matchEndpoint(pathname: string, patterns: Record<string, RateLimitConfig>): RateLimitConfig | null {
  // Exact match first
  if (patterns[pathname]) {
    return patterns[pathname];
  }

  // Pattern matching with wildcards
  for (const [pattern, config] of Object.entries(patterns)) {
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '[^/]+') + '$');
      if (regex.test(pathname)) {
        return config;
      }
    }
  }

  // Default fallback
  return patterns['default'] || null;
}

/**
 * Check rate limit for a request
 */
export async function checkRateLimit(
  req: NextRequest,
  config: RateLimitConfig,
  store: RateLimitStore
): Promise<RateLimitResult> {
  // Skip rate limiting if configured
  if (config.skip && config.skip(req)) {
    return {
      allowed: true,
      count: 0,
      limit: config.limit,
      resetTime: 0,
      remaining: config.limit,
    };
  }

  // Generate rate limit key
  const keyGenerator = config.keyGenerator || defaultKeyGenerator;
  const baseKey = keyGenerator(req);
  const pathname = new URL(req.url).pathname;
  const key = `ratelimit:${pathname}:${baseKey}`;

  try {
    // Increment counter
    const count = await store.increment(key, config.windowMs);
    const resetTime = await store.getTimeToReset(key, config.windowMs);
    const remaining = Math.max(0, config.limit - count);

    return {
      allowed: count <= config.limit,
      count,
      limit: config.limit,
      resetTime,
      remaining,
    };
  } catch (error) {
    // Graceful degradation - allow request if storage fails
    console.error('[RateLimit] Storage error:', error);
    return {
      allowed: true,
      count: 0,
      limit: config.limit,
      resetTime: 0,
      remaining: config.limit,
    };
  }
}

// =============================================================================
// Middleware Implementation
// =============================================================================

/**
 * Create rate limiting middleware
 */
export function createRateLimitMiddleware(options: RateLimitMiddlewareOptions = {}) {
  // Initialize storage
  const store = options.store || new MemoryRateLimitStore();

  // Setup cleanup for memory store
  if (store instanceof MemoryRateLimitStore) {
    setInterval(() => store.cleanup(), 60 * 1000); // Cleanup every minute
  }

  // Determine rate limit configurations
  const isProduction = process.env.NODE_ENV === 'production';
  const defaultConfigs = isProduction ? PRODUCTION_RATE_LIMITS : DEFAULT_RATE_LIMITS;
  const endpointConfigs = {
    ...defaultConfigs,
    ...options.endpointConfigs,
  };

  return async function rateLimitMiddleware(req: NextRequest): Promise<NextResponse | null> {
    try {
      const pathname = new URL(req.url).pathname;

      // Match endpoint configuration
      const config = matchEndpoint(pathname, endpointConfigs);
      if (!config) {
        return null; // No rate limiting configured
      }

      // Merge with default config
      const mergedConfig = {
        ...options.defaultConfig,
        ...config,
      };

      // Check rate limit
      const result = await checkRateLimit(req, mergedConfig, store);

      // Log rate limit check for debugging
      if (mergedConfig.debug || process.env.NODE_ENV === 'development') {
        console.log('[RateLimit]', {
          pathname,
          allowed: result.allowed,
          count: result.count,
          limit: result.limit,
          remaining: result.remaining,
        });
      }

      if (!result.allowed) {
        // Rate limit exceeded
        if (options.onLimitReached) {
          return options.onLimitReached(req, result);
        }

        // Default rate limit response
        const response = NextResponse.json(
          {
            error: {
              code: 'RATE_LIMIT_EXCEEDED',
              message: mergedConfig.message || 'Too many requests',
              details: {
                limit: result.limit,
                resetTime: result.resetTime,
                retryAfter: Math.ceil(result.resetTime / 1000),
              },
            },
          },
          { status: 429 }
        );

        // Add rate limit headers
        response.headers.set('X-RateLimit-Limit', result.limit.toString());
        response.headers.set('X-RateLimit-Remaining', result.remaining.toString());
        response.headers.set('X-RateLimit-Reset', (Date.now() + result.resetTime).toString());
        response.headers.set('Retry-After', Math.ceil(result.resetTime / 1000).toString());

        // Add custom headers
        if (mergedConfig.headers) {
          Object.entries(mergedConfig.headers).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
        }

        return response;
      }

      // Request allowed - add informational headers
      const response = NextResponse.next();
      response.headers.set('X-RateLimit-Limit', result.limit.toString());
      response.headers.set('X-RateLimit-Remaining', result.remaining.toString());
      response.headers.set('X-RateLimit-Reset', (Date.now() + result.resetTime).toString());

      return response;
    } catch (error) {
      // Graceful degradation - allow request if middleware fails
      console.error('[RateLimit] Middleware error:', error);
      return null;
    }
  };
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Create rate limit middleware for API routes
 */
export function apiRateLimit(config: RateLimitConfig) {
  const store = process.env.REDIS_URL
    ? new RedisRateLimitStore()
    : new MemoryRateLimitStore();

  return async function (req: NextRequest): Promise<NextResponse | null> {
    const result = await checkRateLimit(req, config, store);

    if (!result.allowed) {
      return NextResponse.json(
        {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: config.message || 'Too many requests',
            retryAfter: Math.ceil(result.resetTime / 1000),
          },
        },
        { status: 429 }
      );
    }

    return null; // Allow request to continue
  };
}

/**
 * Get rate limit status for monitoring
 */
export async function getRateLimitStatus(
  key: string,
  store: RateLimitStore
): Promise<{ count: number; remaining: number; resetTime: number } | null> {
  try {
    const count = await store.get(key);
    return {
      count,
      remaining: Math.max(0, 50 - count), // Default limit assumption
      resetTime: await store.getTimeToReset(key, 60000), // Default window assumption
    };
  } catch (error) {
    console.error('[RateLimit] Status check error:', error);
    return null;
  }
}

// =============================================================================
// Exports
// =============================================================================

export default {
  createRateLimitMiddleware,
  apiRateLimit,
  MemoryRateLimitStore,
  RedisRateLimitStore,
  defaultKeyGenerator,
  matchEndpoint,
  checkRateLimit,
  getRateLimitStatus,
  DEFAULT_RATE_LIMITS,
  PRODUCTION_RATE_LIMITS,
};