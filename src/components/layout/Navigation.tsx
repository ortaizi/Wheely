'use client'

import { ReactNode, useState } from 'react'
import { clsx } from 'clsx'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo, LogoWithText } from '@/src/components/ui/Logo'
import { Footerdemo } from '@/components/ui/footer-section'
import TestimonialsDemo from '@/components/ui/testimonials-demo-simple'

interface NavigationItem {
  id: string
  label: string
  href: string
  icon: ReactNode
  badge?: string | number
  disabled?: boolean
}

interface BottomNavigationProps {
  items: NavigationItem[]
  className?: string
}

interface TopNavigationProps {
  title?: string
  showLogo?: boolean
  showCategories?: boolean
  leftAction?: {
    icon: ReactNode
    onClick: () => void
    label: string
  }
  rightActions?: Array<{
    icon: ReactNode
    onClick: () => void
    label: string
  }>
  className?: string
}

interface SideNavigationProps {
  items: NavigationItem[]
  isOpen: boolean
  onClose: () => void
  className?: string
}

// Bottom Navigation (Primary navigation for mobile)
export function BottomNavigation({ items, className }: BottomNavigationProps) {
  const pathname = usePathname()

  return (
    <nav
      className={clsx(
        'fixed bottom-0 left-0 right-0 z-50',
        'bg-neutral-surface border-t border-neutral-borders',
        'safe-area-inset-bottom', // Handle iPhone home indicator
        className
      )}
      role="navigation"
      aria-label="ניווט ראשי"
    >
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const isActive = pathname === item.href

          return (
            <Link
              key={item.id}
              href={item.disabled ? '#' : item.href}
              className={clsx(
                'flex flex-col items-center justify-center',
                'min-h-touch px-2 py-3',
                'transition-colors duration-200',
                'focus-ring rounded-lg',
                'hebrew-text',

                // Active/inactive states - NEW STYLE GUIDE
                isActive ? [
                  'text-white',
                  'bg-primary-500'  // Teal Modern
                ] : [
                  'text-neutral-text-secondary',
                  'hover:text-neutral-text-primary',
                  'hover:bg-neutral-background'
                ],

                // Disabled state
                item.disabled && [
                  'text-gray-400',
                  'cursor-not-allowed',
                  'pointer-events-none'
                ]
              )}
              aria-current={isActive ? 'page' : undefined}
              aria-disabled={item.disabled}
            >
              {/* Icon */}
              <span
                className={clsx(
                  'flex items-center justify-center',
                  'w-6 h-6 mb-1',
                  'relative'
                )}
                aria-hidden="true"
              >
                {item.icon}

                {/* Badge for notifications */}
                {item.badge && (
                  <span
                    className={clsx(
                      'absolute -top-1 -right-1',
                      'bg-red-500 text-white',
                      'text-xs font-bold',
                      'min-w-[16px] h-4',
                      'flex items-center justify-center',
                      'rounded-full px-1'
                    )}
                    aria-label={`${item.badge} התראות`}
                  >
                    {item.badge}
                  </span>
                )}
              </span>

              {/* Label */}
              <span className="text-xs font-medium text-center leading-tight">
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

// Top Navigation Bar
export function TopNavigation({
  title,
  showLogo = false,
  showCategories = false,
  leftAction,
  rightActions = [],
  className
}: TopNavigationProps) {

  // Navigation items for TripAdvisor-style horizontal menu
  const navigationItems = [
    {
      id: 'home',
      label: 'בית',
      href: '/',
      ariaLabel: 'עמוד הבית'
    },
    {
      id: 'discover',
      label: 'גלה',
      href: '/discover',
      ariaLabel: 'גלה מקומות נגישים'
    },
    {
      id: 'reports',
      label: 'דיווחים',
      href: '/reports',
      ariaLabel: 'דיווחים על נגישות'
    },
    {
      id: 'reviews',
      label: 'ביקורות',
      href: '/reviews',
      ariaLabel: 'ביקורות משתמשים'
    },
    {
      id: 'more',
      label: 'עוד',
      href: '/more',
      ariaLabel: 'תפריט נוסף'
    }
  ]

  const pathname = usePathname()

  return (
    <header
      className={clsx(
        'sticky top-0 z-40',
        'bg-white/95 backdrop-blur-lg border-b border-gray-100',
        'shadow-sm',
        'safe-area-inset-top', // Handle notch on newer iPhones
        className
      )}
    >
      {/* Main navigation bar - Modern Airbnb-style layout */}
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center h-16 px-4 lg:px-6">
          {/* Left section - Logo */}
          <div className="flex items-center flex-shrink-0 w-1/3">
            {showLogo ? (
              <div className="flex items-center">
                <Logo
                  size="lg"
                  priority
                  className="hover:scale-105 transition-transform duration-200"
                />
              </div>
            ) : leftAction ? (
              <button
                onClick={leftAction.onClick}
                className={clsx(
                  'flex items-center justify-center',
                  'w-10 h-10 rounded-lg',
                  'text-neutral-text-secondary hover:text-neutral-text-primary',
                  'hover:bg-neutral-background',
                  'focus-ring',
                  'transition-colors duration-200'
                )}
                aria-label={leftAction.label}
              >
                {leftAction.icon}
              </button>
            ) : null}
          </div>

          {/* Center section - Modern Horizontal Navigation Menu */}
          <nav className="hidden lg:flex items-center justify-center space-x-1 space-x-reverse flex-1" aria-label="ניווט ראשי">
            {navigationItems.map((item) => {
              const isActive = pathname === item.href

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={clsx(
                    'relative px-4 py-2 text-sm font-medium hebrew-text',
                    'transition-all duration-200 rounded-xl',
                    'min-h-[44px] flex items-center justify-center',
                    'focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2',

                    // Active/inactive states - Modern Teal Design
                    isActive ? [
                      'text-white bg-teal-500',  // Teal Modern from style guide
                      'shadow-sm'
                    ] : [
                      'text-gray-600 hover:text-gray-900',
                      'hover:bg-gray-50'
                    ]
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.ariaLabel}
                >
                  {item.label}

                </Link>
              )
            })}
          </nav>

          {/* Center section - Title (fallback for mobile) */}
          {title && !showLogo && (
            <div className="flex-1 flex justify-center lg:hidden">
              <h1 className="text-lg font-semibold text-gray-900 hebrew-text truncate">
                {title}
              </h1>
            </div>
          )}

          {/* Right section - Profile */}
          <div className="flex items-center justify-end gap-2 flex-shrink-0 w-1/3">

            {/* Mobile menu button */}
            <button
              className={clsx(
                'lg:hidden',
                'flex items-center justify-center',
                'w-10 h-10 rounded-xl',
                'text-gray-600 hover:text-gray-900',
                'hover:bg-gray-50',
                'focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2',
                'transition-all duration-200'
              )}
              aria-label="תפריט ניווט"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Custom right actions */}
            {rightActions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className={clsx(
                  'flex items-center justify-center',
                  'w-10 h-10 rounded-xl',
                  'text-gray-600 hover:text-gray-900',
                  'hover:bg-gray-50',
                  'focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2',
                  'transition-all duration-200'
                )}
                aria-label={action.label}
              >
                {action.icon}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  )
}

// Side Navigation (for desktop or slide-out menu)
export function SideNavigation({
  items,
  isOpen,
  onClose,
  className
}: SideNavigationProps) {
  const pathname = usePathname()

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Side navigation */}
      <nav
        className={clsx(
          'fixed top-0 bottom-0 z-50',
          'w-80 bg-neutral-surface border-e border-neutral-borders',
          'transform transition-transform duration-300 ease-in-out',
          'lg:relative lg:translate-x-0',

          // RTL positioning
          'inset-inline-start-0',

          // Open/closed states
          isOpen ? 'translate-x-0' : '-translate-x-full',

          className
        )}
        role="navigation"
        aria-label="ניווט צדדי"
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-neutral-borders">
            <h2 className="text-lg font-semibold text-neutral-text-primary hebrew-text">
              רולי
            </h2>
            <button
              onClick={onClose}
              className={clsx(
                'lg:hidden',
                'flex items-center justify-center',
                'w-8 h-8 rounded-lg',
                'text-gray-500 hover:text-gray-700',
                'hover:bg-gray-100',
                'focus-ring'
              )}
              aria-label="סגור תפריט"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>

          {/* Navigation items */}
          <div className="flex-1 overflow-y-auto p-2">
            <ul className="space-y-1">
              {items.map((item) => {
                const isActive = pathname === item.href

                return (
                  <li key={item.id}>
                    <Link
                      href={item.disabled ? '#' : item.href}
                      className={clsx(
                        'flex items-center gap-3',
                        'w-full px-3 py-3 rounded-lg',
                        'text-start transition-colors duration-200',
                        'focus-ring hebrew-text',

                        // Active/inactive states - NEW STYLE GUIDE
                        isActive ? [
                          'bg-primary-50 text-primary-700',
                          'border-s-4 border-primary-500'
                        ] : [
                          'text-neutral-text-secondary hover:text-neutral-text-primary',
                          'hover:bg-neutral-background'
                        ],

                        // Disabled state
                        item.disabled && [
                          'text-gray-400',
                          'cursor-not-allowed',
                          'pointer-events-none'
                        ]
                      )}
                      aria-current={isActive ? 'page' : undefined}
                      aria-disabled={item.disabled}
                      onClick={() => !item.disabled && onClose()}
                    >
                      {/* Icon */}
                      <span className="flex items-center justify-center w-5 h-5 flex-shrink-0">
                        {item.icon}
                      </span>

                      {/* Label */}
                      <span className="font-medium truncate">
                        {item.label}
                      </span>

                      {/* Badge */}
                      {item.badge && (
                        <span
                          className={clsx(
                            'ms-auto flex items-center justify-center',
                            'bg-red-500 text-white',
                            'text-xs font-bold',
                            'min-w-[20px] h-5 px-2',
                            'rounded-full'
                          )}
                          aria-label={`${item.badge} התראות`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </nav>
    </>
  )
}

// Composite App Layout with Navigation
interface AppLayoutProps {
  children: ReactNode
  title?: string
  showLogo?: boolean
  showCategories?: boolean
  showBottomNav?: boolean
  showSideNav?: boolean
  showFooter?: boolean
  navigationItems?: NavigationItem[]
  leftAction?: TopNavigationProps['leftAction']
  rightActions?: TopNavigationProps['rightActions']
}

export function AppLayout({
  children,
  title,
  showLogo = false,
  showCategories = false,
  showBottomNav = true,
  showSideNav = false,
  showFooter = true,
  navigationItems = [],
  leftAction,
  rightActions
}: AppLayoutProps) {
  const [sideNavOpen, setSideNavOpen] = useState(false)

  return (
    <div className="flex h-screen bg-neutral-background">
      {/* Side navigation */}
      {showSideNav && (
        <SideNavigation
          items={navigationItems}
          isOpen={sideNavOpen}
          onClose={() => setSideNavOpen(false)}
        />
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top navigation */}
        <TopNavigation
          title={title}
          showLogo={showLogo}
          showCategories={showCategories}
          leftAction={leftAction || (showSideNav ? {
            icon: (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            ),
            onClick: () => setSideNavOpen(true),
            label: 'פתח תפריט'
          } : undefined)}
          rightActions={rightActions}
        />


        {/* Main content */}
        <main
          className={clsx(
            'flex-1 overflow-auto',
            showBottomNav && 'pb-20' // Add padding for bottom navigation
          )}
        >
          <div className="flex flex-col min-h-full">
            <div className="flex-1">
              {children}
            </div>

            {/* Testimonials Section - Only show on homepage */}
            {showFooter && (
              <TestimonialsDemo />
            )}

            {/* Footer */}
            {showFooter && (
              <Footerdemo />
            )}
          </div>
        </main>

        {/* Bottom navigation */}
        {showBottomNav && (
          <BottomNavigation items={navigationItems} />
        )}
      </div>
    </div>
  )
}