/**
 * Performance Dashboard Component
 * Admin interface for viewing Web Vitals performance data
 * Part of T070: Performance monitoring setup with Web Vitals
 */

'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

interface PerformanceMetric {
  metric_name: string
  total_measurements: number
  average_value: number
  min_value: number
  max_value: number
  p95_value: number
  good_count: number
  needs_improvement_count: number
  poor_count: number
  good_percentage: number
  poor_percentage: number
}

interface PerformanceData {
  summary: PerformanceMetric[]
  pwa_comparison: Array<{
    metric_name: string
    pwa_average: number
    non_pwa_average: number
    pwa_good_percentage: number
    non_pwa_good_percentage: number
    performance_improvement: number
  }>
}

const METRIC_DESCRIPTIONS = {
  LCP: 'Largest Contentful Paint - Time until the largest content element becomes visible',
  FID: 'First Input Delay - Time from first user interaction to browser response',
  CLS: 'Cumulative Layout Shift - Visual stability score (lower is better)',
  FCP: 'First Contentful Paint - Time until first content appears',
  TTFB: 'Time to First Byte - Server response time',
  INP: 'Interaction to Next Paint - Responsiveness to user interactions'
} as const

const METRIC_THRESHOLDS = {
  LCP: { good: 2500, poor: 4000, unit: 'ms' },
  FID: { good: 100, poor: 300, unit: 'ms' },
  CLS: { good: 0.1, poor: 0.25, unit: '' },
  FCP: { good: 1800, poor: 3000, unit: 'ms' },
  TTFB: { good: 800, poor: 1800, unit: 'ms' },
  INP: { good: 200, poor: 500, unit: 'ms' }
} as const

function getMetricRating(value: number, metric: keyof typeof METRIC_THRESHOLDS): 'good' | 'needs-improvement' | 'poor' {
  const threshold = METRIC_THRESHOLDS[metric]
  if (value <= threshold.good) return 'good'
  if (value <= threshold.poor) return 'needs-improvement'
  return 'poor'
}

