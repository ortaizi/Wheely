// Admin monitoring page
// Constitutional requirement: Observability and admin monitoring dashboard

import { Metadata } from 'next';
import { MonitoringDashboard } from '@/lib/monitoring/dashboard';
import { getMonitoringConfig, CURRENT_ENVIRONMENT } from '@/lib/monitoring/config';

export const metadata: Metadata = {
  title: 'מעקב ובקרה | רולי',
  description: 'לוח בקרה למעקב אחר ביצועים, נגישות ובריאות המערכת',
  robots: 'noindex, nofollow', // Admin page should not be indexed
};

export default function MonitoringPage() {
  const config = getMonitoringConfig();

  // Only allow access in development and staging
  if (CURRENT_ENVIRONMENT === 'production' && !config.development.dashboardEnabled) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
          <div className="text-red-600 text-4xl mb-4">🚫</div>
          <h1 className="text-xl font-semibold text-gray-900 mb-2">גישה מוגבלת</h1>
          <p className="text-gray-600 mb-4">
            לוח הבקרה אינו זמין בסביבת הייצור מטעמי אבטחה.
          </p>
          <a
            href="/"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            חזור לדף הבית
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">מעקב ובקרה</h1>
              <p className="text-sm text-gray-600 mt-1">
                לוח בקרה למעקב אחר ביצועים, נגישות ובריאות המערכת
              </p>
            </div>
            <div className="flex items-center gap-4">
              <EnvironmentBadge environment={CURRENT_ENVIRONMENT} />
              <a
                href="/"
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                חזור לאפליקציה
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Configuration Info */}
        <div className="mb-8 bg-blue-50 rounded-lg p-4">
          <h2 className="text-lg font-medium text-blue-900 mb-2">הגדרות מעקב נוכחיות</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium text-blue-800">ביצועים:</span>
              <span className={`ml-2 ${config.performance.enabled ? 'text-green-700' : 'text-red-700'}`}>
                {config.performance.enabled ? 'פעיל' : 'כבוי'}
              </span>
            </div>
            <div>
              <span className="font-medium text-blue-800">נגישות:</span>
              <span className={`ml-2 ${config.accessibility.enabled ? 'text-green-700' : 'text-red-700'}`}>
                {config.accessibility.enabled ? 'פעיל' : 'כבוי'}
              </span>
            </div>
            <div>
              <span className="font-medium text-blue-800">זמן אמת:</span>
              <span className={`ml-2 ${config.realtime.enabled ? 'text-green-700' : 'text-red-700'}`}>
                {config.realtime.enabled ? 'פעיל' : 'כבוי'}
              </span>
            </div>
          </div>
        </div>

        {/* Constitutional Requirements Status */}
        <div className="mb-8 bg-green-50 rounded-lg p-4">
          <h2 className="text-lg font-medium text-green-900 mb-2">דרישות חוקתיות</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium text-green-800">טעינה ראשונית:</span>
              <span className="block text-green-700">
                {'<'}3s (יעד: {config.performance.constitutional.initialLoad}ms)
              </span>
            </div>
            <div>
              <span className="font-medium text-green-800">טעינת מפה:</span>
              <span className="block text-green-700">
                {'<'}2s (יעד: {config.performance.constitutional.mapLoad}ms)
              </span>
            </div>
            <div>
              <span className="font-medium text-green-800">שליחת דיווח:</span>
              <span className="block text-green-700">
                {'<'}1s (יעד: {config.performance.constitutional.reportSubmission}ms)
              </span>
            </div>
            <div>
              <span className="font-medium text-green-800">עדכוני זמן אמת:</span>
              <span className="block text-green-700">
                {'<'}3s (יעד: {config.realtime.constitutional.maxUpdateLatency}ms)
              </span>
            </div>
          </div>
        </div>

        {/* Monitoring Dashboard */}
        <MonitoringDashboard isAdmin={true} />

        {/* Debug Information */}
        {config.development.debugMode && (
          <div className="mt-8 bg-gray-50 rounded-lg p-4">
            <h2 className="text-lg font-medium text-gray-900 mb-2">מידע ניפוי שגיאות</h2>
            <div className="text-sm text-gray-700 space-y-2">
              <div>
                <span className="font-medium">סביבה:</span> {CURRENT_ENVIRONMENT}
              </div>
              <div>
                <span className="font-medium">מצב ניפוי שגיאות:</span> {config.development.debugMode ? 'פעיל' : 'כבוי'}
              </div>
              <div>
                <span className="font-medium">לוגים מפורטים:</span> {config.development.verboseLogging ? 'פעיל' : 'כבוי'}
              </div>
              <div>
                <span className="font-medium">ייצוא מטריקות:</span> {config.development.metricsExportEnabled ? 'פעיל' : 'כבוי'}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  if (typeof window !== 'undefined' && (window as any).__rollyMonitoring) {
                    (window as any).__rollyMonitoring.generateReport();
                  }
                }}
                className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                יצירת דוח
              </button>
              <button
                onClick={() => {
                  if (typeof window !== 'undefined' && (window as any).__rollyMonitoring) {
                    const status = (window as any).__rollyMonitoring.getStatus();
                    console.log('Monitoring Status:', status);
                    alert('סטטוס המעקב הודפס לקונסול');
                  }
                }}
                className="px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                בדיקת סטטוס
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="text-center text-sm text-gray-500">
            לוח בקרה למעקב ובקרה | רולי - פלטפורמת נגישות לכיסאות גלגלים
          </div>
        </div>
      </footer>
    </div>
  );
}

function EnvironmentBadge({ environment }: { environment: string }) {
  const colors = {
    development: 'bg-yellow-100 text-yellow-800',
    staging: 'bg-blue-100 text-blue-800',
    production: 'bg-red-100 text-red-800',
  };

  const color = colors[environment as keyof typeof colors] || 'bg-gray-100 text-gray-800';

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${color}`}>
      {environment}
    </span>
  );
}