/**
 * Real-time Place Updates Hook - Wheelchair Accessibility Platform
 *
 * Manages Supabase real-time subscriptions for place accessibility updates
 * with geographic filtering, optimistic updates, and error handling.
 *
 * Constitutional Requirements:
 * - Map & Community-Centric: Real-time community data updates
 * - Performance & Offline-First: Optimistic updates for immediate feedback
 * - Observability: Structured logging for debugging
 * - Test-First: Comprehensive error handling and state management
 */

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import {
  Place,
  PlaceUpdateEvent,
  OptimisticPlaceUpdate,
  AccessibilityStatus,
  Coordinates,
} from '@/lib/types/place';

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Map bounds for geographic filtering
 * Used to limit real-time subscriptions to visible area
 */
export interface MapBounds {
  /** Southwest corner */
  sw: Coordinates;
  /** Northeast corner */
  ne: Coordinates;
}

/**
 * Real-time subscription configuration
 */
export interface RealtimeConfig {
  /** Map bounds for geographic filtering */
  bounds?: MapBounds;
  /** Enable optimistic updates for user reports */
  enableOptimistic?: boolean;
  /** Debounce delay for UI updates (ms) */
  debounceMs?: number;
  /** Enable debug logging */
  debug?: boolean;
}

/**
 * Real-time hook state
 */
export interface RealtimeState {
  /** Currently subscribed places */
  places: Map<string, Place>;
  /** Connection status */
  isConnected: boolean;
  /** Subscription errors */
  error: Error | null;
  /** Optimistic updates pending confirmation */
  optimisticUpdates: Map<string, OptimisticPlaceUpdate>;
  /** Last update timestamp */
  lastUpdate: Date | null;
}

/**
 * Real-time hook return value
 */
export interface UseRealtimePlacesReturn {
  /** Current state */
  state: RealtimeState;
  /** Update map bounds for filtering */
  updateBounds: (bounds: MapBounds) => void;
  /** Apply optimistic update for user report */
  applyOptimisticUpdate: (update: OptimisticPlaceUpdate) => void;
  /** Clear optimistic update when confirmed */
  clearOptimisticUpdate: (placeId: string) => void;
  /** Manually reconnect subscription */
  reconnect: () => void;
  /** Clear all data and reset */
  reset: () => void;
}

// =============================================================================
// Constants
// =============================================================================

const DEFAULT_CONFIG: Required<RealtimeConfig> = {
  bounds: {
    sw: { lat: 29.4, lng: 34.2 }, // Israel southwest
    ne: { lat: 33.4, lng: 35.9 }, // Israel northeast
  },
  enableOptimistic: true,
  debounceMs: 300,
  debug: false,
};

const SUBSCRIPTION_TIMEOUT = 30000; // 30 seconds
const RECONNECT_DELAY = 5000; // 5 seconds
const MAX_RECONNECT_ATTEMPTS = 3;

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Generate geographic filter string for Supabase subscription
 * Filters place updates to within specified bounds
 */
function generateGeoFilter(bounds: MapBounds): string {
  // PostGIS bounding box filter
  // ST_Within(location, ST_MakeEnvelope(west, south, east, north))
  return `location=in.(ST_MakeEnvelope(${bounds.sw.lng}, ${bounds.sw.lat}, ${bounds.ne.lng}, ${bounds.ne.lat}))`;
}

/**
 * Check if coordinates are within bounds
 */
function isWithinBounds(location: Coordinates, bounds: MapBounds): boolean {
  return (
    location.lat >= bounds.sw.lat &&
    location.lat <= bounds.ne.lat &&
    location.lng >= bounds.sw.lng &&
    location.lng <= bounds.ne.lng
  );
}

/**
 * Apply confidence score adjustment for optimistic updates
 */
function calculateOptimisticConfidence(
  currentScore: number,
  update: OptimisticPlaceUpdate
): number {
  // Simple weighted average with user trust impact
  const statusWeight = {
    accessible: 1.0,
    partial: 0.5,
    not_accessible: 0.0,
  };

  const newWeight = statusWeight[update.new_status] || 0.5;
  const userImpact = update.user_trust_impact;

  // Weighted blend with current score
  return Math.min(1.0, Math.max(0.0,
    (currentScore * 0.8) + (newWeight * userImpact * 0.2)
  ));
}

/**
 * Debug logger with conditional output
 */
function debugLog(message: string, data?: any, enabled = false) {
  if (enabled && process.env.NODE_ENV === 'development') {
    console.log(`[useRealtimePlaces] ${message}`, data || '');
  }
}

// =============================================================================
// Main Hook
// =============================================================================

/**
 * Real-time places hook
 *
 * Manages Supabase real-time subscriptions for place accessibility updates
 * with geographic filtering, optimistic updates, and comprehensive error handling.
 *
 * @param config - Subscription configuration
 * @returns Real-time state and control functions
 */
