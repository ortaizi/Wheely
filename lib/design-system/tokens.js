/**
 * Wheely Design System - Design Tokens
 * Complete design token system for colors, typography, spacing, etc.
 */

import { BRAND_COLORS, generateCSSVars, generateTailwindColors } from './colors.js'

/**
 * Typography tokens based on style guide
 */
export const TYPOGRAPHY = {
  fontFamily: {
    primary: 'var(--font-heebo)',
    secondary: 'var(--font-noto-hebrew)',
    fallback: 'ui-sans-serif, system-ui, sans-serif'
  },

  fontSize: {
    // Body text: 16px/Regular (line height 1.5)
    body: { size: '16px', lineHeight: '1.5', fontWeight: '400' },

    // Headings with exact style guide sizes
    h3: { size: '20px', lineHeight: '1.4', fontWeight: '500' }, // H3: 20px/Medium
    h2: { size: '24px', lineHeight: '1.3', fontWeight: '700' }, // H2: 24px/Bold
    h1: { size: '32px', lineHeight: '1.2', fontWeight: '700' }, // H1: 32px/Bold

    // Additional component sizes
    sm: { size: '14px', lineHeight: '1.4', fontWeight: '400' },
    xs: { size: '12px', lineHeight: '1.4', fontWeight: '400' },
    lg: { size: '18px', lineHeight: '1.5', fontWeight: '400' },
    xl: { size: '20px', lineHeight: '1.4', fontWeight: '600' },
    '2xl': { size: '24px', lineHeight: '1.3', fontWeight: '700' },
    '3xl': { size: '32px', lineHeight: '1.2', fontWeight: '700' },
  }
}

/**
 * Spacing tokens
 */
export const SPACING = {
  // Touch targets for accessibility
  touchTarget: {
    min: '48px',
    mobile: '56px'
  },

  // Container padding
  container: {
    default: '1rem',
    mobile: '0.75rem'
  },

  // Component spacing
  component: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    '2xl': '3rem'
  }
}

/**
 * Generate complete CSS custom properties
 */
export function generateDesignTokens() {
  const colorVars = generateCSSVars(BRAND_COLORS)

  // Typography variables
  const typographyVars = {
    '--font-primary': TYPOGRAPHY.fontFamily.primary,
    '--font-secondary': TYPOGRAPHY.fontFamily.secondary,
    '--font-fallback': TYPOGRAPHY.fontFamily.fallback,
  }

  // Spacing variables
  const spacingVars = {
    '--touch-target': SPACING.touchTarget.min,
    '--touch-target-mobile': SPACING.touchTarget.mobile,
    '--container-padding': SPACING.container.default,
    '--container-padding-mobile': SPACING.container.mobile,
  }

  return {
    ...colorVars,
    ...typographyVars,
    ...spacingVars
  }
}

/**
 * Generate Tailwind configuration
 */
export function generateTailwindConfig() {
  return {
    colors: generateTailwindColors(BRAND_COLORS),
    fontFamily: {
      hebrew: [TYPOGRAPHY.fontFamily.primary, TYPOGRAPHY.fontFamily.secondary, TYPOGRAPHY.fontFamily.fallback],
      sans: [TYPOGRAPHY.fontFamily.primary, TYPOGRAPHY.fontFamily.secondary, TYPOGRAPHY.fontFamily.fallback],
    },
    fontSize: {
      body: [TYPOGRAPHY.fontSize.body.size, {
        lineHeight: TYPOGRAPHY.fontSize.body.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.body.fontWeight
      }],
      h3: [TYPOGRAPHY.fontSize.h3.size, {
        lineHeight: TYPOGRAPHY.fontSize.h3.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.h3.fontWeight
      }],
      h2: [TYPOGRAPHY.fontSize.h2.size, {
        lineHeight: TYPOGRAPHY.fontSize.h2.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.h2.fontWeight
      }],
      h1: [TYPOGRAPHY.fontSize.h1.size, {
        lineHeight: TYPOGRAPHY.fontSize.h1.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.h1.fontWeight
      }],
      sm: [TYPOGRAPHY.fontSize.sm.size, {
        lineHeight: TYPOGRAPHY.fontSize.sm.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.sm.fontWeight
      }],
      xs: [TYPOGRAPHY.fontSize.xs.size, {
        lineHeight: TYPOGRAPHY.fontSize.xs.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.xs.fontWeight
      }],
      lg: [TYPOGRAPHY.fontSize.lg.size, {
        lineHeight: TYPOGRAPHY.fontSize.lg.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.lg.fontWeight
      }],
      xl: [TYPOGRAPHY.fontSize.xl.size, {
        lineHeight: TYPOGRAPHY.fontSize.xl.lineHeight,
        fontWeight: TYPOGRAPHY.fontSize.xl.fontWeight
      }],
      '2xl': [TYPOGRAPHY.fontSize['2xl'].size, {
        lineHeight: TYPOGRAPHY.fontSize['2xl'].lineHeight,
        fontWeight: TYPOGRAPHY.fontSize['2xl'].fontWeight
      }],
      '3xl': [TYPOGRAPHY.fontSize['3xl'].size, {
        lineHeight: TYPOGRAPHY.fontSize['3xl'].lineHeight,
        fontWeight: TYPOGRAPHY.fontSize['3xl'].fontWeight
      }],
    },
    minHeight: {
      touch: SPACING.touchTarget.min,
    },
    minWidth: {
      touch: SPACING.touchTarget.min,
    },
  }
}

export { BRAND_COLORS }