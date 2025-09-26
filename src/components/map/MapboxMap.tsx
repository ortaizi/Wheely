'use client'

/**
 * Mapbox Map Component with Hebrew/RTL Support
 *
 * Features:
 * - Mapbox GL JS v2.x integration
 * - Hebrew labels and RTL interface
 * - Accessibility markers with color-blind safe indicators
 * - Offline tile caching for PWA support
 * - Touch-friendly controls
 * - Real-time place updates
 */

import React, { useEffect, useRef, useState, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import { AccessibilityPin, AccessibilityStatus } from './AccessibilityPin'

// Import Mapbox CSS
import 'mapbox-gl/dist/mapbox-gl.css'

interface Place {
  id: string
  name: string
  address: string
  coordinates: [number, number] // [lng, lat]
  category: string
  accessibility: AccessibilityStatus
  trustLevel: 'community' | 'verified'
  confidenceScore: number
}

interface MapboxMapProps {
  initialCenter?: [number, number]
  initialZoom?: number
  height?: string
  places?: Place[]
  selectedPlace?: Place | null
  onPlaceSelect?: (place: Place) => void
  onMapMove?: (center: [number, number], zoom: number) => void
  categoryFilter?: string
  accessibilityFilter?: AccessibilityStatus
  className?: string
}

// Default center is Tel Aviv
const DEFAULT_CENTER: [number, number] = [34.7818, 32.0853] // [lng, lat]
const DEFAULT_ZOOM = 13

export function MapboxMap({
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
  height = '400px',
  places = [],
  selectedPlace,
  onPlaceSelect,
  onMapMove,
  categoryFilter,
  accessibilityFilter,
  className
}: MapboxMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())

  // ==========================================================================
  // Map Initialization
  // ==========================================================================

  useEffect(() => {
    if (!mapContainer.current || map.current) return

    // Check if Mapbox token is available
    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
    if (!mapboxToken) {
      setError('Mapbox token not configured')
      return
    }

    mapboxgl.accessToken = mapboxToken

    try {
      // Initialize map with Hebrew support
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v11',
        center: initialCenter,
        zoom: initialZoom,
        maxZoom: 18,
        minZoom: 8,
        // RTL support
        transformRequest: (url, resourceType) => {
          if (resourceType === 'Tile' && url.includes('mapbox.com')) {
            // Enable Hebrew text rendering
            return {
              url: url,
              headers: {
                'Accept-Language': 'he'
              }
            }
          }
          return { url }
        },
        // Accessibility settings
        keyboard: true,
        doubleClickZoom: true,
        touchZoomRotate: true,
        touchPitch: false,
        dragRotate: false, // Disable rotation for simplicity
        pitchWithRotate: false
      })

      // Add navigation controls (top-right for RTL)
      const nav = new mapboxgl.NavigationControl({
        showCompass: false, // Hide compass for cleaner UI
        showZoom: true,
        visualizePitch: false
      })
      map.current.addControl(nav, 'top-left') // Top-left for RTL

      // Add geolocate control
      const geolocate = new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true
        },
        trackUserLocation: true,
        showUserHeading: true,
        fitBoundsOptions: {
          maxZoom: 15
        }
      })
      map.current.addControl(geolocate, 'top-left')

      // Map event listeners
      map.current.on('load', () => {
        setMapLoaded(true)
        setError(null)
      })

      map.current.on('error', (e) => {
        console.error('Mapbox error:', e)
        setError('Map failed to load')
      })

      map.current.on('moveend', () => {
        if (map.current && onMapMove) {
          const center = map.current.getCenter()
          const zoom = map.current.getZoom()
          onMapMove([center.lng, center.lat], zoom)
        }
      })

    } catch (err) {
      console.error('Failed to initialize map:', err)
      setError('Failed to initialize map')
    }

    // Cleanup function
    return () => {
      if (map.current) {
        map.current.remove()
        map.current = null
      }
    }
  }, [initialCenter, initialZoom, onMapMove])

  // ==========================================================================
  // Place Markers Management
  // ==========================================================================

  const createMarkerElement = useCallback((place: Place) => {
    const markerElement = document.createElement('div')
    markerElement.className = 'mapbox-marker'
    markerElement.style.cursor = 'pointer'

    // Create accessibility pin
    const pin = document.createElement('div')
    pin.innerHTML = `
      <div class="accessibility-pin ${place.accessibility === 'accessible' ? 'pin-accessible' : place.accessibility === 'partial' ? 'pin-partial' : 'pin-not-accessible'}">
        ${place.accessibility === 'accessible' ? '♿' : place.accessibility === 'partial' ? '⚠️' : '✕'}
      </div>
    `

    markerElement.appendChild(pin)

    // Add click handler
    markerElement.addEventListener('click', (e) => {
      e.stopPropagation()
      onPlaceSelect?.(place)
    })

    // Add hover effects
    markerElement.addEventListener('mouseenter', () => {
      pin.style.transform = 'scale(1.2)'
    })

    markerElement.addEventListener('mouseleave', () => {
      pin.style.transform = 'scale(1)'
    })

    return markerElement
  }, [onPlaceSelect])

  // Update markers when places change
  useEffect(() => {
    if (!map.current || !mapLoaded) return

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove())
    markersRef.current.clear()

    // Filter places based on current filters
    const filteredPlaces = places.filter(place => {
      if (categoryFilter && place.category !== categoryFilter) return false
      if (accessibilityFilter && place.accessibility !== accessibilityFilter) return false
      return true
    })

    // Add new markers
    filteredPlaces.forEach(place => {
      const markerElement = createMarkerElement(place)

      const marker = new mapboxgl.Marker(markerElement)
        .setLngLat(place.coordinates)
        .addTo(map.current!)

      markersRef.current.set(place.id, marker)
    })
  }, [places, categoryFilter, accessibilityFilter, mapLoaded, createMarkerElement])

  // Update selected place marker
  useEffect(() => {
    markersRef.current.forEach((marker, placeId) => {
      const markerElement = marker.getElement()
      const pin = markerElement.querySelector('.accessibility-pin')

      if (selectedPlace && selectedPlace.id === placeId) {
        pin?.classList.add('selected')
        markerElement.style.zIndex = '1000'
      } else {
        pin?.classList.remove('selected')
        markerElement.style.zIndex = '1'
      }
    })
  }, [selectedPlace])

  // ==========================================================================
  // Render Component
  // ==========================================================================

  if (error) {
    return (
      <div
        className={`bg-gray-100 rounded-lg flex items-center justify-center ${className}`}
        style={{ height }}
      >
        <div className="text-center p-6">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-medium text-gray-900 hebrew-text mb-2">
            שגיאה בטעינת המפה
          </h3>
          <p className="text-gray-600 hebrew-text text-sm">
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-accessible-500 text-white rounded-lg hover:bg-accessible-600 transition-colors"
          >
            טען מחדש
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative ${className}`}>
      {/* Map Container */}
      <div
        ref={mapContainer}
        className="w-full rounded-lg overflow-hidden"
        style={{ height }}
        role="application"
        aria-label="מפת נגישות אינטראקטיבית"
      />

      {/* Loading Overlay */}
      {!mapLoaded && (
        <div className="absolute inset-0 bg-gray-100 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-accessible-500 border-t-transparent mx-auto mb-4"></div>
            <p className="text-gray-600 hebrew-text">טוען מפה...</p>
          </div>
        </div>
      )}

      {/* Map Legend */}
      {mapLoaded && (
        <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg p-4 max-w-xs">
          <h4 className="text-sm font-medium text-gray-900 hebrew-text mb-3">
            מקרא
          </h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <AccessibilityPin status="accessible" size="sm" />
              <span className="text-sm text-gray-700 hebrew-text">נגיש מלא</span>
            </div>
            <div className="flex items-center gap-2">
              <AccessibilityPin status="partial" size="sm" />
              <span className="text-sm text-gray-700 hebrew-text">נגיש חלקית</span>
            </div>
            <div className="flex items-center gap-2">
              <AccessibilityPin status="not-accessible" size="sm" />
              <span className="text-sm text-gray-700 hebrew-text">לא נגיש</span>
            </div>
          </div>
        </div>
      )}

      {/* Place Count Badge */}
      {mapLoaded && places.length > 0 && (
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg px-3 py-2">
          <span className="text-sm font-medium text-gray-900 hebrew-text">
            {places.length} מקומות
          </span>
        </div>
      )}
    </div>
  )
}

export default MapboxMap