export function useRealtimePlaces(
  config: RealtimeConfig = {}
): UseRealtimePlacesReturn {
  // Merge config with defaults
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };

  // State management
  const [state, setState] = useState<RealtimeState>({
    places: new Map(),
    isConnected: false,
    error: null,
    optimisticUpdates: new Map(),
    lastUpdate: null,
  });

  // Refs for subscription management
  const channelRef = useRef<RealtimeChannel | null>(null);
  const boundsRef = useRef<MapBounds>(mergedConfig.bounds);
  const reconnectAttempts = useRef<number>(0);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // =============================================================================
  // Event Handlers
  // =============================================================================

  /**
   * Handle real-time place update events
   */
  const handlePlaceUpdate = useCallback((payload: any) => {
    debugLog('Place update received:', payload, mergedConfig.debug);

    try {
      const updateEvent: PlaceUpdateEvent = {
        place_id: payload.new?.id || payload.old?.id,
        old_status: payload.old?.current_accessibility_status,
        new_status: payload.new?.current_accessibility_status,
        confidence_score: payload.new?.confidence_score || 0,
        updated_at: payload.new?.updated_at || new Date().toISOString(),
      };

      // Check if update is within current bounds
      const location: Coordinates = {
        lat: payload.new?.location?.coordinates[1] || 0,
        lng: payload.new?.location?.coordinates[0] || 0,
      };

      if (!isWithinBounds(location, boundsRef.current)) {
        debugLog('Update outside bounds, ignoring', location, mergedConfig.debug);
        return;
      }

      // Debounce UI updates to prevent flicker
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      debounceTimer.current = setTimeout(() => {
        setState(prevState => {
          const newPlaces = new Map(prevState.places);
          const optimisticUpdates = new Map(prevState.optimisticUpdates);

          // Update place data
          if (payload.new) {
            const updatedPlace: Place = {
              id: payload.new.id,
              name: payload.new.name,
              address: payload.new.address,
              location,
              current_accessibility_status: payload.new.current_accessibility_status,
              confidence_score: payload.new.confidence_score,
              updated_at: payload.new.updated_at,
              category: payload.new.category,
              distance: payload.new.distance,
            };

            newPlaces.set(updateEvent.place_id, updatedPlace);
          } else if (payload.eventType === 'DELETE') {
            newPlaces.delete(updateEvent.place_id);
          }

          // Clear corresponding optimistic update if confirmed
          if (optimisticUpdates.has(updateEvent.place_id)) {
            const optimistic = optimisticUpdates.get(updateEvent.place_id)!;
            if (optimistic.new_status === updateEvent.new_status) {
              optimisticUpdates.delete(updateEvent.place_id);
            }
          }

          return {
            ...prevState,
            places: newPlaces,
            optimisticUpdates,
            lastUpdate: new Date(),
            error: null,
          };
        });
      }, mergedConfig.debounceMs);

    } catch (error) {
      console.error('[useRealtimePlaces] Error processing update:', error);
      setState(prevState => ({
        ...prevState,
        error: error instanceof Error ? error : new Error('Update processing failed'),
      }));
    }
  }, [mergedConfig.debug, mergedConfig.debounceMs]);

  /**
   * Handle subscription status changes
   */
  const handleSubscriptionStatus = useCallback((status: string) => {
    debugLog('Subscription status:', status, mergedConfig.debug);

    setState(prevState => ({
      ...prevState,
      isConnected: status === 'SUBSCRIBED',
      error: status === 'CLOSED' || status === 'CHANNEL_ERROR'
        ? new Error(`Subscription ${status.toLowerCase()}`)
        : null,
    }));

    // Reset reconnect attempts on successful connection
    if (status === 'SUBSCRIBED') {
      reconnectAttempts.current = 0;
    }
  }, [mergedConfig.debug]);

  // =============================================================================
  // Subscription Management
  // =============================================================================

  /**
   * Create and configure Supabase real-time subscription
   */
  const createSubscription = useCallback(() => {
    try {
      debugLog('Creating subscription with bounds:', boundsRef.current, mergedConfig.debug);

      // Generate geographic filter
      const geoFilter = generateGeoFilter(boundsRef.current);

      // Create unique channel name with bounds hash
      const boundsHash = btoa(JSON.stringify(boundsRef.current)).slice(0, 8);
      const channelName = `places-realtime-${boundsHash}`;

      // Create subscription channel
      const channel = supabase.channel(channelName);

      // Subscribe to place updates with geographic filtering
      channel
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'places',
          // Note: PostGIS filtering in subscription is limited
          // We'll filter client-side in the handler
        }, handlePlaceUpdate)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'places',
        }, handlePlaceUpdate)
        .on('postgres_changes', {
          event: 'DELETE',
          schema: 'public',
          table: 'places',
        }, handlePlaceUpdate)
        .subscribe((status) => {
          handleSubscriptionStatus(status);
        });

      // Set subscription timeout
      const timeoutId = setTimeout(() => {
        if (channelRef.current?.state !== 'joined') {
          console.warn('[useRealtimePlaces] Subscription timeout');
          setState(prevState => ({
            ...prevState,
            error: new Error('Subscription timeout'),
          }));
        }
      }, SUBSCRIPTION_TIMEOUT);

      // Store channel reference
      channelRef.current = channel;

      // Cleanup timeout on successful connection
      channel.subscribe(() => {
        clearTimeout(timeoutId);
      });

    } catch (error) {
      console.error('[useRealtimePlaces] Error creating subscription:', error);
      setState(prevState => ({
        ...prevState,
        error: error instanceof Error ? error : new Error('Subscription creation failed'),
      }));
    }
  }, [handlePlaceUpdate, handleSubscriptionStatus, mergedConfig.debug]);

  /**
   * Clean up existing subscription
   */
  const cleanupSubscription = useCallback(() => {
    if (channelRef.current) {
      debugLog('Cleaning up subscription', undefined, mergedConfig.debug);
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
  }, [mergedConfig.debug]);

  // =============================================================================
  // Public Interface Functions
  // =============================================================================

  /**
   * Update map bounds and recreate subscription with new filter
   */
  const updateBounds = useCallback((bounds: MapBounds) => {
    debugLog('Updating bounds:', bounds, mergedConfig.debug);

    boundsRef.current = bounds;

    // Recreate subscription with new bounds
    cleanupSubscription();
    createSubscription();
  }, [cleanupSubscription, createSubscription, mergedConfig.debug]);

  /**
   * Apply optimistic update for immediate UI feedback
   */
  const applyOptimisticUpdate = useCallback((update: OptimisticPlaceUpdate) => {
    if (!mergedConfig.enableOptimistic) return;

    debugLog('Applying optimistic update:', update, mergedConfig.debug);

    setState(prevState => {
      const newOptimistic = new Map(prevState.optimisticUpdates);
      const newPlaces = new Map(prevState.places);

      // Store optimistic update
      newOptimistic.set(update.place_id, update);

      // Apply optimistic change to place data
      const currentPlace = newPlaces.get(update.place_id);
      if (currentPlace) {
        const optimisticPlace: Place = {
          ...currentPlace,
          current_accessibility_status: update.new_status,
          confidence_score: calculateOptimisticConfidence(currentPlace.confidence_score, update),
          updated_at: new Date().toISOString(),
        };
        newPlaces.set(update.place_id, optimisticPlace);
      }

      return {
        ...prevState,
        places: newPlaces,
        optimisticUpdates: newOptimistic,
        lastUpdate: new Date(),
      };
    });
  }, [mergedConfig.enableOptimistic, mergedConfig.debug]);

  /**
   * Clear optimistic update when server confirms change
   */
  const clearOptimisticUpdate = useCallback((placeId: string) => {
    debugLog('Clearing optimistic update:', placeId, mergedConfig.debug);

    setState(prevState => {
      const newOptimistic = new Map(prevState.optimisticUpdates);
      newOptimistic.delete(placeId);

      return {
        ...prevState,
        optimisticUpdates: newOptimistic,
      };
    });
  }, [mergedConfig.debug]);

  /**
   * Manually reconnect subscription
   */
  const reconnect = useCallback(() => {
    if (reconnectAttempts.current >= MAX_RECONNECT_ATTEMPTS) {
      console.warn('[useRealtimePlaces] Max reconnect attempts reached');
      setState(prevState => ({
        ...prevState,
        error: new Error('Max reconnection attempts reached'),
      }));
      return;
    }

    debugLog('Reconnecting...', { attempt: reconnectAttempts.current + 1 }, mergedConfig.debug);

    reconnectAttempts.current++;

    setTimeout(() => {
      cleanupSubscription();
      createSubscription();
    }, RECONNECT_DELAY);
  }, [cleanupSubscription, createSubscription, mergedConfig.debug]);

  /**
   * Reset all data and subscriptions
   */
  const reset = useCallback(() => {
    debugLog('Resetting hook state', undefined, mergedConfig.debug);

    cleanupSubscription();
    reconnectAttempts.current = 0;

    setState({
      places: new Map(),
      isConnected: false,
      error: null,
      optimisticUpdates: new Map(),
      lastUpdate: null,
    });
  }, [cleanupSubscription, mergedConfig.debug]);

  // =============================================================================
  // Effects
  // =============================================================================

  /**
   * Initialize subscription on mount
   */
  useEffect(() => {
    createSubscription();

    return () => {
      cleanupSubscription();
    };
  }, []); // Empty dependency array - only run on mount/unmount

  /**
   * Handle bounds changes
   */
  useEffect(() => {
    boundsRef.current = mergedConfig.bounds;
  }, [mergedConfig.bounds]);

  // =============================================================================
  // Return Hook Interface
  // =============================================================================

  return {
    state,
    updateBounds,
    applyOptimisticUpdate,
    clearOptimisticUpdate,
    reconnect,
    reset,
  };
}

// =============================================================================
// Exports
// =============================================================================

export default useRealtimePlaces;

// Export types for consumers
export type {
  MapBounds,
  RealtimeConfig,
  RealtimeState,
  UseRealtimePlacesReturn,
};