function MetricCard({ metric }: { metric: PerformanceMetric }) {
  const rating = getMetricRating(metric.average_value, metric.metric_name as keyof typeof METRIC_THRESHOLDS)
  const threshold = METRIC_THRESHOLDS[metric.metric_name as keyof typeof METRIC_THRESHOLDS]

  const ratingColors = {
    good: 'text-green-600 bg-green-50',
    'needs-improvement': 'text-yellow-600 bg-yellow-50',
    poor: 'text-red-600 bg-red-50'
  }

  return (
    <Card className="relative">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center justify-between">
          <span>{metric.metric_name}</span>
          <span className={`px-2 py-1 rounded text-xs ${ratingColors[rating]}`}>
            {rating.replace('-', ' ')}
          </span>
        </CardTitle>
        <p className="text-xs text-gray-600 mt-1">
          {METRIC_DESCRIPTIONS[metric.metric_name as keyof typeof METRIC_DESCRIPTIONS]}
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Average Value */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Average</span>
              <span className="font-semibold">
                {metric.average_value.toFixed(metric.metric_name === 'CLS' ? 3 : 0)}
                {threshold.unit}
              </span>
            </div>
          </div>

          {/* Performance Distribution */}
          <div>
            <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
              <span>Distribution</span>
              <span>{metric.total_measurements} samples</span>
            </div>
            <div className="flex h-2 rounded-full overflow-hidden bg-gray-200">
              <div
                className="bg-green-500"
                style={{ width: `${metric.good_percentage}%` }}
              />
              <div
                className="bg-yellow-500"
                style={{
                  width: `${((metric.needs_improvement_count / metric.total_measurements) * 100)}%`
                }}
              />
              <div
                className="bg-red-500"
                style={{ width: `${metric.poor_percentage}%` }}
              />
            </div>
            <div className="flex justify-between text-xs mt-1">
              <span className="text-green-600">{metric.good_percentage.toFixed(1)}% good</span>
              <span className="text-red-600">{metric.poor_percentage.toFixed(1)}% poor</span>
            </div>
          </div>

          {/* Min/Max Values */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-gray-600">Min:</span>
              <span className="ml-1 font-medium">
                {metric.min_value.toFixed(metric.metric_name === 'CLS' ? 3 : 0)}{threshold.unit}
              </span>
            </div>
            <div>
              <span className="text-gray-600">P95:</span>
              <span className="ml-1 font-medium">
                {metric.p95_value.toFixed(metric.metric_name === 'CLS' ? 3 : 0)}{threshold.unit}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function PWAComparisonCard({ comparison }: { comparison: PerformanceData['pwa_comparison'] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">PWA vs Regular Web Performance</CardTitle>
        <p className="text-sm text-gray-600">
          Comparing performance metrics between PWA and regular web usage
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {comparison.map((metric) => (
            <div key={metric.metric_name} className="border-b border-gray-100 pb-3 last:border-b-0">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium">{metric.metric_name}</h4>
                <span className={`text-sm px-2 py-1 rounded ${
                  metric.performance_improvement > 0
                    ? 'text-green-600 bg-green-50'
                    : 'text-red-600 bg-red-50'
                }`}>
                  {metric.performance_improvement > 0 ? '+' : ''}
                  {metric.performance_improvement.toFixed(1)}% improvement
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-600">PWA Average</div>
                  <div className="font-semibold">
                    {metric.pwa_average?.toFixed(0) || 'N/A'}
                    {METRIC_THRESHOLDS[metric.metric_name as keyof typeof METRIC_THRESHOLDS]?.unit}
                  </div>
                  <div className="text-xs text-green-600">
                    {metric.pwa_good_percentage?.toFixed(1) || 0}% good scores
                  </div>
                </div>
                <div>
                  <div className="text-gray-600">Regular Web Average</div>
                  <div className="font-semibold">
                    {metric.non_pwa_average?.toFixed(0) || 'N/A'}
                    {METRIC_THRESHOLDS[metric.metric_name as keyof typeof METRIC_THRESHOLDS]?.unit}
                  </div>
                  <div className="text-xs text-green-600">
                    {metric.non_pwa_good_percentage?.toFixed(1) || 0}% good scores
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function PerformanceDashboard() {
  const [data, setData] = useState<PerformanceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState('24')

  useEffect(() => {
    async function fetchPerformanceData() {
      try {
        setLoading(true)

        // Fetch performance summary
        const summaryResponse = await fetch(`/api/performance/web-vitals?hours=${timeRange}`)
        if (!summaryResponse.ok) throw new Error('Failed to fetch performance data')

        const summaryData = await summaryResponse.json()

        // Fetch PWA comparison data (this would typically be a separate endpoint)
        // For now, we'll use the same data structure

        setData({
          summary: Object.values(summaryData.summary || {}),
          pwa_comparison: [] // Would be populated from a separate API call
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load performance data')
      } finally {
        setLoading(false)
      }
    }

    fetchPerformanceData()
  }, [timeRange])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-200 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-2">⚠️ Error loading performance data</div>
        <div className="text-sm text-gray-600">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Performance Dashboard</h1>
          <p className="text-gray-600">Real-time Web Vitals monitoring for Rolly PWA</p>
        </div>

        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
        >
          <option value="1">Last hour</option>
          <option value="24">Last 24 hours</option>
          <option value="168">Last week</option>
          <option value="720">Last 30 days</option>
        </select>
      </div>

      {/* Core Web Vitals Metrics */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Core Web Vitals</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.summary
            ?.filter(metric => ['LCP', 'FID', 'CLS', 'INP'].includes(metric.metric_name))
            .map((metric) => (
              <MetricCard key={metric.metric_name} metric={metric} />
            ))}
        </div>
      </div>

      {/* Additional Performance Metrics */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Additional Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data?.summary
            ?.filter(metric => ['FCP', 'TTFB'].includes(metric.metric_name))
            .map((metric) => (
              <MetricCard key={metric.metric_name} metric={metric} />
            ))}
        </div>
      </div>

      {/* PWA Performance Comparison */}
      {data?.pwa_comparison && data.pwa_comparison.length > 0 && (
        <PWAComparisonCard comparison={data.pwa_comparison} />
      )}

      {/* Performance Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Optimization Tips</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-2">
          <div>• <strong>LCP &lt; 2.5s:</strong> Optimize images, use CDN, enable caching</div>
          <div>• <strong>FID/INP &lt; 100ms:</strong> Minimize JavaScript, use code splitting</div>
          <div>• <strong>CLS &lt; 0.1:</strong> Set image dimensions, avoid dynamic content insertion</div>
          <div>• <strong>TTFB &lt; 800ms:</strong> Optimize server response, use edge caching</div>
        </CardContent>
      </Card>
    </div>
  )
}