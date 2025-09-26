'use client'

import { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { RTLCard, RTLFlex, RTLText, useRTL } from '@/components/layout/RTLLayout'

// PWA Installation Event Interface
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt(): Promise<void>
}

interface InstallPromptProps {
  /** Show prompt automatically when PWA is installable */
  autoShow?: boolean
  /** Custom trigger element - if provided, built-in trigger won't show */
  children?: React.ReactNode
  /** Position of the prompt banner */
  position?: 'top' | 'bottom' | 'modal'
  /** Additional CSS classes */
  className?: string
  /** Callback when installation is successful */
  onInstallSuccess?: () => void
  /** Callback when installation is declined */
  onInstallDeclined?: () => void
  /** Minimum time (ms) before showing prompt again after dismissal */
  cooldownTime?: number
}

export function InstallPrompt({
  autoShow = true,
  children,
  position = 'bottom',
  className,
  onInstallSuccess,
  onInstallDeclined,
  cooldownTime = 24 * 60 * 60 * 1000, // 24 hours default
}: InstallPromptProps) {
  const { isRTL } = useRTL()

  // State management
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [isInstalling, setIsInstalling] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isPWACapable, setIsPWACapable] = useState(false)

  // Check if app is already installed
  const checkIfInstalled = useCallback(() => {
    if (typeof window === 'undefined') return false

    // Check for display-mode: standalone
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches

    // Check for iOS standalone mode
    const isIOSStandalone = (window.navigator as any).standalone === true

    // Check for Android TWA
    const isAndroidTWA = document.referrer.includes('android-app://')

    return isStandalone || isIOSStandalone || isAndroidTWA
  }, [])

  // Check cooldown period
  const checkCooldown = useCallback(() => {
    const lastDismissed = localStorage.getItem('pwa-install-dismissed')
    if (!lastDismissed) return true

    const dismissedTime = parseInt(lastDismissed, 10)
    const now = Date.now()

    return (now - dismissedTime) > cooldownTime
  }, [cooldownTime])

  // Handle beforeinstallprompt event
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      const beforeInstallEvent = e as BeforeInstallPromptEvent

      // Store the event for later use
      setInstallPrompt(beforeInstallEvent)
      setIsPWACapable(true)

      // Show prompt if auto-show is enabled and cooldown has passed
      if (autoShow && checkCooldown() && !checkIfInstalled()) {
        setIsVisible(true)
      }
    }

    // Check if already installed
    setIsInstalled(checkIfInstalled())

    // PWA is installable on browsers that support it
    if (typeof window !== 'undefined') {
      setIsPWACapable(true)
      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

      // Handle successful installation
      window.addEventListener('appinstalled', () => {
        setIsInstalled(true)
        setIsVisible(false)
        onInstallSuccess?.()
      })
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      }
    }
  }, [autoShow, checkCooldown, checkIfInstalled, onInstallSuccess])

  // Install the PWA
  const handleInstall = async () => {
    if (!installPrompt) return

    setIsInstalling(true)

    try {
      // Show the browser's install prompt
      await installPrompt.prompt()

      // Wait for user choice
      const choiceResult = await installPrompt.userChoice

      if (choiceResult.outcome === 'accepted') {
        onInstallSuccess?.()
        setIsVisible(false)
      } else {
        onInstallDeclined?.()
        handleDismiss()
      }
    } catch (error) {
      console.error('Error during PWA installation:', error)
    } finally {
      setIsInstalling(false)
    }
  }

  // Dismiss the prompt
  const handleDismiss = () => {
    setIsVisible(false)
    onInstallDeclined?.()

    // Store dismissal time for cooldown
    localStorage.setItem('pwa-install-dismissed', Date.now().toString())
  }

  // Don't render if already installed or not PWA capable
  if (isInstalled || !isPWACapable) {
    return null
  }

  // Custom trigger mode
  if (children) {
    return (
      <div onClick={handleInstall} className={className}>
        {children}
      </div>
    )
  }

  // Don't render banner if not visible
  if (!isVisible) {
    return null
  }

  // Banner content
  const promptContent = (
    <RTLCard
      padding="md"
      shadow="lg"
      border={true}
      rounded="lg"
      className="bg-white border-accessible-500"
    >
      <RTLFlex align="center" justify="between" gap="md">
        <div className="flex-1">
          {/* App Icon */}
          <RTLFlex align="start" gap="sm">
            <div className="accessibility-pin accessibility-pin-accessible flex-shrink-0">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-6 h-6"
                aria-hidden="true"
              >
                <path d="M12 2L2 7v10c0 5.55 3.84 9.739 9 11 5.16-1.261 9-5.45 9-11V7l-10-5z" />
                <path d="M12 8c-1.105 0-2 .895-2 2s.895 2 2 2 2-.895 2-2-.895-2-2-2zm0 6c-2.21 0-4 1.79-4 4v1h8v-1c0-2.21-1.79-4-4-4z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <RTLText
                size="base"
                weight="semibold"
                color="default"
                className="mb-1"
              >
                {isRTL ? 'התקן את אפליקציית רולי' : 'Install Rolly App'}
              </RTLText>
              <RTLText
                size="sm"
                color="muted"
                className="leading-tight"
              >
                {isRTL
                  ? 'קבל גישה מהירה למידע נגישות, עבוד ללא חיבור לאינטרנט ותקבל התראות על עדכונים חדשים'
                  : 'Get quick access to accessibility info, work offline, and receive notifications for updates'
                }
              </RTLText>
            </div>
          </RTLFlex>
        </div>

        {/* Action Buttons */}
        <RTLFlex gap="sm" className="flex-shrink-0">
          <button
            onClick={handleDismiss}
            className={cn(
              'touch-target px-4 py-2 text-sm font-medium rounded-md',
              'text-gray-600 hover:text-gray-800',
              'focus-visible transition-colors',
              'hebrew-text'
            )}
            aria-label={isRTL ? 'סגור התראה' : 'Dismiss'}
          >
            {isRTL ? 'לא עכשיו' : 'Not now'}
          </button>
          <button
            onClick={handleInstall}
            disabled={isInstalling}
            className={cn(
              'touch-target px-4 py-2 text-sm font-semibold rounded-md',
              'bg-accessible-500 text-white',
              'hover:bg-accessible-600 active:bg-accessible-700',
              'focus-visible transition-colors',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'hebrew-text flex items-center gap-2'
            )}
            aria-label={isRTL ? 'התקן אפליקציה' : 'Install app'}
          >
            {isInstalling ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    className="opacity-25"
                  />
                  <path
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    className="opacity-75"
                  />
                </svg>
                {isRTL ? 'מתקין...' : 'Installing...'}
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" />
                </svg>
                {isRTL ? 'התקן' : 'Install'}
              </>
            )}
          </button>
        </RTLFlex>
      </RTLFlex>
    </RTLCard>
  )

  // Position-based rendering
  if (position === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
        <div className="w-full max-w-md">
          {promptContent}
        </div>
      </div>
    )
  }

  // Banner positioning
  const positionClasses = {
    top: 'fixed top-0 left-0 right-0 z-40 p-4 border-b',
    bottom: 'fixed bottom-0 left-0 right-0 z-40 p-4 border-t safe-area-inset-bottom',
  }

  return (
    <div className={cn(positionClasses[position], className)}>
      <div className="max-w-2xl mx-auto">
        {promptContent}
      </div>
    </div>
  )
}

// Hook for programmatic PWA installation
export function useInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      const beforeInstallEvent = e as BeforeInstallPromptEvent
      setInstallPrompt(beforeInstallEvent)
      setIsInstallable(true)
    }

    // Check if already installed
    const checkInstalled = () => {
      if (typeof window === 'undefined') return false

      const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      const isIOSStandalone = (window.navigator as any).standalone === true
      const isAndroidTWA = document.referrer.includes('android-app://')

      return isStandalone || isIOSStandalone || isAndroidTWA
    }

    setIsInstalled(checkInstalled())

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.addEventListener('appinstalled', () => {
        setIsInstalled(true)
        setIsInstallable(false)
      })
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      }
    }
  }, [])

  const install = async () => {
    if (!installPrompt) return false

    try {
      await installPrompt.prompt()
      const choiceResult = await installPrompt.userChoice
      return choiceResult.outcome === 'accepted'
    } catch (error) {
      console.error('Installation failed:', error)
      return false
    }
  }

  return {
    install,
    isInstallable,
    isInstalled,
    canInstall: isInstallable && !isInstalled,
  }
}

export default InstallPrompt