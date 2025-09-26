'use client'

/**
 * Report Success Page
 *
 * Features:
 * - Success confirmation with offline status
 * - Navigation back to categories or home
 * - Hebrew/RTL interface
 * - Offline sync status
 */

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PrimaryButton, SecondaryButton } from '../../../src/components/ui/Button'
import { Container, Stack } from '../../../src/components/layout/Grid'

export default function ReportSuccessPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pendingCount, setPendingCount] = useState(0)

  const isOffline = searchParams.get('offline') === 'true'

  useEffect(() => {
    // Count pending reports
    const pendingReports = JSON.parse(localStorage.getItem('pendingReports') || '[]')
    setPendingCount(pendingReports.length)
  }, [])

  const handleGoHome = () => {
    router.push('/')
  }

  const handleReportAnother = () => {
    router.push('/reports/new')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Container maxWidth="md" centerContent padding={6}>
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <Stack gap={6}>
            {/* Success Icon */}
            <div className="mx-auto w-16 h-16 bg-accessible-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-accessible-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>

            {/* Title */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 hebrew-text mb-2">
                הדיווח נשלח בהצלחה!
              </h1>
              <p className="text-gray-600 hebrew-text">
                תודה שעזרתם לקהילה למצוא מקומות נגישים
              </p>
            </div>

            {/* Offline Status */}
            {isOffline && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium text-blue-800 hebrew-text">
                    נשמר למשלוח מאוחר יותר
                  </span>
                </div>
                <p className="text-blue-700 hebrew-text text-sm">
                  הדיווח יישלח אוטומטית כשתתחברו לאינטרנט
                </p>
                {pendingCount > 1 && (
                  <p className="text-blue-600 hebrew-text text-xs mt-1">
                    יש {pendingCount} דיווחים ממתינים לשליחה
                  </p>
                )}
              </div>
            )}

            {/* What Happens Next */}
            <div className="bg-gray-50 rounded-lg p-4 text-start">
              <h3 className="font-semibold text-gray-900 hebrew-text mb-3">
                מה קורה עכשיו?
              </h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-accessible-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-accessible-600">1</span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 hebrew-text">בדיקת הדיווח</div>
                    <div className="text-sm text-gray-600 hebrew-text">הדיווח שלכם נבדק על ידי המערכת</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-accessible-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-accessible-600">2</span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 hebrew-text">עדכון המפה</div>
                    <div className="text-sm text-gray-600 hebrew-text">המידע מתעדכן במפה בזמן אמת</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-accessible-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-accessible-600">3</span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 hebrew-text">עזרה לקהילה</div>
                    <div className="text-sm text-gray-600 hebrew-text">אנשים אחרים יוכלו לראות את המידע</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Trust Score Info */}
            <div className="bg-accessible-50 rounded-lg p-4">
              <div className="flex items-center justify-center gap-2 mb-2">
                <svg className="w-5 h-5 text-accessible-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="font-medium text-accessible-800 hebrew-text">
                  דירוג האמינות שלכם עלה!
                </span>
              </div>
              <p className="text-accessible-700 hebrew-text text-sm">
                כל דיווח שאתם שולחים מגביר את דירוג האמינות שלכם ועוזר לקהילה
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SecondaryButton
                onClick={handleReportAnother}
                leftIcon={
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                }
                fullWidth
              >
                דווח על מקום נוסף
              </SecondaryButton>

              <PrimaryButton
                onClick={handleGoHome}
                leftIcon={
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                  </svg>
                }
                fullWidth
              >
                חזור לעמוד הבית
              </PrimaryButton>
            </div>
          </Stack>
        </div>
      </Container>
    </div>
  )
}