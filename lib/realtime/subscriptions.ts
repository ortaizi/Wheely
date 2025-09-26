/**
 * Supabase Real-time Subscriptions - Rolly MVP
 *
 * Implements real-time subscriptions for immediate map updates when accessibility
 * data changes. Supports geographic filtering and optimistic UI updates.
 *
 * Constitutional Requirements:
 * - Real-time Updates: <3s propagation for community data
 * - Performance-First: Minimal payload, efficient filtering
 * - Security-First: RLS policies apply to real-time data
 * - Map-Centric: Geographic filtering for relevant updates only
 *
 * @fileoverview Real-time subscription management for Rolly MVP
 * @version 1.0.0
 */

import { RealtimeChannel, REALTIME_LISTEN_TYPES, REALTIME_SUBSCRIBE_STATES } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import { Place, PlaceUpdateEvent, AccessibilityStatus, Coordinates } from '@/lib/types/place';

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Real-time subscription configuration
 */
export interface SubscriptionConfig {
  /** Geographic center for filtering updates */
  center?: Coordinates;
  /** Maximum distance in meters for updates */
  radius?: number;
  /** Only listen for specific accessibility status changes */
  statusFilter?: AccessibilityStatus[];
  /** Enable debug logging */
  debug?: boolean;
}

/**
 * Place update payload from Supabase real-time
 */
export interface PlaceUpdatePayload {
  eventType: 'UPDATE' | 'INSERT' | 'DELETE';
  new?: Partial<Place>;
  old?: Partial<Place>;
  errors?: string[];
}

/**
 * Report creation payload from Supabase real-time
 */
export interface ReportUpdatePayload {
  eventType: 'INSERT';
  new?: {
    id: string;
    place_id: string;
    user_id: string;
    status: AccessibilityStatus;
    created_at: string;
  };
  errors?: string[];
}

/**
 * Subscription event handlers
 */
export interface SubscriptionHandlers {
  /** Called when a place's accessibility status changes */
  onPlaceUpdate?: (event: PlaceUpdateEvent) => void;
  /** Called when a new report is submitted */
  onNewReport?: (payload: ReportUpdatePayload) => void;
  /** Called when subscription status changes */
  onStatusChange?: (status: REALTIME_SUBSCRIBE_STATES) => void;
  /** Called when subscription errors occur */
  onError?: (error: Error) => void;
}

/**
 * Active subscription manager
 */
export interface ActiveSubscription {
  /** Subscription channel */
  channel: RealtimeChannel;
  /** Configuration used */
  config: SubscriptionConfig;
  /** Subscription status */
  status: REALTIME_SUBSCRIBE_STATES;
  /** Cleanup function */
  unsubscribe: () => Promise<void>;
}

// =============================================================================
// Geographic Filtering Utilities
// =============================================================================

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param point1 First coordinate
 * @param point2 Second coordinate
 * @returns Distance in meters
 */
