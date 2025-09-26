// Monitoring configuration
// Constitutional requirement: Environment-specific monitoring setup

export interface MonitoringConfig {
  performance: {
    enabled: boolean;
    webVitalsEnabled: boolean;
    performanceBudgetEnabled: boolean;
    thresholds: {
      lcp: number; // Largest Contentful Paint (ms)
      fid: number; // First Input Delay (ms)
      cls: number; // Cumulative Layout Shift
      fcp: number; // First Contentful Paint (ms)
      ttfb: number; // Time to First Byte (ms)
    };
    constitutional: {
      initialLoad: number; // <3s constitutional requirement
      mapLoad: number; // <2s constitutional requirement
      reportSubmission: number; // <1s constitutional requirement
      realtimeUpdates: number; // <3s constitutional requirement
    };
  };
  accessibility: {
    enabled: boolean;
    wcagLevel: 'A' | 'AA' | 'AAA';
    hebrewRtlEnabled: boolean;
    colorContrastEnabled: boolean;
    touchTargetEnabled: boolean;
    automatedTesting: boolean;
    constitutional: {
      minTouchTargetSize: number; // 48x48px constitutional requirement
      minColorContrastRatio: number; // 4.5:1 constitutional requirement
    };
  };
  realtime: {
    enabled: boolean;
    supabaseRealtimeEnabled: boolean;
    metricsCollectionEnabled: boolean;
    communityMetricsEnabled: boolean;
    dataAccuracyTracking: boolean;
    constitutional: {
      maxUpdateLatency: number; // <3s constitutional requirement
      minSuccessRate: number; // >95% target
    };
  };
  analytics: {
    mixpanelEnabled: boolean;
    mixpanelToken?: string;
    sentryEnabled: boolean;
    sentryDsn?: string;
    customEventsEnabled: boolean;
  };
  development: {
    debugMode: boolean;
    verboseLogging: boolean;
    dashboardEnabled: boolean;
    metricsExportEnabled: boolean;
  };
}

// Environment-specific configurations
const configs: Record<string, MonitoringConfig> = {
  development: {
    performance: {
      enabled: true,
      webVitalsEnabled: true,
      performanceBudgetEnabled: true,
      thresholds: {
        lcp: 2500,
        fid: 100,
        cls: 0.1,
        fcp: 1800,
        ttfb: 600,
      },
      constitutional: {
        initialLoad: 3000, // 3s
        mapLoad: 2000, // 2s
        reportSubmission: 1000, // 1s
        realtimeUpdates: 3000, // 3s
      },
    },
    accessibility: {
      enabled: true,
      wcagLevel: 'AA',
      hebrewRtlEnabled: true,
      colorContrastEnabled: true,
      touchTargetEnabled: true,
      automatedTesting: true,
      constitutional: {
        minTouchTargetSize: 48, // 48x48px
        minColorContrastRatio: 4.5, // 4.5:1
      },
    },
    realtime: {
      enabled: true,
      supabaseRealtimeEnabled: true,
      metricsCollectionEnabled: true,
      communityMetricsEnabled: true,
      dataAccuracyTracking: true,
      constitutional: {
        maxUpdateLatency: 3000, // 3s
        minSuccessRate: 0.95, // 95%
      },
    },
    analytics: {
      mixpanelEnabled: false, // Disabled in development
      sentryEnabled: false, // Disabled in development
      customEventsEnabled: true,
    },
    development: {
      debugMode: true,
      verboseLogging: true,
      dashboardEnabled: true,
      metricsExportEnabled: true,
    },
  },

  staging: {
    performance: {
      enabled: true,
      webVitalsEnabled: true,
      performanceBudgetEnabled: true,
      thresholds: {
        lcp: 2500,
        fid: 100,
        cls: 0.1,
        fcp: 1800,
        ttfb: 600,
      },
      constitutional: {
        initialLoad: 3000,
        mapLoad: 2000,
        reportSubmission: 1000,
        realtimeUpdates: 3000,
      },
    },
    accessibility: {
      enabled: true,
      wcagLevel: 'AA',
      hebrewRtlEnabled: true,
      colorContrastEnabled: true,
      touchTargetEnabled: true,
      automatedTesting: true,
      constitutional: {
        minTouchTargetSize: 48,
        minColorContrastRatio: 4.5,
      },
    },
    realtime: {
      enabled: true,
      supabaseRealtimeEnabled: true,
      metricsCollectionEnabled: true,
      communityMetricsEnabled: true,
      dataAccuracyTracking: true,
      constitutional: {
        maxUpdateLatency: 3000,
        minSuccessRate: 0.95,
      },
    },
    analytics: {
      mixpanelEnabled: true,
      mixpanelToken: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN,
      sentryEnabled: true,
      sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      customEventsEnabled: true,
    },
    development: {
      debugMode: true, // Enabled in staging for testing
      verboseLogging: false,
      dashboardEnabled: true,
      metricsExportEnabled: true,
    },
  },

  production: {
    performance: {
      enabled: true,
      webVitalsEnabled: true,
      performanceBudgetEnabled: true,
      thresholds: {
        lcp: 2500,
        fid: 100,
        cls: 0.1,
        fcp: 1800,
        ttfb: 600,
      },
      constitutional: {
        initialLoad: 3000,
        mapLoad: 2000,
        reportSubmission: 1000,
        realtimeUpdates: 3000,
      },
    },
    accessibility: {
      enabled: true,
      wcagLevel: 'AA',
      hebrewRtlEnabled: true,
      colorContrastEnabled: true,
      touchTargetEnabled: true,
      automatedTesting: false, // Disabled in production for performance
      constitutional: {
        minTouchTargetSize: 48,
        minColorContrastRatio: 4.5,
      },
    },
    realtime: {
      enabled: true,
      supabaseRealtimeEnabled: true,
      metricsCollectionEnabled: true,
      communityMetricsEnabled: true,
      dataAccuracyTracking: true,
      constitutional: {
        maxUpdateLatency: 3000,
        minSuccessRate: 0.95,
      },
    },
    analytics: {
      mixpanelEnabled: true,
      mixpanelToken: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN,
      sentryEnabled: true,
      sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      customEventsEnabled: true,
    },
    development: {
      debugMode: false,
      verboseLogging: false,
      dashboardEnabled: false, // Restricted in production
      metricsExportEnabled: false,
    },
  },
};

