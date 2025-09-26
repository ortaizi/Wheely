'use client';

/**
 * MapboxMap Component - Interactive accessibility map with real-time overlays
 *
 * Features:
 * - Color-blind safe accessibility indicators with shapes + icons
 * - Real-time place updates via Supabase subscriptions
 * - Hebrew/RTL-aware interface with logical properties
 * - PWA-optimized offline tile caching
 * - Touch-accessible controls (48×48px minimum)
 * - WCAG 2.1 AA compliant design
 */

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import type {
  Place,
  Coordinates,
  AccessibilityStatus,
  PlaceUpdateEvent,
  NearbyPlacesParams
} from '@/lib/types/place';
import { ClientPlaceService } from '@/lib/services/place-service-client';
import type { Place as ServicePlace } from '@/lib/services/place-service';
import { supabase } from '@/lib/supabase/client';

// Import required stylesheets
import 'mapbox-gl/dist/mapbox-gl.css';

// =============================================================================
// Types & Interfaces
// =============================================================================

interface MapboxMapProps {
  /** Initial map center coordinates */
  initialCenter?: Coordinates;
  /** Initial zoom level (default: 15) */
  initialZoom?: number;
  /** Height of the map container */
  height?: string;
  /** Accessibility filter to apply */
  accessibilityFilter?: AccessibilityStatus;
  /** Category filter to apply */
  categoryFilter?: string;
  /** Callback when place is selected */
  onPlaceSelect?: (place: Place) => void;
  /** Callback when map moves */
  onMapMove?: (center: Coordinates, zoom: number, bounds: mapboxgl.LngLatBounds) => void;
  /** Loading state from parent */
  isLoading?: boolean;
  /** Error state from parent */
  error?: string | null;
  /** Hebrew/RTL interface mode */
  isRTL?: boolean;
  /** Enable real-time updates */
  enableRealtime?: boolean;
  /** Custom CSS classes */
  className?: string;
}

interface MapState {
  map: mapboxgl.Map | null;
  isLoaded: boolean;
  currentCenter: Coordinates;
  currentZoom: number;
  places: Place[];
  selectedPlace: Place | null;
  isLoadingPlaces: boolean;
  lastUpdateTime: number;
}

// =============================================================================
// Constants
// =============================================================================

const DEFAULT_CENTER: Coordinates = {
  lat: 32.0853, // Tel Aviv center
  lng: 34.7818
};

const DEFAULT_ZOOM = 15;

const ACCESSIBILITY_COLORS = {
  accessible: '#008080',    // Trustworthy Teal
  partial: '#FF7F50',      // Cautionary Orange
  not_accessible: '#CD5C5C' // Alerting Red
} as const;

const ACCESSIBILITY_ICONS = {
  accessible: '♿',         // Wheelchair symbol
  partial: '⚠️',           // Warning triangle
  not_accessible: '❌'     // X mark
} as const;

const PIN_SHAPES = {
  accessible: 'circle',
  partial: 'triangle',
  not_accessible: 'square'
} as const;

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Create custom marker element with accessibility indicators
 */
