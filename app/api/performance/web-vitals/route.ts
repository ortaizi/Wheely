/**
 * Web Vitals API Endpoint
 * Receives and stores performance metrics from client-side monitoring
 * Part of T070: Performance monitoring setup with Web Vitals
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { supabase } from '@/lib/supabase/client'

// Input validation schema
const WebVitalSchema = z.object({
  metric_name: z.enum(['LCP', 'FID', 'CLS', 'FCP', 'TTFB', 'INP']),
  metric_value: z.number().min(0),
  rating: z.enum(['good', 'needs-improvement', 'poor']),
  page_url: z.string().url(),
  user_agent: z.string().optional(),
  connection_type: z.string().optional(),
  device_memory: z.number().optional(),
  is_pwa: z.boolean().default(false),
  is_online: z.boolean().default(true),
  timestamp: z.string().datetime()
})

type WebVitalData = z.infer<typeof WebVitalSchema>

// Rate limiting: Store recent requests in memory (production should use Redis)
const requestCounts = new Map<string, { count: number, resetTime: number }>()
const RATE_LIMIT = 10 // Max requests per minute per IP
const RATE_WINDOW = 60 * 1000 // 1 minute

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const record = requestCounts.get(ip)

  if (!record || now > record.resetTime) {
    requestCounts.set(ip, { count: 1, resetTime: now + RATE_WINDOW })
    return false
  }

  if (record.count >= RATE_LIMIT) {
    return true
  }

  record.count++
  return false
}

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const real = request.headers.get('x-real-ip')
  const ip = forwarded?.split(',')[0] || real || '127.0.0.1'
  return ip.trim()
}

// Performance thresholds for alerting
const ALERT_THRESHOLDS = {
  LCP: 4000,  // Alert if LCP > 4s
  FID: 300,   // Alert if FID > 300ms
  CLS: 0.25,  // Alert if CLS > 0.25
  FCP: 3000,  // Alert if FCP > 3s
  TTFB: 1800, // Alert if TTFB > 1.8s
  INP: 500,   // Alert if INP > 500ms
} as const

async function storeWebVital(data: WebVitalData): Promise<void> {
  try {
    const { error } = await supabase
      .from('web_vitals')
      .insert({
        metric_name: data.metric_name,
        metric_value: data.metric_value,
        rating: data.rating,
        page_url: data.page_url,
        user_agent: data.user_agent,
        connection_type: data.connection_type,
        device_memory: data.device_memory,
        is_pwa: data.is_pwa,
        is_online: data.is_online,
        recorded_at: data.timestamp,
        created_at: new Date().toISOString()
      })

    if (error) {
      console.error('Failed to store Web Vital:', error)
      throw error
    }

    // Check if metric requires alerting
    const threshold = ALERT_THRESHOLDS[data.metric_name as keyof typeof ALERT_THRESHOLDS]
    if (data.metric_value > threshold) {
      console.warn(
        `🚨 Performance Alert: ${data.metric_name} = ${data.metric_value}ms exceeds threshold (${threshold}ms)`,
        `Page: ${data.page_url}`,
        `Rating: ${data.rating}`,
        `PWA: ${data.is_pwa}`,
        `Online: ${data.is_online}`
      )

      // In production, this could trigger alerts via email, Slack, etc.
      await triggerPerformanceAlert(data)
    }
  } catch (error) {
    console.error('Error storing Web Vital:', error)
    throw error
  }
}

async function triggerPerformanceAlert(data: WebVitalData): Promise<void> {
  // Skip alerting in development
  if (process.env.NODE_ENV === 'development') return

  try {
    // Store performance alerts for dashboard
    await supabase
      .from('performance_alerts')
      .insert({
        metric_name: data.metric_name,
        metric_value: data.metric_value,
        threshold_exceeded: ALERT_THRESHOLDS[data.metric_name as keyof typeof ALERT_THRESHOLDS],
        page_url: data.page_url,
        user_agent: data.user_agent,
        is_pwa: data.is_pwa,
        severity: data.rating === 'poor' ? 'high' : 'medium',
        created_at: new Date().toISOString()
      })

    // TODO: Integrate with alerting service (e.g., PagerDuty, Slack)
    // await sendSlackAlert(data)
    // await sendEmailAlert(data)
  } catch (error) {
    console.error('Failed to trigger performance alert:', error)
  }
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientIP = getClientIP(request)
    if (isRateLimited(clientIP)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validatedData = WebVitalSchema.parse(body)

    // Store the web vital data
    await storeWebVital(validatedData)

    // Return success response
    return NextResponse.json(
      {
        success: true,
        message: 'Web Vital recorded successfully',
        data: {
          metric: validatedData.metric_name,
          value: validatedData.metric_value,
          rating: validatedData.rating
        }
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Web Vitals API error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: 'Invalid request data',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint for retrieving performance statistics
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const hours = parseInt(searchParams.get('hours') || '24')
    const metric = searchParams.get('metric')

    // Build query
    let query = supabase
      .from('web_vitals')
      .select('*')
      .gte('created_at', new Date(Date.now() - hours * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })

    if (metric) {
      query = query.eq('metric_name', metric)
    }

    const { data, error } = await query.limit(1000)

    if (error) {
      throw error
    }

    // Calculate summary statistics
    const summary = data?.reduce((acc, vital) => {
      const metricName = vital.metric_name
      if (!acc[metricName]) {
        acc[metricName] = {
          count: 0,
          total: 0,
          good: 0,
          needs_improvement: 0,
          poor: 0,
          min: Infinity,
          max: 0
        }
      }

      const stats = acc[metricName]
      stats.count++
      stats.total += vital.metric_value
      stats[vital.rating.replace('-', '_')]++
      stats.min = Math.min(stats.min, vital.metric_value)
      stats.max = Math.max(stats.max, vital.metric_value)

      return acc
    }, {} as Record<string, any>) || {}

    // Calculate averages and percentages
    Object.values(summary).forEach((stats: any) => {
      stats.average = stats.total / stats.count
      stats.good_percentage = (stats.good / stats.count) * 100
      stats.poor_percentage = (stats.poor / stats.count) * 100
    })

    return NextResponse.json({
      success: true,
      data: data || [],
      summary,
      metadata: {
        hours_requested: hours,
        metric_filter: metric,
        total_records: data?.length || 0
      }
    })

  } catch (error) {
    console.error('Web Vitals GET API error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve performance data' },
      { status: 500 }
    )
  }
}

// OPTIONS for CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}