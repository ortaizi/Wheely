/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: [
    // Essential animation classes that are used dynamically
    'hover:scale-105',
    'page-transition',
    'stagger-children',

    // Core accessibility status colors (dynamic usage)
    'bg-accessible-500',
    'bg-partial-500',
    'bg-not-accessible-500',
    'border-accessible-500',
    'border-partial-500',
    'border-not-accessible-500',
  ],
  theme: {
    extend: {
      // Enable backdrop filters for blur effects
      backdropBlur: {
        'xs': '2px',
        'sm': '4px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '24px',
        '3xl': '64px',
      },
      // Hebrew/RTL support with logical properties
      spacing: {
        // Additional spacing values for Hebrew text
        'hebrew-line-height': '1.6',
      },

      // Brand color palette from NEW STYLE GUIDE
      colors: {
        // Primary - Teal Modern (NEW)
        primary: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#008080', // Teal Modern
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a'
        },

        // Secondary - Golden Yellow (NEW)
        secondary: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#F1C40F', // Golden Yellow
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12'
        },

        // System colors - keeping for errors/alerts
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

        community: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#BDC3C7', // Cool Gray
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
          500: '#008080', // Same as primary - Teal Modern
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a'
        },

        // Neutral colors (NEW STYLE GUIDE)
        'neutral-background': '#F9FAFB',       // Background Gray
        'neutral-surface': '#FFFFFF',          // White
        'neutral-text-primary': '#2C3E50',     // Dark Charcoal
        'neutral-text-secondary': '#BDC3C7',   // Cool Gray
        'neutral-borders': '#BDC3C7',          // Cool Gray

        // Legacy aliases for backward compatibility
        'modern-blue': {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#2563EB',
          600: '#2563EB',
          700: '#1d4ed8',
        },

        'professional-teal': {
          50: '#f0fdfa',
          100: '#ccfbf1',
          500: '#0891B2',
          600: '#0891B2',
          700: '#0e7490',
        },

        'clean-coral': {
          50: '#fef2f2',
          100: '#fee2e2',
          500: '#EF4444',
          600: '#EF4444',
          700: '#dc2626',
        },
      },

      // Typography scale (exact style guide specifications)
      fontSize: {
        // Body text: 16px/Regular (line height 1.5)
        'body': ['16px', { lineHeight: '1.5', fontWeight: '400' }],

        // Headings with exact style guide sizes
        'h3': ['20px', { lineHeight: '1.4', fontWeight: '500' }], // H3: 20px/Medium
        'h2': ['24px', { lineHeight: '1.3', fontWeight: '700' }], // H2: 24px/Bold
        'h1': ['32px', { lineHeight: '1.2', fontWeight: '700' }], // H1: 32px/Bold

        // Additional sizes for components
        'sm': ['14px', { lineHeight: '1.4', fontWeight: '400' }],
        'xs': ['12px', { lineHeight: '1.4', fontWeight: '400' }],
        'lg': ['18px', { lineHeight: '1.5', fontWeight: '400' }],
        'xl': ['20px', { lineHeight: '1.4', fontWeight: '600' }],
        '2xl': ['24px', { lineHeight: '1.3', fontWeight: '700' }],
        '3xl': ['32px', { lineHeight: '1.2', fontWeight: '700' }],
      },

      // Hebrew typography (Heebo as specified in style guide, Noto Sans Hebrew as fallback)
      fontFamily: {
        'hebrew': ['var(--font-heebo)', 'var(--font-noto-hebrew)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        'sans': ['var(--font-heebo)', 'var(--font-noto-hebrew)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },

      // Touch target sizes for accessibility
      minHeight: {
        'touch': '48px',
      },
      minWidth: {
        'touch': '48px',
      },
    },
  },
  plugins: [
    // Plugin for RTL and Hebrew support
    function({ addUtilities, addComponents, theme }) {
      // RTL-aware utilities
      const newUtilities = {
        '.text-start': {
          'text-align': 'start',
        },
        '.text-end': {
          'text-align': 'end',
        },
        '.ms-auto': {
          'margin-inline-start': 'auto',
        },
        '.me-auto': {
          'margin-inline-end': 'auto',
        },
        '.ps-4': {
          'padding-inline-start': '1rem',
        },
        '.pe-4': {
          'padding-inline-end': '1rem',
        },
        '.border-s': {
          'border-inline-start-width': '1px',
        },
        '.border-e': {
          'border-inline-end-width': '1px',
        },
        // Touch-friendly components
        '.touch-target': {
          'min-height': '48px',
          'min-width': '48px',
          'display': 'inline-flex',
          'align-items': 'center',
          'justify-content': 'center',
        },
        // Hebrew text optimization
        '.hebrew-text': {
          'font-family': 'var(--font-heebo), var(--font-noto-hebrew), ui-sans-serif, system-ui, sans-serif',
          'line-height': '1.5',
          'text-align': 'start',
          'word-spacing': '0.1em',
        },
        // Accessibility focus styles
        '.focus-visible': {
          'outline': '2px solid #006D77',
          'outline-offset': '2px',
        },
      }

      addUtilities(newUtilities)

      // Component classes
      const components = {
        '.accessibility-pin': {
          'border-radius': '50%',
          'width': '40px',
          'height': '40px',
          'display': 'flex',
          'align-items': 'center',
          'justify-content': 'center',
          'box-shadow': '0 2px 8px rgba(0, 0, 0, 0.15)',
        },
        '.accessibility-pin-accessible': {
          'background-color': theme('colors.accessible.500'),
          'color': 'white',
        },
        '.accessibility-pin-partial': {
          'background-color': theme('colors.partial.500'),
          'color': 'white',
        },
        '.accessibility-pin-not-accessible': {
          'background-color': theme('colors.not-accessible.500'),
          'color': 'white',
        },
        '.trust-badge': {
          'font-size': '0.75rem',
          'padding': '0.25rem 0.5rem',
          'border-radius': '0.375rem',
          'font-weight': '500',
        },
        '.trust-badge-community': {
          'background-color': theme('colors.community.500'),
          'color': 'white',
        },
        '.trust-badge-verified': {
          'background-color': theme('colors.verified.500'),
          'color': 'white',
        },
      }

      addComponents(components)
    },
  ],
}