# RTL Layout Components

## Overview

A comprehensive set of RTL-aware layout components designed for the Rolly wheelchair accessibility platform. These components provide native Hebrew/RTL support with accessible design patterns.

## Features

- **RTL-First Design**: Native right-to-left layout support
- **Hebrew Typography**: Optimized for Hebrew text with Noto Sans Hebrew font
- **Accessibility-First**: WCAG 2.1 AA compliant with proper touch targets
- **Mobile-First**: Responsive design with mobile optimization
- **Color-Blind Safe**: Uses color + shape combinations for accessibility status
- **Touch-Friendly**: 48×48px minimum touch targets

## Components

### RTLProvider

Provides RTL context for the entire application.

```tsx
import { RTLProvider } from '@/components/layout/RTLLayout'

function App() {
  return (
    <RTLProvider defaultDirection="rtl">
      <YourAppContent />
    </RTLProvider>
  )
}
```

### RTLLayout

Main layout container with RTL support.

```tsx
import { RTLLayout } from '@/components/layout/RTLLayout'

function Page() {
  return (
    <RTLLayout fullHeight padding maxWidth="2xl">
      <h1>זוהי דוגמה לכותרת בעברית</h1>
      <p>טקסט לדוגמה עם תמיכה מלאה ב-RTL</p>
    </RTLLayout>
  )
}
```

### RTLNavigation

Navigation bar with RTL support.

```tsx
import { RTLNavigation, RTLFlex } from '@/components/layout/RTLLayout'

function Navigation() {
  return (
    <RTLNavigation position="sticky" background>
      <RTLFlex justify="between" align="center">
        <div>Logo</div>
        <nav>Menu Items</nav>
      </RTLFlex>
    </RTLNavigation>
  )
}
```

### RTLFlex

Flexible layout with RTL-aware direction.

```tsx
import { RTLFlex } from '@/components/layout/RTLLayout'

function FlexExample() {
  return (
    <RTLFlex direction="row" justify="between" align="center" gap="md">
      <div>פריט 1</div>
      <div>פריט 2</div>
      <div>פריט 3</div>
    </RTLFlex>
  )
}
```

### RTLGrid

Grid layout with responsive behavior.

```tsx
import { RTLGrid } from '@/components/layout/RTLLayout'

function GridExample() {
  return (
    <RTLGrid cols={3} gap="lg">
      <div>כרטיס 1</div>
      <div>כרטיס 2</div>
      <div>כרטיס 3</div>
    </RTLGrid>
  )
}
```

### RTLText

Typography component with Hebrew optimization.

```tsx
import { RTLText } from '@/components/layout/RTLLayout'

function TextExample() {
  return (
    <div>
      <RTLText as="h1" size="3xl" weight="bold" color="default">
        כותרת ראשית
      </RTLText>
      <RTLText as="p" size="base" weight="normal" color="muted">
        פסקה עם טקסט רגיל
      </RTLText>
    </div>
  )
}
```

### RTLCard

Card container with consistent styling.

```tsx
import { RTLCard, RTLText } from '@/components/layout/RTLLayout'

function CardExample() {
  return (
    <RTLCard padding="lg" shadow="md" rounded="lg">
      <RTLText as="h3" size="lg" weight="semibold">
        כותרת הכרטיס
      </RTLText>
      <RTLText as="p" size="base" color="muted">
        תוכן הכרטיס
      </RTLText>
    </RTLCard>
  )
}
```

### RTLStack

Vertical spacing component.

```tsx
import { RTLStack, RTLText } from '@/components/layout/RTLLayout'

function StackExample() {
  return (
    <RTLStack spacing="md">
      <RTLText>פריט ראשון</RTLText>
      <RTLText>פריט שני</RTLText>
      <RTLText>פריט שלישי</RTLText>
    </RTLStack>
  )
}
```

### RTLResponsive

Show/hide components based on screen size.

```tsx
import { RTLResponsive } from '@/components/layout/RTLLayout'

function ResponsiveExample() {
  return (
    <div>
      <RTLResponsive show="mobile">
        <div>מוצג רק במובייל</div>
      </RTLResponsive>
      <RTLResponsive hide="mobile">
        <div>מוסתר במובייל</div>
      </RTLResponsive>
    </div>
  )
}
```

### useRTL Hook

Access RTL state and controls.

```tsx
import { useRTL } from '@/components/layout/RTLLayout'

function CustomComponent() {
  const { isRTL, direction, toggleDirection } = useRTL()

  return (
    <div>
      <p>Current direction: {direction}</p>
      <p>Is RTL: {isRTL ? 'כן' : 'לא'}</p>
      <button onClick={toggleDirection}>
        החלף כיוון
      </button>
    </div>
  )
}
```

## Design Principles

### RTL-First Approach

All components are designed with RTL as the primary layout direction. This includes:

- **Logical CSS Properties**: Using `margin-inline-start` instead of `margin-left`
- **Direction-Aware Icons**: Icons that flip appropriately in RTL mode
- **Text Alignment**: Using `text-start` and `text-end` instead of left/right

### Accessibility Features

- **Touch Targets**: All interactive elements meet 48×48px minimum size
- **Color + Shape**: Accessibility status uses both color and shape indicators
- **Semantic HTML**: Proper ARIA labels and semantic elements
- **Keyboard Navigation**: Full keyboard accessibility support

### Typography

- **Hebrew Optimization**: Line height and spacing optimized for Hebrew text
- **Font Loading**: Noto Sans Hebrew with proper fallbacks
- **Reading Flow**: Natural RTL reading patterns

## Implementation Notes

### CSS Classes

The components use Tailwind CSS with custom RTL utilities:

- `.hebrew-text`: Optimized Hebrew typography
- `.text-start` / `.text-end`: Direction-aware text alignment
- `.touch-target`: Accessibility-compliant touch targets
- `.focus-visible`: Consistent focus indicators

### Performance

- **Responsive Design**: Mobile-first with efficient breakpoints
- **Minimal Bundle**: Tree-shakable exports
- **Efficient Rendering**: Optimized re-renders with React context

### Browser Support

- **Modern Browsers**: Chrome, Safari, Firefox, Edge
- **Mobile Browsers**: iOS Safari, Android Chrome
- **RTL Support**: Native browser RTL features

## Usage in Rolly Platform

These components are specifically designed for the Rolly wheelchair accessibility platform:

- **Accessibility Status**: Color-blind safe indicators (teal, orange, red)
- **Trust System**: Visual distinction between community and verified data
- **Hebrew Interface**: Native Hebrew support for Israeli users
- **Mobile PWA**: Optimized for mobile-first usage patterns

## Contributing

When adding new components:

1. Follow RTL-first design principles
2. Use logical CSS properties
3. Include accessibility features
4. Test with Hebrew content
5. Verify touch target sizes
6. Ensure color-blind accessibility