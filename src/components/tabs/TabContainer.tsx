'use client'

import React from 'react'
import { TabContainerProps } from '@/src/types/tabs'

/**
 * TabContainer - Main container for the tab system
 *
 * Provides the outer structure for tab navigation with proper
 * Hebrew/RTL support and accessibility features.
 */
export const TabContainer: React.FC<TabContainerProps> = ({
  children,
  className = ''
}) => {
  return (
    <div
      className={`tab-container w-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${className}`}
      dir="rtl"
      role="tablist"
      aria-label="ניווט קטגוריות"
    >
      {children}
    </div>
  )
}

export default TabContainer