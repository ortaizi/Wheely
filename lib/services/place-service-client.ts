/**
 * Client-Safe Place Service - Direct Supabase calls without RLS wrappers
 *
 * This service provides client-side access to place data without the complex
 * server-side authentication that was causing the map loading issues.
 * Uses direct Supabase client calls for read-only place data access.
 */

import { supabase } from '@/lib/supabase/client'
import type { PlaceSearchParams, Place, ProximityResult } from './place-service'

/**
 * Client-safe place service for map data loading
 * Bypasses RLS wrappers that require server-side authentication
 */
export class ClientPlaceService {
  /**
   * Find places within a radius using direct Supabase RPC call
   * This works client-side without authentication for public place data
   */
  static async findNearbyPlaces(params: PlaceSearchParams): Promise<ProximityResult> {
    const startTime = Date.now()

    try {
      // Validate required parameters
      if (!params.lat || !params.lng) {
        throw new Error('Latitude and longitude are required')
      }

      const radius = Math.round(params.radius || 1000) // Default 1km, ensure integer
      const limit = Math.min(params.limit || 50, 100) // Max 100 results

      console.log('Client: Calling places_within_radius RPC', {
        lat: params.lat,
        lng: params.lng,
        radius
      })

      // Use direct RPC call to PostGIS function
      const { data: placesData, error: placesError } = await supabase
        .rpc('places_within_radius', {
          center_lat: params.lat,
          center_lng: params.lng,
          radius_meters: radius
        })
        .limit(limit)

      if (placesError) {
        console.error('RPC places_within_radius error:', placesError)
        throw new Error(`Failed to fetch nearby places: ${placesError.message}`)
      }

      console.log('Client: RPC returned places:', placesData?.length || 0)
      console.log('Client: First place sample:', JSON.stringify(placesData?.[0], null, 2))

      // Get categories for the returned places
      const placeIds = placesData?.map(p => p.id) || []
      let categoriesData: any[] = []

      if (placeIds.length > 0) {
        const { data: cats, error: catsError } = await supabase
          .from('categories')
          .select('*')

        if (catsError) {
          console.warn('Failed to fetch categories:', catsError.message)
        } else {
          categoriesData = cats || []
        }
      }

      // Transform the data to match expected format
      const places: Place[] = (placesData || []).map(place => {
        const category = categoriesData.find(c => c.id === place.category_id)

        // RPC now returns separate latitude/longitude fields
        const longitude = place.longitude || 0
        const latitude = place.latitude || 0

        return {
          id: place.id,
          name: place.name,
          address: place.address,
          location: {
            type: 'Point' as const,
            coordinates: [longitude, latitude]
          },
          current_accessibility_status: place.current_accessibility_status as 'accessible' | 'partial' | 'not_accessible',
          confidence_score: place.confidence_score,
          category_id: place.category_id,
          updated_at: place.updated_at,
          distance_meters: place.distance_meters,
          category: category ? {
            id: category.id,
            name_he: category.name_he,
            name_en: category.name_en,
            icon: category.icon,
            color: category.color
          } : undefined
        }
      })

      return {
        places,
        total_count: places.length,
        search_center: {
          lat: params.lat,
          lng: params.lng
        },
        max_distance_meters: radius,
        query_time_ms: Date.now() - startTime
      }

    } catch (error) {
      console.error('ClientPlaceService.findNearbyPlaces error:', error)

      // Return empty result on error instead of throwing
      return {
        places: [],
        total_count: 0,
        search_center: {
          lat: params.lat || 0,
          lng: params.lng || 0
        },
        query_time_ms: Date.now() - startTime
      }
    }
  }

  /**
   * Get all categories for filtering
   */
  static async getCategories() {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name_he')

      if (error) {
        console.error('Failed to fetch categories:', error)
        return []
      }

      return data || []
    } catch (error) {
      console.error('ClientPlaceService.getCategories error:', error)
      return []
    }
  }

  /**
   * Test basic database connectivity
   */
  static async testConnection(): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('count')
        .limit(1)

      return !error
    } catch (error) {
      console.error('Connection test failed:', error)
      return false
    }
  }
}

export default ClientPlaceService