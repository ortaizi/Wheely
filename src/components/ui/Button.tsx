'use client'

import { ReactNode, ButtonHTMLAttributes, forwardRef } from 'react'
import { clsx } from 'clsx'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'accessible' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  children: ReactNode
}

const variantConfig = {
  primary: {
    base: 'bg-modern-blue-500 text-white border-modern-blue-500 shadow-sm',
    hover: 'hover:bg-modern-blue-600 hover:border-modern-blue-600 hover:shadow-lg hover:scale-105 hover:-translate-y-0.5',
    active: 'active:bg-modern-blue-700 active:scale-95 active:translate-y-0',
    disabled: 'disabled:bg-modern-blue-300 disabled:border-modern-blue-300 disabled:shadow-none',
    focus: 'focus-visible:ring-modern-blue-500'
  },
  secondary: {
    base: 'bg-professional-teal-500 text-white border-professional-teal-500',
    hover: 'hover:bg-professional-teal-600 hover:border-professional-teal-600',
    active: 'active:bg-professional-teal-700',
    disabled: 'disabled:bg-professional-teal-300 disabled:border-professional-teal-300',
    focus: 'focus-visible:ring-professional-teal-500'
  },
  tertiary: {
    base: 'bg-transparent text-gray-700 border-transparent',
    hover: 'hover:bg-gray-100',
    active: 'active:bg-gray-200',
    disabled: 'disabled:text-gray-400',
    focus: 'focus-visible:ring-gray-500'
  },
  accessible: {
    base: 'bg-accessible-500 text-white border-accessible-500 shadow-sm',
    hover: 'hover:bg-accessible-600 hover:border-accessible-600 hover:shadow-lg hover:scale-105 hover:-translate-y-0.5',
    active: 'active:bg-accessible-700 active:scale-95 active:translate-y-0',
    disabled: 'disabled:bg-accessible-300 disabled:border-accessible-300 disabled:shadow-none',
    focus: 'focus-visible:ring-accessible-500'
  },
  danger: {
    base: 'bg-not-accessible-500 text-white border-not-accessible-500',
    hover: 'hover:bg-not-accessible-600 hover:border-not-accessible-600',
    active: 'active:bg-not-accessible-700',
    disabled: 'disabled:bg-not-accessible-300 disabled:border-not-accessible-300',
    focus: 'focus-visible:ring-not-accessible-500'
  }
}

const sizeConfig = {
  sm: {
    padding: 'px-3 py-2',
    text: 'text-sm', // 14px
    minSize: 'min-h-touch min-w-touch', // Still 48px minimum for accessibility
    iconSize: 'w-4 h-4'
  },
  md: {
    padding: 'px-4 py-3',
    text: 'text-body', // 16px as per style guide
    minSize: 'min-h-touch min-w-touch',
    iconSize: 'w-5 h-5'
  },
  lg: {
    padding: 'px-6 py-4',
    text: 'text-lg', // 18px
    minSize: 'min-h-[56px] min-w-[56px]',
    iconSize: 'w-6 h-6'
  },
  xl: {
    padding: 'px-8 py-5',
    text: 'text-h3', // 20px/Medium as per style guide
    minSize: 'min-h-[64px] min-w-[64px]',
    iconSize: 'w-7 h-7'
  }
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    disabled,
    children,
    ...props
  }, ref) => {
    const variantClasses = variantConfig[variant]
    const sizeClasses = sizeConfig[size]

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={clsx(
          // Base button styles
          'inline-flex items-center justify-center',
          'font-medium rounded-lg border',
          'transition-all duration-200 ease-in-out transform-gpu',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',

          // Size and spacing
          sizeClasses.padding,
          sizeClasses.text,
          sizeClasses.minSize,

          // Full width option
          fullWidth && 'w-full',

          // Variant styles
          variantClasses.base,
          variantClasses.hover,
          variantClasses.active,
          variantClasses.disabled,
          variantClasses.focus,

          // Loading state
          isLoading && 'cursor-not-allowed',

          // Hebrew text support
          'hebrew-text',

          className
        )}
        {...props}
      >
        {/* Left icon */}
        {leftIcon && !isLoading && (
          <span className={clsx('flex-shrink-0', sizeClasses.iconSize, children && 'me-2')}>
            {leftIcon}
          </span>
        )}

        {/* Loading spinner */}
        {isLoading && (
          <span className={clsx('flex-shrink-0 animate-spin', sizeClasses.iconSize, children && 'me-2')}>
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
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
          </span>
        )}

        {/* Button text */}
        {children && (
          <span className="truncate">
            {children}
          </span>
        )}

        {/* Right icon */}
        {rightIcon && !isLoading && (
          <span className={clsx('flex-shrink-0', sizeClasses.iconSize, children && 'ms-2')}>
            {rightIcon}
          </span>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

// Icon-only button component
interface IconButtonProps extends Omit<ButtonProps, 'leftIcon' | 'rightIcon' | 'children'> {
  icon: ReactNode
  'aria-label': string
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon, className, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        className={clsx('aspect-square p-0', className)}
        {...props}
      >
        {icon}
      </Button>
    )
  }
)

IconButton.displayName = 'IconButton'

// Pre-configured accessibility buttons
export function AccessibilityButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="accessible" />
}

export function PrimaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="primary" />
}

export function SecondaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="secondary" />
}

export function DangerButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="danger" />
}

// Floating Action Button (FAB) for primary actions
interface FABProps extends Omit<ButtonProps, 'size' | 'variant'> {
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center'
}

export function FloatingActionButton({
  position = 'bottom-right',
  className,
  ...props
}: FABProps) {
  const positionClasses = {
    'bottom-right': 'fixed bottom-6 right-6',
    'bottom-left': 'fixed bottom-6 left-6',
    'bottom-center': 'fixed bottom-6 left-1/2 transform -translate-x-1/2'
  }

  return (
    <Button
      variant="accessible"
      size="lg"
      className={clsx(
        'rounded-full shadow-lg hover:shadow-xl z-50',
        'aspect-square p-0',
        positionClasses[position],
        className
      )}
      {...props}
    />
  )
}