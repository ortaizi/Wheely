/**
 * GET /api/places/[id] - Place Details API Endpoint
 *
 * Retrieve comprehensive place details including recent reports and photos.
 * Uses Supabase RPC function for optimized data fetching with joins.
 *
 * @route GET /api/places/{placeId}
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';
import type { PlaceDetailResponse, PlaceDetail } from '@/lib/types/place';

/**
 * GET /api/places/[id] - Get detailed place information
 *
 * Path Parameters:
 * - id (required): Unique place identifier (UUID)
 *
 * @param request - Next.js request object
 * @param params - Route parameters containing place ID
 * @returns JSON response with detailed place information
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const placeId = params.id;

    // Validate place ID format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!placeId || !uuidRegex.test(placeId)) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_PLACE_ID',
            message: 'Place ID must be a valid UUID',
            details: {
              received: placeId,
              expected: 'UUID format (e.g., 123e4567-e89b-12d3-a456-426614174000)'
            }
          }
        },
        { status: 400 }
      );
    }

    // Use Supabase RPC function for optimized place details query
    const { data: placeData, error: placeError } = await supabase
      .rpc('get_place_details', {
        place_uuid: placeId
      });

    if (placeError) {
      console.error('Place details query error:', placeError);
      return NextResponse.json(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to retrieve place details',
            details: process.env.NODE_ENV === 'development' ? placeError : {}
          }
        },
        { status: 500 }
      );
    }

    // Check if place exists
    if (!placeData || placeData.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'PLACE_NOT_FOUND',
            message: 'Place not found',
            details: {
              place_id: placeId
            }
          }
        },
        { status: 404 }
      );
    }

    const place = placeData[0];

    // Transform data to match API contract
    const placeDetail: PlaceDetail = {
      id: place.id,
      name: place.name,
      address: place.address,
      location: {
        lat: place.lat,
        lng: place.lng
      },
      current_accessibility_status: place.current_accessibility_status,
      confidence_score: place.confidence_score,
      updated_at: place.updated_at,
      category: {
        id: place.category_id || '',
        name_he: place.category_name_he || '',
        name_en: '', // Will be populated from categories table if needed
        icon: place.category_icon || '',
        color: '#808080' // Default color
      },
      recent_reports: Array.isArray(place.recent_reports) ? place.recent_reports.map((report: any) => ({
        id: report.id,
        status: report.status,
        note: report.note,
        created_at: report.created_at,
        is_verified: report.is_verified,
        trust_badge: report.trust_badge
      })) : [],
      photos: Array.isArray(place.photos) ? place.photos.map((photo: any) => ({
        id: photo.id,
        storage_path: photo.storage_path,
        alt_text_he: photo.alt_text_he,
        alt_text_en: photo.alt_text_en,
        created_at: photo.created_at,
        thumbnail_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reports-photos/${photo.storage_path}?width=300&height=300`
      })) : [],
      accessibility_features: place.accessibility_features || {
        entrance_accessible: false,
        toilet_accessible: false,
        parking_accessible: false,
        elevator_available: false,
        ramp_available: false,
        braille_signage: false,
        audio_assistance: false
      }
    };

    // Build response according to API contract
    const response: PlaceDetailResponse = {
      data: placeDetail
    };

    // Add CORS headers and caching
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=900', // Cache for 5 minutes, stale for 15 minutes
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'ETag': `"${placeId}-${new Date(place.updated_at).getTime()}"` // ETag for caching
    };

    return NextResponse.json(response, {
      status: 200,
      headers
    });

  } catch (error) {
    console.error('Unexpected error in /api/places/[id]:', error);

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