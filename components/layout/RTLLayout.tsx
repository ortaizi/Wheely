'use client'

import { ReactNode, createContext, useContext, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

// RTL Direction Context
interface RTLContextType {
  direction: 'ltr' | 'rtl'
  isRTL: boolean
  toggleDirection: () => void
  setDirection: (dir: 'ltr' | 'rtl') => void
}

const RTLContext = createContext<RTLContextType | undefined>(undefined)

export const useRTL = () => {
  const context = useContext(RTLContext)
  if (!context) {
    // Provide default values when used outside provider (fallback)
    return {
      direction: 'rtl' as const,
      isRTL: true,
      toggleDirection: () => {},
      setDirection: () => {},
    }
  }
  return context
}

// RTL Provider Component
interface RTLProviderProps {
  children: ReactNode
  defaultDirection?: 'ltr' | 'rtl'
}

export function RTLProvider({ children, defaultDirection = 'rtl' }: RTLProviderProps) {
  const [direction, setDirection] = useState<'ltr' | 'rtl'>(defaultDirection)
  const isRTL = direction === 'rtl'

  // Sync with HTML dir attribute
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = direction
      document.documentElement.lang = direction === 'rtl' ? 'he' : 'en'
    }
  }, [direction])

  const toggleDirection = () => {
    setDirection(direction === 'rtl' ? 'ltr' : 'rtl')
  }

  return (
    <RTLContext.Provider
      value={{
        direction,
        isRTL,
        toggleDirection,
        setDirection,
      }}
    >
      {children}
    </RTLContext.Provider>
  )
}

// Main Layout Container
interface RTLLayoutProps {
  children: ReactNode
  className?: string
  fullHeight?: boolean
  padding?: boolean
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
}

export function RTLLayout({
  children,
  className,
  fullHeight = false,
  padding = true,
  maxWidth = '2xl',
}: RTLLayoutProps) {
  const { isRTL } = useRTL()

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    full: 'max-w-none',
  }

  return (
    <div
      className={cn(
        // Base layout styles
        'w-full mx-auto',
        maxWidthClasses[maxWidth],

        // Full height option
        fullHeight && 'min-h-screen',

        // Padding with RTL-aware logical properties
        padding && 'px-4 py-2 sm:px-6 lg:px-8',

        // RTL-specific adjustments
        isRTL && 'hebrew-text',

        className
      )}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {children}
    </div>
  )
}

// Navigation Layout (for headers, navbars)
interface RTLNavigationProps {
  children: ReactNode
  className?: string
  position?: 'fixed' | 'sticky' | 'relative'
  background?: boolean
}

export function RTLNavigation({
  children,
  className,
  position = 'sticky',
  background = true,
}: RTLNavigationProps) {
  const { isRTL } = useRTL()

  return (
    <nav
      className={cn(
        // Base navigation styles
        'w-full z-50 top-0',

        // Position
        position === 'fixed' && 'fixed',
        position === 'sticky' && 'sticky',
        position === 'relative' && 'relative',

        // Background
        background && 'bg-white border-b border-gray-200 shadow-sm',

        // RTL-aware padding
        'px-4 py-3 sm:px-6 lg:px-8',

        className
      )}
      role="navigation"
      aria-label={isRTL ? 'ניווט ראשי' : 'Main navigation'}
    >
      <div className="max-w-2xl mx-auto">
        {children}
      </div>
    </nav>
  )
}

// Flex Layout with RTL support
interface RTLFlexProps {
  children: ReactNode
  direction?: 'row' | 'col'
  align?: 'start' | 'center' | 'end' | 'stretch'
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
  wrap?: boolean
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export function RTLFlex({
  children,
  direction = 'row',
  align = 'center',
  justify = 'start',
  wrap = false,
  gap = 'md',
  className,
}: RTLFlexProps) {
  const { isRTL } = useRTL()

  const gapClasses = {
    none: 'gap-0',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
    xl: 'gap-8',
  }

  const alignClasses = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    stretch: 'items-stretch',
  }

  const justifyClasses = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
    evenly: 'justify-evenly',
  }

  return (
    <div
      className={cn(
        'flex',
        direction === 'row' ? 'flex-row' : 'flex-col',

        // RTL-aware direction reversal for row layout
        direction === 'row' && isRTL && 'flex-row-reverse',

        alignClasses[align],
        justifyClasses[justify],
        wrap && 'flex-wrap',
        gapClasses[gap],
        className
      )}
    >
      {children}
    </div>
  )
}

