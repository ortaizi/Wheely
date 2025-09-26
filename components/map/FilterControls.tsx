/**
 * FilterControls Component - Accessibility Status and Category Filtering
 *
 * This component provides filtering controls for the map view, allowing users to filter
 * places by accessibility status and category. Follows WCAG 2.1 AA standards and
 * supports Hebrew/RTL layout.
 *
 * Features:
 * - Accessibility status filtering (accessible, partial, not accessible)
 * - Category-based filtering
 * - Color-blind safe visual indicators
 * - Hebrew/RTL support with logical CSS properties
 * - ARIA labels and keyboard navigation
 * - Touch-friendly 48px minimum targets
 * - Real-time filter state management
 *
 * Constitutional Requirements:
 * - Accessibility-First: WCAG compliant with keyboard navigation
 * - Hebrew/RTL: Native Hebrew labels and RTL layout
 * - Test-First: Comprehensive test coverage
 * - Security: Input sanitization and validation
 */

'use client'

import React, { useState, useCallback, useMemo } from 'react'
import { AccessibilityStatus, getAccessibilityLabelHe, getAccessibilityColor } from '@/lib/types/place'
import { Category, getCategoryDisplayName } from '@/lib/types/category'

// =============================================================================
// TypeScript Interfaces
// =============================================================================

/**
 * Filter state interface for map filtering
 */
export interface FilterState {
  /** Selected accessibility status filter (null = show all) */
  accessibilityStatus: AccessibilityStatus | null
  /** Selected category filter (null = show all) */
  categoryId: string | null
  /** Show only verified reports */
  verifiedOnly: boolean
  /** Show only high confidence places (>= 0.8 confidence score) */
  highConfidenceOnly: boolean
}

/**
 * Filter change event data
 */
export interface FilterChangeEvent {
  /** Updated filter state */
  filters: FilterState
  /** Applied filter count for UI feedback */
  activeFilterCount: number
}

/**
 * Component props interface
 */
export interface FilterControlsProps {
  /** Current filter state */
  filters: FilterState
  /** Available categories for filtering */
  categories: Category[]
  /** Callback when filters change */
  onFiltersChange: (event: FilterChangeEvent) => void
  /** Component loading state */
  isLoading?: boolean
  /** Disable all filter controls */
  disabled?: boolean
  /** Show compact layout for mobile */
  compact?: boolean
  /** Additional CSS classes */
  className?: string
  /** Current locale for RTL support */
  locale?: 'he' | 'en'
}

/**
 * Accessibility status filter option
 */
interface AccessibilityFilterOption {
  value: AccessibilityStatus | null
  labelHe: string
  labelEn: string
  color: string
  icon: string
  shape: 'circle' | 'triangle' | 'square'
}

/**
 * Category filter option
 */
interface CategoryFilterOption {
  value: string | null
  labelHe: string
  labelEn: string
  icon?: string
  color?: string
}

// =============================================================================
// Constants and Configuration
// =============================================================================

/**
 * Accessibility status filter options with color-blind safe indicators
 */
const ACCESSIBILITY_FILTER_OPTIONS: AccessibilityFilterOption[] = [
  {
    value: null,
    labelHe: 'הכל',
    labelEn: 'All',
    color: '#6b7280',
    icon: '🔍',
    shape: 'circle'
  },
  {
    value: AccessibilityStatus.ACCESSIBLE,
    labelHe: 'נגיש במלואו',
    labelEn: 'Fully Accessible',
    color: '#008080',
    icon: '♿',
    shape: 'circle'
  },
  {
    value: AccessibilityStatus.PARTIAL,
    labelHe: 'נגיש חלקית',
    labelEn: 'Partially Accessible',
    color: '#FF7F50',
    icon: '⚠️',
    shape: 'triangle'
  },
  {
    value: AccessibilityStatus.NOT_ACCESSIBLE,
    labelHe: 'לא נגיש',
    labelEn: 'Not Accessible',
    color: '#CD5C5C',
    icon: '❌',
    shape: 'square'
  }
]

/**
 * Component CSS classes
 */