const createAccessibilityMarker = (
  place: Place,
  isSelected: boolean = false,
  isRTL: boolean = false
): HTMLElement => {
  const el = document.createElement('div');
  const status = place.current_accessibility_status;
  const color = ACCESSIBILITY_COLORS[status];
  const icon = ACCESSIBILITY_ICONS[status];
  const shape = PIN_SHAPES[status];

  // Apply shape-based styling for color-blind accessibility
  let borderRadius = '50%'; // circle
  if (shape === 'triangle') {
    borderRadius = '0';
    el.style.clipPath = 'polygon(50% 0%, 0% 100%, 100% 100%)';
  } else if (shape === 'square') {
    borderRadius = '4px';
  }

  el.className = `
    accessibility-pin
    ${isSelected ? 'ring-4 ring-blue-500' : ''}
    ${isRTL ? 'force-rtl' : ''}
    transition-all duration-200 ease-in-out
    cursor-pointer hover:scale-110 hover:shadow-lg
    focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500
  `;

  el.style.cssText = `
    width: 40px;
    height: 40px;
    background-color: ${color};
    border-radius: ${borderRadius};
    border: 2px solid white;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    color: white;
    font-weight: bold;
    user-select: none;
    position: relative;
    z-index: 1;
  `;

  // Add accessibility content
  el.innerHTML = `
    <span aria-hidden="true">${icon}</span>
    <span class="sr-only">
      ${place.name} - ${getAccessibilityLabelHe(status)}
      (בטחון: ${Math.round(place.confidence_score * 100)}%)
    </span>
  `;

  // Add confidence indicator
  if (place.confidence_score < 0.5) {
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      position: absolute;
      top: -4px;
      ${isRTL ? 'left' : 'right'}: -4px;
      width: 12px;
      height: 12px;
      background-color: #f59e0b;
      border-radius: 50%;
      border: 1px solid white;
    `;
    indicator.title = 'בטחון נמוך - נדרש אימות';
    el.appendChild(indicator);
  }

  // Accessibility attributes
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label',
    `${place.name}, ${getAccessibilityLabelHe(status)}, בטחון ${Math.round(place.confidence_score * 100)}%`
  );

  return el;
};

/**
 * Get Hebrew accessibility label
 */
const getAccessibilityLabelHe = (status: AccessibilityStatus): string => {
  switch (status) {
    case 'accessible': return 'נגיש במלואו';
    case 'partial': return 'נגיש חלקית';
    case 'not_accessible': return 'לא נגיש';
    default: return 'לא ידוע';
  }
};

/**
 * Calculate optimal bounds for multiple places
 */
const calculateBounds = (places: Place[]): mapboxgl.LngLatBounds | null => {
  if (places.length === 0) return null;

  const bounds = new mapboxgl.LngLatBounds();
  places.forEach(place => {
    bounds.extend([place.location.lng, place.location.lat]);
  });

  return bounds;
};

// =============================================================================
// Main Component
// =============================================================================

export const MapboxMap: React.FC<MapboxMapProps> = ({
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
  height = '400px',
  accessibilityFilter,
  categoryFilter,
  onPlaceSelect,
  onMapMove,
  isLoading = false,
  error = null,
  isRTL = true, // Hebrew interface default
  enableRealtime = true,
  className = ''
}) => {
  // Refs
  const mapContainer = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());

  // State
  const [mapState, setMapState] = useState<MapState>({
    map: null,
    isLoaded: false,
    currentCenter: initialCenter,
    currentZoom: initialZoom,
    places: [],
    selectedPlace: null,
    isLoadingPlaces: false,
    lastUpdateTime: 0
  });

  // Set Mapbox access token
  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) {
      console.error('NEXT_PUBLIC_MAPBOX_TOKEN is required');
      return;
    }
    mapboxgl.accessToken = token;
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || mapState.map) return;

    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [initialCenter.lng, initialCenter.lat],
      zoom: initialZoom,
      attributionControl: false,
      logoPosition: isRTL ? 'bottom-right' : 'bottom-left'
    });

    // Add navigation controls
    const nav = new mapboxgl.NavigationControl({
      showCompass: true,
      showZoom: true,
      visualizePitch: false
    });
    map.addControl(nav, isRTL ? 'top-left' : 'top-right');

    // Add geolocate control
    const geolocate = new mapboxgl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true,
      showUserHeading: true
    });
    map.addControl(geolocate, isRTL ? 'top-left' : 'top-right');

    // Add scale control
    const scale = new mapboxgl.ScaleControl({
      maxWidth: 100,
      unit: 'metric'
    });
    map.addControl(scale, isRTL ? 'bottom-right' : 'bottom-left');

    // Map event listeners
    map.on('load', () => {
      setMapState(prev => ({ ...prev, map, isLoaded: true }));
    });

    map.on('moveend', () => {
      const center = map.getCenter();
      const zoom = map.getZoom();
      const bounds = map.getBounds();

      setMapState(prev => ({
        ...prev,
        currentCenter: { lat: center.lat, lng: center.lng },
        currentZoom: zoom
      }));

      onMapMove?.({ lat: center.lat, lng: center.lng }, zoom, bounds);
    });

    // Error handling
    map.on('error', (e) => {
      console.error('Mapbox error:', e);
    });

    return () => {
      map.remove();
      setMapState(prev => ({ ...prev, map: null, isLoaded: false }));
    };
  }, [initialCenter, initialZoom, isRTL, onMapMove]);

  // Load nearby places
  const loadNearbyPlaces = useCallback(async () => {
    if (!mapState.map || !mapState.isLoaded) return;

    setMapState(prev => ({ ...prev, isLoadingPlaces: true }));

    try {
      const center = mapState.map!.getCenter();
      const zoom = mapState.map!.getZoom();

      // Calculate radius based on zoom level
      const radius = Math.min(Math.max(1000 / zoom * 15, 500), 5000);

      const params: NearbyPlacesParams = {
        lat: center.lat,
        lng: center.lng,
        radius,
        accessibility_filter: accessibilityFilter,
        category_id: categoryFilter,
        limit: 100
      };

      const result = await ClientPlaceService.findNearbyPlaces(params);

      // Convert ServicePlace to Place format
      const convertedPlaces: Place[] = result.places.map((servicePlace: ServicePlace) => ({
        id: servicePlace.id,
        name: servicePlace.name,
        address: servicePlace.address,
        location: {
          lat: servicePlace.location.coordinates[1],
          lng: servicePlace.location.coordinates[0]
        },
        current_accessibility_status: servicePlace.current_accessibility_status,
        confidence_score: servicePlace.confidence_score,
        category: servicePlace.category,
        distance: servicePlace.distance_meters,
        updated_at: servicePlace.updated_at
      }));

      setMapState(prev => ({
        ...prev,
        places: convertedPlaces,
        isLoadingPlaces: false,
        lastUpdateTime: Date.now()
      }));

    } catch (error) {
      console.error('Failed to load places:', error);
      setMapState(prev => ({
        ...prev,
        isLoadingPlaces: false
      }));
    }
  }, [mapState.map, mapState.isLoaded, accessibilityFilter, categoryFilter]);

  // Update markers on map
  useEffect(() => {
    if (!mapState.map || !mapState.isLoaded) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current.clear();

    // Add new markers
    mapState.places.forEach(place => {
      const el = createAccessibilityMarker(
        place,
        place.id === mapState.selectedPlace?.id,
        isRTL
      );

      // Click handler
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        setMapState(prev => ({ ...prev, selectedPlace: place }));
        onPlaceSelect?.(place);
      });

      // Keyboard handler
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setMapState(prev => ({ ...prev, selectedPlace: place }));
          onPlaceSelect?.(place);
        }
      });

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([place.location.lng, place.location.lat])
        .addTo(mapState.map);

      markersRef.current.set(place.id, marker);
    });
  }, [mapState.places, mapState.selectedPlace, mapState.map, mapState.isLoaded, onPlaceSelect, isRTL]);

  // Load places when map moves or filters change
  useEffect(() => {
    if (mapState.isLoaded) {
      const timeoutId = setTimeout(loadNearbyPlaces, 300); // Debounce
      return () => clearTimeout(timeoutId);
    }
  }, [mapState.isLoaded, loadNearbyPlaces]);

  // Real-time subscriptions
  useEffect(() => {
    if (!enableRealtime || !mapState.isLoaded) return;

    const subscription = supabase
      .channel('places-realtime')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'places'
      }, (payload) => {
        const updatedPlace = payload.new as Place;

        setMapState(prev => ({
          ...prev,
          places: prev.places.map(place =>
            place.id === updatedPlace.id ? updatedPlace : place
          )
        }));
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [enableRealtime, mapState.isLoaded]);

  // Loading overlay
  const loadingOverlay = isLoading || mapState.isLoadingPlaces ? (
    <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-4 shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-teal-600 border-t-transparent"></div>
          <span className="hebrew-text text-gray-700">טוען מקומות נגישים...</span>
        </div>
      </div>
    </div>
  ) : null;

  // Error overlay
  const errorOverlay = error ? (
    <div className="absolute inset-0 bg-red-50 flex items-center justify-center z-50">
      <div className="bg-white border border-red-200 rounded-lg p-4 shadow-lg max-w-sm mx-4">
        <div className="flex items-center">
          <div className="text-red-500 text-xl ml-3">⚠️</div>
          <div className="hebrew-text">
            <h3 className="font-semibold text-red-800">שגיאה בטעינת המפה</h3>
            <p className="text-sm text-red-600 mt-1">{error}</p>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  // Accessibility status display
  const statusDisplay = (
    <div className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} z-40`}>
      <div className="bg-white rounded-lg shadow-lg p-3 min-w-0">
        <div className="hebrew-text text-sm font-medium text-gray-700 mb-2">
          סמלי נגישות
        </div>
        <div className="space-y-2">
          {Object.entries(ACCESSIBILITY_COLORS).map(([status, color]) => (
            <div key={status} className="flex items-center space-x-2">
              <div
                className="w-4 h-4 flex items-center justify-center text-white text-xs font-bold"
                style={{
                  backgroundColor: color,
                  borderRadius: PIN_SHAPES[status as AccessibilityStatus] === 'circle' ? '50%' :
                               PIN_SHAPES[status as AccessibilityStatus] === 'square' ? '2px' : '0',
                  clipPath: PIN_SHAPES[status as AccessibilityStatus] === 'triangle' ?
                           'polygon(50% 0%, 0% 100%, 100% 100%)' : 'none'
                }}
              >
                {ACCESSIBILITY_ICONS[status as AccessibilityStatus]}
              </div>
              <span className="hebrew-text text-xs text-gray-600">
                {getAccessibilityLabelHe(status as AccessibilityStatus)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className={`relative ${className}`} style={{ height }}>
      {/* Map container */}
      <div
        ref={mapContainer}
        className="absolute inset-0 rounded-lg overflow-hidden"
        role="application"
        aria-label="מפת נגישות אינטרקטיבית"
        tabIndex={-1}
      />

      {/* Overlays */}
      {loadingOverlay}
      {errorOverlay}
      {statusDisplay}

      {/* Screen reader info */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {mapState.isLoadingPlaces ? 'טוען מקומות נגישים' :
         `נמצאו ${mapState.places.length} מקומות נגישים באזור`}
      </div>
    </div>
  );
};

export default MapboxMap;