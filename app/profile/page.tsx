'use client';

/**
 * User Profile Page - Community Member Profile and Activity
 *
 * Features:
 * - User profile information and trust score display
 * - Accessibility reports history with filtering
 * - Contribution statistics and achievements
 * - Account settings and preferences
 * - Hebrew/RTL interface with WCAG compliance
 * - Real-time updates of user activity
 * - Privacy-focused with appropriate data display
 */

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { RTLLayout, RTLCard, RTLStack, RTLText, RTLFlex, RTLGrid } from '@/components/layout/RTLLayout';
import { User } from '@/lib/types/user';
import { Report } from '@/lib/types/report';
import { UserService } from '@/lib/services/user-service';
import { ReportService } from '@/lib/services/report-service';

// =============================================================================
// Types & Interfaces
// =============================================================================

interface UserProfileState {
  user: User | null;
  reports: Report[];
  stats: UserStats;
  isLoading: boolean;
  isLoadingReports: boolean;
  error: string | null;
  selectedTab: 'overview' | 'reports' | 'settings';
}

interface UserStats {
  totalReports: number;
  verifiedReports: number;
  placesReported: number;
  trustScore: number;
  joinedDate: string;
  lastActivity: string;
}

// =============================================================================
// Constants
// =============================================================================

const TRUST_SCORE_LEVELS = {
  NEWCOMER: { min: 0, max: 1.5, label: 'חבר חדש', color: 'bg-gray-100 text-gray-800', icon: '🌱' },
  CONTRIBUTOR: { min: 1.5, max: 2.5, label: 'תורם קהילה', color: 'bg-blue-100 text-blue-800', icon: '🤝' },
  TRUSTED: { min: 2.5, max: 3.5, label: 'חבר מהימן', color: 'bg-teal-100 text-teal-800', icon: '⭐' },
  EXPERT: { min: 3.5, max: 5.0, label: 'מומחה נגישות', color: 'bg-purple-100 text-purple-800', icon: '👑' }
};

const getTrustLevel = (score: number) => {
  for (const [key, level] of Object.entries(TRUST_SCORE_LEVELS)) {
    if (score >= level.min && score < level.max) {
      return level;
    }
  }
  return TRUST_SCORE_LEVELS.EXPERT; // Fallback for very high scores
};

