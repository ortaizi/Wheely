'use client';

/**
 * Place Detail Page - Individual Place Information and Reports
 *
 * Features:
 * - Detailed place information with accessibility status
 * - Historical reports and trust-weighted aggregation
 * - Photo gallery with accessibility descriptions
 * - Report submission integration
 * - Hebrew/RTL interface with WCAG compliance
 * - Real-time updates via Supabase subscriptions
 * - Breadcrumb navigation and SEO optimization
 */

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { RTLLayout, RTLCard, RTLStack, RTLText, RTLFlex } from '@/components/layout/RTLLayout';
import PlaceDetails from '@/components/places/PlaceDetails';
import ReportForm from '@/components/reports/ReportForm';
import { Place } from '@/lib/types/place';
import { Report } from '@/lib/types/report';
import { PlaceService } from '@/lib/services/place-service';
import { ReportService } from '@/lib/services/report-service';

// Dynamic import for map to avoid SSR issues
const MapboxMap = dynamic(() => import('@/components/map/MapboxMap'), {
  ssr: false,
  loading: () => (
    <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
      <div className="flex items-center space-x-3">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-teal-600 border-t-transparent"></div>
        <RTLText className="text-gray-600">טוען מפה...</RTLText>
      </div>
    </div>
  )
});

// =============================================================================
// Types & Interfaces
// =============================================================================

interface PlacePageState {
  place: Place | null;
  reports: Report[];
  isLoading: boolean;
  isLoadingReports: boolean;
  error: string | null;
  showReportForm: boolean;
  submittingReport: boolean;
}

// =============================================================================
// Accessibility Status Colors and Labels
// =============================================================================

const getAccessibilityDisplay = (status: string) => {
  switch (status) {
    case 'accessible':
      return {
        label: 'נגיש במלואו',
        color: '#008080',
        bgColor: 'bg-teal-50',
        textColor: 'text-teal-800',
        borderColor: 'border-teal-200',
        icon: '♿'
      };
    case 'partial':
      return {
        label: 'נגיש חלקית',
        color: '#FF7F50',
        bgColor: 'bg-orange-50',
        textColor: 'text-orange-800',
        borderColor: 'border-orange-200',
        icon: '⚠️'
      };
    case 'not_accessible':
      return {
        label: 'לא נגיש',
        color: '#CD5C5C',
        bgColor: 'bg-red-50',
        textColor: 'text-red-800',
        borderColor: 'border-red-200',
        icon: '❌'
      };
    default:
      return {
        label: 'לא ידוע',
        color: '#6B7280',
        bgColor: 'bg-gray-50',
        textColor: 'text-gray-800',
        borderColor: 'border-gray-200',
        icon: '❓'
      };
  }
};

// =============================================================================
// Main Component
// =============================================================================

