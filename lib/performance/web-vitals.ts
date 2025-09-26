/**
 * Web Vitals Performance Monitoring
 * Real-time tracking of Core Web Vitals with reporting
 * Supports PWA performance requirements: <3s loads, 90+ Lighthouse scores
 */

import { onCLS, onFCP, onLCP, onTTFB, onINP } from 'web-vitals'

// Performance thresholds based on Google's recommendations
const THRESHOLDS = {
  // Core Web Vitals
  LCP: { good: 2500, poor: 4000 }, // Largest Contentful Paint (ms)
  FID: { good: 100, poor: 300 },   // First Input Delay (ms)
  CLS: { good: 0.1, poor: 0.25 },  // Cumulative Layout Shift (score)

  // Additional metrics
  FCP: { good: 1800, poor: 3000 }, // First Contentful Paint (ms)
  TTFB: { good: 800, poor: 1800 }, // Time to First Byte (ms)
  INP: { good: 200, poor: 500 },   // Interaction to Next Paint (ms)
} as const

// Metric names for type safety
export type MetricName = keyof typeof THRESHOLDS

// Performance score calculation
type PerformanceLevel = 'good' | 'needs-improvement' | 'poor'

function getPerformanceLevel(value: number, metric: MetricName): PerformanceLevel {
  const threshold = THRESHOLDS[metric]
  if (value <= threshold.good) return 'good'
  if (value <= threshold.poor) return 'needs-improvement'
  return 'poor'
}

// Web Vitals data structure
export interface WebVitalData {
  name: MetricName
  value: number
  rating: PerformanceLevel
  delta: number
  id: string
  navigationType: string
  timestamp: number
  // Additional context for debugging
  url: string
  userAgent: string
  connectionType?: string
  deviceMemory?: number
  // PWA specific metrics
  isStandalone?: boolean
  isOnline: boolean
}

// Performance reporting interface
export interface PerformanceReporter {
  reportMetric(data: WebVitalData): void
  reportError(error: Error, context?: Record<string, any>): void
}

// Analytics integration (e.g., Google Analytics, Mixpanel)
class AnalyticsReporter implements PerformanceReporter {
  private enabled: boolean = true

  constructor() {
    // Only enable in production or when explicitly requested
    this.enabled = process.env.NODE_ENV === 'production' ||
                   process.env.NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING === 'true'
  }

  reportMetric(data: WebVitalData): void {
    if (!this.enabled) return

    // Report to multiple analytics services
    this.reportToConsole(data)
    this.reportToAnalytics(data)
    this.reportToSupabase(data)
  }

  reportError(error: Error, context?: Record<string, any>): void {
    if (!this.enabled) return

    console.error('Performance monitoring error:', error, context)

    // Report errors to error tracking service (e.g., Sentry)
    if (typeof window !== 'undefined' && 'gtag' in window) {
      ;(window as any).gtag('event', 'exception', {
        description: error.message,
        fatal: false,
        custom_map: { performance_context: JSON.stringify(context || {}) }
      })
    }
  }

  private reportToConsole(data: WebVitalData): void {
    const emoji = data.rating === 'good' ? '✅' : data.rating === 'needs-improvement' ? '⚠️' : '❌'
    console.log(
      `${emoji} ${data.name}: ${data.value}ms (${data.rating})`,
      `- Page: ${data.url}`,
      `- Online: ${data.isOnline}`,
      `- PWA: ${data.isStandalone || false}`
    )
  }

  private reportToAnalytics(data: WebVitalData): void {
    // Google Analytics 4 reporting
    if (typeof window !== 'undefined' && 'gtag' in window) {
      ;(window as any).gtag('event', data.name, {
        event_category: 'Web Vitals',
        event_label: data.rating,
        value: Math.round(data.value),
        custom_map: {
          metric_rating: data.rating,
          navigation_type: data.navigationType,
          is_pwa: data.isStandalone?.toString() || 'false',
          is_online: data.isOnline.toString(),
          connection_type: data.connectionType || 'unknown'
        }
      })
    }

    // Mixpanel reporting (if available)
    if (typeof window !== 'undefined' && 'mixpanel' in window) {
      ;(window as any).mixpanel.track('Web Vital Measured', {
        metric_name: data.name,
        metric_value: data.value,
        metric_rating: data.rating,
        page_url: data.url,
        is_pwa: data.isStandalone || false,
        is_online: data.isOnline,
        device_memory: data.deviceMemory,
        connection_type: data.connectionType
      })
    }
  }

  private async reportToSupabase(data: WebVitalData): Promise<void> {
    // Only report poor performing metrics to reduce noise
    if (data.rating !== 'poor') return

    try {
      // Send to Supabase for performance monitoring dashboard
      const response = await fetch('/api/performance/web-vitals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          metric_name: data.name,
          metric_value: data.value,
          rating: data.rating,
          page_url: data.url,
          user_agent: data.userAgent,
          connection_type: data.connectionType,
          device_memory: data.deviceMemory,
          is_pwa: data.isStandalone || false,
          is_online: data.isOnline,
          timestamp: new Date(data.timestamp).toISOString()
        })
      })

      if (!response.ok) {
        throw new Error(`Failed to report metrics: ${response.statusText}`)
      }
    } catch (error) {
      // Silently fail - don't disrupt user experience
      console.warn('Failed to report Web Vitals to Supabase:', error)
    }
  }
}

