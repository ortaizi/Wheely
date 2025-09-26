'use client';

/**
 * Global Error Page - Application Error Boundary
 *
 * Features:
 * - User-friendly error messages in Hebrew
 * - Error recovery actions and navigation
 * - Error reporting to monitoring services
 * - Hebrew/RTL interface with WCAG compliance
 * - Accessibility-focused error handling
 * - Contextual help and support information
 * - Progressive enhancement for different error types
 */

import React, { useEffect } from 'react';
import { RTLLayout, RTLCard, RTLStack, RTLText, RTLFlex } from '@/components/layout/RTLLayout';

// =============================================================================
// Types & Interfaces
// =============================================================================

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// =============================================================================
// Error Classification
// =============================================================================

const getErrorType = (error: Error) => {
  const message = error.message.toLowerCase();

  if (message.includes('network') || message.includes('fetch')) {
    return {
      type: 'network',
      title: 'בעיית חיבור',
      description: 'לא הצלחנו להתחבר לשרת. בדוק את החיבור לאינטרנט ונסה שוב.',
      icon: '🌐',
      color: 'orange'
    };
  }

  if (message.includes('not found') || message.includes('404')) {
    return {
      type: 'not_found',
      title: 'דף לא נמצא',
      description: 'הדף שחיפשת לא קיים או הועבר למקום אחר.',
      icon: '🔍',
      color: 'blue'
    };
  }

  if (message.includes('auth') || message.includes('unauthorized')) {
    return {
      type: 'auth',
      title: 'בעיית הרשאה',
      description: 'אין לך הרשאה לגשת לתוכן זה. התחבר שוב לחשבונך.',
      icon: '🔒',
      color: 'yellow'
    };
  }

  if (message.includes('mapbox') || message.includes('map')) {
    return {
      type: 'map',
      title: 'בעיה בטעינת המפה',
      description: 'לא הצלחנו לטעון את המפה. בדוק את החיבור לאינטרנט ונסה שוב.',
      icon: '🗺️',
      color: 'teal'
    };
  }

  // Generic error
  return {
    type: 'generic',
    title: 'משהו השתבש',
    description: 'אירעה שגיאה לא צפויה. אנא נסה שוב או צור קשר עם התמיכה.',
    icon: '😞',
    color: 'red'
  };
};

// =============================================================================
// Error Recovery Actions
// =============================================================================

const getRecoveryActions = (errorType: string) => {
  switch (errorType) {
    case 'network':
      return [
        { label: 'בדוק חיבור לאינטרנט', action: null },
        { label: 'נסה שוב', action: 'retry' },
        { label: 'עבור למצב לא מקוון', action: 'offline' }
      ];

    case 'not_found':
      return [
        { label: 'חזור לדף הבית', action: 'home' },
        { label: 'עבור למפה', action: 'map' },
        { label: 'חפש במקום אחר', action: 'search' }
      ];

    case 'auth':
      return [
        { label: 'התחבר שוב', action: 'login' },
        { label: 'עבור לדף הבית', action: 'home' },
        { label: 'צור חשבון חדש', action: 'register' }
      ];

    case 'map':
      return [
        { label: 'טען מפה שוב', action: 'retry' },
        { label: 'עבור לרשימת מקומות', action: 'places' },
        { label: 'דווח על בעיה', action: 'report' }
      ];

    default:
      return [
        { label: 'נסה שוב', action: 'retry' },
        { label: 'חזור לדף הבית', action: 'home' },
        { label: 'דווח על הבעיה', action: 'report' }
      ];
  }
};

