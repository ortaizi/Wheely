# PWA Components

This directory contains Progressive Web App (PWA) related components for the Rolly accessibility platform.

## InstallPrompt Component

A Hebrew/RTL-aware component that handles PWA installation prompts with accessibility features.

### Features

- **Automatic Detection**: Detects when PWA is installable and shows prompt
- **Hebrew/RTL Support**: Full RTL layout with Hebrew text using Noto Sans Hebrew
- **Accessibility Compliant**: WCAG 2.1 AA compliant with proper ARIA labels
- **Color-blind Safe**: Uses Trustworthy Teal (#008080) following design system
- **Touch-friendly**: 48×48px minimum touch targets
- **Cooldown System**: Respects user dismissals with configurable cooldown period
- **Offline Capable**: Works with existing service worker implementation

### Usage Examples

#### Basic Auto-prompt
```tsx
import { InstallPrompt } from '@/components/pwa/InstallPrompt'

function Layout() {
  return (
    <div>
      {/* Your app content */}
      <InstallPrompt />
    </div>
  )
}
```

#### Custom Trigger Button
```tsx
import { InstallPrompt } from '@/components/pwa/InstallPrompt'

function CustomInstallButton() {
  return (
    <InstallPrompt>
      <button className="custom-install-btn">
        התקן אפליקציה
      </button>
    </InstallPrompt>
  )
}
```

#### Modal Style
```tsx
<InstallPrompt
  position="modal"
  onInstallSuccess={() => console.log('PWA installed!')}
  onInstallDeclined={() => console.log('User declined')}
/>
```

#### Programmatic Installation Hook
```tsx
import { useInstallPrompt } from '@/components/pwa/InstallPrompt'

function CustomComponent() {
  const { install, canInstall, isInstalled } = useInstallPrompt()

  if (isInstalled) {
    return <div>אפליקציה מותקנת!</div>
  }

  return (
    <button
      onClick={install}
      disabled={!canInstall}
    >
      התקן עכשיו
    </button>
  )
}
```

### Props

#### InstallPrompt Component

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `autoShow` | `boolean` | `true` | Show prompt automatically when installable |
| `position` | `'top' \| 'bottom' \| 'modal'` | `'bottom'` | Position of the prompt banner |
| `cooldownTime` | `number` | `86400000` | Cooldown period in ms (24h default) |
| `onInstallSuccess` | `() => void` | - | Called when installation succeeds |
| `onInstallDeclined` | `() => void` | - | Called when user declines |
| `className` | `string` | - | Additional CSS classes |
| `children` | `ReactNode` | - | Custom trigger element |

### Accessibility Features

- **Screen Reader Support**: Proper ARIA labels in Hebrew and English
- **Keyboard Navigation**: Full keyboard support with visible focus indicators
- **High Contrast**: Compatible with high contrast mode
- **Touch Targets**: All interactive elements meet 48×48px minimum size
- **Loading States**: Clear loading indicators during installation

### Browser Support

- **Chrome/Edge**: Full support with beforeinstallprompt event
- **Firefox**: Manual installation via browser menu
- **Safari**: Add to Home Screen functionality
- **Samsung Internet**: Full PWA support

### Technical Details

- **Event Handling**: Listens for `beforeinstallprompt` and `appinstalled` events
- **Persistence**: Uses localStorage for cooldown management
- **Detection**: Checks for standalone display mode and iOS/Android TWA
- **Fallback**: Gracefully degrades on non-supporting browsers

### Security Considerations

- **XSS Prevention**: All user inputs sanitized
- **HTTPS Required**: PWA installation requires secure context
- **Origin Validation**: Validates installation origin
- **Privacy**: No user data collected during installation process