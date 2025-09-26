'use client'

import React from 'react'
import { TabPanelProps } from '@/src/types/tabs'

/**
 * TabPanel - Individual tab panel component
 *
 * Provides individual tab panel with proper visibility control
 * and accessibility features. Only renders content when active.
 */
export const TabPanel: React.FC<TabPanelProps> = ({
  tabId,
  isActive,
  children,
  className = ''
}) => {
  if (!isActive) {
    return null
  }

  return (
    <div
      className={`tab-panel w-full h-full ${className}`}
      role="tabpanel"
      aria-labelledby={`tab-${tabId}`}
      id={`tabpanel-${tabId}`}
      tabIndex={0}
    >
      {children}
    </div>
  )
}

export default TabPanel