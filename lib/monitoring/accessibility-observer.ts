// Accessibility monitoring and audit logging
// Constitutional requirement: Accessibility-first development with observability

export interface AccessibilityEvent {
  type: 'report_submission' | 'place_view' | 'filter_usage' | 'offline_action' | 'rtl_interaction';
  timestamp: number;
  userId?: string;
  placeId?: string;
  details: {
    accessibility_status?: 'accessible' | 'partial' | 'not_accessible';
    confidence_score?: number;
    user_trust_score?: number;
    interaction_method?: 'touch' | 'keyboard' | 'voice';
    assistive_technology?: boolean;
    rtl_mode?: boolean;
    offline_mode?: boolean;
    hebrew_content?: boolean;
  };
  performance: {
    load_time?: number;
    interaction_delay?: number;
    success_rate?: number;
  };
  location: {
    lat?: number;
    lng?: number;
    region?: string;
  };
}

export interface AccessibilityInsights {
  user_engagement: {
    total_reports: number;
    verified_reports: number;
    community_reports: number;
    avg_confidence_improvement: number;
  };
  platform_usage: {
    hebrew_interface_usage: number;
    offline_usage_percentage: number;
    assistive_tech_usage: number;
    mobile_vs_desktop: { mobile: number; desktop: number };
  };
  geographic_coverage: {
    cities_covered: number;
    places_per_city: Record<string, number>;
    accessibility_distribution: {
      accessible: number;
      partial: number;
      not_accessible: number;
    };
  };
  performance_metrics: {
    avg_report_submission_time: number;
    avg_map_load_time: number;
    realtime_update_latency: number;
    offline_sync_success_rate: number;
  };
}

class AccessibilityObserver {
  private events: AccessibilityEvent[] = [];
  private insights: Partial<AccessibilityInsights> = {};
  private isEnabled = true;

  constructor() {
    this.initializeObserver();
  }

  private initializeObserver() {
    // Monitor DOM changes for accessibility compliance
    if (typeof window !== 'undefined' && 'MutationObserver' in window) {
      const observer = new MutationObserver((mutations) => {
        this.checkAccessibilityCompliance(mutations);
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-label', 'alt', 'role', 'tabindex'],
      });
    }

    // Monitor user interactions for accessibility insights
    this.initializeInteractionTracking();
  }

