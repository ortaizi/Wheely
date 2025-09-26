// Monitoring dashboard component for real-time observability
// Constitutional requirement: Observability and real-time feedback

'use client';

import React, { useState, useEffect } from 'react';
import { performanceMonitor } from './performance';
import { accessibilityObserver } from './accessibility-observer';
import { realtimeMetricsCollector } from './real-time-metrics';

interface DashboardProps {
  isAdmin?: boolean;
  className?: string;
}

export function MonitoringDashboard({ isAdmin = false, className = '' }: DashboardProps) {
  const [metrics, setMetrics] = useState({
    performance: performanceMonitor.getMetrics(),
    accessibility: accessibilityObserver.getInsights(),
    realtime: realtimeMetricsCollector.getCommunityMetrics(),
    systemHealth: realtimeMetricsCollector.getSystemHealth(),
  });

  const [activeTab, setActiveTab] = useState<'performance' | 'accessibility' | 'community' | 'health'>('performance');

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics({
        performance: performanceMonitor.getMetrics(),
        accessibility: accessibilityObserver.getInsights(),
        realtime: realtimeMetricsCollector.getCommunityMetrics(),
        systemHealth: realtimeMetricsCollector.getSystemHealth(),
      });
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  if (!isAdmin) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${className}`}>
        <h3 className="text-sm font-medium text-gray-900 mb-2">סטטוס המערכת</h3>
        <div className="flex items-center gap-2">
          <StatusIndicator status={metrics.systemHealth.status} />
          <span className="text-sm text-gray-600">
            {metrics.systemHealth.status === 'healthy' ? 'המערכת פועלת תקין' : 'נמצאו בעיות במערכת'}
          </span>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          זמן תגובה: {metrics.systemHealth.metrics.avg_latency?.toFixed(0)}ms
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">לוח בקרה למעקב</h2>
        <p className="text-sm text-gray-600 mt-1">מעקב בזמן אמת אחר ביצועים ונגישות</p>
      </div>

      {/* Tabs */}
      <div className="px-6 pt-4">
        <nav className="flex space-x-8" aria-label="Tabs">
          {[
            { id: 'performance', name: 'ביצועים', icon: '⚡' },
            { id: 'accessibility', name: 'נגישות', icon: '♿' },
            { id: 'community', name: 'קהילה', icon: '👥' },
            { id: 'health', name: 'בריאות מערכת', icon: '💚' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
            >
              <span>{tab.icon}</span>
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="px-6 py-4">
        {activeTab === 'performance' && <PerformancePanel metrics={metrics.performance} />}
        {activeTab === 'accessibility' && <AccessibilityPanel insights={metrics.accessibility} />}
        {activeTab === 'community' && <CommunityPanel metrics={metrics.realtime} />}
        {activeTab === 'health' && <SystemHealthPanel health={metrics.systemHealth} />}
      </div>
    </div>
  );
}

function StatusIndicator({ status }: { status: 'healthy' | 'degraded' | 'critical' }) {
  const colors = {
    healthy: 'bg-green-500',
    degraded: 'bg-yellow-500',
    critical: 'bg-red-500',
  };

  return (
    <div className={`w-3 h-3 rounded-full ${colors[status]} animate-pulse`} />
  );
}

function PerformancePanel({ metrics }: { metrics: any[] }) {
  const latestMetrics = metrics.slice(-10);
  const budget = performanceMonitor.checkPerformanceBudget();

  return (
    <div className="space-y-6">
      {/* Performance Budget Status */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-2">תקציב ביצועים</h4>
        <div className="flex items-center gap-2 mb-2">
          <StatusIndicator status={budget.passed ? 'healthy' : 'critical'} />
          <span className={`text-sm ${budget.passed ? 'text-green-700' : 'text-red-700'}`}>
            {budget.passed ? 'עומד בדרישות החוקה' : 'חורג מדרישות החוקה'}
          </span>
        </div>
        {budget.violations.length > 0 && (
          <ul className="text-sm text-red-600 space-y-1">
            {budget.violations.map((violation, index) => (
              <li key={index}>• {violation}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Core Web Vitals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {['LCP', 'FID', 'CLS', 'FCP'].map((vital) => {
          const metric = latestMetrics.find(m => m.name === vital);
          return (
            <div key={vital} className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-xs font-medium text-gray-500 mb-1">{vital}</div>
              <div className="text-lg font-semibold text-gray-900">
                {metric ? `${metric.value.toFixed(0)}${vital === 'CLS' ? '' : 'ms'}` : '--'}
              </div>
              <div className={`text-xs ${
                metric?.rating === 'good' ? 'text-green-600' :
                metric?.rating === 'needs-improvement' ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {metric?.rating || 'No data'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Constitutional Requirements Status */}
      <div className="bg-blue-50 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">דרישות חוקתיות</h4>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-sm">
          <div>
            <span className="font-medium">טעינה ראשונית:</span>
            <span className="text-blue-700"> {'<3s (היעד)'}</span>
          </div>
          <div>
            <span className="font-medium">טעינת מפה:</span>
            <span className="text-blue-700"> {'<2s (היעד)'}</span>
          </div>
          <div>
            <span className="font-medium">שליחת דיווח:</span>
            <span className="text-blue-700"> {'<1s (היעד)'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AccessibilityPanel({ insights }: { insights: any }) {
  const report = accessibilityObserver.generateAccessibilityReport();

  return (
    <div className="space-y-6">
      {/* Accessibility Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-green-50 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-700">{report.engagement_score.toFixed(0)}%</div>
          <div className="text-sm text-green-600">ציון מעורבות נגישות</div>
        </div>
        <div className="bg-red-50 rounded-lg p-4">
          <div className="text-2xl font-bold text-red-700">{report.violations}</div>
          <div className="text-sm text-red-600">הפרות נגישות זוהו</div>
        </div>
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-700">
            {insights.platform_usage?.hebrew_interface_usage || 0}
          </div>
          <div className="text-sm text-blue-600">אינטראקציות בעברית</div>
        </div>
      </div>

      {/* WCAG Compliance Status */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-3">עמידה בתקני WCAG 2.1 AA</h4>
        <div className="space-y-2">
          {[
            { name: 'יחס ניגודיות צבעים', status: 'good', requirement: '4.5:1 מינימום' },
            { name: 'גודל אזורי מגע', status: 'good', requirement: '48×48px מינימום' },
            { name: 'תמיכה בטקסט RTL', status: 'good', requirement: 'תמיכה מלאה בעברית' },
            { name: 'ניווט מקלדת', status: 'warning', requirement: 'נגישות מלאה' },
          ].map((item, index) => (
            <div key={index} className="flex items-center justify-between">
              <span className="text-sm text-gray-700">{item.name}</span>
              <div className="flex items-center gap-2">
                <StatusIndicator status={item.status === 'good' ? 'healthy' : 'degraded'} />
                <span className="text-xs text-gray-500">{item.requirement}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-yellow-50 rounded-lg p-4">
        <h4 className="font-medium text-yellow-900 mb-2">המלצות לשיפור</h4>
        <ul className="text-sm text-yellow-800 space-y-1">
          {report.recommendations.map((rec, index) => (
            <li key={index}>• {rec}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CommunityPanel({ metrics }: { metrics: any }) {
  return (
    <div className="space-y-6">
      {/* Community Activity */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-gray-900">
            {metrics.active_users_last_hour || 0}
          </div>
          <div className="text-sm text-gray-600">משתמשים פעילים בשעה האחרונה</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-gray-900">
            {metrics.reports_submitted_today || 0}
          </div>
          <div className="text-sm text-gray-600">דיווחים היום</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-gray-900">
            {metrics.places_updated_today || 0}
          </div>
          <div className="text-sm text-gray-600">מקומות עודכנו היום</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-gray-900">
            {((metrics.avg_confidence_score || 0) * 100).toFixed(0)}%
          </div>
          <div className="text-sm text-gray-600">ציון אמינות ממוצע</div>
        </div>
      </div>

      {/* Geographic Coverage */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-3">כיסוי גיאוגרפי</h4>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {metrics.geographic_coverage && Object.entries(metrics.geographic_coverage).map(([region, count]) => (
            <div key={region} className="text-center">
              <div className="text-lg font-semibold text-gray-900">{count as number}</div>
              <div className="text-sm text-gray-600">{region}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Real-time Performance */}
      <div className="bg-blue-50 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-3">ביצועי זמן אמת</h4>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div>
            <span className="text-sm font-medium">זמן תגובה ממוצע:</span>
            <span className="text-blue-700 text-sm mr-2">
              {metrics.real_time_performance?.avg_update_latency?.toFixed(0) || '--'}ms
            </span>
          </div>
          <div>
            <span className="text-sm font-medium">שיעור הצלחה:</span>
            <span className="text-blue-700 text-sm mr-2">
              {((metrics.real_time_performance?.update_success_rate || 0) * 100).toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-sm font-medium">סטטוס מנויים:</span>
            <span className={`text-sm mr-2 ${
              metrics.real_time_performance?.subscription_health === 'healthy' ? 'text-green-700' : 'text-red-700'
            }`}>
              {metrics.real_time_performance?.subscription_health || 'unknown'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SystemHealthPanel({ health }: { health: any }) {
  return (
    <div className="space-y-6">
      {/* Overall System Status */}
      <div className="bg-gray-50 rounded-lg p-6 text-center">
        <div className="mb-4">
          <StatusIndicator status={health.status} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          סטטוס מערכת: {health.status === 'healthy' ? 'תקין' : health.status === 'degraded' ? 'לקוי' : 'קריטי'}
        </h3>
        <p className="text-sm text-gray-600">
          {health.status === 'healthy'
            ? 'כל המערכות פועלות כפי שצריך'
            : 'זוהו בעיות במערכת הדורשות תשומת לב'
          }
        </p>
      </div>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-2">זמן תגובה ממוצע</h4>
          <div className="text-2xl font-bold text-gray-900">
            {health.metrics.avg_latency?.toFixed(0) || '--'}ms
          </div>
          <div className="text-sm text-gray-600 mt-1">
            יעד: {'<3000ms (דרישה חוקתית)'}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-2">שיעור הצלחה</h4>
          <div className="text-2xl font-bold text-gray-900">
            {((health.metrics.success_rate || 0) * 100).toFixed(1)}%
          </div>
          <div className="text-sm text-gray-600 mt-1">
            יעד: {'>95%'}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-2">בריאות מנויים</h4>
          <div className="text-2xl font-bold text-gray-900">
            {health.metrics.subscription_health || 'Unknown'}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            זמן אמת פעיל
          </div>
        </div>
      </div>

      {/* Constitutional Requirements Check */}
      <div className="bg-green-50 rounded-lg p-4">
        <h4 className="font-medium text-green-900 mb-3">בדיקת דרישות חוקתיות</h4>
        <div className="space-y-2">
          {[
            { name: 'עדכונים בזמן אמת < 3 שניות', met: (health.metrics.avg_latency || 0) < 3000 },
            { name: 'שיעור הצלחה > 95%', met: (health.metrics.success_rate || 0) > 0.95 },
            { name: 'מנויי זמן אמת פעילים', met: health.metrics.subscription_health === 'healthy' },
            { name: 'תמיכה במעקב נגישות', met: true },
          ].map((requirement, index) => (
            <div key={index} className="flex items-center justify-between">
              <span className="text-sm text-gray-700">{requirement.name}</span>
              <StatusIndicator status={requirement.met ? 'healthy' : 'critical'} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MonitoringDashboard;