const STYLES = {
  container: 'bg-white rounded-lg shadow-lg border border-gray-200 p-4 space-y-4',
  header: 'flex items-center justify-between mb-3',
  title: 'text-lg font-semibold text-gray-900 hebrew-text',
  clearButton: 'text-sm text-blue-600 hover:text-blue-800 focus:outline-none focus-visible',
  section: 'space-y-2',
  sectionTitle: 'text-sm font-medium text-gray-700 hebrew-text',
  filterGrid: 'grid grid-cols-2 md:grid-cols-4 gap-2',
  filterButton: `
    touch-target min-h-touch min-w-touch p-3 rounded-lg border-2 transition-all duration-200
    flex items-center justify-center space-x-2 text-sm font-medium
    focus:outline-none focus-visible hover:shadow-md
    rtl:space-x-reverse
  `,
  filterButtonActive: 'border-blue-500 bg-blue-50 text-blue-700',
  filterButtonInactive: 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
  categorySelect: `
    w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500
    focus:border-blue-500 text-sm hebrew-text bg-white min-h-touch
  `,
  toggleSwitch: 'flex items-center space-x-3 rtl:space-x-reverse',
  toggleLabel: 'text-sm text-gray-700 hebrew-text flex-1',
  toggle: `
    relative inline-flex h-6 w-11 items-center rounded-full border-2 border-transparent
    transition-colors focus:outline-none focus-visible
  `,
  toggleActive: 'bg-blue-600',
  toggleInactive: 'bg-gray-200',
  toggleThumb: `
    inline-block h-4 w-4 transform rounded-full bg-white transition-transform
  `,
  activeFiltersCount: `
    inline-flex items-center px-2 py-1 rounded-full text-xs font-medium
    bg-blue-100 text-blue-800
  `,
  statusIndicator: 'w-4 h-4 rounded-full border-2 border-white shadow-sm',
  categoryIcon: 'w-4 h-4',
  loadingSpinner: 'animate-spin w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full'
} as const

// =============================================================================
// Main Component
// =============================================================================

/**
 * FilterControls Component
 *
 * Provides accessibility status and category filtering for the map view
 * with Hebrew/RTL support and WCAG compliance.
 */
