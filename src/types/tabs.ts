/**
 * Tab System Types
 *
 * TypeScript interfaces for the tab navigation system that allows
 * users to browse categories without page navigation.
 */

import { Category } from '@/src/lib/categories'

export interface TabState {
  activeTabId: string | null
  openTabs: TabData[]
  tabHistory: string[]
}

export interface TabData {
  id: string
  categoryId: string
  category: Category
  filters: FilterState
  mapState: MapState
  lastUpdated: Date
  isLoading?: boolean
}

export interface FilterState {
  selectedSubcategory: string | null
  accessibilityFilter: 'accessible' | 'partial' | 'not-accessible' | null
  searchQuery?: string
}

export interface MapState {
  center: { lat: number; lng: number }
  zoom: number
  selectedPlaceId?: string | null
}

export interface TabAction {
  type: 'OPEN_TAB' | 'CLOSE_TAB' | 'SWITCH_TAB' | 'UPDATE_FILTERS' | 'UPDATE_MAP' | 'SET_LOADING'
  payload: any
}

// Props interfaces for tab components
export interface TabContainerProps {
  children: React.ReactNode
  className?: string
}

export interface TabHeaderProps {
  tabs: TabData[]
  activeTabId: string | null
  onTabSelect: (tabId: string) => void
  onTabClose: (tabId: string) => void
  maxVisibleTabs?: number
}

export interface TabContentProps {
  activeTab: TabData | null
  isLoading?: boolean
  children: React.ReactNode
}

export interface TabPanelProps {
  tabId: string
  isActive: boolean
  children: React.ReactNode
  className?: string
}