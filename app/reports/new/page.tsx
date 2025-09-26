'use client'

/**
 * New Report Page
 *
 * Features:
 * - 3-step report submission process
 * - Photo upload with validation
 * - Offline queuing with background sync
 * - Hebrew/RTL interface
 * - GPS location capture
 */

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ReportForm } from '../../../src/components/reporting/ReportForm'
import { getCategoryById } from '../../../src/lib/categories'
import { offlineQueue } from '@/lib/services/offline-queue'

interface LocationData {
  lat: number
  lng: number
  accuracy?: number
}

interface ReportSubmissionData {
  placeId?: string
  placeName?: string
  category?: string
  status: 'accessible' | 'partial' | 'not-accessible'
  photos: File[]
  note: string
  location?: LocationData
}

export default function NewReportPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [location, setLocation] = useState<LocationData | null>(null)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [isLoadingLocation, setIsLoadingLocation] = useState(true)

  // Extract query parameters
  const placeId = searchParams.get('place')
  const placeName = searchParams.get('name')
  const categoryId = searchParams.get('category')
  const subcategoryId = searchParams.get('subcategory')

  const category = categoryId ? getCategoryById(categoryId) : null
  const subcategory = subcategoryId ? getCategoryById(subcategoryId) : null

  // ==========================================================================
  // Location Handling
  // ==========================================================================

  useEffect(() => {
    const getCurrentLocation = async () => {
      if (!navigator.geolocation) {
        setLocationError('הדפדפן לא תומך בקביעת מיקום')
        setIsLoadingLocation(false)
        return
      }

      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
          })
        })

        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        })
        setLocationError(null)
      } catch (error) {
        console.error('Location error:', error)
        setLocationError('לא ניתן לקבוע את המיקום הנוכחי')

        // Use default Tel Aviv location
        setLocation({
          lat: 32.0853,
          lng: 34.7818
        })
      } finally {
        setIsLoadingLocation(false)
      }
    }

    getCurrentLocation()
  }, [])

  // ==========================================================================
  // Form Handlers
  // ==========================================================================

  const handleSubmit = useCallback(async (data: ReportSubmissionData) => {
    console.log('Submitting report:', data)

    try {
      // Prepare report data
      const reportData = {
        place_id: data.placeId,
        place_name: data.placeName || 'מקום חדש',
        address: '', // Can be geocoded from lat/lng
        category: data.category || 'general',
        lat: location?.lat || 32.0853,
        lng: location?.lng || 34.7818,
        accessibility_status: data.status,
        description: data.note,
        // photo_url would be handled after upload
      }

      // Use offline queue for submission
      const result = await offlineQueue.addReport(reportData)

      if (result.queued) {
        // Report was queued for offline sync
        console.log('Report queued for offline sync:', result.id)
        router.push('/reports/success?queued=true')
      } else {
        // Report was submitted successfully
        console.log('Report submitted successfully:', result.id)
        router.push('/reports/success')
      }
    } catch (error) {
      console.error('Report submission failed:', error)
      throw new Error('שליחת הדיווח נכשלה')
    }
  }, [location, router])

  const handleCancel = useCallback(() => {
    if (categoryId) {
      router.push(`/categories/${categoryId}`)
    } else {
      router.push('/')
    }
  }, [categoryId, router])

  // ==========================================================================
  // Render
  // ==========================================================================

  if (isLoadingLocation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-accessible-500 border-t-transparent mx-auto mb-4"></div>
          <h2 className="text-lg font-medium text-gray-900 hebrew-text mb-2">
            מכין דיווח חדש
          </h2>
          <p className="text-gray-600 hebrew-text">
            מקבל מיקום נוכחי...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {locationError && (
        <div className="bg-yellow-50 border-b border-yellow-200 p-4">
          <div className="max-w-md mx-auto text-center">
            <div className="flex items-center justify-center gap-2">
              <div className="text-yellow-600">⚠️</div>
              <p className="text-yellow-800 hebrew-text text-sm">
                {locationError}
              </p>
            </div>
          </div>
        </div>
      )}

      <ReportForm
        placeId={placeId || undefined}
        placeName={placeName || (subcategory || category)?.nameHebrew}
        category={categoryId || undefined}
        initialLocation={location || undefined}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
    </div>
  )
}