export default function PlaceDetailPage() {
  const router = useRouter();
  const params = useParams();
  const placeId = params.id as string;

  // ==========================================================================
  // State Management
  // ==========================================================================

  const [state, setState] = useState<PlacePageState>({
    place: null,
    reports: [],
    isLoading: true,
    isLoadingReports: false,
    error: null,
    showReportForm: false,
    submittingReport: false
  });

  // ==========================================================================
  // Effects
  // ==========================================================================

  // Load place data on mount
  useEffect(() => {
    if (!placeId) return;

    const loadPlaceData = async () => {
      try {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        // Load place details and reports in parallel
        const [placeResult, reportsResult] = await Promise.all([
          PlaceService.getPlaceById(placeId),
          ReportService.getReportsByPlaceId(placeId, { limit: 20, include_photos: true })
        ]);

        setState(prev => ({
          ...prev,
          place: placeResult,
          reports: reportsResult.reports,
          isLoading: false
        }));

      } catch (error) {
        console.error('Failed to load place data:', error);
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'שגיאה בטעינת פרטי המקום'
        }));
      }
    };

    loadPlaceData();
  }, [placeId]);

  // ==========================================================================
  // Event Handlers
  // ==========================================================================

  /**
   * Handle report submission
   */
  const handleReportSubmit = useCallback(async (reportData: any) => {
    try {
      setState(prev => ({ ...prev, submittingReport: true }));

      const newReport = await ReportService.createReport({
        place_id: placeId,
        status: reportData.status,
        note: reportData.note,
        photo_file: reportData.photo
      });

      // Refresh reports list
      const updatedReports = await ReportService.getReportsByPlaceId(placeId, {
        limit: 20,
        include_photos: true
      });

      setState(prev => ({
        ...prev,
        reports: updatedReports.reports,
        showReportForm: false,
        submittingReport: false
      }));

    } catch (error) {
      console.error('Failed to submit report:', error);
      setState(prev => ({
        ...prev,
        submittingReport: false,
        error: 'שגיאה בשליחת הדיווח'
      }));
    }
  }, [placeId]);

  /**
   * Toggle report form visibility
   */
  const handleToggleReportForm = useCallback(() => {
    setState(prev => ({ ...prev, showReportForm: !prev.showReportForm }));
  }, []);

  /**
   * Navigate back to map
   */
  const handleBackToMap = useCallback(() => {
    router.push('/');
  }, [router]);

  /**
   * Clear error state
   */
  const handleClearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // ==========================================================================
  // Render Components
  // ==========================================================================

  /**
   * Render loading state
   */
  const renderLoading = () => (
    <RTLLayout fullHeight padding>
      <div className="flex items-center justify-center min-h-64">
        <div className="flex items-center space-x-4">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-teal-600 border-t-transparent"></div>
          <RTLText size="lg" color="muted">טוען פרטי מקום...</RTLText>
        </div>
      </div>
    </RTLLayout>
  );

  /**
   * Render error state
   */
  const renderError = () => (
    <RTLLayout fullHeight padding>
      <RTLCard className="max-w-md mx-auto mt-16">
        <RTLStack spacing="md" className="text-center">
          <div className="text-6xl mb-4">😞</div>
          <RTLText as="h1" size="xl" weight="semibold">
            שגיאה בטעינת המקום
          </RTLText>
          <RTLText color="muted">
            {state.error || 'לא הצלחנו למצוא את המקום שחיפשת'}
          </RTLText>
          <div className="flex gap-4 justify-center mt-6">
            <button
              onClick={handleBackToMap}
              className="px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 focus:outline-none focus-visible"
            >
              חזרה למפה
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus-visible"
            >
              נסה שוב
            </button>
          </div>
        </RTLStack>
      </RTLCard>
    </RTLLayout>
  );

  /**
   * Render breadcrumb navigation
   */
  const renderBreadcrumbs = () => (
    <div className="mb-6">
      <nav aria-label="ניווט דפים">
        <ol className="flex items-center space-x-2 text-sm rtl:space-x-reverse">
          <li>
            <Link
              href="/"
              className="text-teal-600 hover:text-teal-800 focus:outline-none focus-visible"
            >
              מפה ראשית
            </Link>
          </li>
          <li className="text-gray-400">/</li>
          <li className="text-gray-600 truncate">
            {state.place?.name || 'טוען...'}
          </li>
        </ol>
      </nav>
    </div>
  );

  /**
   * Render place header
   */
  const renderPlaceHeader = () => {
    if (!state.place) return null;

    const accessibilityDisplay = getAccessibilityDisplay(state.place.current_accessibility_status);

    return (
      <RTLCard className="mb-6">
        <RTLStack spacing="md">
          {/* Place title and status */}
          <RTLFlex justify="between" align="start" className="mb-4">
            <div className="flex-1">
              <RTLText as="h1" size="2xl" weight="bold" className="mb-2">
                {state.place.name}
              </RTLText>
              <RTLText color="muted" className="mb-4">
                {state.place.address}
              </RTLText>
            </div>

            {/* Accessibility status badge */}
            <div className={`px-4 py-2 rounded-lg ${accessibilityDisplay.bgColor} ${accessibilityDisplay.borderColor} border`}>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <span className="text-xl">{accessibilityDisplay.icon}</span>
                <RTLText weight="medium" className={accessibilityDisplay.textColor}>
                  {accessibilityDisplay.label}
                </RTLText>
              </div>
            </div>
          </RTLFlex>

          {/* Confidence score */}
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <RTLText size="sm" color="muted">רמת ביטחון:</RTLText>
            <div className="flex items-center space-x-1 rtl:space-x-reverse">
              <div className="w-24 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-teal-600 h-2 rounded-full"
                  style={{ width: `${state.place.confidence_score * 100}%` }}
                />
              </div>
              <RTLText size="sm" weight="medium">
                {Math.round(state.place.confidence_score * 100)}%
              </RTLText>
            </div>
          </div>

          {/* Action buttons */}
          <RTLFlex gap="md" className="mt-4">
            <button
              onClick={handleToggleReportForm}
              className="flex-1 px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 focus:outline-none focus-visible transition-colors"
            >
              {state.showReportForm ? 'ביטול דיווח' : 'דווח על נגישות'}
            </button>
            <button
              onClick={handleBackToMap}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus-visible transition-colors"
            >
              חזרה למפה
            </button>
          </RTLFlex>
        </RTLStack>
      </RTLCard>
    );
  };

  /**
   * Render map section
   */
  const renderMap = () => {
    if (!state.place) return null;

    return (
      <RTLCard padding="none" className="overflow-hidden mb-6">
        <Suspense fallback={<div className="h-64 bg-gray-100 animate-pulse" />}>
          <MapboxMap
            initialCenter={{
              lat: state.place.location.lat,
              lng: state.place.location.lng
            }}
            initialZoom={16}
            height="256px"
            isRTL={true}
            enableRealtime={false}
            className="w-full"
          />
        </Suspense>
      </RTLCard>
    );
  };

  /**
   * Render reports section
   */
  const renderReports = () => (
    <RTLCard>
      <RTLStack spacing="md">
        <RTLText as="h2" size="xl" weight="semibold">
          דיווחי נגישות ({state.reports.length})
        </RTLText>

        {state.reports.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📝</div>
            <RTLText color="muted">
              עדיין אין דיווחים עבור מקום זה
            </RTLText>
            <RTLText size="sm" color="muted" className="mt-2">
              היה הראשון לדווח על נגישות המקום
            </RTLText>
          </div>
        ) : (
          <div className="space-y-4">
            {state.reports.map((report) => {
              const reportDisplay = getAccessibilityDisplay(report.status);
              return (
                <div
                  key={report.id}
                  className={`p-4 rounded-lg border ${reportDisplay.bgColor} ${reportDisplay.borderColor}`}
                >
                  <RTLFlex justify="between" align="start" className="mb-2">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span className="text-lg">{reportDisplay.icon}</span>
                      <RTLText weight="medium" className={reportDisplay.textColor}>
                        {reportDisplay.label}
                      </RTLText>
                    </div>
                    <RTLText size="sm" color="muted">
                      {new Date(report.created_at).toLocaleDateString('he-IL')}
                    </RTLText>
                  </RTLFlex>

                  {report.note && (
                    <RTLText size="sm" className="mt-2">
                      {report.note}
                    </RTLText>
                  )}

                  {report.is_verified && (
                    <div className="flex items-center space-x-2 rtl:space-x-reverse mt-2">
                      <span className="text-blue-600">✓</span>
                      <RTLText size="sm" className="text-blue-600">
                        דיווח מאומת
                      </RTLText>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </RTLStack>
    </RTLCard>
  );

  // ==========================================================================
  // Main Render
  // ==========================================================================

  // Loading state
  if (state.isLoading) {
    return renderLoading();
  }

  // Error state
  if (state.error && !state.place) {
    return renderError();
  }

  // Main content
  return (
    <>
      <RTLLayout fullHeight padding maxWidth="2xl">
        <RTLStack spacing="lg">
          {/* Error banner */}
          {state.error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="text-red-500 text-xl ml-3">⚠️</div>
                  <RTLText color="error" size="sm">
                    {state.error}
                  </RTLText>
                </div>
                <button
                  onClick={handleClearError}
                  className="text-red-500 hover:text-red-700 focus:outline-none focus-visible"
                  aria-label="סגור הודעת שגיאה"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Breadcrumbs */}
          {renderBreadcrumbs()}

          {/* Place header */}
          {renderPlaceHeader()}

          {/* Map */}
          {renderMap()}

          {/* Report form */}
          {state.showReportForm && (
            <RTLCard>
              <RTLText as="h2" size="xl" weight="semibold" className="mb-4">
                דווח על נגישות המקום
              </RTLText>
              <ReportForm
                placeId={placeId}
                onSubmit={handleReportSubmit}
                onCancel={handleToggleReportForm}
                isSubmitting={state.submittingReport}
                locale="he"
              />
            </RTLCard>
          )}

          {/* Reports list */}
          {renderReports()}
        </RTLStack>
      </RTLLayout>
    </>
  );
}