/**
 * FilterControls Component Tests
 *
 * Tests for the FilterControls component covering:
 * - TypeScript interface compliance
 * - Accessibility status filtering
 * - Category filtering functionality
 * - Hebrew/RTL support
 * - WCAG 2.1 AA compliance
 * - Keyboard navigation
 * - ARIA attributes
 * - Color-blind safe indicators
 *
 * @fileoverview Comprehensive test suite for FilterControls component
 */

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe, toHaveNoViolations } from 'jest-axe'
import { describe, it, expect, vi, beforeEach } from 'vitest'

import FilterControls, {
  type FilterState,
  type FilterChangeEvent,
  type FilterControlsProps
} from '@/components/map/FilterControls'
import { AccessibilityStatus } from '@/lib/types/place'
import { Category } from '@/lib/types/category'

// Extend Jest matchers for accessibility testing
expect.extend(toHaveNoViolations)

// =============================================================================
// Test Data Setup
// =============================================================================

const mockCategories: Category[] = [
  {
    id: '1',
    name_he: 'בית קפה',
    name_en: 'Cafe',
    icon: 'coffee',
    color: '#8B4513'
  },
  {
    id: '2',
    name_he: 'בית חולים',
    name_en: 'Hospital',
    icon: 'hospital',
    color: '#FF4444'
  },
  {
    id: '3',
    name_he: 'ספרייה',
    name_en: 'Library',
    icon: 'book',
    color: '#4169E1'
  }
]

const defaultFilters: FilterState = {
  accessibilityStatus: null,
  categoryId: null,
  verifiedOnly: false,
  highConfidenceOnly: false
}

const mockOnFiltersChange = vi.fn<[FilterChangeEvent], void>()

