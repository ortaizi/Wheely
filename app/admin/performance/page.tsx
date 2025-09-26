/**
 * Admin Performance Page
 * Shows Web Vitals performance dashboard for monitoring app performance
 * Part of T070: Performance monitoring setup with Web Vitals
 */

import { PerformanceDashboard } from '@/components/performance/PerformanceDashboard'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Performance Dashboard - Rolly Admin',
  description: 'Real-time Web Vitals and performance monitoring for Rolly PWA',
  robots: 'noindex, nofollow' // Admin pages should not be indexed
}

export default function AdminPerformancePage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <PerformanceDashboard />
      </div>
    </div>
  )
}