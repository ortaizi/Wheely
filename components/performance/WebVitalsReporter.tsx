/**
 * Web Vitals Reporter Component
 * Client-side component that initializes Web Vitals monitoring
 * Part of T070: Performance monitoring setup with Web Vitals
 */

'use client'

import { useEffect } from 'react'
import { initWebVitalsMonitoring } from '@/lib/performance/web-vitals'

export function WebVitalsReporter() {
  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return

    // Initialize Web Vitals monitoring
    initWebVitalsMonitoring()

    // Add performance observer for debugging in development
    if (process.env.NODE_ENV === 'development') {
      // Monitor Long Tasks (>50ms) that could affect performance
      if ('PerformanceObserver' in window) {
        try {
          const longTaskObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.duration > 50) {
                console.warn(
                  `⚡ Long Task detected: ${entry.duration.toFixed(2)}ms`,
                  `at ${new Date(entry.startTime + performance.timeOrigin).toLocaleTimeString()}`
                )
              }
            }
          })

          longTaskObserver.observe({ entryTypes: ['longtask'] })

          // Monitor large layout shifts in real-time
          const layoutShiftObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.value > 0.1) {
                console.warn(
                  `📐 Large Layout Shift: ${entry.value.toFixed(4)}`,
                  `Sources:`, (entry as any).sources
                )
              }
            }
          })

          layoutShiftObserver.observe({ entryTypes: ['layout-shift'] })

          // Monitor navigation timing for development insights
          window.addEventListener('load', () => {
            setTimeout(() => {
              const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
              if (navigation) {
                const metrics = {
                  'DNS Lookup': navigation.domainLookupEnd - navigation.domainLookupStart,
                  'TCP Connect': navigation.connectEnd - navigation.connectStart,
                  'Request/Response': navigation.responseEnd - navigation.requestStart,
                  'DOM Processing': navigation.domContentLoadedEventEnd - navigation.responseEnd,
                  'Load Complete': navigation.loadEventEnd - navigation.loadEventStart,
                  'Total Time': navigation.loadEventEnd - navigation.navigationStart
                }

                console.group('🚀 Page Load Performance')
                Object.entries(metrics).forEach(([name, value]) => {
                  const color = value > 1000 ? 'color: red' : value > 500 ? 'color: orange' : 'color: green'
                  console.log(`%c${name}: ${value.toFixed(2)}ms`, color)
                })
                console.groupEnd()
              }
            }, 100)
          })

          // Cleanup observers on unmount
          return () => {
            longTaskObserver.disconnect()
            layoutShiftObserver.disconnect()
          }
        } catch (error) {
          console.warn('Performance Observer not supported:', error)
        }
      }
    }
  }, [])

  // This component doesn't render anything visible
  return null
}

/**
 * Development Performance Debug Panel
 * Shows real-time performance metrics during development
 */
export function PerformanceDebugPanel() {
  if (process.env.NODE_ENV !== 'development') return null

  return (
    <div
      style={{
        position: 'fixed',
        top: '10px',
        right: '10px',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '10px',
        borderRadius: '5px',
        fontSize: '12px',
        fontFamily: 'monospace',
        zIndex: 9999,
        maxWidth: '300px'
      }}
    >
      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
        🚀 Performance Monitor
      </div>
      <div style={{ fontSize: '10px', opacity: 0.8 }}>
        Check browser console for detailed Web Vitals metrics
      </div>
    </div>
  )
}