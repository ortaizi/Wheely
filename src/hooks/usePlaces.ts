import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'

export interface Place {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  category: string
  subcategory?: string
  accessibility_status: 'accessible' | 'partial' | 'not-accessible'
  confidence_score: number
  last_updated: string
  description?: string
  phone?: string
  website?: string
  opening_hours?: any
  image?: string
  rating?: number
  review_count?: number
}

interface UsePlacesOptions {
  category?: string
  subcategory?: string
  accessibility?: 'accessible' | 'partial' | 'not-accessible'
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
}

interface UsePlacesReturn {
  places: Place[]
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
}

export function usePlaces(options: UsePlacesOptions = {}): UsePlacesReturn {
  const [places, setPlaces] = useState<Place[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchPlaces = async () => {
    try {
      setLoading(true)
      setError(null)

      let query = supabase
        .from('places')
        .select('*')

      // Apply filters
      if (options.category) {
        query = query.eq('category', options.category)
      }

      if (options.subcategory) {
        query = query.eq('subcategory', options.subcategory)
      }

      if (options.accessibility) {
        query = query.eq('accessibility_status', options.accessibility)
      }

      // Apply geographic bounds if provided
      if (options.bounds) {
        query = query
          .gte('lat', options.bounds.south)
          .lte('lat', options.bounds.north)
          .gte('lng', options.bounds.west)
          .lte('lng', options.bounds.east)
      }

      // Order by confidence score and limit results
      query = query
        .order('confidence_score', { ascending: false })
        .limit(100)

      const { data, error: fetchError } = await query

      if (fetchError) {
        throw fetchError
      }

      setPlaces(data || [])
    } catch (err) {
      console.error('Error fetching places:', err)
      setError(err as Error)

      // Fall back to mock data for development
      if (process.env.NODE_ENV === 'development') {
        setPlaces(getMockPlaces(options))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPlaces()
  }, [
    options.category,
    options.subcategory,
    options.accessibility,
    options.bounds?.north,
    options.bounds?.south,
    options.bounds?.east,
    options.bounds?.west,
  ])

  // Set up real-time subscription for updates
  useEffect(() => {
    const channel = supabase
      .channel('places-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'places',
          filter: options.category ? `category=eq.${options.category}` : undefined,
        },
        (payload) => {
          console.log('Place update:', payload)

          if (payload.eventType === 'INSERT') {
            setPlaces(prev => [payload.new as Place, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setPlaces(prev =>
              prev.map(place =>
                place.id === payload.new.id ? payload.new as Place : place
              )
            )
          } else if (payload.eventType === 'DELETE') {
            setPlaces(prev =>
              prev.filter(place => place.id !== payload.old.id)
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [options.category])

  return {
    places,
    loading,
    error,
    refetch: fetchPlaces,
  }
}

// Mock data for development
function getMockPlaces(options: UsePlacesOptions): Place[] {
  const mockPlaces: Place[] = [
    {
      id: '1',
      name: 'קפה נגיש',
      address: 'דיזנגוף 100, תל אביב',
      lat: 32.0853,
      lng: 34.7818,
      category: 'cafe',
      accessibility_status: 'accessible',
      confidence_score: 95,
      last_updated: new Date().toISOString(),
      description: 'בית קפה עם נגישות מלאה לכיסאות גלגלים',
      phone: '03-1234567',
      website: 'https://example.com',
    },
    {
      id: '2',
      name: 'מסעדת הים',
      address: 'הירקון 50, תל אביב',
      lat: 32.0780,
      lng: 34.7650,
      category: 'restaurant',
      accessibility_status: 'partial',
      confidence_score: 78,
      last_updated: new Date().toISOString(),
      description: 'מסעדה עם נגישות חלקית',
      phone: '03-7654321',
    },
    {
      id: '3',
      name: 'חנות הספרים',
      address: 'אלנבי 20, תל אביב',
      lat: 32.0595,
      lng: 34.7692,
      category: 'shop',
      accessibility_status: 'not-accessible',
      confidence_score: 65,
      last_updated: new Date().toISOString(),
      description: 'חנות ספרים ללא נגישות',
    },
    {
      id: '4',
      name: 'בית החולים איכילוב',
      address: 'ויצמן 6, תל אביב',
      lat: 32.0902,
      lng: 34.7872,
      category: 'hospital',
      accessibility_status: 'accessible',
      confidence_score: 100,
      last_updated: new Date().toISOString(),
      description: 'בית חולים עם נגישות מלאה',
      phone: '03-6974444',
      website: 'https://www.tasmc.org.il',
    },
    {
      id: '5',
      name: 'ספריית בית אריאלה',
      address: 'שאול המלך 25, תל אביב',
      lat: 32.0829,
      lng: 34.7798,
      category: 'library',
      accessibility_status: 'accessible',
      confidence_score: 90,
      last_updated: new Date().toISOString(),
      description: 'ספרייה עירונית עם נגישות מלאה',
      phone: '03-7241155',
    },
  ]

  // Filter mock data based on options
  let filtered = mockPlaces

  if (options.category) {
    filtered = filtered.filter(place => place.category === options.category)
  }

  if (options.accessibility) {
    filtered = filtered.filter(place => place.accessibility_status === options.accessibility)
  }

  return filtered
}