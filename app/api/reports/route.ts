/**
 * POST /api/reports - Submit Accessibility Report API Endpoint
 *
 * Create new accessibility report for a place with optional photo upload.
 * Implements trust-weighted scoring and rate limiting for data integrity.
 *
 * @route POST /api/reports
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';
import { z } from 'zod';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// Create DOM purify instance for server-side sanitization
const window = new JSDOM('').window;
const purify = DOMPurify(window);

// Request validation schema
const ReportSubmissionSchema = z.object({
  place_id: z.string().uuid('Invalid place ID format'),
  status: z.enum(['accessible', 'partial', 'not_accessible'], {
    message: 'Status must be one of: accessible, partial, not_accessible'
  }),
  note: z.string()
    .max(500, 'Note cannot exceed 500 characters')
    .optional()
    .transform(val => val ? purify.sanitize(val.trim()) : undefined),
  accessibility_features: z.object({
    entrance_accessible: z.boolean().optional(),
    toilet_accessible: z.boolean().optional(),
    parking_accessible: z.boolean().optional(),
    elevator_available: z.boolean().optional(),
    ramp_available: z.boolean().optional(),
    braille_signage: z.boolean().optional(),
    audio_assistance: z.boolean().optional(),
  }).optional()
});

/**
 * POST /api/reports - Submit accessibility report
 *
 * Request Body:
 * - place_id (required): Target place identifier (UUID)
 * - status (required): Accessibility status (accessible|partial|not_accessible)
 * - note (optional): Descriptive note (max 500 chars)
 * - accessibility_features (optional): Specific accessibility features
 *
 * @param request - Next.js request object
 * @returns JSON response with created report data
 */
export async function POST(request: NextRequest) {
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

    // Extract and validate request body
    let requestBody;
    try {
      requestBody = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_JSON',
            message: 'Request body must be valid JSON',
            details: {}
          }
        },
        { status: 400 }
      );
    }

    // Validate request data using Zod schema
    const validation = ReportSubmissionSchema.safeParse(requestBody);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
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

    const validatedData = validation.data;

    // Set up authenticated Supabase client
    const token = authHeader.replace('Bearer ', '');
    const authenticatedSupabase = supabase.auth.setSession({
      access_token: token,
      refresh_token: token
    });

    // Verify place exists
    const { data: placeData, error: placeError } = await supabase
      .from('places')
      .select('id, name')
      .eq('id', validatedData.place_id)
      .single();

    if (placeError || !placeData) {
      return NextResponse.json(
        {
          error: {
            code: 'PLACE_NOT_FOUND',
            message: 'Place not found',
            details: {
              place_id: validatedData.place_id
            }
          }
        },
        { status: 404 }
      );
    }

    // Submit report using Supabase RPC function for trust scoring
    const { data: reportResult, error: reportError } = await supabase
      .rpc('submit_accessibility_report', {
        target_place_id: validatedData.place_id,
        report_status: validatedData.status,
        report_note: validatedData.note || null,
        photo_url: null // Will be updated in separate photo upload endpoint
      });

    if (reportError) {
      console.error('Report submission error:', reportError);

      // Handle specific errors
      if (reportError.message?.includes('already submitted today')) {
        return NextResponse.json(
          {
            error: {
              code: 'RATE_LIMIT_EXCEEDED',
              message: 'דיווח כבר נשלח היום עבור מקום זה',
              details: {
                limit: 'One report per place per day',
                retry_after: 'Tomorrow'
              }
            }
          },
          { status: 429 }
        );
      }

      if (reportError.message?.includes('Authentication required')) {
        return NextResponse.json(
          {
            error: {
              code: 'UNAUTHORIZED',
              message: 'User authentication failed',
              details: {}
            }
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        {
          error: {
            code: 'SUBMISSION_FAILED',
            message: 'Failed to submit accessibility report',
            details: process.env.NODE_ENV === 'development' ? reportError : {}
          }
        },
        { status: 500 }
      );
    }

    // Check if submission was successful
    if (!reportResult || reportResult.length === 0 || !reportResult[0].success) {
      const errorMessage = reportResult?.[0]?.message || 'Unknown error occurred';
      return NextResponse.json(
        {
          error: {
            code: 'SUBMISSION_FAILED',
            message: errorMessage,
            details: {}
          }
        },
        { status: 400 }
      );
    }

    const report = reportResult[0];

    // Build successful response
    const response = {
      data: {
        id: report.report_id,
        place_id: validatedData.place_id,
        status: validatedData.status,
        note: validatedData.note,
        created_at: new Date().toISOString(),
        is_verified: false,
        trust_badge: 'community' as const
      },
      message: report.message || 'תודה! הדיווח שלך עוזר לקהילה',
      place_update: {
        new_status: report.new_place_status,
        new_confidence: report.new_confidence_score
      }
    };

    // Add security headers
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'X-RateLimit-Limit': '1',
      'X-RateLimit-Window': '86400', // 24 hours
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    };

    return NextResponse.json(response, {
      status: 201,
      headers
    });

  } catch (error) {
    console.error('Unexpected error in /api/reports:', error);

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
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400', // 24 hours
    },
  });
}