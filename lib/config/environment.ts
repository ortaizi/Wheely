/**
 * Environment Configuration Utilities
 * Provides type-safe access to environment-specific configuration
 * Supports development, staging, and production environments
 */

export type Environment = 'development' | 'staging' | 'production';

export interface EnvironmentConfig {
  // Environment metadata
  environment: Environment;
  isDevelopment: boolean;
  isStaging: boolean;
  isProduction: boolean;

  // App configuration
  appUrl: string;
  apiUrl: string;

  // Feature flags
  enablePWA: boolean;
  enableAnalytics: boolean;
  enableErrorTracking: boolean;
  enablePerformanceMonitoring: boolean;
  enableDebugMode: boolean;

  // Performance settings
  cacheTTL: number;
  rateLimitRequests: number;
  rateLimitWindow: number;

  // Logging configuration
  logLevel: 'debug' | 'info' | 'warn' | 'error';

  // Security settings
  forceHTTPS: boolean;
  strictCORS: boolean;
  disableDevtools: boolean;

  // Storage configuration
  storageBucket: string;
  maxFileSize: number;
  cdnUrl?: string;

  // Real-time configuration
  realtimeEnabled: boolean;
  realtimeHeartbeatInterval: number;

  // Privacy compliance
  privacyPolicyUrl: string;
  termsUrl: string;
  cookieDomain: string;
}

/**
 * Get current environment from environment variables
 */
export function getCurrentEnvironment(): Environment {
  const env = process.env.NEXT_PUBLIC_ENVIRONMENT || process.env.NODE_ENV || 'development';

  if (env === 'production') {
    return 'production';
  } else if (env === 'staging') {
    return 'staging';
  } else {
    return 'development';
  }
}

/**
 * Get environment-specific configuration
 */
