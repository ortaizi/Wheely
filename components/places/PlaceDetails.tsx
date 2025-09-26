/**
 * PlaceDetails Component - Progressive Disclosure for Accessibility Information
 *
 * Displays detailed place information with progressive disclosure following
 * S-Tier PWA design principles and Hebrew/RTL optimization.
 *
 * Constitutional Requirements:
 * - Accessibility-First: WCAG 2.1 AA compliant with ARIA labels
 * - Progressive Disclosure: Essential info first, detailed info on demand
 * - Hebrew/RTL Support: Native RTL layout with logical properties
 * - Touch-Friendly: 48×48px minimum touch targets
 * - Color-Blind Safe: Shape + icon + text accessibility indicators
 *
 * @fileoverview Place detail component with trust badges and photo gallery
 * @author Rolly Development Team
 * @version 1.0.0
 */

'use client';

import React, { useState, useMemo } from 'react';
import type { PlaceDetail, AccessibilityFeatures } from '@/lib/types/place';
import {
  getAccessibilityColor,
  getAccessibilityLabelHe,
  getTrustBadgeLabelHe,
  formatConfidenceScore,
  calculateDistance,
  type Coordinates
} from '@/lib/types/place';

// =============================================================================
// Component Props & Types
// =============================================================================

interface PlaceDetailsProps {
  /** Place data with reports and photos */
  place: PlaceDetail;
  /** User's current location for distance calculation */
  userLocation?: Coordinates;
  /** Callback when user wants to submit a report */
  onReportSubmit?: (placeId: string) => void;
  /** Callback when user wants to view photos */
  onPhotoView?: (photoId: string) => void;
  /** Loading state for async operations */
  isLoading?: boolean;
  /** Error message if place data failed to load */
  error?: string;
  /** Compact mode for map overlays */
  compact?: boolean;
}

interface DisclosureSection {
  title: string;
  content: React.ReactNode;
  isImportant: boolean;
  icon: string;
}

// =============================================================================
// PlaceDetails Component
// =============================================================================

