'use client'

/**
 * Haptic feedback utility for enhanced user experience
 * Provides tactile feedback for actions following style guide specifications
 */

export type HapticType = 'success' | 'error' | 'selection' | 'impact' | 'notification'

interface HapticPattern {
  duration: number
  intensity?: number
  pattern?: number[]
}

const hapticPatterns: Record<HapticType, HapticPattern> = {
  success: {
    duration: 150,
    intensity: 0.6,
    pattern: [50, 30, 100] // Quick light vibration for success
  },
  error: {
    duration: 300,
    intensity: 0.8,
    pattern: [100, 50, 100, 50, 150] // Longer, stronger for errors
  },
  selection: {
    duration: 50,
    intensity: 0.4,
    pattern: [25] // Subtle feedback for selections
  },
  impact: {
    duration: 100,
    intensity: 0.7,
    pattern: [75] // Medium impact for button presses
  },
  notification: {
    duration: 200,
    intensity: 0.5,
    pattern: [50, 50, 100] // Gentle notification pattern
  }
}

/**
 * Triggers haptic feedback if supported by the device
 * Gracefully degrades on devices without haptic support
 */
export function triggerHaptic(type: HapticType): void {
  // Check if running in browser environment
  if (typeof window === 'undefined') return

  const pattern = hapticPatterns[type]

  // Modern Vibration API support
  if ('vibrate' in navigator) {
    try {
      // Use pattern if available, fallback to duration
      const vibrationPattern = pattern.pattern || [pattern.duration]
      navigator.vibrate(vibrationPattern)
      return
    } catch (error) {
      console.debug('Vibration API not supported or failed:', error)
    }
  }

  // iOS Haptic Feedback (if available via device motion)
  if ('DeviceMotionEvent' in window) {
    try {
      // This is a fallback - iOS doesn't expose direct haptic API to web
      // The vibration patterns are handled by the browser
      navigator.vibrate?.(pattern.duration)
    } catch (error) {
      console.debug('Device motion haptics not available:', error)
    }
  }
}

/**
 * Hook for adding haptic feedback to button interactions
 * Usage: const { onTouchStart, onTouchEnd } = useButtonHaptics('selection')
 */
export function useButtonHaptics(type: HapticType = 'selection') {
  return {
    onTouchStart: () => triggerHaptic(type),
    onMouseDown: () => triggerHaptic(type), // Fallback for non-touch devices
  }
}

/**
 * Enhanced haptic feedback for specific accessibility actions
 */
export const hapticActions = {
  // Category selection
  categorySelect: () => triggerHaptic('selection'),

  // Report submission
  reportSubmit: () => triggerHaptic('success'),
  reportError: () => triggerHaptic('error'),

  // Navigation
  pageNavigation: () => triggerHaptic('impact'),

  // Form interactions
  formSuccess: () => triggerHaptic('success'),
  formError: () => triggerHaptic('error'),

  // Notifications
  newNotification: () => triggerHaptic('notification'),

  // Map interactions
  markerTap: () => triggerHaptic('selection'),
  markerDrop: () => triggerHaptic('impact'),
}

/**
 * Accessibility-aware haptic feedback
 * Respects user's reduced motion preferences
 */
export function triggerAccessibleHaptic(type: HapticType): void {
  // Check for reduced motion preference
  if (typeof window !== 'undefined' && window.matchMedia) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    // If user prefers reduced motion, use gentler feedback
    if (prefersReducedMotion.matches) {
      const gentlePattern = {
        ...hapticPatterns[type],
        duration: Math.min(hapticPatterns[type].duration, 100),
        intensity: (hapticPatterns[type].intensity || 0.5) * 0.6
      }

      if ('vibrate' in navigator) {
        navigator.vibrate(gentlePattern.duration)
      }
      return
    }
  }

  // Normal haptic feedback
  triggerHaptic(type)
}

/**
 * Web app specific haptic patterns for PWA experience
 */
export const pwaHaptics = {
  appLaunch: () => triggerHaptic('impact'),
  offlineMode: () => triggerHaptic('notification'),
  syncComplete: () => triggerHaptic('success'),
  installPrompt: () => triggerHaptic('notification'),
}