import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export interface PlaceFilters {
  category?: string
  subcategory?: string
  accessibility?: 'full' | 'partial' | 'none'
  search?: string
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
}

export interface Place {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  category: string
  subcategory?: string
  accessibility_status: 'full' | 'partial' | 'none'
  confidence_score: number
  trust_level: 'community' | 'verified' | 'official'
  image?: string
  description?: string
  last_updated: string
}

export const usePlaces = (filters: PlaceFilters = {}) => {
  const [places, setPlaces] = useState<Place[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const fetchPlaces = async () => {
      try {
        setLoading(true)
        setError(null)

        let query = supabase
          .from('places')
          .select('*')

        if (filters.category) {
          query = query.eq('category', filters.category)
        }

        if (filters.subcategory) {
          query = query.eq('subcategory', filters.subcategory)
        }

        if (filters.accessibility) {
          query = query.eq('accessibility_status', filters.accessibility)
        }

        if (filters.search) {
          query = query.or(`name.ilike.%${filters.search}%,address.ilike.%${filters.search}%`)
        }

        if (filters.bounds) {
          query = query
            .gte('lat', filters.bounds.south)
            .lte('lat', filters.bounds.north)
            .gte('lng', filters.bounds.west)
            .lte('lng', filters.bounds.east)
        }

        const { data, error: fetchError } = await query
          .order('confidence_score', { ascending: false })
          .limit(100)

        if (fetchError) throw fetchError

        setPlaces(data || [])
      } catch (err) {
        console.error('Error fetching places:', err)
        setError(err as Error)

        // Fallback to mock data for development
        if (process.env.NODE_ENV === 'development') {
          setPlaces(getMockPlaces(filters))
        }
      } finally {
        setLoading(false)
      }
    }

    fetchPlaces()
  }, [
    filters.category,
    filters.subcategory,
    filters.accessibility,
    filters.search,
    filters.bounds?.north,
    filters.bounds?.south,
    filters.bounds?.east,
    filters.bounds?.west
  ])

  return { places, loading, error, refetch: () => fetchPlaces() }
}

// Mock data for development
function getMockPlaces(filters: PlaceFilters): Place[] {
  const mockPlaces: Place[] = [
    {
      id: '1',
      name: 'קפה לנדוור',
      address: 'רחוב דיזנגוף 178, תל אביב',
      lat: 32.0853,
      lng: 34.7818,
      category: 'restaurant',
      subcategory: 'cafe',
      accessibility_status: 'full',
      confidence_score: 0.95,
      trust_level: 'verified',
      image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=400',
      description: 'בית קפה נגיש לחלוטין עם רמפה ושירותים מותאמים',
      last_updated: new Date().toISOString()
    },
    {
      id: '2',
      name: 'סופר פארם',
      address: 'רחוב אבן גבירול 71, תל אביב',
      lat: 32.0785,
      lng: 34.7815,
      category: 'shopping',
      subcategory: 'pharmacy',
      accessibility_status: 'partial',
      confidence_score: 0.85,
      trust_level: 'community',
      image: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=400',
      description: 'כניסה נגישה, מעברים צרים בחלק מהאזורים',
      last_updated: new Date().toISOString()
    },
    {
      id: '3',
      name: 'בית חולים איכילוב',
      address: 'רחוב ויצמן 6, תל אביב',
      lat: 32.0809,
      lng: 34.7859,
      category: 'healthcare',
      subcategory: 'hospital',
      accessibility_status: 'full',
      confidence_score: 1.0,
      trust_level: 'official',
      image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400',
      description: 'נגישות מלאה בכל המחלקות והמרפאות',
      last_updated: new Date().toISOString()
    }
  ]

  // Apply filters to mock data
  let filtered = [...mockPlaces]

  if (filters.category) {
    filtered = filtered.filter(p => p.category === filters.category)
  }

  if (filters.accessibility) {
    filtered = filtered.filter(p => p.accessibility_status === filters.accessibility)
  }

  if (filters.search) {
    const searchLower = filters.search.toLowerCase()
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(searchLower) ||
      p.address.toLowerCase().includes(searchLower)
    )
  }

  return filtered
}