function calculateDistance(point1: Coordinates, point2: Coordinates): number {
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
 * Check if a place update is within the subscription radius
 * @param place Place data with coordinates
 * @param config Subscription configuration
 * @returns True if place is within radius
 */
function isWithinRadius(place: Partial<Place>, config: SubscriptionConfig): boolean {
  if (!config.center || !config.radius || !place.location) {
    return true; // No filtering if center/radius not specified
  }

  const distance = calculateDistance(place.location, config.center);
  return distance <= config.radius;
}

/**
 * Check if status change matches filter criteria
 * @param newStatus New accessibility status
 * @param config Subscription configuration
 * @returns True if status should trigger notification
 */
function matchesStatusFilter(newStatus: AccessibilityStatus, config: SubscriptionConfig): boolean {
  if (!config.statusFilter || config.statusFilter.length === 0) {
    return true; // No filter means all statuses
  }

  return config.statusFilter.includes(newStatus);
}

// =============================================================================
// Core Subscription Management
// =============================================================================

/**
 * Create a real-time subscription for place updates
 * @param handlers Event handlers for subscription
 * @param config Subscription configuration
 * @returns Active subscription manager
 */
export function createPlaceSubscription(
  handlers: SubscriptionHandlers,
  config: SubscriptionConfig = {}
): ActiveSubscription {
  const channelName = `places-updates-${Date.now()}`;

  if (config.debug) {
    console.log('[Realtime] Creating place subscription:', { channelName, config });
  }

  const channel = supabase.channel(channelName);

  // Configure place updates listener
  channel.on(
    'postgres_changes' as REALTIME_LISTEN_TYPES.POSTGRES_CHANGES,
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'places',
      filter: config.center && config.radius
        ? `location=near.${config.center.lng},${config.center.lat},${config.radius}`
        : undefined
    },
    (payload: PlaceUpdatePayload) => {
      if (config.debug) {
        console.log('[Realtime] Place update received:', payload);
      }

      try {
        const { new: newPlace, old: oldPlace } = payload;

        if (!newPlace || !oldPlace) {
          if (config.debug) {
            console.warn('[Realtime] Invalid place update payload:', payload);
          }
          return;
        }

        // Apply geographic filtering
        if (!isWithinRadius(newPlace, config)) {
          if (config.debug) {
            console.log('[Realtime] Place update filtered out by radius');
          }
          return;
        }

        // Apply status filtering
        if (newPlace.current_accessibility_status &&
            !matchesStatusFilter(newPlace.current_accessibility_status, config)) {
          if (config.debug) {
            console.log('[Realtime] Place update filtered out by status');
          }
          return;
        }

        // Create standardized update event
        const updateEvent: PlaceUpdateEvent = {
          place_id: newPlace.id!,
          old_status: oldPlace.current_accessibility_status!,
          new_status: newPlace.current_accessibility_status!,
          confidence_score: newPlace.confidence_score!,
          updated_at: newPlace.updated_at!,
        };

        // Call handler if provided
        handlers.onPlaceUpdate?.(updateEvent);
      } catch (error) {
        const err = error instanceof Error ? error : new Error('Unknown subscription error');
        if (config.debug) {
          console.error('[Realtime] Error processing place update:', err);
        }
        handlers.onError?.(err);
      }
    }
  );

  // Configure subscription status listener
  channel.onSubscriptionStatusChange = (status: REALTIME_SUBSCRIBE_STATES) => {
    if (config.debug) {
      console.log('[Realtime] Subscription status changed:', status);
    }
    handlers.onStatusChange?.(status);
  };

  // Create subscription manager
  const subscription: ActiveSubscription = {
    channel,
    config,
    status: REALTIME_SUBSCRIBE_STATES.JOINING,
    unsubscribe: async () => {
      if (config.debug) {
        console.log('[Realtime] Unsubscribing from channel:', channelName);
      }
      await supabase.removeChannel(channel);
    }
  };

  // Start subscription
  channel.subscribe((status: REALTIME_SUBSCRIBE_STATES) => {
    subscription.status = status;

    if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
      if (config.debug) {
        console.log('[Realtime] Successfully subscribed to place updates');
      }
    } else if (status === REALTIME_SUBSCRIBE_STATES.CHANNEL_ERROR) {
      const error = new Error('Failed to subscribe to place updates');
      if (config.debug) {
        console.error('[Realtime] Subscription error:', error);
      }
      handlers.onError?.(error);
    }
  });

  return subscription;
}

/**
 * Create a real-time subscription for new reports
 * @param handlers Event handlers for subscription
 * @param config Subscription configuration
 * @returns Active subscription manager
 */