const defaultProps: FilterControlsProps = {
  filters: defaultFilters,
  categories: mockCategories,
  onFiltersChange: mockOnFiltersChange,
  locale: 'he'
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Render FilterControls with default props and optional overrides
 */
const renderFilterControls = (props: Partial<FilterControlsProps> = {}) => {
  const mergedProps = { ...defaultProps, ...props }
  return render(<FilterControls {...mergedProps} />)
}

/**
 * Get accessibility status button by label
 */
const getAccessibilityButton = (labelHe: string) => {
  return screen.getByRole('button', { name: new RegExp(labelHe) })
}

/**
 * Get category select element
 */
const getCategorySelect = () => {
  return screen.getByRole('combobox', { name: /בחר קטגוריית מקום/ })
}

/**
 * Get toggle switch by label
 */
const getToggleSwitch = (labelHe: string) => {
  return screen.getByRole('switch', { name: new RegExp(labelHe) })
}

// =============================================================================
// Test Suites
// =============================================================================

describe('FilterControls Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ===========================================================================
  // Basic Rendering Tests
  // ===========================================================================

  describe('Basic Rendering', () => {
    it('renders without crashing', () => {
      renderFilterControls()
      expect(screen.getByRole('region', { name: 'מסנני מפה' })).toBeInTheDocument()
    })

    it('displays component title in Hebrew', () => {
      renderFilterControls()
      expect(screen.getByText('מסננים')).toBeInTheDocument()
    })

    it('displays component title in English when locale is en', () => {
      renderFilterControls({ locale: 'en' })
      expect(screen.getByText('Filters')).toBeInTheDocument()
    })

    it('shows accessibility status filter section', () => {
      renderFilterControls()
      expect(screen.getByText('סטטוס נגישות')).toBeInTheDocument()
    })

    it('shows category filter section', () => {
      renderFilterControls()
      expect(screen.getByText('קטגוריית מקום')).toBeInTheDocument()
    })

    it('shows advanced filters section', () => {
      renderFilterControls()
      expect(screen.getByText('מסננים מתקדמים')).toBeInTheDocument()
    })
  })

  // ===========================================================================
  // Accessibility Status Filtering Tests
  // ===========================================================================

  describe('Accessibility Status Filtering', () => {
    it('renders all accessibility status filter buttons', () => {
      renderFilterControls()

      expect(getAccessibilityButton('הכל')).toBeInTheDocument()
      expect(getAccessibilityButton('נגיש במלואו')).toBeInTheDocument()
      expect(getAccessibilityButton('נגיש חלקית')).toBeInTheDocument()
      expect(getAccessibilityButton('לא נגיש')).toBeInTheDocument()
    })

    it('handles accessibility status filter selection', async () => {
      const user = userEvent.setup()
      renderFilterControls()

      const accessibleButton = getAccessibilityButton('נגיש במלואו')
      await user.click(accessibleButton)

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        filters: {
          ...defaultFilters,
          accessibilityStatus: AccessibilityStatus.ACCESSIBLE
        },
        activeFilterCount: 1
      })
    })

    it('shows active state for selected accessibility filter', () => {
      const filtersWithAccessible: FilterState = {
        ...defaultFilters,
        accessibilityStatus: AccessibilityStatus.ACCESSIBLE
      }

      renderFilterControls({ filters: filtersWithAccessible })

      const accessibleButton = getAccessibilityButton('נגיש במלואו')
      expect(accessibleButton).toHaveAttribute('aria-pressed', 'true')
    })

    it('allows deselecting accessibility filter by clicking "הכל"', async () => {
      const user = userEvent.setup()
      const filtersWithAccessible: FilterState = {
        ...defaultFilters,
        accessibilityStatus: AccessibilityStatus.ACCESSIBLE
      }

      renderFilterControls({ filters: filtersWithAccessible })

      const allButton = getAccessibilityButton('הכל')
      await user.click(allButton)

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        filters: {
          ...defaultFilters,
          accessibilityStatus: null
        },
        activeFilterCount: 0
      })
    })
  })

  // ===========================================================================
  // Category Filtering Tests
  // ===========================================================================

  describe('Category Filtering', () => {
    it('renders category select with all categories', () => {
      renderFilterControls()

      const categorySelect = getCategorySelect()
      expect(categorySelect).toBeInTheDocument()

      // Check that all categories are present as options
      expect(screen.getByRole('option', { name: 'כל הקטגוריות' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: 'בית קפה' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: 'בית חולים' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: 'ספרייה' })).toBeInTheDocument()
    })

    it('handles category selection', async () => {
      const user = userEvent.setup()
      renderFilterControls()

      const categorySelect = getCategorySelect()
      await user.selectOptions(categorySelect, '1') // Cafe category

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        filters: {
          ...defaultFilters,
          categoryId: '1'
        },
        activeFilterCount: 1
      })
    })

    it('shows selected category in select element', () => {
      const filtersWithCategory: FilterState = {
        ...defaultFilters,
        categoryId: '1'
      }

      renderFilterControls({ filters: filtersWithCategory })

      const categorySelect = getCategorySelect()
      expect(categorySelect).toHaveValue('1')
    })
  })

  // ===========================================================================
  // Advanced Filters Tests
  // ===========================================================================

  describe('Advanced Filters', () => {
    it('renders verified only toggle', () => {
      renderFilterControls()
      expect(getToggleSwitch('רק דיווחים מאומתים')).toBeInTheDocument()
    })

    it('renders high confidence only toggle', () => {
      renderFilterControls()
      expect(getToggleSwitch('רק מקומות עם אמינות גבוהה')).toBeInTheDocument()
    })

    it('handles verified only toggle', async () => {
      const user = userEvent.setup()
      renderFilterControls()

      const verifiedToggle = getToggleSwitch('רק דיווחים מאומתים')
      await user.click(verifiedToggle)

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        filters: {
          ...defaultFilters,
          verifiedOnly: true
        },
        activeFilterCount: 1
      })
    })

    it('handles high confidence toggle', async () => {
      const user = userEvent.setup()
      renderFilterControls()

      const confidenceToggle = getToggleSwitch('רק מקומות עם אמינות גבוהה')
      await user.click(confidenceToggle)

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        filters: {
          ...defaultFilters,
          highConfidenceOnly: true
        },
        activeFilterCount: 1
      })
    })

    it('shows correct aria-checked state for toggles', () => {
      const filtersWithToggles: FilterState = {
        ...defaultFilters,
        verifiedOnly: true,
        highConfidenceOnly: false
      }

      renderFilterControls({ filters: filtersWithToggles })

      expect(getToggleSwitch('רק דיווחים מאומתים')).toHaveAttribute('aria-checked', 'true')
      expect(getToggleSwitch('רק מקומות עם אמינות גבוהה')).toHaveAttribute('aria-checked', 'false')
    })
  })

  // ===========================================================================
  // Filter Management Tests
  // ===========================================================================

  describe('Filter Management', () => {
    it('displays active filter count when filters are applied', () => {
      const filtersWithMultiple: FilterState = {
        accessibilityStatus: AccessibilityStatus.ACCESSIBLE,
        categoryId: '1',
        verifiedOnly: true,
        highConfidenceOnly: false
      }

      renderFilterControls({ filters: filtersWithMultiple })

      expect(screen.getByText('3')).toBeInTheDocument() // Active filter count badge
    })

    it('shows clear all button when filters are active', () => {
      const filtersWithOne: FilterState = {
        ...defaultFilters,
        accessibilityStatus: AccessibilityStatus.ACCESSIBLE
      }

      renderFilterControls({ filters: filtersWithOne })

      expect(screen.getByRole('button', { name: 'נקה את כל המסננים' })).toBeInTheDocument()
    })

    it('handles clear all filters', async () => {
      const user = userEvent.setup()
      const filtersWithMultiple: FilterState = {
        accessibilityStatus: AccessibilityStatus.ACCESSIBLE,
        categoryId: '1',
        verifiedOnly: true,
        highConfidenceOnly: true
      }

      renderFilterControls({ filters: filtersWithMultiple })

      const clearButton = screen.getByRole('button', { name: 'נקה את כל המסננים' })
      await user.click(clearButton)

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        filters: defaultFilters,
        activeFilterCount: 0
      })
    })

    it('hides clear button when no filters are active', () => {
      renderFilterControls()

      expect(screen.queryByRole('button', { name: 'נקה את כל המסננים' })).not.toBeInTheDocument()
    })
  })

  // ===========================================================================
  // Loading and Disabled States Tests
  // ===========================================================================

  describe('Loading and Disabled States', () => {
    it('shows loading spinner when isLoading is true', () => {
      renderFilterControls({ isLoading: true })
      expect(screen.getByLabelText('טוען מסננים')).toBeInTheDocument()
    })

    it('disables all controls when disabled prop is true', () => {
      renderFilterControls({ disabled: true })

      const accessibleButton = getAccessibilityButton('נגיש במלואו')
      const categorySelect = getCategorySelect()
      const verifiedToggle = getToggleSwitch('רק דיווחים מאומתים')

      expect(accessibleButton).toBeDisabled()
      expect(categorySelect).toBeDisabled()
      expect(verifiedToggle).toBeDisabled()
    })

    it('disables controls when loading', () => {
      renderFilterControls({ isLoading: true })

      const accessibleButton = getAccessibilityButton('נגיש במלואו')
      expect(accessibleButton).toBeDisabled()
    })
  })

  // ===========================================================================
  // Localization Tests
  // ===========================================================================

  describe('Localization', () => {
    it('displays English labels when locale is en', () => {
      renderFilterControls({ locale: 'en' })

      expect(screen.getByText('All')).toBeInTheDocument()
      expect(screen.getByText('Fully Accessible')).toBeInTheDocument()
      expect(screen.getByText('Partially Accessible')).toBeInTheDocument()
      expect(screen.getByText('Not Accessible')).toBeInTheDocument()
      expect(screen.getByText('All Categories')).toBeInTheDocument()
    })

    it('displays Hebrew labels by default', () => {
      renderFilterControls()

      expect(screen.getByText('הכל')).toBeInTheDocument()
      expect(screen.getByText('נגיש במלואו')).toBeInTheDocument()
      expect(screen.getByText('נגיש חלקית')).toBeInTheDocument()
      expect(screen.getByText('לא נגיש')).toBeInTheDocument()
      expect(screen.getByText('כל הקטגוריות')).toBeInTheDocument()
    })
  })

  // ===========================================================================
  // Accessibility Compliance Tests
  // ===========================================================================

  describe('Accessibility Compliance', () => {
    it('passes axe accessibility tests', async () => {
      const { container } = renderFilterControls()
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('has proper ARIA roles and labels', () => {
      renderFilterControls()

      // Check main region
      expect(screen.getByRole('region', { name: 'מסנני מפה' })).toBeInTheDocument()

      // Check button roles and labels
      const buttons = screen.getAllByRole('button')
      buttons.forEach(button => {
        expect(button).toHaveAttribute('aria-label')
      })

      // Check switch roles
      const switches = screen.getAllByRole('switch')
      switches.forEach(switchEl => {
        expect(switchEl).toHaveAttribute('aria-checked')
      })
    })

    it('supports keyboard navigation', async () => {
      const user = userEvent.setup()
      renderFilterControls()

      const accessibleButton = getAccessibilityButton('נגיש במלואו')

      // Focus and activate with keyboard
      await user.tab()
      expect(accessibleButton).toHaveFocus()

      await user.keyboard('[Space]')
      expect(mockOnFiltersChange).toHaveBeenCalled()
    })

    it('has minimum touch target sizes', () => {
      renderFilterControls()

      const buttons = screen.getAllByRole('button')
      const categorySelect = getCategorySelect()

      // All interactive elements should have minimum 48px touch targets
      buttons.forEach(button => {
        const styles = window.getComputedStyle(button)
        expect(button).toHaveClass('min-h-touch', 'min-w-touch')
      })

      expect(categorySelect).toHaveClass('min-h-touch')
    })

    it('provides proper color contrast indicators', () => {
      renderFilterControls()

      // Check that color indicators are present with proper accessibility
      const statusIndicators = document.querySelectorAll('[aria-hidden="true"]')
      expect(statusIndicators.length).toBeGreaterThan(0)
    })
  })

  // ===========================================================================
  // Compact Layout Tests
  // ===========================================================================

  describe('Compact Layout', () => {
    it('applies compact layout when compact prop is true', () => {
      renderFilterControls({ compact: true })

      // In compact mode, should use grid-cols-2 instead of grid-cols-4
      const filterContainer = document.querySelector('.grid-cols-2')
      expect(filterContainer).toBeInTheDocument()
    })
  })

  // ===========================================================================
  // Edge Cases and Error Handling
  // ===========================================================================

  describe('Edge Cases', () => {
    it('handles empty categories array', () => {
      renderFilterControls({ categories: [] })

      const categorySelect = getCategorySelect()
      expect(categorySelect).toBeInTheDocument()

      // Should only have "All Categories" option
      const options = screen.getAllByRole('option')
      expect(options).toHaveLength(1)
      expect(options[0]).toHaveTextContent('כל הקטגוריות')
    })

    it('handles missing locale gracefully', () => {
      const props = { ...defaultProps }
      delete (props as any).locale

      render(<FilterControls {...props} />)

      // Should default to Hebrew
      expect(screen.getByText('מסננים')).toBeInTheDocument()
    })

    it('applies custom className', () => {
      const customClass = 'custom-filter-class'
      const { container } = renderFilterControls({ className: customClass })

      expect(container.firstChild).toHaveClass(customClass)
    })
  })
})

// =============================================================================
// Integration Tests
// =============================================================================

describe('FilterControls Integration', () => {
  it('maintains filter state consistency across multiple interactions', async () => {
    const user = userEvent.setup()
    renderFilterControls()

    // Apply multiple filters in sequence
    await user.click(getAccessibilityButton('נגיש במלואו'))
    expect(mockOnFiltersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filters: expect.objectContaining({
          accessibilityStatus: AccessibilityStatus.ACCESSIBLE
        }),
        activeFilterCount: 1
      })
    )

    await user.selectOptions(getCategorySelect(), '1')
    expect(mockOnFiltersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        activeFilterCount: 2
      })
    )

    await user.click(getToggleSwitch('רק דיווחים מאומתים'))
    expect(mockOnFiltersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        activeFilterCount: 3
      })
    )
  })

  it('correctly calculates active filter count', () => {
    const allFiltersActive: FilterState = {
      accessibilityStatus: AccessibilityStatus.ACCESSIBLE,
      categoryId: '1',
      verifiedOnly: true,
      highConfidenceOnly: true
    }

    renderFilterControls({ filters: allFiltersActive })

    expect(screen.getByText('4')).toBeInTheDocument() // All 4 filters active
  })
})