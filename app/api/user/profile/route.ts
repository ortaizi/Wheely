/**
 * GET /api/user/profile - User Profile API Endpoint
 *
 * Retrieve current user's profile and trust score information.
 * Includes activity history and contribution statistics.
 *
 * @route GET /api/user/profile
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

/**
 * User profile response structure
 */
interface UserProfileResponse {
  data: {
    id: string;
    email: string;
    created_at: string;
    trust_score: number;
    report_count: number;
    verified: boolean;
    trust_badge: 'new' | 'experienced' | 'verified';
    recent_activity: Array<{
      report_id: string;
      place_name: string;
      status: string;
      created_at: string;
    }>;
    contribution_stats: {
      total_reports: number;
      this_month_reports: number;
      places_reported: number;
      photos_uploaded: number;
      trust_score_breakdown: {
        account_age_contribution: number;
        activity_contribution: number;
        verification_contribution: number;
        community_feedback_contribution: number;
      };
    };
  };
}

/**
 * GET /api/user/profile - Get user profile
 *
 * Requires authentication. Returns the current user's profile information
 * including trust score, activity history, and contribution statistics.
 *
 * @param request - Next.js request object
 * @returns JSON response with user profile data
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        {
          error: {
            code: 'AUTHENTICATION_REQUIRED',
            message: 'Authentication token required',
            details: {
              header: 'Authorization: Bearer <token>'
            }
          }
        },
        { status: 401 }
      );
    }

    // Set up authenticated Supabase client
    const token = authHeader.replace('Bearer ', '');

    // Get current user from token
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_TOKEN',
            message: 'Invalid or expired authentication token',
            details: process.env.NODE_ENV === 'development' ? userError : {}
          }
        },
        { status: 401 }
      );
    }

    // Use Supabase RPC function for comprehensive profile data
    const { data: profileData, error: profileError } = await supabase
      .rpc('get_user_profile');

    if (profileError) {
      console.error('User profile query error:', profileError);
      return NextResponse.json(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to retrieve user profile',
            details: process.env.NODE_ENV === 'development' ? profileError : {}
          }
        },
        { status: 500 }
      );
    }

    if (!profileData || profileData.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'PROFILE_NOT_FOUND',
            message: 'User profile not found',
            details: {
              user_id: user.id
            }
          }
        },
        { status: 404 }
      );
    }

    const profile = profileData[0];

    // Get additional contribution statistics
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    // Get monthly report count
    const { count: monthlyReports } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', thirtyDaysAgo);

    // Get unique places reported
    const { data: uniquePlaces } = await supabase
      .from('reports')
      .select('place_id')
      .eq('user_id', user.id);

    const uniquePlaceCount = new Set(uniquePlaces?.map(r => r.place_id) || []).size;

    // Get photos uploaded count
    const { count: photosCount } = await supabase
      .from('photos')
      .select('*', { count: 'exact', head: true })
      .in('report_id',
        uniquePlaces?.map(() => profile.recent_activity)
          .flat()
          .map((activity: any) => activity.report_id) || []
      );

    // Calculate trust score breakdown
    const accountAgeMonths = Math.max(
      (Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30),
      0
    );

    const trustScoreBreakdown = {
      account_age_contribution: Math.min((accountAgeMonths / 12) * 0.20, 0.20), // 20% max from account age
      activity_contribution: Math.min((profile.report_count / 50) * 0.30, 0.30), // 30% max from activity
      verification_contribution: profile.verified ? 0.30 : 0, // 30% if verified
      community_feedback_contribution: Math.max(profile.trust_score - 1.0 - 0.50, 0) // Remaining from community feedback
    };

    // Build response
    const response: UserProfileResponse = {
      data: {
        id: profile.id,
        email: profile.email,
        created_at: profile.created_at,
        trust_score: profile.trust_score,
        report_count: profile.report_count,
        verified: profile.verified,
        trust_badge: profile.trust_badge,
        recent_activity: Array.isArray(profile.recent_activity) ? profile.recent_activity : [],
        contribution_stats: {
          total_reports: profile.report_count,
          this_month_reports: monthlyReports || 0,
          places_reported: uniquePlaceCount,
          photos_uploaded: photosCount || 0,
          trust_score_breakdown: trustScoreBreakdown
        }
      }
    };

    // Add security headers
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'private, no-cache, no-store, must-revalidate', // Never cache user profiles
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Pragma': 'no-cache',
      'Expires': '0'
    };

    return NextResponse.json(response, {
      status: 200,
      headers
    });

  } catch (error) {
    console.error('Unexpected error in /api/user/profile:', error);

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