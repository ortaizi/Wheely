/**
 * PlaceService - Geographic and Accessibility Place Management
 *
 * This service handles all place-related operations including proximity queries,
 * accessibility status management, and real-time confidence score updates.
 * Implements PostGIS spatial queries with RLS security.
 */

import { PlaceRLS, executeRLSSafeQuery } from '../supabase/rls'
import { PlaceValidator } from '../utils/security'
import type { SupabaseClient } from '@supabase/supabase-js'

// Place data interfaces
interface Place {
  id: string
  name: string
  address: string
  location: {
    type: 'Point'
    coordinates: [number, number] // [longitude, latitude]
  }
  current_accessibility_status: 'accessible' | 'partial' | 'not_accessible'
  confidence_score: number
  category_id: string
  updated_at: string
  distance_meters?: number
  category?: Category
  reports?: Report[]
  photos?: Photo[]
}

interface Category {
  id: string
  name_he: string
  name_en: string
  icon: string
  color: string
}

interface Report {
  id: string
  place_id: string
  user_id: string
  status: 'accessible' | 'partial' | 'not_accessible'
  note?: string
  photo_url?: string
  created_at: string
  is_verified: boolean
  user?: {
    email: string
    verified: boolean
  }
}

interface Photo {
  id: string
  report_id: string
  place_id: string
  storage_path: string
  alt_text_he: string
  alt_text_en: string
  created_at: string
  file_size: number
}

// Search and filter parameters
interface PlaceSearchParams {
  lat?: number
  lng?: number
  radius?: number // meters
  accessibility_filter?: 'accessible' | 'partial' | 'not_accessible'
  category_id?: string
  search_query?: string
  limit?: number
  offset?: number
  include_reports?: boolean
  include_photos?: boolean
  min_confidence?: number
}

// Proximity query results
interface ProximityResult {
  places: Place[]
  total_count: number
  search_center?: {
    lat: number
    lng: number
  }
  max_distance_meters?: number
  query_time_ms: number
}

// Place statistics
interface PlaceStats {
  total_places: number
  by_accessibility: {
    accessible: number
    partial: number
    not_accessible: number
    unknown: number
  }
  by_confidence: {
    high: number // >= 0.8
    medium: number // 0.3 - 0.8
    low: number // < 0.3
  }
  recent_updates: number
  avg_confidence_score: number
}

/**
 * PlaceService - Core place management operations
 */
export class PlaceService {
  /**
   * Find places within a specified radius with accessibility filtering
   */
  static async findNearbyPlaces(params: PlaceSearchParams): Promise<ProximityResult> {
    const startTime = Date.now()

    // Validate input parameters
    const validation = PlaceValidator.validateSearchParams(params)
    if (!validation.isValid) {
      throw new Error(`Invalid search parameters: ${validation.errors.join(', ')}`)
    }

    const sanitizedParams = validation.sanitizedValue

    return executeRLSSafeQuery(async (client) => {
      let query = client
        .from('places')
        .select(`
          id,
          name,
          address,
          location,
          current_accessibility_status,
          confidence_score,
          category_id,
          updated_at,
          categories!inner (
            id,
            name_he,
            name_en,
            icon,
            color
          )
          ${params.include_reports ? ', reports (*)' : ''}
          ${params.include_photos ? ', photos (*)' : ''}
        `)

      // Apply proximity filtering using PostGIS
      if (sanitizedParams.lat && sanitizedParams.lng) {
        const radius = sanitizedParams.radius || 1000 // Default 1km

        // Use PostGIS ST_DWithin for efficient proximity queries
        query = query.rpc('places_within_radius', {
          center_lat: sanitizedParams.lat,
          center_lng: sanitizedParams.lng,
          radius_meters: radius
        })
      }

      // Apply accessibility status filtering
      if (sanitizedParams.accessibility_filter) {
        query = query.eq('current_accessibility_status', sanitizedParams.accessibility_filter)
      }

      // Apply category filtering
      if (sanitizedParams.category_id) {
        query = query.eq('category_id', sanitizedParams.category_id)
      }

      // Apply confidence score filtering
      if (sanitizedParams.min_confidence !== undefined) {
        query = query.gte('confidence_score', sanitizedParams.min_confidence)
      }

      // Apply text search if provided
      if (sanitizedParams.search_query) {
        const searchTerm = sanitizedParams.search_query.trim()
        query = query.or(`name.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%`)
      }

      // Apply pagination
      const limit = Math.min(sanitizedParams.limit || 50, 100) // Max 100 results
      const offset = sanitizedParams.offset || 0
      query = query.range(offset, offset + limit - 1)

      // Order by confidence score and distance
      if (sanitizedParams.lat && sanitizedParams.lng) {
        query = query.order('distance_meters', { ascending: true })
      } else {
        query = query.order('confidence_score', { ascending: false })
      }

      const { data, error, count } = await query

      if (error) {
        console.error('Place search error:', error)
        throw new Error('Failed to search places')
      }

      // Calculate distances for returned places if coordinates provided
      const placesWithDistance = data?.map(place => {
        if (sanitizedParams.lat && sanitizedParams.lng && place.location) {
          const distance = this.calculateDistance(
            sanitizedParams.lat,
            sanitizedParams.lng,
            place.location.coordinates[1], // latitude
            place.location.coordinates[0]  // longitude
          )
          return { ...place, distance_meters: Math.round(distance) }
        }
        return place
      }) || []

      return {
        places: placesWithDistance,
        total_count: count || 0,
        search_center: sanitizedParams.lat && sanitizedParams.lng ? {
          lat: sanitizedParams.lat,
          lng: sanitizedParams.lng
        } : undefined,
        max_distance_meters: sanitizedParams.radius,
        query_time_ms: Date.now() - startTime
      }
    })
  }

