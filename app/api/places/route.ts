/**
 * GET /api/places - Nearby Places API Endpoint
 *
 * Retrieve places within specified radius with accessibility status and confidence scores.
 * Implements geospatial filtering with PostGIS for accurate proximity queries.
 *
 * @route GET /api/places
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';
import { NearbyPlacesParamsSchema } from '@/lib/types/place';
import type { NearbyPlacesResponse, Place } from '@/lib/types/place';

/**
 * GET /api/places - Get nearby places with accessibility information
 *
 * Query Parameters:
 * - lat (required): Latitude coordinate (-90 to 90)
 * - lng (required): Longitude coordinate (-180 to 180)
 * - radius (optional): Search radius in meters (100-10000, default: 1000)
 * - accessibility_filter (optional): Filter by accessibility status
 * - category_id (optional): Filter by place category UUID
 *
 * @param request - Next.js request object
 * @returns JSON response with nearby places data
 */
export async function GET(request: NextRequest) {
  try {
    // Extract and validate query parameters
    const { searchParams } = new URL(request.url);

    const rawParams = {
      lat: searchParams.get('lat'),
      lng: searchParams.get('lng'),
      radius: searchParams.get('radius'),
      accessibility_filter: searchParams.get('accessibility_filter'),
      category_id: searchParams.get('category_id'),
      limit: searchParams.get('limit')
    };

    // Convert string parameters to appropriate types
    const params = {
      lat: rawParams.lat ? parseFloat(rawParams.lat) : undefined,
      lng: rawParams.lng ? parseFloat(rawParams.lng) : undefined,
      radius: rawParams.radius ? parseInt(rawParams.radius) : 1000,
      accessibility_filter: rawParams.accessibility_filter || undefined,
      category_id: rawParams.category_id || undefined,
      limit: rawParams.limit ? parseInt(rawParams.limit) : 50
    };

    // Validate required parameters
    if (params.lat === undefined || params.lng === undefined) {
      return NextResponse.json(
        {
          error: {
            code: 'MISSING_COORDINATES',
            message: 'Latitude and longitude parameters are required',
            details: {
              required: ['lat', 'lng'],
              received: Object.keys(rawParams).filter(key => rawParams[key as keyof typeof rawParams])
            }
          }
        },
        { status: 400 }
      );
    }

    // Validate parameters using Zod schema
    const validation = NearbyPlacesParamsSchema.safeParse(params);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_PARAMETERS',
            message: 'Invalid query parameters',
            details: validation.error.issues.map(err => ({
              field: err.path.join('.'),
              message: err.message,
              received: err.input
            }))
          }
        },
        { status: 400 }
      );
    }

    const validatedParams = validation.data;

    // Use Supabase RPC function for efficient geospatial query
    const { data: placesData, error: placesError, count } = await supabase
      .rpc('get_nearby_places', {
        user_lat: validatedParams.lat,
        user_lng: validatedParams.lng,
        search_radius: validatedParams.radius,
        accessibility_filter: validatedParams.accessibility_filter || null,
        category_filter: validatedParams.category_id || null,
        limit_count: validatedParams.limit
      });

    if (placesError) {
      console.error('Places query error:', placesError);
      return NextResponse.json(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to retrieve places data',
            details: process.env.NODE_ENV === 'development' ? placesError : {}
          }
        },
        { status: 500 }
      );
    }

    // Transform data to match API contract
    const places: Place[] = (placesData || []).map((place: any) => ({
      id: place.id,
      name: place.name,
      address: place.address,
      location: {
        lat: place.lat,
        lng: place.lng
      },
      current_accessibility_status: place.current_accessibility_status,
      confidence_score: place.confidence_score,
      distance: Math.round(place.distance_meters),
      updated_at: place.last_updated,
      category: {
        id: place.category_id || '',
        name_he: place.category_name_he || '',
        name_en: '', // Will be populated from separate categories table if needed
        icon: place.category_icon || '',
        color: place.category_color || '#808080'
      }
    }));

    // Calculate pagination metadata
    const totalResults = count || places.length;
    const perPage = validatedParams.limit;
    const currentPage = 1; // For simplicity, implement pagination later if needed
    const hasMore = totalResults > perPage;

    // Build response according to API contract
    const response: NearbyPlacesResponse = {
      data: places,
      meta: {
        total: totalResults,
        page: currentPage,
        per_page: perPage,
        has_more: hasMore
      }
    };

    // Add CORS headers for cross-origin requests
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=300', // Cache for 1 minute, stale for 5 minutes
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };

    return NextResponse.json(response, {
      status: 200,
      headers
    });

  } catch (error) {
    console.error('Unexpected error in /api/places:', error);

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred while processing your request',
          details: process.env.NODE_ENV === 'development' ? { error: String(error) } : {}
        }
      },
      { status: 500 }
    );
  }
}

/**
 * OPTIONS handler for CORS preflight requests
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400', // 24 hours
    },
  });
}