// Grid Layout with RTL support
interface RTLGridProps {
  children: ReactNode
  cols?: 1 | 2 | 3 | 4 | 6 | 12
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export function RTLGrid({
  children,
  cols = 1,
  gap = 'md',
  className,
}: RTLGridProps) {
  const gapClasses = {
    none: 'gap-0',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
    xl: 'gap-8',
  }

  const colsClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4',
    6: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6',
    12: 'grid-cols-12',
  }

  return (
    <div
      className={cn(
        'grid',
        colsClasses[cols],
        gapClasses[gap],
        className
      )}
    >
      {children}
    </div>
  )
}

// Text Container with RTL optimization
interface RTLTextProps {
  children: ReactNode
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl'
  weight?: 'light' | 'normal' | 'medium' | 'semibold' | 'bold'
  align?: 'start' | 'center' | 'end' | 'justify'
  color?: 'default' | 'muted' | 'accent' | 'success' | 'warning' | 'error'
  className?: string
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
}

export function RTLText({
  children,
  size = 'base',
  weight = 'normal',
  align = 'start',
  color = 'default',
  className,
  as: Component = 'p',
}: RTLTextProps) {
  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
  }

  const weightClasses = {
    light: 'font-light',
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
  }

  const alignClasses = {
    start: 'text-start',
    center: 'text-center',
    end: 'text-end',
    justify: 'text-justify',
  }

  const colorClasses = {
    default: 'text-gray-900',
    muted: 'text-gray-600',
    accent: 'text-accessible-600',
    success: 'text-verified-500',
    warning: 'text-partial-600',
    error: 'text-not-accessible-600',
  }

  return (
    <Component
      className={cn(
        'hebrew-text',
        sizeClasses[size],
        weightClasses[weight],
        alignClasses[align],
        colorClasses[color],
        className
      )}
    >
      {children}
    </Component>
  )
}

// Card Layout with RTL support
interface RTLCardProps {
  children: ReactNode
  padding?: 'none' | 'sm' | 'md' | 'lg'
  shadow?: 'none' | 'sm' | 'md' | 'lg'
  border?: boolean
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export function RTLCard({
  children,
  padding = 'md',
  shadow = 'sm',
  border = true,
  rounded = 'lg',
  className,
}: RTLCardProps) {
  const paddingClasses = {
    none: 'p-0',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  }

  const shadowClasses = {
    none: 'shadow-none',
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
  }

  const roundedClasses = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
  }

  return (
    <div
      className={cn(
        'bg-white',
        paddingClasses[padding],
        shadowClasses[shadow],
        border && 'border border-gray-200',
        roundedClasses[rounded],
        className
      )}
    >
      {children}
    </div>
  )
}

// Stack Layout (vertical spacing)
interface RTLStackProps {
  children: ReactNode
  spacing?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export function RTLStack({
  children,
  spacing = 'md',
  className,
}: RTLStackProps) {
  const spacingClasses = {
    none: 'space-y-0',
    xs: 'space-y-1',
    sm: 'space-y-2',
    md: 'space-y-4',
    lg: 'space-y-6',
    xl: 'space-y-8',
  }

  return (
    <div className={cn(spacingClasses[spacing], className)}>
      {children}
    </div>
  )
}

// Responsive Show/Hide components
interface RTLResponsiveProps {
  children: ReactNode
  show?: 'mobile' | 'tablet' | 'desktop'
  hide?: 'mobile' | 'tablet' | 'desktop'
}

export function RTLResponsive({ children, show, hide }: RTLResponsiveProps) {
  let classes = ''

  if (show === 'mobile') classes = 'block sm:hidden'
  if (show === 'tablet') classes = 'hidden sm:block lg:hidden'
  if (show === 'desktop') classes = 'hidden lg:block'

  if (hide === 'mobile') classes = 'hidden sm:block'
  if (hide === 'tablet') classes = 'block sm:hidden lg:block'
  if (hide === 'desktop') classes = 'block lg:hidden'

  return <div className={classes}>{children}</div>
}

// Direction Toggle Button (for testing/debugging)
export function DirectionToggle() {
  const { direction, toggleDirection, isRTL } = useRTL()

  return (
    <button
      onClick={toggleDirection}
      className="fixed bottom-4 end-4 z-50 touch-target bg-accessible-500 text-white rounded-full shadow-lg focus-visible"
      aria-label={isRTL ? 'החלף לאנגלית' : 'Switch to Hebrew'}
      title={isRTL ? 'החלף לאנגלית' : 'Switch to Hebrew'}
    >
      <span className="text-sm font-medium">
        {direction === 'rtl' ? 'EN' : 'עב'}
      </span>
    </button>
  )
}

// All components are exported above with their definitions