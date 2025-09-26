/**
 * Place Model - Wheelchair Accessibility Platform
 *
 * Physical locations with accessibility information and PostGIS coordinates.
 * Supports trust-weighted scoring and real-time updates.
 *
 * Constitutional Requirements:
 * - Accessibility-First: WCAG compliant data structures
 * - Hebrew/RTL Support: Native Hebrew place names
 * - Security-First: Type validation and sanitization
 * - Real-time Updates: Optimized for live map updates
 */

import { z } from 'zod';

// =============================================================================
// Core Types & Enums
// =============================================================================

/**
 * Accessibility status for places
 * Color-blind safe indicators with shape + icon combinations
 */
export const AccessibilityStatus = {
  ACCESSIBLE: 'accessible' as const,
  PARTIAL: 'partial' as const,
  NOT_ACCESSIBLE: 'not_accessible' as const,
} as const;

export type AccessibilityStatus = typeof AccessibilityStatus[keyof typeof AccessibilityStatus];

/**
 * Trust level badges for data accuracy visualization
 */
export const TrustBadge = {
  COMMUNITY: 'community' as const,
  VERIFIED: 'verified' as const,
} as const;

export type TrustBadge = typeof TrustBadge[keyof typeof TrustBadge];

/**
 * PostGIS coordinate structure
 * Uses geography(POINT) for accurate distance calculations
 */
export interface Coordinates {
  /** Latitude (-90 to 90) */
  lat: number;
  /** Longitude (-180 to 180) */
  lng: number;
}

/**
 * Accessibility features detected from reports
 * Based on Hebrew/English keyword analysis
 */
export interface AccessibilityFeatures {
  /** Wheelchair accessible entrance available */
  entrance_accessible?: boolean;
  /** Accessible toilet facilities */
  toilet_accessible?: boolean;
  /** Accessible parking spaces */
  parking_accessible?: boolean;
  /** Elevator access available */
  elevator_available?: boolean;
  /** Ramp access available */
  ramp_available?: boolean;
  /** Braille signage present */
  braille_signage?: boolean;
  /** Audio assistance available */
  audio_assistance?: boolean;
}

// =============================================================================
// Validation Schemas (Zod)
// =============================================================================

/**
 * Coordinates validation schema
 * Ensures valid GPS coordinates for PostGIS
 */
export const CoordinatesSchema = z.object({
  lat: z.number()
    .min(-90, 'Latitude must be >= -90')
    .max(90, 'Latitude must be <= 90'),
  lng: z.number()
    .min(-180, 'Longitude must be >= -180')
    .max(180, 'Longitude must be <= 180'),
});

/**
 * Accessibility status validation
 */
export const AccessibilityStatusSchema = z.enum([
  AccessibilityStatus.ACCESSIBLE,
  AccessibilityStatus.PARTIAL,
  AccessibilityStatus.NOT_ACCESSIBLE,
]);

/**
 * Trust badge validation
 */
export const TrustBadgeSchema = z.enum([
  TrustBadge.COMMUNITY,
  TrustBadge.VERIFIED,
]);

/**
 * Accessibility features validation
 */
export const AccessibilityFeaturesSchema = z.object({
  entrance_accessible: z.boolean().optional(),
  toilet_accessible: z.boolean().optional(),
  parking_accessible: z.boolean().optional(),
  elevator_available: z.boolean().optional(),
  ramp_available: z.boolean().optional(),
  braille_signage: z.boolean().optional(),
  audio_assistance: z.boolean().optional(),
});

// =============================================================================
// Core Place Interfaces
// =============================================================================

/**
 * Base Place interface
 * Minimal data structure for map pins and lists
 */
export interface Place {
  /** Unique place identifier (UUID) */
  id: string;
  /** Place name in Hebrew (primary language) */
  name: string;
  /** Full address with postal code */
  address: string;
  /** PostGIS coordinates for spatial queries */
  location: Coordinates;
  /** Current aggregated accessibility status */
  current_accessibility_status: AccessibilityStatus;
  /** Confidence score (0.0 - 1.0) based on trust-weighted reports */
  confidence_score: number;
  /** Place category information */
  category?: PlaceCategory;
  /** Distance from user location (meters) - calculated field */
  distance?: number;
  /** Last status update timestamp */
  updated_at: string;
}