export function createReportSubscription(
  handlers: SubscriptionHandlers,
  config: SubscriptionConfig = {}
): ActiveSubscription {
  const channelName = `reports-updates-${Date.now()}`;

  if (config.debug) {
    console.log('[Realtime] Creating report subscription:', { channelName, config });
  }

  const channel = supabase.channel(channelName);

  // Configure report creation listener
  channel.on(
    'postgres_changes' as REALTIME_LISTEN_TYPES.POSTGRES_CHANGES,
    {
      event: 'INSERT',
      schema: 'public',
      table: 'reports'
    },
    (payload: ReportUpdatePayload) => {
      if (config.debug) {
        console.log('[Realtime] New report received:', payload);
      }

      try {
        const { new: newReport } = payload;

        if (!newReport) {
          if (config.debug) {
            console.warn('[Realtime] Invalid report payload:', payload);
          }
          return;
        }

        // Apply status filtering
        if (!matchesStatusFilter(newReport.status, config)) {
          if (config.debug) {
            console.log('[Realtime] Report filtered out by status');
          }
          return;
        }

        // Call handler if provided
        handlers.onNewReport?.(payload);
      } catch (error) {
        const err = error instanceof Error ? error : new Error('Unknown subscription error');
        if (config.debug) {
          console.error('[Realtime] Error processing new report:', err);
        }
        handlers.onError?.(err);
      }
    }
  );

  // Configure subscription status listener
  channel.onSubscriptionStatusChange = (status: REALTIME_SUBSCRIBE_STATES) => {
    if (config.debug) {
      console.log('[Realtime] Report subscription status changed:', status);
    }
    handlers.onStatusChange?.(status);
  };

  // Create subscription manager
  const subscription: ActiveSubscription = {
    channel,
    config,
    status: REALTIME_SUBSCRIBE_STATES.JOINING,
    unsubscribe: async () => {
      if (config.debug) {
        console.log('[Realtime] Unsubscribing from report channel:', channelName);
      }
      await supabase.removeChannel(channel);
    }
  };

  // Start subscription
  channel.subscribe((status: REALTIME_SUBSCRIBE_STATES) => {
    subscription.status = status;

    if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
      if (config.debug) {
        console.log('[Realtime] Successfully subscribed to report updates');
      }
    } else if (status === REALTIME_SUBSCRIBE_STATES.CHANNEL_ERROR) {
      const error = new Error('Failed to subscribe to report updates');
      if (config.debug) {
        console.error('[Realtime] Report subscription error:', error);
      }
      handlers.onError?.(error);
    }
  });

  return subscription;
}

// =============================================================================
// High-Level Subscription Manager
// =============================================================================

/**
 * Combined subscription manager for both places and reports
 */
export class RealtimeSubscriptionManager {
  private placeSubscription?: ActiveSubscription;
  private reportSubscription?: ActiveSubscription;
  private isActive = false;

  constructor(
    private handlers: SubscriptionHandlers,
    private config: SubscriptionConfig = {}
  ) {}

