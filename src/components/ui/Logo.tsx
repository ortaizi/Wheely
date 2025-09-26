'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { clsx } from 'clsx'

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  href?: string
  className?: string
  priority?: boolean
  onClick?: () => void
}

const sizeConfig = {
  sm: {
    width: 80,
    height: 80,
    className: 'w-20 h-20'
  },
  md: {
    width: 120,
    height: 120,
    className: ''
  },
  lg: {
    width: 160,
    height: 160,
    className: 'w-40 h-40'
  },
  xl: {
    width: 200,
    height: 200,
    className: 'w-48 h-48'
  }
} as const

export function Logo({
  size = 'md',
  href = '/',
  className,
  priority = false,
  onClick
}: LogoProps) {
  const config = sizeConfig[size]

  const logoImage = (
    <Image
      src="/rolly-logo.png?v=2"
      alt="Rolly - רולי"
      width={config.width}
      height={config.height}
      className={clsx(
        config.className,
        'object-contain',
        'transition-transform duration-200',
        'hover:scale-105',
        className
      )}
      style={config.className === '' ? { width: config.width, height: config.height } : {}}
      priority={priority}
      sizes={`${config.width}px`}
    />
  )

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className={clsx(
          'flex items-center justify-center',
          'focus-ring rounded-lg',
          'transition-all duration-200',
          'hover:bg-gray-50',
          'p-1'
        )}
        aria-label="לוגו רולי"
      >
        {logoImage}
      </button>
    )
  }

  return (
    <Link
      href={href}
      className={clsx(
        'flex items-center justify-center',
        'focus-ring rounded-lg',
        'transition-all duration-200',
        'hover:bg-gray-50',
        'p-1'
      )}
      aria-label="חזור לעמוד הבית - רולי"
    >
      {logoImage}
    </Link>
  )
}

export function LogoWithText({
  size = 'md',
  href = '/',
  className,
  showText = true,
  priority = false,
  onClick
}: LogoProps & { showText?: boolean }) {
  const config = sizeConfig[size]

  const content = (
    <div className="flex items-center gap-3">
      <Image
        src="/rolly-logo.png?v=2"
        alt=""
        width={config.width}
        height={config.height}
        className={clsx(
          config.className,
          'object-contain',
          'transition-transform duration-200',
          'hover:scale-105'
        )}
        style={config.className === '' ? { width: config.width, height: config.height } : {}}
        priority={priority}
        sizes={`${config.width}px`}
      />
      {showText && (
        <span
          className={clsx(
            'font-bold hebrew-text',
            size === 'sm' && 'text-sm',
            size === 'md' && 'text-base',
            size === 'lg' && 'text-lg',
            size === 'xl' && 'text-xl'
          )}
          style={{color: 'var(--text-primary)'}}
        >
          רולי
        </span>
      )}
    </div>
  )

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className={clsx(
          'flex items-center',
          'focus-ring rounded-lg',
          'transition-all duration-200',
          'hover:bg-gray-50',
          'p-2',
          className
        )}
        aria-label="לוגו רולי"
      >
        {content}
      </button>
    )
  }

  return (
    <Link
      href={href}
      className={clsx(
        'flex items-center',
        'focus-ring rounded-lg',
        'transition-all duration-200',
        'hover:bg-gray-50',
        'p-2',
        className
      )}
      aria-label="חזור לעמוד הבית - רולי"
    >
      {content}
    </Link>
  )
}