  /**
   * Get detailed information for a specific place
   */
  static async getPlaceDetails(placeId: string): Promise<Place> {
    return PlaceRLS.getPlace(placeId)
  }

  /**
   * Get places with recent accessibility updates
   */
  static async getRecentlyUpdatedPlaces(limit: number = 20): Promise<Place[]> {
    return executeRLSSafeQuery(async (client) => {
      const { data, error } = await client
        .from('places')
        .select(`
          *,
          categories (*),
          reports!inner (
            created_at,
            status,
            user_id
          )
        `)
        .order('updated_at', { ascending: false })
        .limit(limit)

      if (error) {
        console.error('Recent places error:', error)
        throw new Error('Failed to fetch recently updated places')
      }

      return data || []
    })
  }

  /**
   * Get places by category with accessibility breakdown
   */
  static async getPlacesByCategory(categoryId: string, params?: PlaceSearchParams): Promise<{
    places: Place[]
    accessibility_breakdown: {
      accessible: number
      partial: number
      not_accessible: number
    }
  }> {
    return executeRLSSafeQuery(async (client) => {
      // Get places in category
      let placesQuery = client
        .from('places')
        .select(`
          *,
          categories (*),
          reports (*)
        `)
        .eq('category_id', categoryId)

      // Apply additional filters if provided
      if (params?.accessibility_filter) {
        placesQuery = placesQuery.eq('current_accessibility_status', params.accessibility_filter)
      }

      if (params?.min_confidence !== undefined) {
        placesQuery = placesQuery.gte('confidence_score', params.min_confidence)
      }

      const limit = Math.min(params?.limit || 50, 100)
      placesQuery = placesQuery
        .order('confidence_score', { ascending: false })
        .limit(limit)

      // Get accessibility breakdown for the category
      const breakdownQuery = client
        .from('places')
        .select('current_accessibility_status')
        .eq('category_id', categoryId)

      const [placesResult, breakdownResult] = await Promise.all([
        placesQuery,
        breakdownQuery
      ])

      if (placesResult.error) {
        throw new Error('Failed to fetch places by category')
      }

      if (breakdownResult.error) {
        throw new Error('Failed to fetch accessibility breakdown')
      }

      // Calculate breakdown
      const breakdown = {
        accessible: 0,
        partial: 0,
        not_accessible: 0
      }

      breakdownResult.data?.forEach(place => {
        if (place.current_accessibility_status) {
          breakdown[place.current_accessibility_status as keyof typeof breakdown]++
        }
      })

      return {
        places: placesResult.data || [],
        accessibility_breakdown: breakdown
      }
    })
  }

  /**
   * Search places by text query with fuzzy matching
   */
  static async searchPlaces(
    query: string,
    params?: PlaceSearchParams
  ): Promise<Place[]> {
    if (!query || query.trim().length < 2) {
      throw new Error('Search query must be at least 2 characters')
    }

    return executeRLSSafeQuery(async (client) => {
      const searchTerm = query.trim()

      let searchQuery = client
        .from('places')
        .select(`
          *,
          categories (*),
          reports (*)
        `)

      // Use PostgreSQL full-text search for better Hebrew support
      searchQuery = searchQuery.or(`
        name.ilike.%${searchTerm}%,
        address.ilike.%${searchTerm}%,
        categories.name_he.ilike.%${searchTerm}%,
        categories.name_en.ilike.%${searchTerm}%
      `)

      // Apply additional filters
      if (params?.accessibility_filter) {
        searchQuery = searchQuery.eq('current_accessibility_status', params.accessibility_filter)
      }

      if (params?.category_id) {
        searchQuery = searchQuery.eq('category_id', params.category_id)
      }

      const limit = Math.min(params?.limit || 20, 50)
      const { data, error } = await searchQuery
        .order('confidence_score', { ascending: false })
        .limit(limit)

      if (error) {
        console.error('Place search error:', error)
        throw new Error('Failed to search places')
      }

      return data || []
    })
  }