// Get current environment configuration
export function getMonitoringConfig(): MonitoringConfig {
  const environment = process.env.NEXT_PUBLIC_ENVIRONMENT || 'development';

  const config = configs[environment];
  if (!config) {
    console.warn(`[Monitoring] Unknown environment: ${environment}, falling back to development`);
    return configs.development;
  }

  // Validate configuration
  validateMonitoringConfig(config, environment);

  return config;
}

// Validate monitoring configuration
function validateMonitoringConfig(config: MonitoringConfig, environment: string) {
  const issues: string[] = [];

  // Validate performance thresholds
  if (config.performance.constitutional.initialLoad > 3000) {
    issues.push('Initial load threshold exceeds constitutional requirement of 3s');
  }
  if (config.performance.constitutional.mapLoad > 2000) {
    issues.push('Map load threshold exceeds constitutional requirement of 2s');
  }
  if (config.performance.constitutional.reportSubmission > 1000) {
    issues.push('Report submission threshold exceeds constitutional requirement of 1s');
  }
  if (config.performance.constitutional.realtimeUpdates > 3000) {
    issues.push('Real-time updates threshold exceeds constitutional requirement of 3s');
  }

  // Validate accessibility requirements
  if (config.accessibility.constitutional.minTouchTargetSize < 48) {
    issues.push('Touch target size below constitutional requirement of 48x48px');
  }
  if (config.accessibility.constitutional.minColorContrastRatio < 4.5) {
    issues.push('Color contrast ratio below constitutional requirement of 4.5:1');
  }

  // Validate real-time requirements
  if (config.realtime.constitutional.maxUpdateLatency > 3000) {
    issues.push('Real-time update latency exceeds constitutional requirement of 3s');
  }
  if (config.realtime.constitutional.minSuccessRate < 0.95) {
    issues.push('Success rate target below recommended 95%');
  }

  // Production-specific validations
  if (environment === 'production') {
    if (config.analytics.mixpanelEnabled && !config.analytics.mixpanelToken) {
      issues.push('Mixpanel enabled but token not configured');
    }
    if (config.analytics.sentryEnabled && !config.analytics.sentryDsn) {
      issues.push('Sentry enabled but DSN not configured');
    }
  }

  // Log configuration issues
  if (issues.length > 0) {
    console.error(`[Monitoring Config] Issues found in ${environment} environment:`, issues);

    // Fail fast in production if constitutional requirements are violated
    if (environment === 'production' && issues.some(issue => issue.includes('constitutional'))) {
      throw new Error(`Constitutional monitoring requirements violated: ${issues.join(', ')}`);
    }
  }

  console.log(`[Monitoring Config] Configuration validated for ${environment} environment`);
}

// Get specific configuration sections
export function getPerformanceConfig() {
  return getMonitoringConfig().performance;
}

export function getAccessibilityConfig() {
  return getMonitoringConfig().accessibility;
}

export function getRealtimeConfig() {
  return getMonitoringConfig().realtime;
}

export function getAnalyticsConfig() {
  return getMonitoringConfig().analytics;
}

export function getDevelopmentConfig() {
  return getMonitoringConfig().development;
}

// Check if monitoring feature is enabled
export function isMonitoringEnabled(feature: keyof MonitoringConfig): boolean {
  const config = getMonitoringConfig();
  return config[feature]?.enabled === true;
}

// Get constitutional requirements for validation
export function getConstitutionalRequirements() {
  const config = getMonitoringConfig();

  return {
    performance: config.performance.constitutional,
    accessibility: config.accessibility.constitutional,
    realtime: config.realtime.constitutional,
  };
}

// Export current environment for debugging
export const CURRENT_ENVIRONMENT = process.env.NEXT_PUBLIC_ENVIRONMENT || 'development';
export const IS_DEVELOPMENT = CURRENT_ENVIRONMENT === 'development';
export const IS_STAGING = CURRENT_ENVIRONMENT === 'staging';
export const IS_PRODUCTION = CURRENT_ENVIRONMENT === 'production';