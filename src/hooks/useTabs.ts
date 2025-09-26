'use client'

import { useState, useCallback, useReducer } from 'react'
import { TabState, TabData, TabAction, FilterState, MapState } from '@/src/types/tabs'
import { Category } from '@/src/lib/categories'

const DEFAULT_CENTER = {
  lat: 32.0853, // Tel Aviv center
  lng: 34.7818
}

// Tab reducer for state management
function tabReducer(state: TabState, action: TabAction): TabState {
  switch (action.type) {
    case 'OPEN_TAB': {
      const { category } = action.payload
      const existingTab = state.openTabs.find(tab => tab.categoryId === category.id)

      if (existingTab) {
        // Switch to existing tab
        return {
          ...state,
          activeTabId: existingTab.id,
          tabHistory: [existingTab.id, ...state.tabHistory.filter(id => id !== existingTab.id)]
        }
      }

      // Create new tab
      const newTab: TabData = {
        id: `tab-${category.id}-${Date.now()}`,
        categoryId: category.id,
        category,
        filters: {
          selectedSubcategory: null,
          accessibilityFilter: null,
          searchQuery: ''
        },
        mapState: {
          center: DEFAULT_CENTER,
          zoom: 14,
          selectedPlaceId: null
        },
        lastUpdated: new Date(),
        isLoading: false
      }

      return {
        ...state,
        openTabs: [...state.openTabs, newTab],
        activeTabId: newTab.id,
        tabHistory: [newTab.id, ...state.tabHistory]
      }
    }

    case 'CLOSE_TAB': {
      const { tabId } = action.payload
      const filteredTabs = state.openTabs.filter(tab => tab.id !== tabId)
      const filteredHistory = state.tabHistory.filter(id => id !== tabId)

      let newActiveTabId = state.activeTabId
      if (state.activeTabId === tabId) {
        // Find the next tab to activate
        newActiveTabId = filteredHistory[0] || (filteredTabs.length > 0 ? filteredTabs[0].id : null)
      }

      return {
        ...state,
        openTabs: filteredTabs,
        activeTabId: newActiveTabId,
        tabHistory: filteredHistory
      }
    }

    case 'SWITCH_TAB': {
      const { tabId } = action.payload
      return {
        ...state,
        activeTabId: tabId,
        tabHistory: [tabId, ...state.tabHistory.filter(id => id !== tabId)]
      }
    }

    case 'UPDATE_FILTERS': {
      const { tabId, filters } = action.payload
      return {
        ...state,
        openTabs: state.openTabs.map(tab =>
          tab.id === tabId
            ? { ...tab, filters: { ...tab.filters, ...filters }, lastUpdated: new Date() }
            : tab
        )
      }
    }

    case 'UPDATE_MAP': {
      const { tabId, mapState } = action.payload
      return {
        ...state,
        openTabs: state.openTabs.map(tab =>
          tab.id === tabId
            ? { ...tab, mapState: { ...tab.mapState, ...mapState }, lastUpdated: new Date() }
            : tab
        )
      }
    }

    case 'SET_LOADING': {
      const { tabId, isLoading } = action.payload
      return {
        ...state,
        openTabs: state.openTabs.map(tab =>
          tab.id === tabId
            ? { ...tab, isLoading }
            : tab
        )
      }
    }

    default:
      return state
  }
}

/**
 * Custom hook for managing tab state
 *
 * Provides centralized state management for the tab system including
 * opening/closing tabs, switching between them, and updating filters.
 */
export function useTabs() {
  const [state, dispatch] = useReducer(tabReducer, {
    activeTabId: null,
    openTabs: [],
    tabHistory: []
  })

  // Tab management functions
  const openCategoryTab = useCallback((category: Category) => {
    dispatch({ type: 'OPEN_TAB', payload: { category } })
  }, [])

  const closeTab = useCallback((tabId: string) => {
    dispatch({ type: 'CLOSE_TAB', payload: { tabId } })
  }, [])

  const switchTab = useCallback((tabId: string) => {
    dispatch({ type: 'SWITCH_TAB', payload: { tabId } })
  }, [])

  const updateTabFilters = useCallback((tabId: string, filters: Partial<FilterState>) => {
    dispatch({ type: 'UPDATE_FILTERS', payload: { tabId, filters } })
  }, [])

  const updateTabMapState = useCallback((tabId: string, mapState: Partial<MapState>) => {
    dispatch({ type: 'UPDATE_MAP', payload: { tabId, mapState } })
  }, [])

  const setTabLoading = useCallback((tabId: string, isLoading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: { tabId, isLoading } })
  }, [])

  const refreshTabData = useCallback((tabId: string) => {
    setTabLoading(tabId, true)
    // Simulate data refresh
    setTimeout(() => {
      setTabLoading(tabId, false)
    }, 1000)
  }, [setTabLoading])

  // Keyboard navigation
  const handleKeyboardNavigation = useCallback((event: KeyboardEvent) => {
    if (state.openTabs.length === 0) return

    const activeIndex = state.openTabs.findIndex(tab => tab.id === state.activeTabId)

    switch (event.key) {
      case 'ArrowRight':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          const nextIndex = (activeIndex + 1) % state.openTabs.length
          switchTab(state.openTabs[nextIndex].id)
        }
        break
      case 'ArrowLeft':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          const prevIndex = activeIndex === 0 ? state.openTabs.length - 1 : activeIndex - 1
          switchTab(state.openTabs[prevIndex].id)
        }
        break
      case 'w':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          if (state.activeTabId) {
            closeTab(state.activeTabId)
          }
        }
        break
      default:
        // Handle number keys (1-9) for direct tab access
        if (event.key >= '1' && event.key <= '9' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault()
          const tabIndex = parseInt(event.key) - 1
          if (state.openTabs[tabIndex]) {
            switchTab(state.openTabs[tabIndex].id)
          }
        }
    }
  }, [state.openTabs, state.activeTabId, switchTab, closeTab])

  // Navigation helpers
  const navigateToNextTab = useCallback(() => {
    if (state.openTabs.length === 0) return
    const activeIndex = state.openTabs.findIndex(tab => tab.id === state.activeTabId)
    const nextIndex = (activeIndex + 1) % state.openTabs.length
    switchTab(state.openTabs[nextIndex].id)
  }, [state.openTabs, state.activeTabId, switchTab])

  const navigateToPrevTab = useCallback(() => {
    if (state.openTabs.length === 0) return
    const activeIndex = state.openTabs.findIndex(tab => tab.id === state.activeTabId)
    const prevIndex = activeIndex === 0 ? state.openTabs.length - 1 : activeIndex - 1
    switchTab(state.openTabs[prevIndex].id)
  }, [state.openTabs, state.activeTabId, switchTab])

  const closeActiveTab = useCallback(() => {
    if (state.activeTabId) {
      closeTab(state.activeTabId)
    }
  }, [state.activeTabId, closeTab])

  // Get active tab
  const activeTab = state.openTabs.find(tab => tab.id === state.activeTabId) || null

  // Get tab by ID
  const getTab = useCallback((tabId: string) => {
    return state.openTabs.find(tab => tab.id === tabId) || null
  }, [state.openTabs])

  return {
    // State
    tabs: state.openTabs,
    activeTabId: state.activeTabId,
    activeTab,
    tabHistory: state.tabHistory,

    // Actions
    openCategoryTab,
    closeTab,
    switchTab,
    updateTabFilters,
    updateTabMapState,
    setTabLoading,
    refreshTabData,
    getTab,

    // Navigation
    handleKeyboardNavigation,
    navigateToNextTab,
    navigateToPrevTab,
    closeActiveTab
  }
}