export function getEnvironmentConfig(): EnvironmentConfig {
  const environment = getCurrentEnvironment();

  const baseConfig = {
    environment,
    isDevelopment: environment === 'development',
    isStaging: environment === 'staging',
    isProduction: environment === 'production',
  };

  // Development configuration
  if (environment === 'development') {
    return {
      ...baseConfig,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api',

      // Feature flags - Development
      enablePWA: process.env.NEXT_PUBLIC_ENABLE_PWA === 'true',
      enableAnalytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
      enableErrorTracking: false, // Disabled in development
      enablePerformanceMonitoring: false, // Disabled in development
      enableDebugMode: true,

      // Performance settings - Development (relaxed)
      cacheTTL: parseInt(process.env.NEXT_PUBLIC_CACHE_TTL || '60'),
      rateLimitRequests: parseInt(process.env.NEXT_PUBLIC_RATE_LIMIT_REQUESTS || '1000'),
      rateLimitWindow: parseInt(process.env.NEXT_PUBLIC_RATE_LIMIT_WINDOW || '60'),

      // Logging - Development (verbose)
      logLevel: 'debug' as const,

      // Security settings - Development (relaxed)
      forceHTTPS: false,
      strictCORS: false,
      disableDevtools: false,

      // Storage configuration - Development
      storageBucket: process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'dev-reports-photos',
      maxFileSize: parseInt(process.env.NEXT_PUBLIC_MAX_FILE_SIZE || '5242880'),
      cdnUrl: undefined,

      // Real-time configuration - Development
      realtimeEnabled: process.env.NEXT_PUBLIC_REALTIME_ENABLED === 'true',
      realtimeHeartbeatInterval: parseInt(process.env.NEXT_PUBLIC_REALTIME_HEARTBEAT_INTERVAL || '30000'),

      // Privacy compliance - Development
      privacyPolicyUrl: process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL || 'http://localhost:3000/privacy',
      termsUrl: process.env.NEXT_PUBLIC_TERMS_URL || 'http://localhost:3000/terms',
      cookieDomain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN || 'localhost',
    };
  }

  // Staging configuration
  if (environment === 'staging') {
    return {
      ...baseConfig,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://staging.rolly.co.il',
      apiUrl: process.env.NEXT_PUBLIC_API_URL || 'https://staging.rolly.co.il/api',

      // Feature flags - Staging (all enabled for testing)
      enablePWA: process.env.NEXT_PUBLIC_ENABLE_PWA === 'true',
      enableAnalytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
      enableErrorTracking: process.env.NEXT_PUBLIC_ENABLE_ERROR_TRACKING === 'true',
      enablePerformanceMonitoring: process.env.NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING === 'true',
      enableDebugMode: process.env.NEXT_PUBLIC_DEBUG_MODE === 'true',

      // Performance settings - Staging (moderate)
      cacheTTL: parseInt(process.env.NEXT_PUBLIC_CACHE_TTL || '300'),
      rateLimitRequests: parseInt(process.env.NEXT_PUBLIC_RATE_LIMIT_REQUESTS || '100'),
      rateLimitWindow: parseInt(process.env.NEXT_PUBLIC_RATE_LIMIT_WINDOW || '60'),

      // Logging - Staging (detailed)
      logLevel: (process.env.NEXT_PUBLIC_LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || 'debug',

      // Security settings - Staging (moderate)
      forceHTTPS: process.env.NEXT_PUBLIC_FORCE_HTTPS === 'true',
      strictCORS: process.env.NEXT_PUBLIC_STRICT_CORS === 'true',
      disableDevtools: process.env.NEXT_PUBLIC_DISABLE_DEVTOOLS === 'true',

      // Storage configuration - Staging
      storageBucket: process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'staging-reports-photos',
      maxFileSize: parseInt(process.env.NEXT_PUBLIC_MAX_FILE_SIZE || '5242880'),
      cdnUrl: process.env.NEXT_PUBLIC_CDN_URL,

      // Real-time configuration - Staging
      realtimeEnabled: process.env.NEXT_PUBLIC_REALTIME_ENABLED === 'true',
      realtimeHeartbeatInterval: parseInt(process.env.NEXT_PUBLIC_REALTIME_HEARTBEAT_INTERVAL || '30000'),

      // Privacy compliance - Staging
      privacyPolicyUrl: process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL || 'https://staging.rolly.co.il/privacy',
      termsUrl: process.env.NEXT_PUBLIC_TERMS_URL || 'https://staging.rolly.co.il/terms',
      cookieDomain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN || '.rolly.co.il',
    };
  }

  // Production configuration
  return {
    ...baseConfig,
    appUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://rolly.co.il',
    apiUrl: process.env.NEXT_PUBLIC_API_URL || 'https://rolly.co.il/api',

    // Feature flags - Production (all enabled)
    enablePWA: process.env.NEXT_PUBLIC_ENABLE_PWA === 'true',
    enableAnalytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
    enableErrorTracking: process.env.NEXT_PUBLIC_ENABLE_ERROR_TRACKING === 'true',
    enablePerformanceMonitoring: process.env.NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING === 'true',
    enableDebugMode: process.env.NEXT_PUBLIC_DEBUG_MODE === 'true',

    // Performance settings - Production (aggressive)
    cacheTTL: parseInt(process.env.NEXT_PUBLIC_CACHE_TTL || '3600'),
    rateLimitRequests: parseInt(process.env.NEXT_PUBLIC_RATE_LIMIT_REQUESTS || '60'),
    rateLimitWindow: parseInt(process.env.NEXT_PUBLIC_RATE_LIMIT_WINDOW || '60'),

    // Logging - Production (minimal)
    logLevel: (process.env.NEXT_PUBLIC_LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || 'error',

    // Security settings - Production (strict)
    forceHTTPS: process.env.NEXT_PUBLIC_FORCE_HTTPS !== 'false',
    strictCORS: process.env.NEXT_PUBLIC_STRICT_CORS !== 'false',
    disableDevtools: process.env.NEXT_PUBLIC_DISABLE_DEVTOOLS !== 'false',

    // Storage configuration - Production
    storageBucket: process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'production-reports-photos',
    maxFileSize: parseInt(process.env.NEXT_PUBLIC_MAX_FILE_SIZE || '5242880'),
    cdnUrl: process.env.NEXT_PUBLIC_CDN_URL,

    // Real-time configuration - Production
    realtimeEnabled: process.env.NEXT_PUBLIC_REALTIME_ENABLED !== 'false',
    realtimeHeartbeatInterval: parseInt(process.env.NEXT_PUBLIC_REALTIME_HEARTBEAT_INTERVAL || '60000'),

    // Privacy compliance - Production
    privacyPolicyUrl: process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL || 'https://rolly.co.il/privacy',
    termsUrl: process.env.NEXT_PUBLIC_TERMS_URL || 'https://rolly.co.il/terms',
    cookieDomain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN || '.rolly.co.il',
  };
}

/**
 * Environment-specific configuration instance
 */
export const config = getEnvironmentConfig();

/**
 * Utility functions for environment checks
 */
export const env = {
  isDevelopment: config.isDevelopment,
  isStaging: config.isStaging,
  isProduction: config.isProduction,
  environment: config.environment,
};

/**
 * Type-safe environment variable access
 */
export function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name];
  if (value === undefined) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    if (config.isProduction) {
      throw new Error(`Required environment variable ${name} is not set in production`);
    }
    console.warn(`Environment variable ${name} is not set, using empty string`);
    return '';
  }
  return value;
}

/**
 * Get boolean environment variable with default
 */
export function getEnvBool(name: string, defaultValue: boolean = false): boolean {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }
  return value.toLowerCase() === 'true';
}

/**
 * Get number environment variable with default
 */
export function getEnvNumber(name: string, defaultValue: number = 0): number {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    console.warn(`Environment variable ${name} is not a valid number, using default ${defaultValue}`);
    return defaultValue;
  }
  return parsed;
}

/**
 * Validate required environment variables for current environment
 */
export function validateEnvironment(): void {
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_MAPBOX_TOKEN',
    'NEXTAUTH_SECRET',
  ];

  // Additional required vars for production
  if (config.isProduction) {
    requiredVars.push(
      'SUPABASE_SERVICE_ROLE_KEY',
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
      'ENCRYPTION_KEY'
    );
  }

  const missingVars = requiredVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    const errorMessage = `Missing required environment variables for ${config.environment}: ${missingVars.join(', ')}`;

    if (config.isProduction) {
      throw new Error(errorMessage);
    } else {
      console.warn(errorMessage);
    }
  }
}

/**
 * Environment-specific logging utility
 */
export function log(level: 'debug' | 'info' | 'warn' | 'error', message: string, ...args: any[]): void {
  const levels = ['debug', 'info', 'warn', 'error'];
  const currentLevelIndex = levels.indexOf(config.logLevel);
  const messageLevelIndex = levels.indexOf(level);

  if (messageLevelIndex >= currentLevelIndex) {
    console[level](message, ...args);
  }
}