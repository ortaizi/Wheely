import { useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { RealtimeChannel } from '@supabase/supabase-js'

interface RealtimeUpdateOptions {
  category?: string
  placeId?: string
  onUpdate?: (payload: any) => void
  onInsert?: (payload: any) => void
  onDelete?: (payload: any) => void
}

export const useRealtimeUpdates = ({
  category,
  placeId,
  onUpdate,
  onInsert,
  onDelete
}: RealtimeUpdateOptions) => {
  useEffect(() => {
    let channel: RealtimeChannel | null = null

    const setupRealtimeSubscription = () => {
      const channelName = placeId
        ? `places:${placeId}`
        : category
        ? `places:category:${category}`
        : 'places:all'

      channel = supabase.channel(channelName)

      // Subscribe to changes in places table
      const placesSubscription = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'places',
          filter: placeId
            ? `id=eq.${placeId}`
            : category
            ? `category=eq.${category}`
            : undefined
        },
        (payload) => {
          console.log('Realtime update received:', payload)

          switch (payload.eventType) {
            case 'INSERT':
              onInsert?.(payload.new)
              break
            case 'UPDATE':
              onUpdate?.(payload.new)
              break
            case 'DELETE':
              onDelete?.(payload.old)
              break
          }
        }
      )

      // Subscribe to new reports for immediate trust score updates
      if (!placeId) {
        channel.on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'reports'
          },
          async (payload) => {
            console.log('New report received:', payload)

            // Fetch updated place data with new confidence score
            if (payload.new?.place_id) {
              const { data, error } = await supabase
                .from('places')
                .select('*')
                .eq('id', payload.new.place_id)
                .single()

              if (!error && data) {
                onUpdate?.(data)
              }
            }
          }
        )
      }

      channel.subscribe((status) => {
        console.log('Realtime subscription status:', status)
      })
    }

    setupRealtimeSubscription()

    // Cleanup subscription on unmount
    return () => {
      if (channel) {
        console.log('Removing realtime subscription')
        supabase.removeChannel(channel)
      }
    }
  }, [category, placeId, onUpdate, onInsert, onDelete])
}

// Hook for real-time report updates
export const useRealtimeReports = (placeId: string) => {
  useEffect(() => {
    const channel = supabase
      .channel(`reports:${placeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'reports',
          filter: `place_id=eq.${placeId}`
        },
        (payload) => {
          console.log('New report for place:', payload.new)
          // Reports are automatically reflected in the confidence score
          // which triggers a place update event
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [placeId])
}

// Hook for user's own reports
export const useUserReports = (userId?: string) => {
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(`user-reports:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reports',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('User report update:', payload)

          // Handle user's own report updates
          // This can be used to show confirmation or sync status
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])
}