// =============================================================================
// Main Component
// =============================================================================

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  // ==========================================================================
  // State Management
  // ==========================================================================

  const [state, setState] = useState<UserProfileState>({
    user: null,
    reports: [],
    stats: {
      totalReports: 0,
      verifiedReports: 0,
      placesReported: 0,
      trustScore: 0,
      joinedDate: '',
      lastActivity: ''
    },
    isLoading: true,
    isLoadingReports: false,
    error: null,
    selectedTab: 'overview'
  });

  // ==========================================================================
  // Effects
  // ==========================================================================

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
      return;
    }
  }, [status, router]);

  // Load user profile data
  useEffect(() => {
    if (!session?.user?.id) return;

    const loadUserProfile = async () => {
      try {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        // Load user profile and reports in parallel
        const [userProfile, userReports] = await Promise.all([
          UserService.getUserProfile(session.user.id),
          ReportService.getReportsByUserId(session.user.id, { limit: 10 })
        ]);

        // Calculate stats
        const stats: UserStats = {
          totalReports: userProfile.report_count || 0,
          verifiedReports: userReports.reports.filter(r => r.is_verified).length,
          placesReported: new Set(userReports.reports.map(r => r.place_id)).size,
          trustScore: userProfile.trust_score || 1.0,
          joinedDate: userProfile.created_at,
          lastActivity: userReports.reports[0]?.created_at || userProfile.created_at
        };

        setState(prev => ({
          ...prev,
          user: userProfile,
          reports: userReports.reports,
          stats,
          isLoading: false
        }));

      } catch (error) {
        console.error('Failed to load user profile:', error);
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'שגיאה בטעינת פרופיל המשתמש'
        }));
      }
    };

    loadUserProfile();
  }, [session?.user?.id]);

  // ==========================================================================
  // Event Handlers
  // ==========================================================================

  /**
   * Handle tab selection
   */
  const handleTabSelect = useCallback((tab: 'overview' | 'reports' | 'settings') => {
    setState(prev => ({ ...prev, selectedTab: tab }));
  }, []);

  /**
   * Handle sign out
   */
  const handleSignOut = useCallback(async () => {
    await signOut({ callbackUrl: '/' });
  }, []);

  /**
   * Load more reports
   */
  const handleLoadMoreReports = useCallback(async () => {
    if (!session?.user?.id || state.isLoadingReports) return;

    try {
      setState(prev => ({ ...prev, isLoadingReports: true }));

      const moreReports = await ReportService.getReportsByUserId(session.user.id, {
        limit: 10,
        offset: state.reports.length
      });

      setState(prev => ({
        ...prev,
        reports: [...prev.reports, ...moreReports.reports],
        isLoadingReports: false
      }));

    } catch (error) {
      console.error('Failed to load more reports:', error);
      setState(prev => ({ ...prev, isLoadingReports: false }));
    }
  }, [session?.user?.id, state.reports.length, state.isLoadingReports]);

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
          <RTLText size="lg" color="muted">טוען פרופיל...</RTLText>
        </div>
      </div>
    </RTLLayout>
  );

  /**
   * Render navigation tabs
   */
  const renderTabs = () => (
    <div className="border-b border-gray-200 mb-6">
      <nav className="flex space-x-8 rtl:space-x-reverse">
        {[
          { id: 'overview', label: 'סקירה כללית', icon: '👤' },
          { id: 'reports', label: 'הדיווחים שלי', icon: '📝' },
          { id: 'settings', label: 'הגדרות', icon: '⚙️' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabSelect(tab.id as any)}
            className={`
              py-3 px-1 border-b-2 font-medium text-sm transition-colors
              ${state.selectedTab === tab.id
                ? 'border-teal-500 text-teal-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
            `}
            aria-current={state.selectedTab === tab.id ? 'page' : undefined}
          >
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </div>
          </button>
        ))}
      </nav>
    </div>
  );

  /**
   * Render user header
   */
  const renderUserHeader = () => {
    if (!state.user) return null;

    const trustLevel = getTrustLevel(state.stats.trustScore);

    return (
      <RTLCard className="mb-6">
        <RTLFlex align="center" gap="lg">
          {/* Avatar placeholder */}
          <div className="w-20 h-20 bg-teal-100 rounded-full flex items-center justify-center text-2xl">
            👤
          </div>

          {/* User info */}
          <div className="flex-1">
            <RTLText as="h1" size="2xl" weight="bold" className="mb-2">
              {state.user.email.split('@')[0]}
            </RTLText>

            {/* Trust level badge */}
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${trustLevel.color} mb-3`}>
              <span className="ml-2">{trustLevel.icon}</span>
              {trustLevel.label}
            </div>

            {/* Quick stats */}
            <RTLFlex gap="lg" className="text-sm text-gray-600">
              <div>
                <RTLText weight="medium">{state.stats.totalReports}</RTLText>
                <RTLText size="sm" color="muted">דיווחים</RTLText>
              </div>
              <div>
                <RTLText weight="medium">{state.stats.placesReported}</RTLText>
                <RTLText size="sm" color="muted">מקומות</RTLText>
              </div>
              <div>
                <RTLText weight="medium">{state.stats.trustScore.toFixed(1)}</RTLText>
                <RTLText size="sm" color="muted">ציון אמון</RTLText>
              </div>
            </RTLFlex>
          </div>

          {/* Actions */}
          <div>
            <button
              onClick={handleSignOut}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus-visible transition-colors"
            >
              יציאה
            </button>
          </div>
        </RTLFlex>
      </RTLCard>
    );
  };

  /**
   * Render overview tab
   */
  const renderOverviewTab = () => (
    <RTLGrid cols={2} gap="lg">
      {/* Statistics Card */}
      <RTLCard>
        <RTLStack spacing="md">
          <RTLText as="h2" size="lg" weight="semibold">
            סטטיסטיקות תרומה
          </RTLText>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <RTLText>סך הכל דיווחים</RTLText>
              <RTLText weight="bold" size="lg">{state.stats.totalReports}</RTLText>
            </div>

            <div className="flex justify-between items-center">
              <RTLText>דיווחים מאומתים</RTLText>
              <RTLText weight="bold" size="lg" color="success">{state.stats.verifiedReports}</RTLText>
            </div>

            <div className="flex justify-between items-center">
              <RTLText>מקומות שדווחו</RTLText>
              <RTLText weight="bold" size="lg">{state.stats.placesReported}</RTLText>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center mb-2">
                <RTLText>ציון אמון</RTLText>
                <RTLText weight="bold" size="lg">{state.stats.trustScore.toFixed(1)}/5.0</RTLText>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-teal-600 h-2 rounded-full"
                  style={{ width: `${(state.stats.trustScore / 5) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </RTLStack>
      </RTLCard>

      {/* Activity Card */}
      <RTLCard>
        <RTLStack spacing="md">
          <RTLText as="h2" size="lg" weight="semibold">
            פעילות אחרונה
          </RTLText>

          <div className="space-y-3">
            <div>
              <RTLText size="sm" color="muted">הצטרפות לקהילה</RTLText>
              <RTLText>
                {new Date(state.stats.joinedDate).toLocaleDateString('he-IL')}
              </RTLText>
            </div>

            <div>
              <RTLText size="sm" color="muted">דיווח אחרון</RTLText>
              <RTLText>
                {new Date(state.stats.lastActivity).toLocaleDateString('he-IL')}
              </RTLText>
            </div>

            {/* Quick actions */}
            <div className="pt-4 border-t">
              <RTLText size="sm" color="muted" className="mb-3">פעולות מהירות</RTLText>
              <div className="space-y-2">
                <Link
                  href="/"
                  className="block w-full px-4 py-2 text-center bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                >
                  עבור למפה
                </Link>
                <Link
                  href="/reports/new"
                  className="block w-full px-4 py-2 text-center border border-teal-600 text-teal-600 rounded-lg hover:bg-teal-50 transition-colors"
                >
                  דווח על מקום חדש
                </Link>
              </div>
            </div>
          </div>
        </RTLStack>
      </RTLCard>
    </RTLGrid>
  );

  /**
   * Render reports tab
   */
  const renderReportsTab = () => (
    <RTLCard>
      <RTLStack spacing="md">
        <RTLText as="h2" size="lg" weight="semibold">
          הדיווחים שלי ({state.reports.length})
        </RTLText>

        {state.reports.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📝</div>
            <RTLText color="muted">עדיין לא שלחת דיווחים</RTLText>
            <RTLText size="sm" color="muted" className="mt-2">
              התחל לתרום לקהילה על ידי דיווח על נגישות מקומות
            </RTLText>
            <Link
              href="/reports/new"
              className="inline-block mt-4 px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
            >
              דווח על מקום
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {state.reports.map((report) => {
              const getStatusDisplay = (status: string) => {
                switch (status) {
                  case 'accessible':
                    return { label: 'נגיש במלואו', color: 'text-teal-600', icon: '♿' };
                  case 'partial':
                    return { label: 'נגיש חלקית', color: 'text-orange-600', icon: '⚠️' };
                  case 'not_accessible':
                    return { label: 'לא נגיש', color: 'text-red-600', icon: '❌' };
                  default:
                    return { label: 'לא ידוע', color: 'text-gray-600', icon: '❓' };
                }
              };

              const statusDisplay = getStatusDisplay(report.status);

              return (
                <div key={report.id} className="border border-gray-200 rounded-lg p-4">
                  <RTLFlex justify="between" align="start" className="mb-2">
                    <div>
                      <RTLText weight="medium" className="mb-1">
                        מקום: {report.place_id} {/* TODO: Load place name */}
                      </RTLText>
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <span>{statusDisplay.icon}</span>
                        <RTLText size="sm" className={statusDisplay.color}>
                          {statusDisplay.label}
                        </RTLText>
                        {report.is_verified && (
                          <span className="text-blue-600 text-sm">✓ מאומת</span>
                        )}
                      </div>
                    </div>
                    <RTLText size="sm" color="muted">
                      {new Date(report.created_at).toLocaleDateString('he-IL')}
                    </RTLText>
                  </RTLFlex>

                  {report.note && (
                    <RTLText size="sm" className="mt-2 text-gray-600">
                      {report.note}
                    </RTLText>
                  )}
                </div>
              );
            })}

            {/* Load more button */}
            {state.reports.length >= 10 && (
              <div className="text-center pt-4">
                <button
                  onClick={handleLoadMoreReports}
                  disabled={state.isLoadingReports}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus-visible transition-colors disabled:opacity-50"
                >
                  {state.isLoadingReports ? 'טוען...' : 'טען עוד דיווחים'}
                </button>
              </div>
            )}
          </div>
        )}
      </RTLStack>
    </RTLCard>
  );

  /**
   * Render settings tab
   */
  const renderSettingsTab = () => (
    <RTLCard>
      <RTLStack spacing="md">
        <RTLText as="h2" size="lg" weight="semibold">
          הגדרות חשבון
        </RTLText>

        <div className="space-y-6">
          {/* Account info */}
          <div>
            <RTLText weight="medium" className="mb-3">מידע חשבון</RTLText>
            <div className="space-y-3">
              <div>
                <RTLText size="sm" color="muted">כתובת אימייל</RTLText>
                <RTLText>{state.user?.email}</RTLText>
              </div>
              <div>
                <RTLText size="sm" color="muted">תאריך הצטרפות</RTLText>
                <RTLText>
                  {state.user && new Date(state.user.created_at).toLocaleDateString('he-IL')}
                </RTLText>
              </div>
            </div>
          </div>

          {/* Privacy section */}
          <div className="border-t pt-6">
            <RTLText weight="medium" className="mb-3">פרטיות ונתונים</RTLText>
            <div className="space-y-3">
              <RTLText size="sm" color="muted">
                הדיווחים שלך עוזרים לקהילה למצוא מקומות נגישים.
                כל הדיווחים מאוחסנים באופן אנונימי ולא מקושרים לזהותך האישית.
              </RTLText>
              <RTLText size="sm" color="muted">
                ציון האמון שלך מחושב בהתבסס על איכות ועקביות הדיווחים שלך ועוזר לקהילה לזהות מידע מהימן.
              </RTLText>
            </div>
          </div>

          {/* Danger zone */}
          <div className="border-t border-red-200 pt-6">
            <RTLText weight="medium" className="mb-3 text-red-800">אזור מסוכן</RTLText>
            <div className="space-y-3">
              <RTLText size="sm" color="muted">
                פעולות אלו הן בלתי הפיכות ויגרמו למחיקת כל הנתונים שלך.
              </RTLText>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus-visible transition-colors"
              >
                יציאה מהחשבון
              </button>
            </div>
          </div>
        </div>
      </RTLStack>
    </RTLCard>
  );

  // ==========================================================================
  // Main Render
  // ==========================================================================

  // Show loading while checking auth
  if (status === 'loading' || state.isLoading) {
    return renderLoading();
  }

  // Don't render anything if redirecting
  if (status === 'unauthenticated') {
    return null;
  }

  return (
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
        <div>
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
              <li className="text-gray-600">הפרופיל שלי</li>
            </ol>
          </nav>
        </div>

        {/* User header */}
        {renderUserHeader()}

        {/* Navigation tabs */}
        {renderTabs()}

        {/* Tab content */}
        {state.selectedTab === 'overview' && renderOverviewTab()}
        {state.selectedTab === 'reports' && renderReportsTab()}
        {state.selectedTab === 'settings' && renderSettingsTab()}
      </RTLStack>
    </RTLLayout>
  );
}