/**
 * Analytics Provider Component
 *
 * Provides analytics context and privacy controls throughout the app
 * Follows GDPR/PPL compliance requirements
 */

'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { analytics } from './mixpanel';
import { usePageTracking, useAccessibilityPreferences, useErrorTracking } from './hooks';

interface AnalyticsContextValue {
  isEnabled: boolean;
  enable: () => void;
  disable: () => void;
  hasConsent: boolean;
  setConsent: (consent: boolean) => void;
  isLoaded: boolean;
}

const AnalyticsContext = createContext<AnalyticsContextValue | undefined>(undefined);

interface AnalyticsProviderProps {
  children: ReactNode;
  requireConsent?: boolean;
}

export function AnalyticsProvider({ children, requireConsent = true }: AnalyticsProviderProps) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Initialize analytics state
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check for saved consent
    const savedConsent = localStorage.getItem('analytics_consent');
    const savedOptOut = localStorage.getItem('mixpanel_opt_out');

    let initialConsent = false;

    if (requireConsent) {
      // GDPR/PPL compliance: require explicit consent
      initialConsent = savedConsent === 'true' && savedOptOut !== 'true';
    } else {
      // Opt-out model: enabled unless explicitly disabled
      initialConsent = savedOptOut !== 'true';
    }

    setHasConsent(initialConsent);
    setIsEnabled(initialConsent && analytics.isEnabled());
    setIsLoaded(true);

    // Apply consent state to analytics
    if (initialConsent) {
      analytics.enable();
    } else {
      analytics.disable();
    }
  }, [requireConsent]);

  const enable = () => {
    if (typeof window === 'undefined') return;

    analytics.enable();
    setIsEnabled(true);
    setHasConsent(true);
    localStorage.setItem('analytics_consent', 'true');
    localStorage.removeItem('mixpanel_opt_out');

    // Track consent granted event
    analytics.track('Analytics Consent Granted', {
      consent_method: 'manual',
      timestamp: new Date().toISOString(),
    });
  };

  const disable = () => {
    if (typeof window === 'undefined') return;

    // Track consent revoked before disabling
    if (isEnabled) {
      analytics.track('Analytics Consent Revoked', {
        revoke_method: 'manual',
        timestamp: new Date().toISOString(),
      });
    }

    analytics.disable();
    setIsEnabled(false);
    setHasConsent(false);
    localStorage.setItem('analytics_consent', 'false');
    localStorage.setItem('mixpanel_opt_out', 'true');
  };

  const setConsent = (consent: boolean) => {
    if (consent) {
      enable();
    } else {
      disable();
    }
  };

  const contextValue: AnalyticsContextValue = {
    isEnabled,
    enable,
    disable,
    hasConsent,
    setConsent,
    isLoaded,
  };

  return (
    <AnalyticsContext.Provider value={contextValue}>
      <AnalyticsTracking enabled={isEnabled && hasConsent} />
      {children}
    </AnalyticsContext.Provider>
  );
}

/**
 * Internal component to handle automatic tracking
 */
function AnalyticsTracking({ enabled }: { enabled: boolean }) {
  const { trackError } = useErrorTracking();

  // Enable automatic page tracking
  usePageTracking();

  // Track accessibility preferences
  useAccessibilityPreferences();

  // Set up error boundary for analytics
  useEffect(() => {
    if (!enabled) return;

    const handleError = (event: ErrorEvent) => {
      trackError(
        'javascript',
        event.message,
        event.error?.stack
      );
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      trackError(
        'javascript',
        `Unhandled Promise Rejection: ${event.reason}`,
        event.reason?.stack
      );
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [enabled, trackError]);

  // Set up performance monitoring
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    // Import Web Vitals only when analytics is enabled
    const loadWebVitals = async () => {
      try {
        const { onCLS, onFCP, onLCP, onTTFB, onINP } = await import('web-vitals');

        const sendToAnalytics = (metric: any) => {
          const rating = metric.value < metric.thresholds[0] ? 'good' :
                        metric.value < metric.thresholds[1] ? 'needs-improvement' : 'poor';

          analytics.trackPerformanceMetric({
            metric_name: metric.name,
            value: metric.value,
            rating,
            navigation_type: metric.navigationType || 'unknown',
          });
        };

        onCLS(sendToAnalytics);
        onFCP(sendToAnalytics);
        onLCP(sendToAnalytics);
        onTTFB(sendToAnalytics);
        onINP(sendToAnalytics);
      } catch (error) {
        console.warn('Failed to load Web Vitals:', error);
      }
    };

    loadWebVitals();
  }, [enabled]);

  return null;
}

/**
 * Hook to access analytics context
 */
export function useAnalytics(): AnalyticsContextValue {
  const context = useContext(AnalyticsContext);
  if (context === undefined) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return context;
}

/**
 * Component for privacy-compliant consent banner
 */
interface ConsentBannerProps {
  onAccept: () => void;
  onDecline: () => void;
  language?: 'he' | 'en';
}

export function ConsentBanner({ onAccept, onDecline, language = 'en' }: ConsentBannerProps) {
  const isHebrew = language === 'he';

  const content = {
    he: {
      title: 'עוגיות וניתוח נתונים',
      description: 'אנו משתמשים בניתוח נתונים כדי לשפר את הנגישות והחוויה שלך. הנתונים עוזרים לנו להבין כיצד משתמשים מוצאים מקומות נגישים ומשפרים את המידע.',
      accept: 'הסכמה',
      decline: 'דחייה',
      privacy: 'מדיניות פרטיות',
    },
    en: {
      title: 'Analytics & Privacy',
      description: 'We use analytics to improve accessibility and your experience. This data helps us understand how users find accessible places and improve our information.',
      accept: 'Accept',
      decline: 'Decline',
      privacy: 'Privacy Policy',
    },
  };

  const text = content[language];

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50 ${
        isHebrew ? 'text-right' : 'text-left'
      }`}
      role="dialog"
      aria-label={text.title}
    >
      <div className="max-w-7xl mx-auto p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {text.title}
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              {text.description}
            </p>
          </div>

          <div className={`flex gap-3 ${isHebrew ? 'flex-row-reverse' : 'flex-row'}`}>
            <button
              onClick={onDecline}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              type="button"
            >
              {text.decline}
            </button>

            <button
              onClick={onAccept}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              type="button"
            >
              {text.accept}
            </button>
          </div>
        </div>

        <div className="mt-3">
          <a
            href="/privacy"
            className="text-xs text-blue-600 hover:text-blue-800 underline"
          >
            {text.privacy}
          </a>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook to show consent banner when needed
 */
export function useConsentBanner() {
  const { hasConsent, setConsent, isLoaded } = useAnalytics();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    const savedConsent = localStorage.getItem('analytics_consent');
    const shouldShow = savedConsent === null && !hasConsent;
    setShowBanner(shouldShow);
  }, [hasConsent, isLoaded]);

  const handleAccept = () => {
    setConsent(true);
    setShowBanner(false);
  };

  const handleDecline = () => {
    setConsent(false);
    setShowBanner(false);
  };

  return {
    showBanner,
    handleAccept,
    handleDecline,
  };
}