/**
 * Detailed place information
 * Extended data for place detail views
 */
export interface PlaceDetail extends Place {
  /** Recent accessibility reports (last 10) */
  recent_reports: PlaceReport[];
  /** Accessibility photos (last 20) */
  photos: PlacePhoto[];
  /** Aggregated accessibility features from reports */
  accessibility_features: AccessibilityFeatures;
  /** Number of reports in last 30 days */
  recent_report_count?: number;
}

/**
 * Place category for filtering and organization
 */
export interface PlaceCategory {
  /** Category UUID */
  id: string;
  /** Hebrew category name */
  name_he: string;
  /** English category name */
  name_en: string;
  /** Icon identifier for map pins */
  icon: string;
  /** Hex color code for categorization */
  color: string;
}

/**
 * Simplified report data for place details
 */
export interface PlaceReport {
  /** Report UUID */
  id: string;
  /** Reported accessibility status */
  status: AccessibilityStatus;
  /** Optional user note (sanitized) */
  note?: string;
  /** Report creation timestamp */
  created_at: string;
  /** Official verification flag */
  is_verified: boolean;
  /** Trust level indicator */
  trust_badge: TrustBadge;
}

/**
 * Photo data for place visualizations
 */
export interface PlacePhoto {
  /** Photo UUID */
  id: string;
  /** Secure storage path */
  storage_path: string;
  /** Hebrew alt text for accessibility */
  alt_text_he: string;
  /** English alt text for accessibility */
  alt_text_en: string;
  /** Upload timestamp */
  created_at: string;
  /** Optimized thumbnail URL */
  thumbnail_url?: string;
}

// =============================================================================
// API Request/Response Types
// =============================================================================

/**
 * Nearby places query parameters
 * For GET /api/places endpoint
 */
export interface NearbyPlacesParams {
  /** User latitude */
  lat: number;
  /** User longitude */
  lng: number;
  /** Search radius in meters (100-10000) */
  radius?: number;
  /** Filter by accessibility status */
  accessibility_filter?: AccessibilityStatus;
  /** Filter by category UUID */
  category_id?: string;
  /** Maximum results (default: 50) */
  limit?: number;
}

/**
 * API response for nearby places
 */
export interface NearbyPlacesResponse {
  data: Place[];
  meta: {
    total: number;
    page: number;
    per_page: number;
    has_more: boolean;
  };
}

/**
 * API response for place details
 */
export interface PlaceDetailResponse {
  data: PlaceDetail;
}

/**
 * Place search parameters
 */
export interface PlaceSearchParams {
  /** Search query (name or address) */
  query: string;
  /** User latitude for distance calculation */
  lat?: number;
  /** User longitude for distance calculation */
  lng?: number;
  /** Maximum results */
  limit?: number;
}

// =============================================================================
// Real-time Update Types
// =============================================================================

/**
 * Real-time place update event
 * For Supabase real-time subscriptions
 */
export interface PlaceUpdateEvent {
  /** Place UUID */
  place_id: string;
  /** Previous accessibility status */
  old_status: AccessibilityStatus;
  /** New accessibility status */
  new_status: AccessibilityStatus;
  /** Updated confidence score */
  confidence_score: number;
  /** Update timestamp */
  updated_at: string;
}

/**
 * Optimistic update data for immediate UI feedback
 */
export interface OptimisticPlaceUpdate {
  /** Place UUID */
  place_id: string;
  /** New status (from user report) */
  new_status: AccessibilityStatus;
  /** Estimated confidence score */
  estimated_confidence: number;
  /** User's trust score impact */
  user_trust_impact: number;
}

// =============================================================================
// Validation Schemas (Full Objects)
// =============================================================================

/**
 * Place validation schema
 */