  /**
   * Start both place and report subscriptions
   */
  async start(): Promise<void> {
    if (this.isActive) {
      if (this.config.debug) {
        console.warn('[Realtime] Subscription manager already active');
      }
      return;
    }

    if (this.config.debug) {
      console.log('[Realtime] Starting subscription manager');
    }

    try {
      // Create place subscription
      this.placeSubscription = createPlaceSubscription(this.handlers, this.config);

      // Create report subscription
      this.reportSubscription = createReportSubscription(this.handlers, this.config);

      this.isActive = true;

      if (this.config.debug) {
        console.log('[Realtime] Subscription manager started successfully');
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to start subscriptions');
      if (this.config.debug) {
        console.error('[Realtime] Failed to start subscription manager:', err);
      }
      this.handlers.onError?.(err);
      throw err;
    }
  }

  /**
   * Stop all subscriptions
   */
  async stop(): Promise<void> {
    if (!this.isActive) {
      if (this.config.debug) {
        console.warn('[Realtime] Subscription manager not active');
      }
      return;
    }

    if (this.config.debug) {
      console.log('[Realtime] Stopping subscription manager');
    }

    try {
      // Unsubscribe from places
      if (this.placeSubscription) {
        await this.placeSubscription.unsubscribe();
        this.placeSubscription = undefined;
      }

      // Unsubscribe from reports
      if (this.reportSubscription) {
        await this.reportSubscription.unsubscribe();
        this.reportSubscription = undefined;
      }

      this.isActive = false;

      if (this.config.debug) {
        console.log('[Realtime] Subscription manager stopped successfully');
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to stop subscriptions');
      if (this.config.debug) {
        console.error('[Realtime] Failed to stop subscription manager:', err);
      }
      this.handlers.onError?.(err);
      throw err;
    }
  }

  /**
   * Update subscription configuration
   * Restarts subscriptions with new config
   */
  async updateConfig(newConfig: SubscriptionConfig): Promise<void> {
    if (this.config.debug) {
      console.log('[Realtime] Updating subscription config:', newConfig);
    }

    const wasActive = this.isActive;

    if (wasActive) {
      await this.stop();
    }

    this.config = { ...this.config, ...newConfig };

    if (wasActive) {
      await this.start();
    }
  }

  /**
   * Get current subscription status
   */
  getStatus(): {
    isActive: boolean;
    placeStatus?: REALTIME_SUBSCRIBE_STATES;
    reportStatus?: REALTIME_SUBSCRIBE_STATES;
  } {
    return {
      isActive: this.isActive,
      placeStatus: this.placeSubscription?.status,
      reportStatus: this.reportSubscription?.status,
    };
  }

  /**
   * Check if subscriptions are healthy
   */
  isHealthy(): boolean {
    if (!this.isActive) {
      return false;
    }

    const placeHealthy = this.placeSubscription?.status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED;
    const reportHealthy = this.reportSubscription?.status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED;

    return placeHealthy && reportHealthy;
  }
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Create a subscription manager with default error handling
 * @param handlers Event handlers
 * @param config Subscription configuration
 * @returns Configured subscription manager
 */
export function createSubscriptionManager(
  handlers: Omit<SubscriptionHandlers, 'onError'>,
  config: SubscriptionConfig = {}
): RealtimeSubscriptionManager {
  const enhancedHandlers: SubscriptionHandlers = {
    ...handlers,
    onError: (error: Error) => {
      console.error('[Realtime] Subscription error:', error);

      // Optionally emit to external error tracking
      if (typeof window !== 'undefined' && window.gtag) {
        window.gtag('event', 'exception', {
          description: `Realtime subscription error: ${error.message}`,
          fatal: false,
        });
      }
    },
  };

  return new RealtimeSubscriptionManager(enhancedHandlers, config);
}

/**
 * Create a simple place subscription with geographic filtering
 * @param center Geographic center for filtering
 * @param radius Radius in meters
 * @param onUpdate Update callback
 * @returns Active subscription
 */
export function subscribeToNearbyPlaces(
  center: Coordinates,
  radius: number,
  onUpdate: (event: PlaceUpdateEvent) => void
): ActiveSubscription {
  return createPlaceSubscription(
    { onPlaceUpdate: onUpdate },
    { center, radius, debug: process.env.NODE_ENV === 'development' }
  );
}

/**
 * Create a simple report subscription with status filtering
 * @param statusFilter Accessibility statuses to listen for
 * @param onNewReport New report callback
 * @returns Active subscription
 */
export function subscribeToReports(
  statusFilter: AccessibilityStatus[],
  onNewReport: (payload: ReportUpdatePayload) => void
): ActiveSubscription {
  return createReportSubscription(
    { onNewReport },
    { statusFilter, debug: process.env.NODE_ENV === 'development' }
  );
}

// =============================================================================
// Default Export
// =============================================================================

export default {
  createPlaceSubscription,
  createReportSubscription,
  createSubscriptionManager,
  subscribeToNearbyPlaces,
  subscribeToReports,
  RealtimeSubscriptionManager,
};