// =============================================================================
// Main Component
// =============================================================================

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const errorInfo = getErrorType(error);
  const recoveryActions = getRecoveryActions(errorInfo.type);

  // ==========================================================================
  // Effects
  // ==========================================================================

  // Report error to monitoring service
  useEffect(() => {
    console.error('Application error:', error);

    // TODO: Report to error monitoring service (e.g., Sentry)
    // reportError(error, {
    //   digest: error.digest,
    //   type: errorInfo.type,
    //   timestamp: new Date().toISOString(),
    //   userAgent: navigator.userAgent,
    //   url: window.location.href
    // });
  }, [error, errorInfo.type]);

  // ==========================================================================
  // Event Handlers
  // ==========================================================================

  const handleAction = (action: string | null) => {
    switch (action) {
      case 'retry':
        reset();
        break;

      case 'home':
        window.location.href = '/';
        break;

      case 'map':
        window.location.href = '/#map';
        break;

      case 'login':
        window.location.href = '/auth/signin';
        break;

      case 'register':
        window.location.href = '/auth/signup';
        break;

      case 'places':
        window.location.href = '/places';
        break;

      case 'offline':
        // Enable offline mode
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.controller?.postMessage({ type: 'ENABLE_OFFLINE_MODE' });
        }
        window.location.href = '/';
        break;

      case 'search':
        window.location.href = '/?search=true';
        break;

      case 'report':
        // Open error reporting
        const mailto = `mailto:support@rolly.app?subject=שגיאה באפליקציה&body=תיאור השגיאה:%0A${encodeURIComponent(error.message)}%0A%0Aזמן השגיאה: ${new Date().toLocaleString('he-IL')}`;
        window.location.href = mailto;
        break;

      default:
        break;
    }
  };

  // ==========================================================================
  // Render Components
  // ==========================================================================

  const renderErrorIcon = () => (
    <div className={`
      w-24 h-24 rounded-full flex items-center justify-center text-4xl mb-6 mx-auto
      ${errorInfo.color === 'red' ? 'bg-red-100' :
        errorInfo.color === 'orange' ? 'bg-orange-100' :
        errorInfo.color === 'blue' ? 'bg-blue-100' :
        errorInfo.color === 'yellow' ? 'bg-yellow-100' :
        errorInfo.color === 'teal' ? 'bg-teal-100' : 'bg-gray-100'}
    `}>
      {errorInfo.icon}
    </div>
  );

  const renderErrorDetails = () => (
    process.env.NODE_ENV === 'development' && (
      <details className="mt-6 p-4 bg-gray-50 rounded-lg text-left">
        <summary className="cursor-pointer font-medium text-gray-700 mb-2">
          פרטים טכניים (למפתחים)
        </summary>
        <pre className="text-xs text-gray-600 overflow-auto max-h-32 whitespace-pre-wrap">
          {error.message}
          {error.digest && `\nDigest: ${error.digest}`}
          {error.stack && `\n\nStack trace:\n${error.stack}`}
        </pre>
      </details>
    )
  );

  const renderHelpSection = () => (
    <RTLCard className="bg-blue-50 border-blue-200 mt-8">
      <RTLStack spacing="sm">
        <RTLText weight="semibold" className="text-blue-800">
          💡 זקוק לעזרה נוספת?
        </RTLText>
        <div className="space-y-2 text-sm text-blue-700">
          <div>• ודא שהחיבור לאינטרנט פעיל ויציב</div>
          <div>• נסה לרענן את הדף או לחזור אליו מאוחר יותר</div>
          <div>• אם הבעיה נמשכת, צור קשר עם התמיכה</div>
          <div>• שמור את הדף הזה ונסה שוב בעוד כמה דקות</div>
        </div>
      </RTLStack>
    </RTLCard>
  );

  // ==========================================================================
  // Main Render
  // ==========================================================================

  return (
    <RTLLayout fullHeight padding maxWidth="lg" className="min-h-screen flex items-center">
      <div className="w-full">
        <RTLCard className="text-center">
          <RTLStack spacing="lg">
            {/* Error icon */}
            {renderErrorIcon()}

            {/* Error message */}
            <div>
              <RTLText as="h1" size="2xl" weight="bold" className="text-gray-900 mb-4">
                {errorInfo.title}
              </RTLText>
              <RTLText size="lg" color="muted" className="max-w-md mx-auto">
                {errorInfo.description}
              </RTLText>
            </div>

            {/* Recovery actions */}
            <div className="space-y-3">
              {recoveryActions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handleAction(action.action)}
                  className={`
                    w-full px-6 py-3 rounded-lg font-medium transition-colors focus:outline-none focus-visible
                    ${index === 0
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}
                  `}
                  disabled={action.action === null}
                >
                  {action.label}
                </button>
              ))}
            </div>

            {/* Technical details for development */}
            {renderErrorDetails()}
          </RTLStack>
        </RTLCard>

        {/* Help section */}
        {renderHelpSection()}

        {/* Footer */}
        <div className="text-center mt-8">
          <RTLText size="sm" color="muted">
            קוד שגיאה: {error.digest || 'UNKNOWN'}
          </RTLText>
          <RTLText size="sm" color="muted" className="mt-1">
            זמן השגיאה: {new Date().toLocaleString('he-IL')}
          </RTLText>
        </div>
      </div>
    </RTLLayout>
  );
}