export const PlaceSchema = z.object({
  id: z.string().uuid('Invalid place ID'),
  name: z.string()
    .min(1, 'Place name is required')
    .max(200, 'Place name too long'),
  address: z.string()
    .min(1, 'Address is required'),
  location: CoordinatesSchema,
  current_accessibility_status: AccessibilityStatusSchema,
  confidence_score: z.number()
    .min(0, 'Confidence score must be >= 0')
    .max(1, 'Confidence score must be <= 1'),
  category: z.object({
    id: z.string().uuid(),
    name_he: z.string(),
    name_en: z.string(),
    icon: z.string(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format'),
  }).optional(),
  distance: z.number().min(0).optional(),
  updated_at: z.string().datetime(),
});

/**
 * Place detail validation schema
 */
export const PlaceDetailSchema = PlaceSchema.extend({
  recent_reports: z.array(z.object({
    id: z.string().uuid(),
    status: AccessibilityStatusSchema,
    note: z.string().max(500).optional(),
    created_at: z.string().datetime(),
    is_verified: z.boolean(),
    trust_badge: TrustBadgeSchema,
  })),
  photos: z.array(z.object({
    id: z.string().uuid(),
    storage_path: z.string(),
    alt_text_he: z.string(),
    alt_text_en: z.string(),
    created_at: z.string().datetime(),
    thumbnail_url: z.string().url().optional(),
  })),
  accessibility_features: AccessibilityFeaturesSchema,
  recent_report_count: z.number().min(0).optional(),
});

/**
 * Nearby places parameters validation
 */
export const NearbyPlacesParamsSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius: z.number().min(100).max(10000).default(1000),
  accessibility_filter: AccessibilityStatusSchema.optional(),
  category_id: z.string().uuid().optional(),
  limit: z.number().min(1).max(100).default(50),
});

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Calculate distance between two coordinates
 * Uses Haversine formula for accurate results
 */