export function PlaceDetails({
  place,
  userLocation,
  onReportSubmit,
  onPhotoView,
  isLoading = false,
  error,
  compact = false
}: PlaceDetailsProps) {
  // State for progressive disclosure
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['essentials']));
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [showAllReports, setShowAllReports] = useState(false);

  // Calculate distance from user location
  const distance = useMemo(() => {
    if (!userLocation) return null;
    return calculateDistance(userLocation, place.location);
  }, [userLocation, place.location]);

  // Format distance for display
  const distanceText = useMemo(() => {
    if (!distance) return null;
    if (distance < 100) return 'פחות מ-100 מטר';
    if (distance < 1000) return `${Math.round(distance)} מטר`;
    return `${(distance / 1000).toFixed(1)} ק"מ`;
  }, [distance]);

  // Toggle section expansion
  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  // Handle report submission
  const handleReportSubmit = () => {
    if (onReportSubmit) {
      onReportSubmit(place.id);
    }
  };

  // Handle photo viewing
  const handlePhotoView = (photoId: string) => {
    if (onPhotoView) {
      onPhotoView(photoId);
    }
  };

  // Error state
  if (error) {
    return (
      <div className="card border-s-4 border-s-red-500 bg-red-50" role="alert">
        <div className="flex items-center gap-3">
          <div className="text-red-500" aria-hidden="true">⚠</div>
          <div>
            <h3 className="hebrew-text font-medium text-red-800">שגיאה בטעינת נתונים</h3>
            <p className="hebrew-text text-sm text-red-600 mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="card" aria-live="polite" aria-label="טוען פרטי מקום">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  // Define disclosure sections
  const sections: DisclosureSection[] = [
    {
      title: 'מידע בסיסי',
      isImportant: true,
      icon: '📍',
      content: (
        <EssentialInfo
          place={place}
          distance={distanceText}
          onReportSubmit={handleReportSubmit}
        />
      )
    },
    {
      title: `דיווחים אחרונים (${place.recent_reports.length})`,
      isImportant: false,
      icon: '📝',
      content: (
        <ReportsSection
          reports={place.recent_reports}
          showAll={showAllReports}
          onToggleShowAll={() => setShowAllReports(!showAllReports)}
        />
      )
    },
    {
      title: `תמונות (${place.photos.length})`,
      isImportant: false,
      icon: '📷',
      content: (
        <PhotosSection
          photos={place.photos}
          showAll={showAllPhotos}
          onToggleShowAll={() => setShowAllPhotos(!showAllPhotos)}
          onPhotoView={handlePhotoView}
        />
      )
    },
    {
      title: 'תכונות נגישות',
      isImportant: false,
      icon: '♿',
      content: (
        <AccessibilityFeatures features={place.accessibility_features} />
      )
    }
  ];

  return (
    <div
      className={`space-y-4 ${compact ? 'max-w-sm' : 'max-w-2xl'}`}
      role="region"
      aria-labelledby="place-details-title"
    >
      {/* Place Header */}
      <div className="card">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2
              id="place-details-title"
              className="hebrew-text text-xl font-semibold text-gray-900 truncate"
            >
              {place.name}
            </h2>
            <p className="hebrew-text text-sm text-gray-600 mt-1">
              {place.address}
            </p>
            {place.category && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-sm text-gray-500" aria-hidden="true">
                  🏢
                </span>
                <span className="hebrew-text text-sm text-gray-700">
                  {place.category.name_he}
                </span>
              </div>
            )}
          </div>

          {/* Accessibility Status Badge */}
          <AccessibilityBadge
            status={place.current_accessibility_status}
            confidence={place.confidence_score}
          />
        </div>
      </div>

      {/* Progressive Disclosure Sections */}
      {sections.map((section, index) => {
        const isExpanded = expandedSections.has(section.title);
        const sectionId = `section-${index}`;

        return (
          <div key={section.title} className="card">
            <button
              type="button"
              className="w-full flex items-center justify-between text-start touch-target focus-ring"
              onClick={() => toggleSection(section.title)}
              aria-expanded={isExpanded}
              aria-controls={sectionId}
              aria-describedby={`${sectionId}-description`}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg" aria-hidden="true">
                  {section.icon}
                </span>
                <h3 className="hebrew-text font-medium text-gray-900">
                  {section.title}
                </h3>
                {section.isImportant && (
                  <span
                    className="trust-badge badge-verified text-xs"
                    aria-label="מידע חיוני"
                  >
                    חיוני
                  </span>
                )}
              </div>

              <div
                className={`transform transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                ⌄
              </div>
            </button>

            <div
              id={sectionId}
              className={`transition-all duration-300 overflow-hidden ${
                isExpanded ? 'max-h-screen opacity-100 mt-4' : 'max-h-0 opacity-0'
              }`}
              aria-hidden={!isExpanded}
            >
              {section.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// =============================================================================
// Sub-Components
// =============================================================================

/**
 * Accessibility status badge with color-blind safe indicators
 */
function AccessibilityBadge({
  status,
  confidence
}: {
  status: string;
  confidence: number;
}) {
  const color = getAccessibilityColor(status as any);
  const label = getAccessibilityLabelHe(status as any);
  const confidenceText = formatConfidenceScore(confidence);

  // Shape mapping for color-blind accessibility
  const shapeClass = {
    accessible: 'rounded-full', // Circle
    partial: 'rounded-md', // Triangle-like
    not_accessible: 'rounded-none' // Square
  }[status] || 'rounded-md';

  return (
    <div className="text-center">
      <div
        className={`${shapeClass} px-3 py-2 text-white text-sm font-medium flex items-center gap-2`}
        style={{ backgroundColor: color }}
        role="status"
        aria-label={`נגישות: ${label}, אמינות: ${confidenceText}`}
      >
        <span aria-hidden="true">
          {status === 'accessible' ? '✓' : status === 'partial' ? '△' : '✗'}
        </span>
        <span className="hebrew-text">{label}</span>
      </div>
      <div className="text-xs text-gray-500 mt-1 hebrew-text">
        אמינות: {confidenceText}
      </div>
    </div>
  );
}

/**
 * Essential place information - always visible first
 */
function EssentialInfo({
  place,
  distance,
  onReportSubmit
}: {
  place: PlaceDetail;
  distance: string | null;
  onReportSubmit: () => void;
}) {
  return (
    <div className="space-y-4">
      {/* Distance and Last Updated */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        {distance && (
          <div className="flex items-center gap-2">
            <span aria-hidden="true">📍</span>
            <span className="hebrew-text">מרחק: {distance}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span aria-hidden="true">🕒</span>
          <span className="hebrew-text">
            עודכן לאחרונה: {new Date(place.updated_at).toLocaleDateString('he-IL')}
          </span>
        </div>
      </div>

      {/* Recent Activity Summary */}
      {place.recent_report_count && place.recent_report_count > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <span aria-hidden="true">📊</span>
            <span className="hebrew-text text-sm font-medium text-blue-800">
              {place.recent_report_count} דיווחים ב-30 הימים האחרונים
            </span>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="border-t pt-4">
        <button
          type="button"
          onClick={onReportSubmit}
          className="w-full bg-accessible-500 hover:bg-accessible-600 text-white font-medium py-3 px-4 rounded-lg touch-target focus-ring hebrew-text transition-colors"
          aria-describedby="report-button-description"
        >
          דווח על שינוי נגישות
        </button>
        <p
          id="report-button-description"
          className="text-xs text-gray-500 mt-2 hebrew-text text-center"
        >
          עזור לקהילה עם מידע מעודכן על נגישות המקום
        </p>
      </div>
    </div>
  );
}

/**
 * Reports section with trust badges
 */
function ReportsSection({
  reports,
  showAll,
  onToggleShowAll
}: {
  reports: any[];
  showAll: boolean;
  onToggleShowAll: () => void;
}) {
  const displayReports = showAll ? reports : reports.slice(0, 3);

  if (reports.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <span aria-hidden="true">📝</span>
        <p className="hebrew-text mt-2">אין דיווחים זמינים עדיין</p>
        <p className="hebrew-text text-sm mt-1">היה הראשון לדווח על המקום הזה!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {displayReports.map((report, index) => (
        <div
          key={report.id}
          className="border rounded-lg p-3 bg-gray-50"
          role="article"
          aria-labelledby={`report-${index}-status`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span
                  id={`report-${index}-status`}
                  className={`text-sm font-medium ${
                    report.status === 'accessible' ? 'text-accessible-600' :
                    report.status === 'partial' ? 'text-partial-600' :
                    'text-not-accessible-600'
                  }`}
                >
                  {getAccessibilityLabelHe(report.status)}
                </span>
                <span
                  className={`trust-badge ${
                    report.trust_badge === 'verified' ? 'badge-verified' : 'badge-community'
                  }`}
                >
                  {getTrustBadgeLabelHe(report.trust_badge)}
                </span>
              </div>

              {report.note && (
                <p className="hebrew-text text-sm text-gray-700 mb-2">
                  {report.note}
                </p>
              )}

              <time
                className="text-xs text-gray-500 hebrew-text"
                dateTime={report.created_at}
              >
                {new Date(report.created_at).toLocaleDateString('he-IL')}
              </time>
            </div>
          </div>
        </div>
      ))}

      {reports.length > 3 && (
        <button
          type="button"
          onClick={onToggleShowAll}
          className="w-full text-center text-blue-600 hover:text-blue-800 text-sm font-medium py-2 touch-target focus-ring hebrew-text"
        >
          {showAll ? 'הצג פחות' : `הצג עוד ${reports.length - 3} דיווחים`}
        </button>
      )}
    </div>
  );
}

/**
 * Photos section with gallery view
 */
function PhotosSection({
  photos,
  showAll,
  onToggleShowAll,
  onPhotoView
}: {
  photos: any[];
  showAll: boolean;
  onToggleShowAll: () => void;
  onPhotoView: (photoId: string) => void;
}) {
  const displayPhotos = showAll ? photos : photos.slice(0, 4);

  if (photos.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <span aria-hidden="true">📷</span>
        <p className="hebrew-text mt-2">אין תמונות זמינות</p>
        <p className="hebrew-text text-sm mt-1">הוסף תמונה כדי לעזור לאחרים</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {displayPhotos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => onPhotoView(photo.id)}
            className="aspect-square bg-gray-100 rounded-lg overflow-hidden focus-ring hover:opacity-90 transition-opacity"
            aria-label={photo.alt_text_he}
          >
            <img
              src={photo.thumbnail_url || photo.storage_path}
              alt={photo.alt_text_he}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {photos.length > 4 && (
        <button
          type="button"
          onClick={onToggleShowAll}
          className="w-full text-center text-blue-600 hover:text-blue-800 text-sm font-medium py-2 touch-target focus-ring hebrew-text"
        >
          {showAll ? 'הצג פחות' : `הצג עוד ${photos.length - 4} תמונות`}
        </button>
      )}
    </div>
  );
}

/**
 * Accessibility features checklist
 */
function AccessibilityFeatures({ features }: { features: AccessibilityFeatures }) {
  const featuresList = [
    { key: 'entrance_accessible', label: 'כניסה נגישה', icon: '🚪' },
    { key: 'toilet_accessible', label: 'שירותים נגישים', icon: '🚽' },
    { key: 'parking_accessible', label: 'חניה נגישה', icon: '🅿️' },
    { key: 'elevator_available', label: 'מעלית זמינה', icon: '🛗' },
    { key: 'ramp_available', label: 'רמפה זמינה', icon: '⤴️' },
    { key: 'braille_signage', label: 'שילוט ברייל', icon: '⠠' },
    { key: 'audio_assistance', label: 'סיוע קולי', icon: '🔊' }
  ];

  const availableFeatures = featuresList.filter(
    feature => features[feature.key as keyof AccessibilityFeatures] === true
  );

  if (availableFeatures.length === 0) {
    return (
      <div className="text-center py-6 text-gray-500">
        <span aria-hidden="true">❓</span>
        <p className="hebrew-text mt-2">מידע על תכונות נגישות לא זמין</p>
        <p className="hebrew-text text-sm mt-1">דווח על תכונות שמצאת במקום</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="hebrew-text font-medium text-gray-900 mb-3">
        תכונות נגישות זמינות:
      </h4>
      <div className="space-y-2">
        {availableFeatures.map((feature) => (
          <div
            key={feature.key}
            className="flex items-center gap-3 p-2 bg-green-50 border border-green-200 rounded-lg"
          >
            <span className="text-lg" aria-hidden="true">
              {feature.icon}
            </span>
            <span className="hebrew-text text-sm font-medium text-green-800">
              {feature.label}
            </span>
            <span className="text-green-600 ms-auto" aria-hidden="true">✓</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PlaceDetails;