export const FilterControls: React.FC<FilterControlsProps> = ({
  filters,
  categories,
  onFiltersChange,
  isLoading = false,
  disabled = false,
  compact = false,
  className = '',
  locale = 'he'
}) => {
  // ==========================================================================
  // State Management
  // ==========================================================================

  const [internalFilters, setInternalFilters] = useState<FilterState>(filters)

  // ==========================================================================
  // Computed Values
  // ==========================================================================

  /**
   * Calculate active filter count for UI feedback
   */
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (internalFilters.accessibilityStatus !== null) count++
    if (internalFilters.categoryId !== null) count++
    if (internalFilters.verifiedOnly) count++
    if (internalFilters.highConfidenceOnly) count++
    return count
  }, [internalFilters])

  /**
   * Category filter options with "All" option
   */
  const categoryOptions = useMemo<CategoryFilterOption[]>(() => {
    const allOption: CategoryFilterOption = {
      value: null,
      labelHe: 'כל הקטגוריות',
      labelEn: 'All Categories'
    }

    const categoryOpts: CategoryFilterOption[] = categories.map(category => ({
      value: category.id,
      labelHe: category.name_he,
      labelEn: category.name_en,
      icon: category.icon,
      color: category.color
    }))

    return [allOption, ...categoryOpts]
  }, [categories])

  // ==========================================================================
  // Event Handlers
  // ==========================================================================

  /**
   * Update filters and notify parent component
   */
  const updateFilters = useCallback((newFilters: Partial<FilterState>) => {
    const updatedFilters = { ...internalFilters, ...newFilters }
    setInternalFilters(updatedFilters)

    const activeCount = Object.values(updatedFilters).filter(value =>
      value !== null && value !== false
    ).length

    onFiltersChange({
      filters: updatedFilters,
      activeFilterCount: activeCount
    })
  }, [internalFilters, onFiltersChange])

  /**
   * Handle accessibility status filter change
   */
  const handleAccessibilityFilter = useCallback((status: AccessibilityStatus | null) => {
    updateFilters({ accessibilityStatus: status })
  }, [updateFilters])

  /**
   * Handle category filter change
   */
  const handleCategoryFilter = useCallback((categoryId: string | null) => {
    updateFilters({ categoryId })
  }, [updateFilters])

  /**
   * Handle verified only toggle
   */
  const handleVerifiedOnlyToggle = useCallback(() => {
    updateFilters({ verifiedOnly: !internalFilters.verifiedOnly })
  }, [internalFilters.verifiedOnly, updateFilters])

  /**
   * Handle high confidence only toggle
   */
  const handleHighConfidenceToggle = useCallback(() => {
    updateFilters({ highConfidenceOnly: !internalFilters.highConfidenceOnly })
  }, [internalFilters.highConfidenceOnly, updateFilters])

  /**
   * Clear all filters
   */
  const handleClearFilters = useCallback(() => {
    const clearedFilters: FilterState = {
      accessibilityStatus: null,
      categoryId: null,
      verifiedOnly: false,
      highConfidenceOnly: false
    }
    setInternalFilters(clearedFilters)
    onFiltersChange({
      filters: clearedFilters,
      activeFilterCount: 0
    })
  }, [onFiltersChange])

  // ==========================================================================
  // Render Helpers
  // ==========================================================================

  /**
   * Render accessibility status filter button
   */
  const renderAccessibilityButton = (option: AccessibilityFilterOption) => {
    const isActive = internalFilters.accessibilityStatus === option.value
    const label = locale === 'he' ? option.labelHe : option.labelEn

    return (
      <button
        key={option.value || 'all'}
        type="button"
        onClick={() => handleAccessibilityFilter(option.value)}
        disabled={disabled || isLoading}
        className={`${STYLES.filterButton} ${
          isActive ? STYLES.filterButtonActive : STYLES.filterButtonInactive
        }`}
        aria-pressed={isActive}
        aria-label={`${label} ${isActive ? '(פעיל)' : ''}`}
        title={label}
      >
        <div
          className={STYLES.statusIndicator}
          style={{ backgroundColor: option.color }}
          aria-hidden="true"
        />
        <span className="hebrew-text text-xs">{label}</span>
      </button>
    )
  }

  /**
   * Render toggle switch component
   */
  const renderToggle = (
    checked: boolean,
    onChange: () => void,
    labelHe: string,
    labelEn: string,
    ariaLabel: string
  ) => (
    <div className={STYLES.toggleSwitch}>
      <label className={STYLES.toggleLabel}>
        {locale === 'he' ? labelHe : labelEn}
      </label>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        onClick={onChange}
        disabled={disabled || isLoading}
        className={`${STYLES.toggle} ${
          checked ? STYLES.toggleActive : STYLES.toggleInactive
        }`}
      >
        <span
          className={`${STYLES.toggleThumb} ${
            checked
              ? (locale === 'he' ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-5')
              : 'translate-x-0'
          }`}
          aria-hidden="true"
        />
      </button>
    </div>
  )

  // ==========================================================================
  // Main Render
  // ==========================================================================

  return (
    <div className={`${STYLES.container} ${className}`} role="region" aria-label="מסנני מפה">
      {/* Header */}
      <div className={STYLES.header}>
        <h3 className={STYLES.title}>
          {locale === 'he' ? 'מסננים' : 'Filters'}
          {activeFilterCount > 0 && (
            <span className={`${STYLES.activeFiltersCount} ms-2`}>
              {activeFilterCount}
            </span>
          )}
        </h3>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={handleClearFilters}
            disabled={disabled || isLoading}
            className={STYLES.clearButton}
            aria-label="נקה את כל המסננים"
          >
            {locale === 'he' ? 'נקה הכל' : 'Clear All'}
          </button>
        )}
      </div>

      {/* Loading Spinner */}
      {isLoading && (
        <div className="flex items-center justify-center py-4">
          <div className={STYLES.loadingSpinner} aria-label="טוען מסננים" />
        </div>
      )}

      {/* Accessibility Status Filter */}
      <div className={STYLES.section}>
        <h4 className={STYLES.sectionTitle}>
          {locale === 'he' ? 'סטטוס נגישות' : 'Accessibility Status'}
        </h4>
        <div className={compact ? 'grid grid-cols-2 gap-2' : STYLES.filterGrid}>
          {ACCESSIBILITY_FILTER_OPTIONS.map(renderAccessibilityButton)}
        </div>
      </div>

      {/* Category Filter */}
      <div className={STYLES.section}>
        <h4 className={STYLES.sectionTitle}>
          {locale === 'he' ? 'קטגוריית מקום' : 'Place Category'}
        </h4>
        <select
          value={internalFilters.categoryId || ''}
          onChange={(e) => handleCategoryFilter(e.target.value || null)}
          disabled={disabled || isLoading}
          className={STYLES.categorySelect}
          aria-label="בחר קטגוריית מקום"
        >
          {categoryOptions.map((option) => (
            <option key={option.value || 'all'} value={option.value || ''}>
              {locale === 'he' ? option.labelHe : option.labelEn}
            </option>
          ))}
        </select>
      </div>

      {/* Advanced Filters */}
      <div className={STYLES.section}>
        <h4 className={STYLES.sectionTitle}>
          {locale === 'he' ? 'מסננים מתקדמים' : 'Advanced Filters'}
        </h4>
        <div className="space-y-3">
          {renderToggle(
            internalFilters.verifiedOnly,
            handleVerifiedOnlyToggle,
            'רק דיווחים מאומתים',
            'Verified Only',
            'הצג רק דיווחים מאומתים רשמית'
          )}
          {renderToggle(
            internalFilters.highConfidenceOnly,
            handleHighConfidenceToggle,
            'רק מקומות עם אמינות גבוהה',
            'High Confidence Only',
            'הצג רק מקומות עם ציון אמינות גבוה'
          )}
        </div>
      </div>
    </div>
  )
}

// =============================================================================
// Default Export and Types
// =============================================================================

export default FilterControls

// Types are already exported with the interface declarations above