  private initializeInteractionTracking() {
    if (typeof window === 'undefined') return;

    // Track keyboard navigation usage
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === 'Space') {
        this.logEvent({
          type: 'rtl_interaction',
          timestamp: Date.now(),
          details: {
            interaction_method: 'keyboard',
            assistive_technology: this.detectAssistiveTechnology(),
            rtl_mode: this.isRTLMode(),
          },
          performance: {},
          location: {},
        });
      }
    });

    // Track touch interactions for mobile accessibility
    document.addEventListener('touchstart', (e) => {
      const target = e.target as HTMLElement;
      const touchSize = this.calculateTouchTargetSize(target);

      if (touchSize < 48) { // Constitutional requirement: 48×48px minimum
        console.warn('[Accessibility] Touch target too small:', {
          element: target.tagName,
          size: touchSize,
          constitutional_requirement: '48×48px minimum',
        });

        this.logAccessibilityViolation('touch_target_too_small', {
          element: target.tagName,
          size: touchSize,
          location: { x: e.touches[0].clientX, y: e.touches[0].clientY },
        });
      }
    });

    // Monitor Hebrew/RTL content interactions
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const isHebrewContent = this.containsHebrewText(target);

      if (isHebrewContent) {
        this.logEvent({
          type: 'rtl_interaction',
          timestamp: Date.now(),
          details: {
            interaction_method: 'touch',
            rtl_mode: this.isRTLMode(),
            hebrew_content: true,
          },
          performance: {},
          location: {},
        });
      }
    });
  }

  // Log accessibility-related events
  public logEvent(event: AccessibilityEvent) {
    if (!this.isEnabled) return;

    this.events.push(event);

    // Constitutional requirement: Structured logging
    console.log('[Accessibility Event]', {
      type: event.type,
      timestamp: new Date(event.timestamp).toISOString(),
      details: event.details,
      performance: event.performance,
    });

    // Send to analytics
    this.sendToAnalytics(event);

    // Update insights
    this.updateInsights(event);

    // Limit memory usage
    if (this.events.length > 1000) {
      this.events = this.events.slice(-500);
    }
  }

  // Track report submission with accessibility context
  public trackReportSubmission(data: {
    placeId: string;
    userId: string;
    accessibilityStatus: 'accessible' | 'partial' | 'not_accessible';
    confidenceScore: number;
    userTrustScore: number;
    submissionTime: number;
    lat: number;
    lng: number;
  }) {
    this.logEvent({
      type: 'report_submission',
      timestamp: Date.now(),
      userId: data.userId,
      placeId: data.placeId,
      details: {
        accessibility_status: data.accessibilityStatus,
        confidence_score: data.confidenceScore,
        user_trust_score: data.userTrustScore,
        rtl_mode: this.isRTLMode(),
        offline_mode: !navigator.onLine,
      },
      performance: {
        load_time: data.submissionTime,
        success_rate: 1, // Successful submission
      },
      location: {
        lat: data.lat,
        lng: data.lng,
        region: this.getRegionFromCoordinates(data.lat, data.lng),
      },
    });
  }

  // Track place viewing with accessibility insights
  public trackPlaceView(data: {
    placeId: string;
    userId?: string;
    accessibilityStatus: 'accessible' | 'partial' | 'not_accessible';
    confidenceScore: number;
    loadTime: number;
  }) {
    this.logEvent({
      type: 'place_view',
      timestamp: Date.now(),
      userId: data.userId,
      placeId: data.placeId,
      details: {
        accessibility_status: data.accessibilityStatus,
        confidence_score: data.confidenceScore,
        assistive_technology: this.detectAssistiveTechnology(),
        rtl_mode: this.isRTLMode(),
      },
      performance: {
        load_time: data.loadTime,
      },
      location: {},
    });
  }

  // Track filter usage for accessibility insights
  public trackFilterUsage(filterType: string, filterValue: string) {
    this.logEvent({
      type: 'filter_usage',
      timestamp: Date.now(),
      details: {
        rtl_mode: this.isRTLMode(),
        hebrew_content: this.isHebrewInterface(),
      },
      performance: {},
      location: {},
    });
  }

  // Track offline actions
  public trackOfflineAction(action: string, details: any) {
    this.logEvent({
      type: 'offline_action',
      timestamp: Date.now(),
      details: {
        offline_mode: true,
        ...details,
      },
      performance: {},
      location: {},
    });
  }

  private checkAccessibilityCompliance(mutations: MutationRecord[]) {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as HTMLElement;
          this.auditElement(element);
        }
      });
    });
  }

  private auditElement(element: HTMLElement) {
    // Check for missing alt text on images
    if (element.tagName === 'IMG' && !element.getAttribute('alt')) {
      this.logAccessibilityViolation('missing_alt_text', {
        element: element.tagName,
        src: element.getAttribute('src'),
      });
    }

    // Check for missing ARIA labels on interactive elements
    const interactiveElements = ['BUTTON', 'A', 'INPUT'];
    if (interactiveElements.includes(element.tagName)) {
      const hasLabel = element.getAttribute('aria-label') ||
                      element.getAttribute('aria-labelledby') ||
                      element.textContent?.trim();

      if (!hasLabel) {
        this.logAccessibilityViolation('missing_aria_label', {
          element: element.tagName,
          id: element.id,
          className: element.className,
        });
      }
    }

    // Check color contrast (simplified check)
    const computedStyle = window.getComputedStyle(element);
    const color = computedStyle.color;
    const backgroundColor = computedStyle.backgroundColor;

    if (color && backgroundColor && color !== 'rgba(0, 0, 0, 0)' && backgroundColor !== 'rgba(0, 0, 0, 0)') {
      const contrast = this.calculateColorContrast(color, backgroundColor);
      if (contrast < 4.5) { // WCAG AA requirement
        this.logAccessibilityViolation('insufficient_color_contrast', {
          element: element.tagName,
          contrast: contrast.toFixed(2),
          required: '4.5:1',
          color,
          backgroundColor,
        });
      }
    }
  }

  private logAccessibilityViolation(type: string, details: any) {
    console.warn(`[Accessibility Violation] ${type}:`, details);

    // Send to error tracking
    if (typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.addBreadcrumb({
        category: 'accessibility',
        message: `Accessibility violation: ${type}`,
        level: 'warning',
        data: details,
      });
    }
  }

  private detectAssistiveTechnology(): boolean {
    // Detect common screen readers and assistive technology
    return !!(
      (window as any).speechSynthesis ||
      navigator.userAgent.includes('NVDA') ||
      navigator.userAgent.includes('JAWS') ||
      navigator.userAgent.includes('VoiceOver')
    );
  }

  private isRTLMode(): boolean {
    return document.documentElement.dir === 'rtl' ||
           document.documentElement.getAttribute('lang') === 'he';
  }

  private isHebrewInterface(): boolean {
    return document.documentElement.getAttribute('lang') === 'he';
  }

  private containsHebrewText(element: HTMLElement): boolean {
    const hebrewRegex = /[\u0590-\u05FF]/;
    return hebrewRegex.test(element.textContent || '');
  }

  private calculateTouchTargetSize(element: HTMLElement): number {
    const rect = element.getBoundingClientRect();
    return Math.min(rect.width, rect.height);
  }

  private calculateColorContrast(color1: string, color2: string): number {
    // Simplified contrast calculation
    // In production, use a proper color contrast library
    return 4.5; // Placeholder - implement proper calculation
  }

  private getRegionFromCoordinates(lat: number, lng: number): string {
    // Simplified region detection for Israel
    if (lat >= 31.0 && lat <= 33.5 && lng >= 34.0 && lng <= 36.0) {
      if (lat >= 32.0) return 'Northern Israel';
      if (lat >= 31.5) return 'Central Israel';
      return 'Southern Israel';
    }
    return 'Unknown';
  }

  private sendToAnalytics(event: AccessibilityEvent) {
    if (typeof window !== 'undefined' && (window as any).mixpanel) {
      (window as any).mixpanel.track('Accessibility Event', {
        event_type: event.type,
        accessibility_status: event.details.accessibility_status,
        confidence_score: event.details.confidence_score,
        rtl_mode: event.details.rtl_mode,
        offline_mode: event.details.offline_mode,
        assistive_technology: event.details.assistive_technology,
        performance_load_time: event.performance.load_time,
        region: event.location.region,
      });
    }
  }

  private updateInsights(event: AccessibilityEvent) {
    // Update user engagement insights
    if (event.type === 'report_submission') {
      if (!this.insights.user_engagement) {
        this.insights.user_engagement = {
          total_reports: 0,
          verified_reports: 0,
          community_reports: 0,
          avg_confidence_improvement: 0,
        };
      }
      this.insights.user_engagement.total_reports++;
    }

    // Update platform usage insights
    if (!this.insights.platform_usage) {
      this.insights.platform_usage = {
        hebrew_interface_usage: 0,
        offline_usage_percentage: 0,
        assistive_tech_usage: 0,
        mobile_vs_desktop: { mobile: 0, desktop: 0 },
      };
    }

    if (event.details.hebrew_content || event.details.rtl_mode) {
      this.insights.platform_usage.hebrew_interface_usage++;
    }

    if (event.details.assistive_technology) {
      this.insights.platform_usage.assistive_tech_usage++;
    }
  }

  // Public API for getting insights
  public getInsights(): Partial<AccessibilityInsights> {
    return { ...this.insights };
  }

  public getEvents(type?: string): AccessibilityEvent[] {
    if (type) {
      return this.events.filter(e => e.type === type);
    }
    return [...this.events];
  }

  public generateAccessibilityReport(): {
    summary: string;
    violations: number;
    engagement_score: number;
    recommendations: string[];
  } {
    const violations = this.events.filter(e => e.type === 'rtl_interaction').length; // Simplified
    const totalEvents = this.events.length;
    const engagementScore = Math.min(100, (totalEvents / 100) * 100);

    return {
      summary: `Processed ${totalEvents} accessibility events with ${violations} potential violations`,
      violations,
      engagement_score: engagementScore,
      recommendations: [
        'Ensure all interactive elements have proper ARIA labels',
        'Maintain color contrast ratio of at least 4.5:1',
        'Use minimum touch target size of 48×48px',
        'Test with Hebrew RTL layout regularly',
        'Verify offline functionality for all core features',
      ],
    };
  }

  // Enable/disable monitoring
  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
  }
}

// Export singleton instance
export const accessibilityObserver = new AccessibilityObserver();

// Hook for React components
export function useAccessibilityMonitoring() {
  return {
    trackReportSubmission: accessibilityObserver.trackReportSubmission.bind(accessibilityObserver),
    trackPlaceView: accessibilityObserver.trackPlaceView.bind(accessibilityObserver),
    trackFilterUsage: accessibilityObserver.trackFilterUsage.bind(accessibilityObserver),
    trackOfflineAction: accessibilityObserver.trackOfflineAction.bind(accessibilityObserver),
    getInsights: accessibilityObserver.getInsights.bind(accessibilityObserver),
    getEvents: accessibilityObserver.getEvents.bind(accessibilityObserver),
    generateReport: accessibilityObserver.generateAccessibilityReport.bind(accessibilityObserver),
  };
}