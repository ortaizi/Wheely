/**
 * GET /api/categories - Place Categories API Endpoint
 *
 * Retrieve all available place categories with Hebrew/English names.
 * Includes category statistics and icon information for UI rendering.
 *
 * @route GET /api/categories
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';
import type { PlaceCategory } from '@/lib/types/place';

/**
 * Category response with additional metadata
 */
interface CategoryWithStats extends PlaceCategory {
  place_count: number;
  accessibility_breakdown: {
    accessible: number;
    partial: number;
    not_accessible: number;
  };
}

/**
 * API response structure for categories
 */
interface CategoriesResponse {
  data: CategoryWithStats[];
  meta: {
    total_categories: number;
    total_places: number;
    last_updated: string;
  };
}

/**
 * GET /api/categories - Get place categories
 *
 * Returns all available place categories with Hebrew/English names,
 * icons, colors, and accessibility statistics.
 *
 * @param request - Next.js request object
 * @returns JSON response with categories data
 */
export async function GET(request: NextRequest) {
  try {
    // Get categories with place count statistics
    const { data: categoriesData, error: categoriesError } = await supabase
      .from('categories')
      .select(`
        id,
        name_he,
        name_en,
        icon,
        color,
        places!inner (
          id,
          current_accessibility_status
        )
      `)
      .order('name_he', { ascending: true });

    if (categoriesError) {
      console.error('Categories query error:', categoriesError);
      return NextResponse.json(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to retrieve categories data',
            details: process.env.NODE_ENV === 'development' ? categoriesError : {}
          }
        },
        { status: 500 }
      );
    }

    // Also get categories without places for complete list
    const { data: allCategoriesData, error: allCategoriesError } = await supabase
      .from('categories')
      .select(`
        id,
        name_he,
        name_en,
        icon,
        color
      `)
      .order('name_he', { ascending: true });

    if (allCategoriesError) {
      console.error('All categories query error:', allCategoriesError);
      return NextResponse.json(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to retrieve all categories',
            details: process.env.NODE_ENV === 'development' ? allCategoriesError : {}
          }
        },
        { status: 500 }
      );
    }

    // Process categories with statistics
    const categoriesWithStats: CategoryWithStats[] = (allCategoriesData || []).map(category => {
      // Find category with places data
      const categoryWithPlaces = categoriesData?.find(c => c.id === category.id);
      const places = categoryWithPlaces?.places || [];

      // Calculate accessibility breakdown
      const breakdown = {
        accessible: 0,
        partial: 0,
        not_accessible: 0
      };

      places.forEach((place: any) => {
        if (place.current_accessibility_status) {
          const status = place.current_accessibility_status as keyof typeof breakdown;
          if (status in breakdown) {
            breakdown[status]++;
          }
        }
      });

      return {
        id: category.id,
        name_he: category.name_he,
        name_en: category.name_en,
        icon: category.icon,
        color: category.color,
        place_count: places.length,
        accessibility_breakdown: breakdown
      };
    });

    // Calculate metadata
    const totalPlaces = categoriesWithStats.reduce(
      (sum, category) => sum + category.place_count,
      0
    );

    const response: CategoriesResponse = {
      data: categoriesWithStats,
      meta: {
        total_categories: categoriesWithStats.length,
        total_places: totalPlaces,
        last_updated: new Date().toISOString()
      }
    };

    // Add caching headers since categories change infrequently
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400', // Cache for 1 hour, stale for 1 day
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'ETag': `"categories-${Date.now()}"` // Simple ETag for caching
    };

    return NextResponse.json(response, {
      status: 200,
      headers
    });

  } catch (error) {
    console.error('Unexpected error in /api/categories:', error);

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