#!/usr/bin/env node

/**
 * Generate Design Tokens Script
 * Updates CSS variables and Tailwind config from single source of truth
 */

const fs = require('fs')
const path = require('path')

// Import design token functions (inline for compatibility)
const BRAND_COLORS = {
  // Primary brand colors (exact style guide values)
  primary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#2563EB', // Modern Blue (PRIMARY)
    600: '#2563EB',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a'
  },
  secondary: {
    50: '#f0fdfa',
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#0891B2', // Professional Teal (SECONDARY)
    600: '#0891B2',
    700: '#0e7490',
    800: '#155e75',
    900: '#164e63'
  },
  accent: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#EF4444', // Clean Coral (ACCENT)
    600: '#EF4444',
    700: '#dc2626',
    800: '#b91c1c',
    900: '#991b1b'
  },
  accessible: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#2ECC71', // Emerald Green
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d'
  },
  partial: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#F39C12', // Amber
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f'
  },
  'not-accessible': {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#E74C3C', // Crimson
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d'
  },
  community: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280', // Soft gray for community reports
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827'
  },
  verified: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#16a34a', // Green for verified reports
    600: '#15803d',
    700: '#166534',
    800: '#14532d',
    900: '#052e16'
  },
  neutral: {
    background: '#FAFAFA',
    surface: '#FFFFFF',
    'text-primary': '#111827',
    'text-secondary': '#6B7280',
    borders: '#F3F4F6',
  }
}

function generateDesignTokens() {
  const tokens = {}

  function flattenColors(obj, prefix = '') {
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'object' && value !== null) {
        flattenColors(value, prefix ? `${prefix}-${key}` : key)
      } else {
        const varName = prefix ? `--color-${prefix}-${key}` : `--color-${key}`
        tokens[varName] = value
      }
    }
  }

  flattenColors(BRAND_COLORS)
  return tokens
}

function generateTailwindConfig() {
  const colors = {}
  for (const [category, shades] of Object.entries(BRAND_COLORS)) {
    if (category === 'neutral') continue
    if (typeof shades === 'object' && shades !== null) {
      colors[category] = shades
    }
  }
  return { colors }
}

/**
 * Generate CSS custom properties
 */
function generateCSSFile() {
  const tokens = generateDesignTokens()

  let cssContent = `/* AUTO-GENERATED CSS CUSTOM PROPERTIES */
/* DO NOT EDIT MANUALLY - Generated from lib/design-system/tokens.js */

:root {
`

  for (const [property, value] of Object.entries(tokens)) {
    cssContent += `  ${property}: ${value};\n`
  }

  cssContent += `}

/* Legacy variable mappings for backward compatibility */
:root {
  /* Primary brand colors - exact style guide specification */
  --modern-blue: var(--color-primary-500);        /* Primary: Modern Blue */
  --professional-teal: var(--color-secondary-500);  /* Secondary: Professional Teal */
  --clean-coral: var(--color-accent-500);        /* Accent: Clean Coral */

  /* Status indicator colors */
  --success-color: var(--color-accessible-500);      /* Emerald Green */
  --warning-color: var(--color-partial-500);      /* Amber */
  --error-color: var(--color-not-accessible-500);        /* Crimson */

  /* Legacy accessibility colors (for backward compatibility) */
  --accessible-color: var(--color-accessible-500);  /* Emerald Green */
  --partial-color: var(--color-partial-500);     /* Amber */
  --not-accessible-color: var(--color-not-accessible-500); /* Crimson */

  /* Trust system colors */
  --community-color: var(--color-community-500);
  --verified-color: var(--color-verified-500);

  /* Neutral colors from style guide - exact specification */
  --background: var(--color-neutral-background);     /* Background */
  --surface: var(--color-neutral-surface);        /* Surface */
  --text-primary: var(--color-neutral-text-primary);   /* Text Primary */
  --text-secondary: var(--color-neutral-text-secondary); /* Text Secondary */
  --borders: var(--color-neutral-borders);        /* Borders/Dividers */
}
`

  return cssContent
}

/**
 * Update Tailwind config with generated tokens
 */
function updateTailwindConfig() {
  const configPath = path.join(__dirname, '../tailwind.config.js')
  const newConfig = generateTailwindConfig()

  // Read current config
  let configContent = fs.readFileSync(configPath, 'utf8')

  // Replace colors section
  const colorsStart = configContent.indexOf('colors: {')
  const colorsEnd = configContent.indexOf('},', colorsStart) + 2

  let newColorsSection = 'colors: {\n'
  for (const [colorName, shades] of Object.entries(newConfig.colors)) {
    newColorsSection += `        '${colorName}': {\n`
    for (const [shade, value] of Object.entries(shades)) {
      newColorsSection += `          ${shade}: '${value}',\n`
    }
    newColorsSection += '        },\n\n'
  }
  newColorsSection += '      },'

  configContent = configContent.substring(0, colorsStart) + newColorsSection + configContent.substring(colorsEnd)

  // Replace fontSize section
  const fontSizeStart = configContent.indexOf('fontSize: {')
  const fontSizeEnd = configContent.indexOf('},', fontSizeStart) + 2

  let newFontSizeSection = 'fontSize: {\n'
  for (const [sizeName, sizeConfig] of Object.entries(newConfig.fontSize)) {
    if (Array.isArray(sizeConfig)) {
      newFontSizeSection += `        '${sizeName}': ['${sizeConfig[0]}', ${JSON.stringify(sizeConfig[1])}],\n`
    } else {
      newFontSizeSection += `        '${sizeName}': '${sizeConfig}',\n`
    }
  }
  newFontSizeSection += '      },'

  configContent = configContent.substring(0, fontSizeStart) + newFontSizeSection + configContent.substring(fontSizeEnd)

  // Replace fontFamily section
  const fontFamilyStart = configContent.indexOf('fontFamily: {')
  const fontFamilyEnd = configContent.indexOf('},', fontFamilyStart) + 2

  let newFontFamilySection = 'fontFamily: {\n'
  for (const [familyName, familyConfig] of Object.entries(newConfig.fontFamily)) {
    newFontFamilySection += `        '${familyName}': ${JSON.stringify(familyConfig)},\n`
  }
  newFontFamilySection += '      },'

  configContent = configContent.substring(0, fontFamilyStart) + newFontFamilySection + configContent.substring(fontFamilyEnd)

  fs.writeFileSync(configPath, configContent)
  console.log('✅ Updated tailwind.config.js')
}

/**
 * Main execution
 */
function main() {
  try {
    console.log('🎨 Generating design tokens...')

    // Generate CSS variables
    const cssContent = generateCSSFile()
    const cssPath = path.join(__dirname, '../app/design-tokens.css')
    fs.writeFileSync(cssPath, cssContent)
    console.log('✅ Generated app/design-tokens.css')

    // Update Tailwind config
    updateTailwindConfig()

    console.log('🎉 Design token generation complete!')
    console.log('\n📝 Next steps:')
    console.log('1. Import design-tokens.css in your globals.css')
    console.log('2. Remove duplicate color definitions from globals.css')
    console.log('3. Test the application to ensure all colors work correctly')

  } catch (error) {
    console.error('❌ Error generating design tokens:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  main()
}

module.exports = { generateCSSFile, updateTailwindConfig }