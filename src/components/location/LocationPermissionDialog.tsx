'use client'

/**
 * Hebrew Location Permission Dialog Component
 *
 * Matches the design shown in the user's image with:
 * - Beautiful phone illustration with map
 * - Hebrew text with proper RTL support
 * - Clean modal design with rounded corners
 * - Two action buttons (Allow/Later)
 * - Accessibility compliant
 */

import React, { useState, useEffect } from 'react'

export interface LocationPermissionState {
  status: 'unknown' | 'granted' | 'denied' | 'prompt'
  position: GeolocationPosition | null
  error: string | null
}

interface LocationPermissionDialogProps {
  isOpen: boolean
  onAllow: () => void
  onLater: () => void
  onClose: () => void
  className?: string
}

export function LocationPermissionDialog({
  isOpen,
  onAllow,
  onLater,
  onClose,
  className = ''
}: LocationPermissionDialogProps) {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        {/* Dialog Container */}
        <div
          className={`bg-white rounded-3xl shadow-2xl max-w-sm w-full mx-auto transform transition-all duration-300 ${className}`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-dialog-title"
          aria-describedby="location-dialog-description"
        >
          {/* Illustration Section */}
          <div className="pt-8 pb-6 px-8 text-center">
            {/* Phone with Map Illustration */}
            <div className="relative mx-auto mb-6 w-32 h-40">
              {/* Background Circle */}
              <div className="absolute inset-0 bg-blue-100 rounded-full w-40 h-40 -top-4 -left-4 opacity-30"></div>

              {/* Phone Frame */}
              <div className="relative bg-gray-900 rounded-3xl p-1 shadow-xl">
                {/* Screen */}
                <div className="bg-white rounded-2xl h-full relative overflow-hidden">
                  {/* Map Background */}
                  <div className="absolute inset-0 bg-gradient-to-br from-green-100 via-blue-100 to-orange-100"></div>

                  {/* Map Elements */}
                  <div className="absolute inset-2">
                    {/* Roads */}
                    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 120">
                      <path d="M10 20 Q50 10 90 30" stroke="#e5e7eb" strokeWidth="3" fill="none"/>
                      <path d="M20 50 Q60 40 80 70" stroke="#e5e7eb" strokeWidth="2" fill="none"/>
                      <path d="M30 80 Q50 85 70 90" stroke="#e5e7eb" strokeWidth="2" fill="none"/>
                    </svg>

                    {/* Location Pin */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                      <div className="bg-blue-500 rounded-full w-4 h-4 relative animate-pulse">
                        <div className="absolute inset-0 bg-blue-400 rounded-full animate-ping"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    </div>
                  </div>

                  {/* Accessibility Icons */}
                  <div className="absolute top-4 right-3 text-xs">
                    <div className="bg-green-500 text-white rounded-full w-4 h-4 flex items-center justify-center mb-1">
                      <span>♿</span>
                    </div>
                    <div className="bg-orange-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
                      <span>⚠️</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hand holding phone */}
              <div className="absolute -bottom-3 -right-2 text-6xl rotate-12 opacity-80">
                🤚🏽
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="px-8 pb-8 text-center">
            {/* Title */}
            <h2
              id="location-dialog-title"
              className="text-2xl font-bold text-gray-900 hebrew-text mb-4"
              dir="rtl"
            >
              הפעלת שירותי מיקום
            </h2>

            {/* Description */}
            <p
              id="location-dialog-description"
              className="text-gray-600 hebrew-text leading-relaxed mb-8 text-lg"
              dir="rtl"
            >
              הרשאת מיקום נחוצה כדי להציג<br />
              תוצאות רלוונטיות סביבך
            </p>

            {/* Action Buttons */}
            <div className="flex gap-4" dir="rtl">
              {/* Allow Button */}
              <button
                onClick={onAllow}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-4 px-6 rounded-2xl transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200 hebrew-text text-lg shadow-lg"
                aria-label="אפשר גישה למיקום"
              >
                הפעלה
              </button>

              {/* Later Button */}
              <button
                onClick={onLater}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-4 px-6 rounded-2xl transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 hebrew-text text-lg"
                aria-label="אפשר מאוחר יותר"
              >
                מאוחר יותר
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * Custom Hook for Location Permission Management
 */
export function useLocationPermission() {
  const [state, setState] = useState<LocationPermissionState>({
    status: 'unknown',
    position: null,
    error: null
  })
  const [showDialog, setShowDialog] = useState(false)

  // Check current permission status
  useEffect(() => {
    if ('geolocation' in navigator && 'permissions' in navigator) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setState(prev => ({ ...prev, status: result.state as any }))
      })
    }
  }, [])

  const requestPermission = async (): Promise<LocationPermissionState> => {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        const errorState = {
          status: 'denied' as const,
          position: null,
          error: 'Geolocation is not supported by this browser'
        }
        setState(errorState)
        resolve(errorState)
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const successState = {
            status: 'granted' as const,
            position,
            error: null
          }
          setState(successState)
          resolve(successState)
        },
        (error) => {
          let errorMessage = 'Location access denied'
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied by user'
              break
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable'
              break
            case error.TIMEOUT:
              errorMessage = 'Location request timed out'
              break
          }

          const errorState = {
            status: 'denied' as const,
            position: null,
            error: errorMessage
          }
          setState(errorState)
          resolve(errorState)
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      )
    })
  }

  const showPermissionDialog = () => setShowDialog(true)
  const hidePermissionDialog = () => setShowDialog(false)

  const handleAllow = async () => {
    hidePermissionDialog()
    await requestPermission()
  }

  const handleLater = () => {
    hidePermissionDialog()
  }

  return {
    ...state,
    showDialog,
    showPermissionDialog,
    hidePermissionDialog,
    requestPermission,
    handleAllow,
    handleLater
  }
}