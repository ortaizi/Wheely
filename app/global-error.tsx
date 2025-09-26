// Global error handler for Next.js App Router with Sentry integration
// Handles React rendering errors and reports them to Sentry

'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // Report error to Sentry
    Sentry.captureException(error, {
      tags: {
        component: 'global_error_boundary',
        error_type: 'rendering_error',
      },
      contexts: {
        error_boundary: {
          type: 'global',
          digest: error.digest,
          message: error.message,
          name: error.name,
        },
        accessibility: {
          platform: 'wheelchair_accessibility',
          language: 'hebrew',
          rtl_support: true,
        },
      },
    });

    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Global Error Boundary:', error);
    }
  }, [error]);

  return (
    <html lang="he" dir="rtl">
      <body className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          {/* Error Icon */}
          <div className="text-center mb-6">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              שגיאה בלתי צפויה
            </h1>
            <p className="text-gray-600 mb-6">
              אירעה שגיאה באפליקציה. אנו עובדים על פתרון הבעיה.
            </p>
          </div>

          {/* Error Details Card */}
          <div className="bg-white rounded-lg shadow-sm border border-red-200 p-6 mb-6">
            <div className="text-center">
              <h2 className="text-lg font-semibold text-gray-800 mb-2">
                מה קורה?
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                הפלטפורמה לנגישות נתקלה בבעיה טכנית. הצוות שלנו קיבל דיווח על השגיאה ופועל לתיקונה.
              </p>

              {/* Error ID for user reference */}
              {error.digest && (
                <div className="bg-gray-50 rounded p-3 mb-4">
                  <p className="text-xs text-gray-500 mb-1">מזהה שגיאה לצורך תמיכה:</p>
                  <code className="text-xs font-mono text-gray-700">{error.digest}</code>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={reset}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                  aria-label="נסה שוב לטעון את הדף"
                >
                  נסה שוב
                </button>

                <button
                  onClick={() => window.location.href = '/'}
                  className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
                  aria-label="חזור לעמוד הבית"
                >
                  חזור לעמוד הבית
                </button>
              </div>
            </div>
          </div>

          {/* Support Information */}
          <div className="text-center">
            <p className="text-sm text-gray-500 mb-2">
              הבעיה נמשכת? צור קשר עם התמיכה
            </p>
            <div className="space-y-1">
              <p className="text-xs text-gray-400">
                אנו מתחייבים לנגישות מלאה למשתמשי כיסאות גלגלים
              </p>
              <p className="text-xs text-gray-400">
                הפלטפורמה פועלת בהתאם לתקני WCAG 2.1 AA
              </p>
            </div>
          </div>

          {/* Development Error Details */}
          {process.env.NODE_ENV === 'development' && (
            <details className="mt-6 p-4 bg-red-50 rounded border border-red-200">
              <summary className="cursor-pointer text-sm font-medium text-red-800 mb-2">
                פרטי שגיאה למפתחים
              </summary>
              <div className="text-xs font-mono text-red-700 whitespace-pre-wrap" dir="ltr">
                <p><strong>Error:</strong> {error.name}</p>
                <p><strong>Message:</strong> {error.message}</p>
                <p><strong>Digest:</strong> {error.digest}</p>
                {error.stack && (
                  <div className="mt-2">
                    <strong>Stack:</strong>
                    <pre className="mt-1 text-xs">{error.stack}</pre>
                  </div>
                )}
              </div>
            </details>
          )}
        </div>
      </body>
    </html>
  );
}