/**
 * POST /api/reports/[id]/photos - Photo Upload API Endpoint
 *
 * Upload accessibility photo with secure filename generation and content validation.
 * Implements user folder isolation and comprehensive security measures.
 *
 * @route POST /api/reports/{reportId}/photos
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase, createServiceRoleClient } from '@/lib/supabase/client';
import { z } from 'zod';
import DOMPurify from 'dompurify';
import { randomUUID } from 'crypto';
import {
  createSupabaseImageUrl,
  validateImageFile
} from '@/lib/utils/image-optimization';

// Create DOM purify instance for server-side sanitization
let purify: any;
if (typeof window !== 'undefined') {
  purify = DOMPurify(window);
} else {
  const { JSDOM } = require('jsdom');
  const jsdomWindow = new JSDOM('').window;
  purify = DOMPurify(jsdomWindow);
}

// Photo upload validation schema
const PhotoUploadSchema = z.object({
  alt_text_he: z.string()
    .min(1, 'Hebrew alt text is required')
    .max(200, 'Hebrew alt text cannot exceed 200 characters')
    .transform(val => purify.sanitize(val.trim())),
  alt_text_en: z.string()
    .min(1, 'English alt text is required')
    .max(200, 'English alt text cannot exceed 200 characters')
    .transform(val => purify.sanitize(val.trim()))
});

// Allowed file types and sizes
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const SUPPORTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

/**
 * POST /api/reports/[id]/photos - Upload photo for report
 *
 * Path Parameters:
 * - id (required): Report identifier (UUID)
 *
 * Form Data:
 * - photo (required): Photo file (JPEG/PNG/WebP, max 5MB)
 * - alt_text_he (required): Hebrew alt text for accessibility
 * - alt_text_en (required): English alt text for accessibility
 *
 * @param request - Next.js request object
 * @param params - Route parameters containing report ID
 * @returns JSON response with uploaded photo data
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const reportId = params.id;

    // Validate report ID format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!reportId || !uuidRegex.test(reportId)) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_REPORT_ID',
            message: 'Report ID must be a valid UUID',
            details: {
              received: reportId,
              expected: 'UUID format'
            }
          }
        },
        { status: 400 }
      );
    }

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

    // Parse multipart form data
    const formData = await request.formData();
    const photoFile = formData.get('photo') as File;
    const altTextHe = formData.get('alt_text_he') as string;
    const altTextEn = formData.get('alt_text_en') as string;

    // Validate photo file
    if (!photoFile) {
      return NextResponse.json(
        {
          error: {
            code: 'MISSING_PHOTO',
            message: 'Photo file is required',
            details: {
              field: 'photo',
              expected: 'File (JPEG/PNG/WebP, max 5MB)'
            }
          }
        },
        { status: 400 }
      );
    }

    // Validate file size
    if (photoFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'File size exceeds 5MB limit',
            details: {
              received_size: photoFile.size,
              max_size: MAX_FILE_SIZE,
              received_mb: Math.round(photoFile.size / 1024 / 1024 * 100) / 100
            }
          }
        },
        { status: 413 }
      );
    }

    // Validate file type
    if (!ALLOWED_MIME_TYPES.includes(photoFile.type)) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_FILE_TYPE',
            message: 'Only JPEG, PNG, and WebP files are allowed',
            details: {
              received: photoFile.type,
              allowed: ALLOWED_MIME_TYPES
            }
          }
        },
        { status: 400 }
      );
    }

    // Validate alt text fields
    const altTextValidation = PhotoUploadSchema.safeParse({
      alt_text_he: altTextHe,
      alt_text_en: altTextEn
    });

    if (!altTextValidation.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid alt text data',
            details: altTextValidation.error.issues.map(err => ({
              field: err.path.join('.'),
              message: err.message,
              received: err.input
            }))
          }
        },
        { status: 400 }
      );
    }

    const validatedAltText = altTextValidation.data;

    // Set up authenticated Supabase client
    const token = authHeader.replace('Bearer ', '');
    const authenticatedSupabase = supabase.auth.setSession({
      access_token: token,
      refresh_token: token
    });

    // Verify report exists and user owns it
    const { data: reportData, error: reportError } = await supabase
      .from('reports')
      .select('id, place_id, user_id')
      .eq('id', reportId)
      .single();

    if (reportError || !reportData) {
      return NextResponse.json(
        {
          error: {
            code: 'REPORT_NOT_FOUND',
            message: 'Report not found or access denied',
            details: {
              report_id: reportId
            }
          }
        },
        { status: 404 }
      );
    }

    // Get current user from session to verify ownership
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user || user.id !== reportData.user_id) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'You can only upload photos to your own reports',
            details: {
              report_id: reportId
            }
          }
        },
        { status: 403 }
      );
    }

    // Generate secure filename with user isolation
    const fileExtension = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    if (!SUPPORTED_EXTENSIONS.includes(fileExtension)) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_FILE_EXTENSION',
            message: 'File extension not supported',
            details: {
              received: fileExtension,
              supported: SUPPORTED_EXTENSIONS
            }
          }
        },
        { status: 400 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const uniqueId = randomUUID();
    const secureFilename = `${user.id}/${timestamp}_${uniqueId}.${fileExtension}`;

    // Upload file to Supabase Storage with RLS
    const serviceRoleClient = createServiceRoleClient();
    const fileBuffer = await photoFile.arrayBuffer();

    const { data: uploadData, error: uploadError } = await serviceRoleClient.storage
      .from('reports-photos')
      .upload(secureFilename, fileBuffer, {
        contentType: photoFile.type,
        cacheControl: '31536000', // 1 year cache
        upsert: false
      });

    if (uploadError) {
      console.error('Photo upload error:', uploadError);
      return NextResponse.json(
        {
          error: {
            code: 'UPLOAD_FAILED',
            message: 'Failed to upload photo',
            details: process.env.NODE_ENV === 'development' ? uploadError : {}
          }
        },
        { status: 500 }
      );
    }

    // Create photo record in database
    const { data: photoRecord, error: photoError } = await supabase
      .from('photos')
      .insert({
        report_id: reportId,
        place_id: reportData.place_id,
        storage_path: secureFilename,
        alt_text_he: validatedAltText.alt_text_he,
        alt_text_en: validatedAltText.alt_text_en,
        file_size: photoFile.size
      })
      .select()
      .single();

    if (photoError) {
      // Clean up uploaded file if database insertion fails
      await serviceRoleClient.storage
        .from('reports-photos')
        .remove([secureFilename]);

      console.error('Photo record creation error:', photoError);
      return NextResponse.json(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to create photo record',
            details: process.env.NODE_ENV === 'development' ? photoError : {}
          }
        },
        { status: 500 }
      );
    }

    // Update report with photo URL
    await supabase
      .from('reports')
      .update({
        photo_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reports-photos/${secureFilename}`
      })
      .eq('id', reportId);

    // Generate optimized URLs for different use cases
    const baseUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reports-photos/${secureFilename}`;

    // Thumbnail URL (200x150, WebP, medium quality)
    const thumbnailUrl = createSupabaseImageUrl(baseUrl, {
      width: 200,
      height: 150,
      quality: 60,
      format: 'webp',
      resize: 'cover'
    });

    // Medium size URL for mobile/tablet (640px width, WebP, high quality)
    const mediumUrl = createSupabaseImageUrl(baseUrl, {
      width: 640,
      quality: 80,
      format: 'webp',
      resize: 'contain'
    });

    // Large size URL for desktop (1024px width, WebP, high quality)
    const largeUrl = createSupabaseImageUrl(baseUrl, {
      width: 1024,
      quality: 85,
      format: 'webp',
      resize: 'contain'
    });

    // Build response with optimized URLs
    const response = {
      data: {
        id: photoRecord.id,
        report_id: reportId,
        storage_path: secureFilename,
        alt_text_he: validatedAltText.alt_text_he,
        alt_text_en: validatedAltText.alt_text_en,
        created_at: photoRecord.created_at,
        file_size: photoFile.size,
        // Optimized image URLs for different screen sizes
        thumbnail_url: thumbnailUrl,
        medium_url: mediumUrl,
        large_url: largeUrl,
        full_url: baseUrl,
        // Next.js Image component friendly URLs
        optimized_urls: {
          '200w': thumbnailUrl,
          '640w': mediumUrl,
          '1024w': largeUrl,
          original: baseUrl
        }
      }
    };

    // Add security headers
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.NODE_ENV === 'development' ? '*' : process.env.NEXT_PUBLIC_APP_URL || '',
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    };

    return NextResponse.json(response, {
      status: 201,
      headers
    });

  } catch (error) {
    console.error('Unexpected error in /api/reports/[id]/photos:', error);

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