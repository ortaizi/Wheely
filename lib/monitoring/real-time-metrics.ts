// Real-time metrics and monitoring for map updates, community data accuracy
// Constitutional requirement: Real-time community updates with observability

import { createClient } from '@supabase/supabase-js';

export interface RealtimeMetric {
  type: 'place_update' | 'report_submission' | 'user_activity' | 'system_health';
  timestamp: number;
  latency: number;
  success: boolean;
  metadata: {
    place_id?: string;
    user_id?: string;
    old_status?: string;
    new_status?: string;
    confidence_change?: number;
    error?: string;
    geographic_region?: string;
    user_trust_score?: number;
  };
}

export interface CommunityMetrics {
  active_users_last_hour: number;
  reports_submitted_today: number;
  places_updated_today: number;
  avg_confidence_score: number;
  geographic_coverage: {
    northern_israel: number;
    central_israel: number;
    southern_israel: number;
  };
  trust_distribution: {
    new_users: number;
    experienced_users: number;
    verified_users: number;
  };
  real_time_performance: {
    avg_update_latency: number;
    update_success_rate: number;
    subscription_health: 'healthy' | 'degraded' | 'critical';
  };
}

export interface DataAccuracyMetrics {
  consensus_score: number; // How often users agree on accessibility status
  confidence_trend: 'improving' | 'stable' | 'declining';
  disputed_places: number; // Places with conflicting recent reports
  verification_rate: number; // Percentage of verified vs community reports
  geographic_bias: {
    underrepresented_areas: string[];
    overrepresented_areas: string[];
  };
}

class RealtimeMetricsCollector {
  private metrics: RealtimeMetric[] = [];
  private communityMetrics: Partial<CommunityMetrics> = {};
  private dataAccuracyMetrics: Partial<DataAccuracyMetrics> = {};
  private subscriptions: Map<string, any> = new Map();
  private supabase: any;

  constructor() {
    this.initializeSupabaseConnection();
    this.startMetricsCollection();
  }

  private initializeSupabaseConnection() {
    if (typeof window !== 'undefined') {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (supabaseUrl && supabaseKey) {
        this.supabase = createClient(supabaseUrl, supabaseKey);
      }
    }
  }

  private startMetricsCollection() {
    // Monitor place updates in real-time
    this.subscribeToPlaceUpdates();

    // Monitor report submissions
    this.subscribeToReportSubmissions();

    // Monitor user activity
    this.subscribeToUserActivity();

    // Collect system health metrics every minute
    setInterval(() => {
      this.collectSystemHealthMetrics();
    }, 60000);

    // Update community metrics every 5 minutes
    setInterval(() => {
      this.updateCommunityMetrics();
    }, 300000);

    // Update data accuracy metrics every 10 minutes
    setInterval(() => {
      this.updateDataAccuracyMetrics();
    }, 600000);
  }