  /**
   * Get place statistics for dashboard/analytics
   */
  static async getPlaceStatistics(): Promise<PlaceStats> {
    return executeRLSSafeQuery(async (client) => {
      // Get total count and accessibility breakdown
      const { data: places, error: placesError } = await client
        .from('places')
        .select('current_accessibility_status, confidence_score, updated_at')

      if (placesError) {
        throw new Error('Failed to fetch place statistics')
      }

      const stats: PlaceStats = {
        total_places: places?.length || 0,
        by_accessibility: {
          accessible: 0,
          partial: 0,
          not_accessible: 0,
          unknown: 0
        },
        by_confidence: {
          high: 0,
          medium: 0,
          low: 0
        },
        recent_updates: 0,
        avg_confidence_score: 0
      }

      if (!places?.length) {
        return stats
      }

      let totalConfidence = 0
      const recentThreshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago

      places.forEach(place => {
        // Accessibility breakdown
        if (place.current_accessibility_status) {
          stats.by_accessibility[place.current_accessibility_status as keyof typeof stats.by_accessibility]++
        } else {
          stats.by_accessibility.unknown++
        }

        // Confidence breakdown
        if (place.confidence_score >= 0.8) {
          stats.by_confidence.high++
        } else if (place.confidence_score >= 0.3) {
          stats.by_confidence.medium++
        } else {
          stats.by_confidence.low++
        }

        // Recent updates
        if (new Date(place.updated_at) > recentThreshold) {
          stats.recent_updates++
        }

        totalConfidence += place.confidence_score
      })

      stats.avg_confidence_score = totalConfidence / places.length

      return stats
    })
  }

  /**
   * Update place accessibility status (admin/verified users only)
   */
  static async updatePlaceAccessibility(
    placeId: string,
    status: 'accessible' | 'partial' | 'not_accessible',
    confidence?: number
  ): Promise<Place> {
    return executeRLSSafeQuery(async (client, userContext) => {
      if (!userContext?.verified) {
        throw new Error('Only verified users can update place accessibility')
      }

      const updates: any = {
        current_accessibility_status: status,
        updated_at: new Date().toISOString()
      }

      if (confidence !== undefined) {
        updates.confidence_score = Math.max(0, Math.min(1, confidence))
      }

      const { data, error } = await client
        .from('places')
        .update(updates)
        .eq('id', placeId)
        .select('*')
        .single()

      if (error) {
        console.error('Place update error:', error)
        throw new Error('Failed to update place accessibility')
      }

      return data
    })
  }

  /**
   * Get places that need accessibility verification
   */
  static async getPlacesNeedingVerification(limit: number = 50): Promise<Place[]> {
    return executeRLSSafeQuery(async (client) => {
      const { data, error } = await client
        .from('places')
        .select(`
          *,
          categories (*),
          reports!inner (*)
        `)
        .lt('confidence_score', 0.5) // Low confidence places
        .order('updated_at', { ascending: true }) // Oldest first
        .limit(limit)

      if (error) {
        throw new Error('Failed to fetch places needing verification')
      }

      return data || []
    })
  }

  /**
   * Calculate distance between two geographic points using Haversine formula
   */
  private static calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const R = 6371000 // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1)
    const dLng = this.toRadians(lng2 - lng1)

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

    return R * c
  }

  /**
   * Convert degrees to radians
   */
  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180)
  }

  /**
   * Validate place coordinates are within supported regions (Israel)
   */
  static validateIsraeliCoordinates(lat: number, lng: number): boolean {
    // Israel bounding box (approximate)
    const ISRAEL_BOUNDS = {
      north: 33.4,
      south: 29.4,
      east: 35.9,
      west: 34.2
    }

    return (
      lat >= ISRAEL_BOUNDS.south &&
      lat <= ISRAEL_BOUNDS.north &&
      lng >= ISRAEL_BOUNDS.west &&
      lng <= ISRAEL_BOUNDS.east
    )
  }

  /**
   * Get places within a polygon (for future map viewport queries)
   */
  static async getPlacesInViewport(
    bounds: {
      north: number
      south: number
      east: number
      west: number
    }
  ): Promise<Place[]> {
    return executeRLSSafeQuery(async (client) => {
      // Use PostGIS ST_Within for efficient polygon queries
      const { data, error } = await client
        .rpc('places_within_bounds', {
          north: bounds.north,
          south: bounds.south,
          east: bounds.east,
          west: bounds.west
        })

      if (error) {
        console.error('Viewport query error:', error)
        throw new Error('Failed to fetch places in viewport')
      }

      return data || []
    })
  }
}

/**
 * Export the service and types
 */
export default PlaceService
export type {
  Place,
  Category,
  Report,
  Photo,
  PlaceSearchParams,
  ProximityResult,
  PlaceStats
}