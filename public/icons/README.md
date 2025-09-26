# PWA Icons for Rolly

This directory contains the Progressive Web App icons referenced in the manifest.json file.

## Required Icons

### App Icons
- `icon-72x72.png` - iOS Safari tab icon
- `icon-96x96.png` - Android Chrome icon (small)
- `icon-128x128.png` - Chrome Web Store icon
- `icon-144x144.png` - Windows tile icon
- `icon-152x152.png` - iOS Safari icon
- `icon-192x192.png` - Android Chrome icon (standard) - **maskable**
- `icon-384x384.png` - Android Chrome icon (large)
- `icon-512x512.png` - Android Chrome splash screen - **maskable**

### Shortcut Icons
- `shortcut-nearby.png` - Icon for "nearby places" shortcut (192x192)
- `shortcut-report.png` - Icon for "new report" shortcut (192x192)
- `shortcut-profile.png` - Icon for "profile" shortcut (192x192)

## Design Guidelines

### Color Scheme (From style guide)
- **Primary**: Trustworthy Teal (#008080) - Accessible places
- **Secondary**: Cautionary Orange (#FF7F50) - Partial accessibility
- **Alert**: Alerting Red (#CD5C5C) - Not accessible
- **Background**: Pure White (#FFFFFF)

### Icon Requirements
1. **Accessibility-First**: Include wheelchair symbol in main icon
2. **Color-Blind Safe**: Use shapes/patterns, not just colors
3. **Hebrew/RTL Compatible**: Avoid directional elements that don't work in RTL
4. **High Contrast**: Meet WCAG 2.1 AA standards
5. **Maskable Icons**: 192x192 and 512x512 must work with any mask shape

### Recommended Design Elements
- Wheelchair accessibility symbol
- Map pin or location indicator
- Community/social element (people icons)
- Israeli flag colors for localization (blue and white accents)

### Safe Zone for Maskable Icons
- Icon content should fit within 80% of the canvas
- 10% padding on all sides for safe masking
- Critical elements (wheelchair symbol) should be in center 60%

## Icon Generation Tools
- [PWA Asset Generator](https://github.com/onderceylan/pwa-asset-generator)
- [Real Favicon Generator](https://realfavicongenerator.net/)
- [Maskable.app](https://maskable.app/) - Test maskable icons

## Validation
Use [PWA Builder](https://www.pwabuilder.com/) to validate manifest and icons.