  private subscribeToPlaceUpdates() {
    if (!this.supabase) return;

    const startTime = Date.now();

    const subscription = this.supabase
      .channel('place-updates')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'places',
      }, (payload: any) => {
        const latency = Date.now() - new Date(payload.commit_timestamp).getTime();

        this.recordMetric({
          type: 'place_update',
          timestamp: Date.now(),
          latency,
          success: true,
          metadata: {
            place_id: payload.new.id,
            old_status: payload.old?.current_accessibility_status,
            new_status: payload.new.current_accessibility_status,
            confidence_change: payload.new.confidence_score - (payload.old?.confidence_score || 0),
            geographic_region: this.getRegionFromPlace(payload.new),
          },
        });

        // Constitutional requirement: Real-time updates within 3 seconds
        if (latency > 3000) {
          this.alertSlowUpdate(latency, payload.new.id);
        }
      })
      .subscribe((status) => {
        console.log('[Real-time] Place updates subscription status:', status);
        this.updateSubscriptionHealth('places', status);
      });

    this.subscriptions.set('places', subscription);
  }

  private subscribeToReportSubmissions() {
    if (!this.supabase) return;

    const subscription = this.supabase
      .channel('report-submissions')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'reports',
      }, (payload: any) => {
        const latency = Date.now() - new Date(payload.commit_timestamp).getTime();

        this.recordMetric({
          type: 'report_submission',
          timestamp: Date.now(),
          latency,
          success: true,
          metadata: {
            place_id: payload.new.place_id,
            user_id: payload.new.user_id,
            new_status: payload.new.status,
          },
        });

        // Update community engagement metrics
        this.updateCommunityEngagement(payload.new);
      })
      .subscribe((status) => {
        console.log('[Real-time] Report submissions subscription status:', status);
        this.updateSubscriptionHealth('reports', status);
      });

    this.subscriptions.set('reports', subscription);
  }

  private subscribeToUserActivity() {
    if (!this.supabase) return;

    const subscription = this.supabase
      .channel('user-activity')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'users',
      }, (payload: any) => {
        this.recordMetric({
          type: 'user_activity',
          timestamp: Date.now(),
          latency: 0, // Immediate for user updates
          success: true,
          metadata: {
            user_id: payload.new.id,
            user_trust_score: payload.new.trust_score,
          },
        });
      })
      .subscribe((status) => {
        console.log('[Real-time] User activity subscription status:', status);
        this.updateSubscriptionHealth('users', status);
      });

    this.subscriptions.set('users', subscription);
  }

  private recordMetric(metric: RealtimeMetric) {
    this.metrics.push(metric);

    // Constitutional requirement: Structured logging
    console.log('[Real-time Metric]', {
      type: metric.type,
      latency: `${metric.latency}ms`,
      success: metric.success,
      timestamp: new Date(metric.timestamp).toISOString(),
      metadata: metric.metadata,
    });

    // Send to analytics
    this.sendMetricToAnalytics(metric);

    // Limit memory usage
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-500);
    }
  }

  private sendMetricToAnalytics(metric: RealtimeMetric) {
    if (typeof window !== 'undefined' && (window as any).mixpanel) {
      (window as any).mixpanel.track('Real-time Metric', {
        metric_type: metric.type,
        latency: metric.latency,
        success: metric.success,
        place_id: metric.metadata.place_id,
        geographic_region: metric.metadata.geographic_region,
        confidence_change: metric.metadata.confidence_change,
      });
    }
  }

  private alertSlowUpdate(latency: number, placeId: string) {
    console.warn('[Real-time Alert] Slow update detected:', {
      latency: `${latency}ms`,
      place_id: placeId,
      constitutional_requirement: '<3s for real-time updates',
    });

    if (typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.captureMessage('Slow real-time update detected', {
        level: 'warning',
        tags: {
          component: 'realtime-metrics',
          place_id: placeId,
        },
        extra: {
          latency,
          threshold: 3000,
        },
      });
    }
  }

  private updateSubscriptionHealth(channel: string, status: string) {
    if (!this.communityMetrics.real_time_performance) {
      this.communityMetrics.real_time_performance = {
        avg_update_latency: 0,
        update_success_rate: 0,
        subscription_health: 'healthy',
      };
    }

    // Determine overall health based on subscription statuses
    const subscriptions = Array.from(this.subscriptions.keys());
    const healthyCount = subscriptions.filter(sub => {
      // In real implementation, track actual subscription health
      return true; // Simplified for this example
    }).length;

    const healthPercentage = healthyCount / subscriptions.length;

    if (healthPercentage >= 0.9) {
      this.communityMetrics.real_time_performance.subscription_health = 'healthy';
    } else if (healthPercentage >= 0.7) {
      this.communityMetrics.real_time_performance.subscription_health = 'degraded';
    } else {
      this.communityMetrics.real_time_performance.subscription_health = 'critical';
    }
  }

  private collectSystemHealthMetrics() {
    const recentMetrics = this.metrics.filter(m => m.timestamp > Date.now() - 300000); // Last 5 minutes

    if (recentMetrics.length === 0) return;

    // Calculate average latency
    const avgLatency = recentMetrics.reduce((sum, m) => sum + m.latency, 0) / recentMetrics.length;

    // Calculate success rate
    const successRate = recentMetrics.filter(m => m.success).length / recentMetrics.length;

    this.recordMetric({
      type: 'system_health',
      timestamp: Date.now(),
      latency: avgLatency,
      success: successRate > 0.95, // 95% success rate threshold
      metadata: {
        avg_latency: avgLatency,
        success_rate: successRate,
        sample_size: recentMetrics.length,
      },
    });

    // Update community metrics
    if (!this.communityMetrics.real_time_performance) {
      this.communityMetrics.real_time_performance = {
        avg_update_latency: 0,
        update_success_rate: 0,
        subscription_health: 'healthy',
      };
    }

    this.communityMetrics.real_time_performance.avg_update_latency = avgLatency;
    this.communityMetrics.real_time_performance.update_success_rate = successRate;
  }

  private async updateCommunityMetrics() {
    if (!this.supabase) return;

    try {
      // Get active users in last hour
      const { data: activeUsers } = await this.supabase
        .from('reports')
        .select('user_id')
        .gte('created_at', new Date(Date.now() - 3600000).toISOString());

      // Get reports submitted today
      const { data: todayReports } = await this.supabase
        .from('reports')
        .select('id')
        .gte('created_at', new Date().toISOString().split('T')[0]);

      // Get places updated today
      const { data: updatedPlaces } = await this.supabase
        .from('places')
        .select('id')
        .gte('updated_at', new Date().toISOString().split('T')[0]);

      // Get average confidence score
      const { data: avgConfidence } = await this.supabase
        .from('places')
        .select('confidence_score');

      // Update metrics
      this.communityMetrics = {
        ...this.communityMetrics,
        active_users_last_hour: new Set(activeUsers?.map(u => u.user_id)).size || 0,
        reports_submitted_today: todayReports?.length || 0,
        places_updated_today: updatedPlaces?.length || 0,
        avg_confidence_score: avgConfidence
          ? avgConfidence.reduce((sum, p) => sum + p.confidence_score, 0) / avgConfidence.length
          : 0,
      };

    } catch (error) {
      console.error('[Real-time Metrics] Error updating community metrics:', error);
    }
  }

  private async updateDataAccuracyMetrics() {
    if (!this.supabase) return;

    try {
      // Calculate consensus score
      const { data: recentReports } = await this.supabase
        .from('reports')
        .select('place_id, status')
        .gte('created_at', new Date(Date.now() - 86400000).toISOString()); // Last 24 hours

      if (recentReports) {
        const consensusScore = this.calculateConsensusScore(recentReports);
        const disputedPlaces = this.findDisputedPlaces(recentReports);

        this.dataAccuracyMetrics = {
          ...this.dataAccuracyMetrics,
          consensus_score: consensusScore,
          disputed_places: disputedPlaces.length,
          confidence_trend: this.determineConfidenceTrend(),
        };
      }

    } catch (error) {
      console.error('[Real-time Metrics] Error updating data accuracy metrics:', error);
    }
  }

  private calculateConsensusScore(reports: any[]): number {
    const placeReports = new Map<string, string[]>();

    reports.forEach(report => {
      if (!placeReports.has(report.place_id)) {
        placeReports.set(report.place_id, []);
      }
      placeReports.get(report.place_id)!.push(report.status);
    });

    let consensusCount = 0;
    let totalPlaces = 0;

    placeReports.forEach((statuses) => {
      if (statuses.length > 1) {
        const mostCommon = this.getMostCommonStatus(statuses);
        const consensusPercentage = statuses.filter(s => s === mostCommon).length / statuses.length;
        if (consensusPercentage >= 0.7) consensusCount++;
        totalPlaces++;
      }
    });

    return totalPlaces > 0 ? consensusCount / totalPlaces : 1;
  }

  private findDisputedPlaces(reports: any[]): string[] {
    const placeReports = new Map<string, string[]>();

    reports.forEach(report => {
      if (!placeReports.has(report.place_id)) {
        placeReports.set(report.place_id, []);
      }
      placeReports.get(report.place_id)!.push(report.status);
    });

    const disputedPlaces: string[] = [];

    placeReports.forEach((statuses, placeId) => {
      if (statuses.length >= 3) {
        const uniqueStatuses = new Set(statuses);
        if (uniqueStatuses.size >= 2) {
          disputedPlaces.push(placeId);
        }
      }
    });

    return disputedPlaces;
  }

  private getMostCommonStatus(statuses: string[]): string {
    const counts = new Map<string, number>();
    statuses.forEach(status => {
      counts.set(status, (counts.get(status) || 0) + 1);
    });

    let mostCommon = '';
    let maxCount = 0;
    counts.forEach((count, status) => {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = status;
      }
    });

    return mostCommon;
  }

  private determineConfidenceTrend(): 'improving' | 'stable' | 'declining' {
    const recentMetrics = this.metrics
      .filter(m => m.type === 'place_update' && m.metadata.confidence_change !== undefined)
      .slice(-50); // Last 50 place updates

    if (recentMetrics.length === 0) return 'stable';

    const avgChange = recentMetrics.reduce((sum, m) => sum + (m.metadata.confidence_change || 0), 0) / recentMetrics.length;

    if (avgChange > 0.01) return 'improving';
    if (avgChange < -0.01) return 'declining';
    return 'stable';
  }

  private updateCommunityEngagement(report: any) {
    // Track real-time community engagement
    if (typeof window !== 'undefined' && (window as any).mixpanel) {
      (window as any).mixpanel.track('Community Engagement', {
        report_type: 'accessibility_report',
        place_id: report.place_id,
        status: report.status,
        timestamp: report.created_at,
      });
    }
  }

  private getRegionFromPlace(place: any): string {
    // Simplified region detection
    if (place.location) {
      // Parse PostGIS POINT format or use lat/lng
      return 'Central Israel'; // Placeholder
    }
    return 'Unknown';
  }

  // Public API
  public getMetrics(type?: string): RealtimeMetric[] {
    if (type) {
      return this.metrics.filter(m => m.type === type);
    }
    return [...this.metrics];
  }

  public getCommunityMetrics(): Partial<CommunityMetrics> {
    return { ...this.communityMetrics };
  }

  public getDataAccuracyMetrics(): Partial<DataAccuracyMetrics> {
    return { ...this.dataAccuracyMetrics };
  }

  public getSystemHealth(): {
    status: 'healthy' | 'degraded' | 'critical';
    metrics: {
      avg_latency: number;
      success_rate: number;
      subscription_health: string;
    };
  } {
    const recentMetrics = this.metrics.filter(m => m.timestamp > Date.now() - 300000);
    const avgLatency = recentMetrics.reduce((sum, m) => sum + m.latency, 0) / recentMetrics.length;
    const successRate = recentMetrics.filter(m => m.success).length / recentMetrics.length;

    let status: 'healthy' | 'degraded' | 'critical' = 'healthy';
    if (avgLatency > 3000 || successRate < 0.95) status = 'degraded';
    if (avgLatency > 5000 || successRate < 0.8) status = 'critical';

    return {
      status,
      metrics: {
        avg_latency: avgLatency,
        success_rate: successRate,
        subscription_health: this.communityMetrics.real_time_performance?.subscription_health || 'healthy',
      },
    };
  }

  public cleanup() {
    this.subscriptions.forEach((subscription) => {
      if (subscription && subscription.unsubscribe) {
        subscription.unsubscribe();
      }
    });
    this.subscriptions.clear();
  }
}

// Export singleton instance
export const realtimeMetricsCollector = new RealtimeMetricsCollector();

// Hook for React components
export function useRealtimeMetrics() {
  return {
    getMetrics: realtimeMetricsCollector.getMetrics.bind(realtimeMetricsCollector),
    getCommunityMetrics: realtimeMetricsCollector.getCommunityMetrics.bind(realtimeMetricsCollector),
    getDataAccuracyMetrics: realtimeMetricsCollector.getDataAccuracyMetrics.bind(realtimeMetricsCollector),
    getSystemHealth: realtimeMetricsCollector.getSystemHealth.bind(realtimeMetricsCollector),
  };
}