export function calculateDistance(
  point1: Coordinates,
  point2: Coordinates
): number {
  const R = 6371000; // Earth radius in meters
  const φ1 = point1.lat * Math.PI / 180;
  const φ2 = point2.lat * Math.PI / 180;
  const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
  const Δλ = (point2.lng - point1.lng) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Get accessibility status color for UI
 * Color-blind safe palette from design system
 */
export function getAccessibilityColor(status: AccessibilityStatus): string {
  switch (status) {
    case AccessibilityStatus.ACCESSIBLE:
      return '#008080'; // Trustworthy Teal
    case AccessibilityStatus.PARTIAL:
      return '#FF7F50'; // Cautionary Orange
    case AccessibilityStatus.NOT_ACCESSIBLE:
      return '#CD5C5C'; // Alerting Red
    default:
      return '#808080'; // Neutral Gray
  }
}

/**
 * Get accessibility status label in Hebrew
 * Primary language for RTL interface
 */
export function getAccessibilityLabelHe(status: AccessibilityStatus): string {
  switch (status) {
    case AccessibilityStatus.ACCESSIBLE:
      return 'נגיש במלואו';
    case AccessibilityStatus.PARTIAL:
      return 'נגיש חלקית';
    case AccessibilityStatus.NOT_ACCESSIBLE:
      return 'לא נגיש';
    default:
      return 'לא ידוע';
  }
}

/**
 * Get accessibility status label in English
 * Secondary language for reference
 */
export function getAccessibilityLabelEn(status: AccessibilityStatus): string {
  switch (status) {
    case AccessibilityStatus.ACCESSIBLE:
      return 'Fully Accessible';
    case AccessibilityStatus.PARTIAL:
      return 'Partially Accessible';
    case AccessibilityStatus.NOT_ACCESSIBLE:
      return 'Not Accessible';
    default:
      return 'Unknown';
  }
}

/**
 * Validate place coordinates
 * Ensures coordinates are within Israel's boundaries (approximate)
 */
export function validateIsraeliCoordinates(coords: Coordinates): boolean {
  // Approximate Israel boundaries
  const ISRAEL_BOUNDS = {
    north: 33.4,
    south: 29.4,
    east: 35.9,
    west: 34.2,
  };

  return (
    coords.lat >= ISRAEL_BOUNDS.south &&
    coords.lat <= ISRAEL_BOUNDS.north &&
    coords.lng >= ISRAEL_BOUNDS.west &&
    coords.lng <= ISRAEL_BOUNDS.east
  );
}

/**
 * Format confidence score for display
 * Converts 0-1 score to percentage with appropriate precision
 */
export function formatConfidenceScore(score: number): string {
  const percentage = Math.round(score * 100);
  return `${percentage}%`;
}

/**
 * Determine trust badge from verification status
 */
export function getTrustBadge(isVerified: boolean): TrustBadge {
  return isVerified ? TrustBadge.VERIFIED : TrustBadge.COMMUNITY;
}

/**
 * Get trust badge label in Hebrew
 */
export function getTrustBadgeLabelHe(badge: TrustBadge): string {
  switch (badge) {
    case TrustBadge.VERIFIED:
      return 'מאומת רשמית';
    case TrustBadge.COMMUNITY:
      return 'דיווח קהילתי';
    default:
      return 'לא ידוע';
  }
}

/**
 * Get trust badge label in English
 */
export function getTrustBadgeLabelEn(badge: TrustBadge): string {
  switch (badge) {
    case TrustBadge.VERIFIED:
      return 'Officially Verified';
    case TrustBadge.COMMUNITY:
      return 'Community Report';
    default:
      return 'Unknown';
  }
}

// =============================================================================
// Type Guards
// =============================================================================

/**
 * Type guard for Place interface
 */
export function isPlace(obj: any): obj is Place {
  try {
    PlaceSchema.parse(obj);
    return true;
  } catch {
    return false;
  }
}

/**
 * Type guard for PlaceDetail interface
 */
export function isPlaceDetail(obj: any): obj is PlaceDetail {
  try {
    PlaceDetailSchema.parse(obj);
    return true;
  } catch {
    return false;
  }
}

/**
 * Type guard for Coordinates interface
 */
export function isCoordinates(obj: any): obj is Coordinates {
  try {
    CoordinatesSchema.parse(obj);
    return true;
  } catch {
    return false;
  }
}

// =============================================================================
// Constants
// =============================================================================

/**
 * Default place category icons
 */
export const PLACE_CATEGORY_ICONS = {
  CAFE: 'coffee',
  HOSPITAL: 'hospital',
  LIBRARY: 'book',
  TRAIN_STATION: 'train',
  SHOPPING_CENTER: 'shopping',
  PARK: 'tree',
  RESTAURANT: 'restaurant',
  PHARMACY: 'pharmacy',
  BANK: 'bank',
  GAS_STATION: 'gas',
} as const;

/**
 * Map pin shapes for accessibility status
 * Ensures color-blind accessibility
 */
export const ACCESSIBILITY_PIN_SHAPES = {
  [AccessibilityStatus.ACCESSIBLE]: 'circle',
  [AccessibilityStatus.PARTIAL]: 'triangle',
  [AccessibilityStatus.NOT_ACCESSIBLE]: 'square',
} as const;

/**
 * Confidence score thresholds
 */
export const CONFIDENCE_THRESHOLDS = {
  HIGH: 0.8,
  MEDIUM: 0.3,
  LOW: 0.0,
} as const;

/**
 * Distance display thresholds (meters)
 */
export const DISTANCE_THRESHOLDS = {
  VERY_CLOSE: 100,
  WALKING: 500,
  NEARBY: 1000,
  FAR: 5000,
} as const;

export default {
  // Types
  AccessibilityStatus,
  TrustBadge,
  PLACE_CATEGORY_ICONS,
  ACCESSIBILITY_PIN_SHAPES,
  CONFIDENCE_THRESHOLDS,
  DISTANCE_THRESHOLDS,

  // Schemas
  PlaceSchema,
  PlaceDetailSchema,
  CoordinatesSchema,
  AccessibilityStatusSchema,
  TrustBadgeSchema,
  NearbyPlacesParamsSchema,
  AccessibilityFeaturesSchema,

  // Utilities
  calculateDistance,
  getAccessibilityColor,
  getAccessibilityLabelHe,
  getAccessibilityLabelEn,
  validateIsraeliCoordinates,
  formatConfidenceScore,
  getTrustBadge,
  getTrustBadgeLabelHe,
  getTrustBadgeLabelEn,

  // Type guards
  isPlace,
  isPlaceDetail,
  isCoordinates,
};