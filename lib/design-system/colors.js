/**
 * Wheely Design System - Color Palette
 * Single source of truth for all brand colors
 * Based on the official style guide specification
 */

export const BRAND_COLORS = {
  // Primary brand colors - NEW STYLE GUIDE (Teal Modern)
  primary: {
    50: '#f0fdfa',
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#008080', // Teal Modern (PRIMARY)
    600: '#0d9488',
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a'
  },

  // Secondary/Accent - Golden Yellow
  secondary: {
    50: '#fefce8',
    100: '#fef9c3',
    200: '#fef08a',
    300: '#fde047',
    400: '#facc15',
    500: '#F1C40F', // Golden Yellow (ACCENT)
    600: '#ca8a04',
    700: '#a16207',
    800: '#854d0e',
    900: '#713f12'
  },

  // Error/Warning color - keeping for system alerts
  accent: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444', // System red
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d'
  },

  // Accessibility status colors (NEW STYLE GUIDE)
  accessible: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#2ECC71', // Emerald Green ✅ Fully Accessible
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d'
  },

  partial: {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#FF7F50', // Coral Orange ⚠️ Partially Accessible
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12'
  },

  'not-accessible': {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#E74C3C', // Crimson Red ❌ Not Accessible
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d'
  },

  // Trust system colors
  community: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#BDC3C7', // Cool Gray for community reports
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827'
  },

  verified: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#008080', // Same as primary - Teal Modern for verified
    600: '#0d9488',
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a'
  },

  // Neutral colors from NEW STYLE GUIDE - exact specification
  neutral: {
    background: '#F9FAFB',       // Background Gray
    surface: '#FFFFFF',          // White
    'text-primary': '#2C3E50',   // Dark Charcoal
    'text-secondary': '#BDC3C7', // Cool Gray
    borders: '#BDC3C7',          // Cool Gray for borders
  }
}

/**
 * Generate CSS custom properties from color palette
 */
export function generateCSSVars(colors = BRAND_COLORS) {
  const cssVars = {}

  function flattenColors(obj, prefix = '') {
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'object' && value !== null) {
        flattenColors(value, prefix ? `${prefix}-${key}` : key)
      } else {
        const varName = prefix ? `--color-${prefix}-${key}` : `--color-${key}`
        cssVars[varName] = value
      }
    }
  }

  flattenColors(colors)
  return cssVars
}

/**
 * Generate Tailwind-compatible color configuration
 */
export function generateTailwindColors(colors = BRAND_COLORS) {
  const tailwindColors = {}

  for (const [category, shades] of Object.entries(colors)) {
    if (category === 'neutral') {
      // Handle neutral colors specially
      continue
    }

    if (typeof shades === 'object' && shades !== null) {
      tailwindColors[category] = shades
    }
  }

  return tailwindColors
}

/**
 * Legacy color mappings for backward compatibility
 */
export const LEGACY_COLORS = {
  'modern-blue': BRAND_COLORS.primary,
  'professional-teal': BRAND_COLORS.secondary,
  'clean-coral': BRAND_COLORS.accent,
}

export default BRAND_COLORS