// Singleton reporter instance
const reporter = new AnalyticsReporter()

// Enhanced metric collection with PWA context
function collectMetric(metric: any): WebVitalData {
  const isStandalone = typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
     (window.navigator as any).standalone === true)

  const connectionInfo = typeof navigator !== 'undefined' && 'connection' in navigator
    ? (navigator as any).connection
    : null

  return {
    name: metric.name as MetricName,
    value: metric.value,
    rating: getPerformanceLevel(metric.value, metric.name as MetricName),
    delta: metric.delta,
    id: metric.id,
    navigationType: metric.navigationType || 'unknown',
    timestamp: Date.now(),
    url: typeof window !== 'undefined' ? window.location.href : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    connectionType: connectionInfo?.effectiveType || undefined,
    deviceMemory: typeof navigator !== 'undefined' ? (navigator as any).deviceMemory : undefined,
    isStandalone,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true
  }
}

// Web Vitals monitoring initialization
export function initWebVitalsMonitoring() {
  if (typeof window === 'undefined') return

  try {
    // Core Web Vitals - required for Google ranking
    onCLS((metric) => {
      const data = collectMetric(metric)
      reporter.reportMetric(data)
    })

    // Additional performance metrics
    onFCP((metric) => {
      const data = collectMetric(metric)
      reporter.reportMetric(data)
    })

    onLCP((metric) => {
      const data = collectMetric(metric)
      reporter.reportMetric(data)
    })

    onTTFB((metric) => {
      const data = collectMetric(metric)
      reporter.reportMetric(data)
    })

    // Interaction to Next Paint (replacing FID completely in v5)
    onINP((metric) => {
      const data = collectMetric(metric)
      reporter.reportMetric(data)
    })

    console.log('✅ Web Vitals monitoring initialized')
  } catch (error) {
    reporter.reportError(error as Error, {
      context: 'initWebVitalsMonitoring',
      userAgent: navigator?.userAgent
    })
  }
}

// Performance budget monitoring for development
export function checkPerformanceBudget(metric: WebVitalData): boolean {
  const budget = {
    LCP: 2500,  // Target: <2.5s for accessible loading
    FID: 100,   // Target: <100ms for responsive interaction
    CLS: 0.1,   // Target: <0.1 for visual stability
    FCP: 1800,  // Target: <1.8s for perceived performance
    TTFB: 800,  // Target: <800ms for server response
    INP: 200,   // Target: <200ms for interaction responsiveness
  }

  const withinBudget = metric.value <= budget[metric.name]

  if (!withinBudget && process.env.NODE_ENV === 'development') {
    console.warn(
      `⚡ Performance budget exceeded for ${metric.name}:`,
      `${metric.value}ms > ${budget[metric.name]}ms budget`,
      `Page: ${metric.url}`
    )
  }

  return withinBudget
}

// Real-time performance monitoring hook for React components
export function useWebVitalsMonitoring() {
  if (typeof window === 'undefined') return null

  const [metrics, setMetrics] = React.useState<WebVitalData[]>([])

  React.useEffect(() => {
    const handleMetric = (metric: any) => {
      const data = collectMetric(metric)
      setMetrics(prev => [...prev, data])

      // Check performance budget in development
      if (process.env.NODE_ENV === 'development') {
        checkPerformanceBudget(data)
      }
    }

    // Collect all Web Vitals
    onCLS(handleMetric)
    onFCP(handleMetric)
    onLCP(handleMetric)
    onTTFB(handleMetric)
    onINP(handleMetric)

    return () => {
      // Cleanup if needed
    }
  }, [])

  return metrics
}

// Performance summary for debugging
export function getPerformanceSummary(): Record<MetricName, { current?: number, rating?: PerformanceLevel }> {
  if (typeof window === 'undefined') return {} as any

  const summary: Record<string, { current?: number, rating?: PerformanceLevel }> = {}

  // Get current performance entries
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
  const paint = performance.getEntriesByType('paint')

  if (navigation) {
    // Calculate TTFB
    const ttfb = navigation.responseStart - navigation.requestStart
    summary.TTFB = {
      current: ttfb,
      rating: getPerformanceLevel(ttfb, 'TTFB')
    }
  }

  // Calculate FCP
  const fcpEntry = paint.find(entry => entry.name === 'first-contentful-paint')
  if (fcpEntry) {
    summary.FCP = {
      current: fcpEntry.startTime,
      rating: getPerformanceLevel(fcpEntry.startTime, 'FCP')
    }
  }

  return summary as Record<MetricName, { current?: number, rating?: PerformanceLevel }>
}

// Export types and utilities
export type { PerformanceReporter, PerformanceLevel }
export { THRESHOLDS, getPerformanceLevel }

// React import for hook
import React from 'react'