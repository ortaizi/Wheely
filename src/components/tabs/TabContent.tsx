'use client'

import React from 'react'
import { TabContentProps } from '@/src/types/tabs'

/**
 * TabContent - Content wrapper for each tab
 *
 * Provides the content area for tab panels with loading states
 * and proper accessibility features.
 */
export const TabContent: React.FC<TabContentProps> = ({
  activeTab,
  isLoading = false,
  children
}) => {
  const renderLoadingState = () => (
    <div className="flex items-center justify-center p-12">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
        <h3 className="text-lg font-medium text-gray-900 hebrew-text mb-2">
          טוען תוכן
        </h3>
        <p className="text-gray-600 hebrew-text">
          אנא המתן בזמן שאנחנו טוענים את המידע...
        </p>
      </div>
    </div>
  )

  const renderEmptyState = () => (
    <div className="flex items-center justify-center p-12">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 hebrew-text mb-2">
          בחר קטגוריה
        </h3>
        <p className="text-gray-600 hebrew-text">
          לחץ על קטגוריה למעלה כדי לראות מקומות נגישים מהסוג הזה
        </p>
      </div>
    </div>
  )

  return (
    <div
      className="tab-content min-h-96 bg-gray-50"
      role="tabpanel"
      aria-labelledby={activeTab ? `tab-${activeTab.id}` : undefined}
      id={activeTab ? `tabpanel-${activeTab.id}` : undefined}
    >
      {isLoading ? (
        renderLoadingState()
      ) : !activeTab ? (
        renderEmptyState()
      ) : (
        <div className="h-full">
          {children}
        </div>
      )}
    </div>
  )
}

export default TabContent