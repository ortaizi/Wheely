'use client'

import React, { useState } from 'react'
import { TabHeaderProps } from '@/src/types/tabs'

/**
 * TabHeader - Tab navigation and selector component
 *
 * Provides the tab navigation bar with category icons/names,
 * close buttons, and overflow handling for multiple tabs.
 */
export const TabHeader: React.FC<TabHeaderProps> = ({
  tabs,
  activeTabId,
  onTabSelect,
  onTabClose,
  maxVisibleTabs = 6
}) => {
  const [scrollPosition, setScrollPosition] = useState(0)
  const hasOverflow = tabs.length > maxVisibleTabs

  const handleTabClick = (tabId: string) => {
    onTabSelect(tabId)
  }

  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation()
    onTabClose(tabId)
  }

  const renderTab = (tab: any, index: number) => {
    const isActive = tab.id === activeTabId
    const category = tab.category

    return (
      <button
        key={tab.id}
        onClick={() => handleTabClick(tab.id)}
        className={`
          relative flex items-center gap-2 px-4 py-3 min-w-0 max-w-48
          transition-all duration-200 border-b-2 focus-ring
          ${isActive
            ? 'bg-blue-50 border-blue-500 text-blue-700'
            : 'bg-white border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }
        `}
        role="tab"
        aria-selected={isActive}
        aria-controls={`tabpanel-${tab.id}`}
        id={`tab-${tab.id}`}
        tabIndex={isActive ? 0 : -1}
      >
        {/* Category Icon */}
        <span
          className="text-lg flex-shrink-0"
          style={{ color: category.color }}
        >
          {category.icon}
        </span>

        {/* Category Name */}
        <span className="hebrew-text text-sm font-medium truncate">
          {category.nameHebrew}
        </span>

        {/* Loading indicator */}
        {tab.isLoading && (
          <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin flex-shrink-0" />
        )}

        {/* Close button */}
        <button
          onClick={(e) => handleCloseTab(e, tab.id)}
          className={`
            w-5 h-5 rounded-full flex items-center justify-center
            transition-colors duration-200 flex-shrink-0
            ${isActive
              ? 'hover:bg-blue-200 text-blue-600'
              : 'hover:bg-gray-200 text-gray-400 hover:text-gray-600'
            }
          `}
          aria-label={`סגור טאב ${category.nameHebrew}`}
        >
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </button>
    )
  }

  const renderScrollButtons = () => {
    if (!hasOverflow) return null

    const canScrollRight = scrollPosition > 0
    const canScrollLeft = scrollPosition < tabs.length - maxVisibleTabs

    return (
      <>
        {/* Scroll Right Button */}
        <button
          onClick={() => setScrollPosition(Math.max(0, scrollPosition - 1))}
          disabled={!canScrollRight}
          className={`
            absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent
            flex items-center justify-center z-10
            ${canScrollRight ? 'text-gray-600 hover:text-gray-900' : 'text-gray-300 cursor-not-allowed'}
          `}
          aria-label="גלול ימינה"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </button>

        {/* Scroll Left Button */}
        <button
          onClick={() => setScrollPosition(Math.min(tabs.length - maxVisibleTabs, scrollPosition + 1))}
          disabled={!canScrollLeft}
          className={`
            absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent
            flex items-center justify-center z-10
            ${canScrollLeft ? 'text-gray-600 hover:text-gray-900' : 'text-gray-300 cursor-not-allowed'}
          `}
          aria-label="גלול שמאלה"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
          </svg>
        </button>
      </>
    )
  }

  if (tabs.length === 0) {
    return null
  }

  const visibleTabs = hasOverflow
    ? tabs.slice(scrollPosition, scrollPosition + maxVisibleTabs)
    : tabs

  return (
    <div className="relative border-b border-gray-200 bg-white">
      {/* Mobile Tab Navigation */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between p-3 border-b border-gray-100">
          <h3 className="text-sm font-medium text-gray-700 hebrew-text">
            טאבים פתוחים ({tabs.length})
          </h3>
          {tabs.length > 0 && (
            <button
              onClick={() => handleTabClick(tabs[0].id)}
              className="text-xs text-blue-600 hebrew-text"
            >
              עבור לטאב הראשון
            </button>
          )}
        </div>
        <div className="flex overflow-x-auto pb-3 pt-2 px-3 space-x-2 space-x-reverse">
          {tabs.map((tab, index) => {
            const isActive = tab.id === activeTabId
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={`
                  flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg text-sm
                  transition-all duration-200 min-w-0
                  ${isActive
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }
                `}
              >
                <span className="text-base" style={{ color: tab.category.color }}>
                  {tab.category.icon}
                </span>
                <span className="hebrew-text font-medium truncate max-w-20">
                  {tab.category.nameHebrew}
                </span>
                <button
                  onClick={(e) => handleCloseTab(e, tab.id)}
                  className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-white/50"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </button>
            )
          })}
        </div>
      </div>

      {/* Desktop Tab Navigation */}
      <div className="hidden sm:block">
        <div className="relative flex overflow-hidden">
          {renderScrollButtons()}

          <div className="flex min-w-0 flex-1">
            {visibleTabs.map((tab, index) => renderTab(tab, index))}
          </div>

          {/* Add new tab indicator */}
          {tabs.length > 0 && (
            <div className="flex items-center px-2 text-gray-400">
              <div className="w-px h-6 bg-gray-200" />
            </div>
          )}
        </div>

        {/* Tab count indicator for overflow */}
        {hasOverflow && (
          <div className="absolute top-1 left-1 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
            {scrollPosition + 1}-{Math.min(scrollPosition + maxVisibleTabs, tabs.length)} מתוך {tabs.length}
          </div>
        )}
      </div>
    </div>
  )
}

export default TabHeader