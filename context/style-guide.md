# 🌟 Rolly MVP – S-Tier Style Guide

Rolly's design embodies **modern simplicity and accessibility**, inspired by world-class design patterns from platforms like Airbnb (see reference screenshots: `airbnb-homepage-full.png`, `airbnb-search-results.png`, `airbnb-property-detail.png`). This guide ensures the app delivers a clean, intuitive interface that feels professional and trustworthy. It builds on three pillars: **Simplicity, Clarity, Trust**.

---

## 1. Foundational Design Philosophy

### The "Rolly" Persona

Rolly is a **modern, professional platform** that delivers accessibility information with confidence and precision. The design should be clean, uncluttered, and feel contemporary and reliable.

**Guiding Principles**

* **Modern Simplicity** → clean interfaces with purposeful whitespace and minimal visual noise.
* **Intuitive Navigation** → clear information hierarchy with effortless interaction patterns.
* **Professional Trust** → sophisticated visual distinction between verified vs. community data.

---

## 2. Visual Language

### A. Color System – *פלטת צבעים מודרנית ל־Rolly* 🎨

Colors balance functionality (status clarity), accessibility (color-blind safe), and aesthetic appeal (clean, modern, professional).

**✅ Primary (צבע מותג / מוביל)**

* **Teal Modern** – `#008080`
  * Usage: Logo, links, primary buttons, key highlights

**Functional Status Colors**

| Status                  | Name / שם               | Hex       | Shape + Icon                     |
| ----------------------- | ----------------------- | --------- | -------------------------------- |
| ✅ Fully Accessible     | Emerald Green / נגיש    | `#2ECC71` | Rounded pin + wheelchair icon    |
| ⚠️ Partially Accessible | Coral Orange / חלקי     | `#FF7F50` | Triangle pin + broken wheelchair |
| ❌ Not Accessible       | Crimson Red / לא נגיש   | `#E74C3C` | Square pin + X icon              |

**🟡 Accent**

* **Golden Yellow** – `#F1C40F`
  * Usage: Highlights, energy, secondary CTAs

**⚫ Neutrals**

* **Dark Charcoal** – `#2C3E50` (Main text, strong contrast)
* **Cool Gray** – `#BDC3C7` (Borders, secondary buttons, secondary text)
* **Background Gray** – `#F9FAFB` (Subtle, modern background)
* **White** – `#FFFFFF` (Primary background, readability)

🔑 *Always combine color + shape + icon to support color-blind users.*

---

### B. Typography – *The Clarity Stack*

**Font Family:** [Heebo](https://fonts.google.com/specimen/Heebo) (optimized for Hebrew + Latin, clean and modern).

* **Headings**:

  * H1: 32px / Bold
  * H2: 24px / Bold
  * H3: 20px / Medium
* **Body**: 16px / Regular (line height 1.5)
* **Labels & Buttons**: 14–16px / Medium
* **RTL-First Design**:

  * Text, icons, and flows should be **native RTL**, not mirrored.
  * Progress bars, breadcrumbs, and navigation flows move **right → left**.

---

## 3. Core UI Components

### A. Card-Based Layout System *(Inspired by Airbnb's design)*

**Place/Location Cards** follow proven patterns from `airbnb-homepage-full.png`:

* **Image-first approach** → High-quality photos dominate (4:3 aspect ratio)
* **Rounded corners** → 12px radius for modern, friendly feel
* **Clean grid system** → Consistent spacing and alignment
* **Minimal text hierarchy**:
  - Place name + type (bold, dark)
  - Location/address (light gray)
  - Accessibility status (color + icon + text)
  - Rating with star icon (when available)

**Trust & Social Proof Elements** *(from search results patterns)*:
* **Verification badges** → Similar to Airbnb's "Guest favorite" badges
* **Community reports counter** → Builds confidence through numbers
* **Star ratings** → Always paired with numerical scores

### B. Map Pins

* **Triple Encoding** (color + shape + icon) - essential for accessibility
* **Shadows or outlines** improve visibility against map
* **Hover/Tap** = small scale-up + glow (following Airbnb's interaction patterns)
* **Consistent sizing** → Maintain hierarchy and readability

### C. Confidence Badges – *Trust Tier System*

Drawing from Airbnb's badge system (`airbnb-search-results.png`):

* **Community Report** → Clean gray badge with subtle styling, group icon, label *"דיווח קהילתי"*
* **Verified** → Professional blue badge with crisp styling, shield + check icon, label *"מאומת"*
* **Official Audit** → Premium gold badge with certification icon, label *"ביקורת רשמית"*

### D. Buttons & Touch Targets *(Following accessibility best practices)*

* **Size:** min 48×48px (WCAG 2.1) - inspired by Airbnb's generous touch targets
* **States:**
  - Default → Solid fill with subtle shadow
  - Pressed → Darkened fill + inner shadow
  - Disabled → Light gray, 40% opacity
* **Primary Button:** Modern Blue with rounded corners
* **Secondary Button:** Neutral Gray with border
* **Floating Action Button** → For quick report submission (following mobile patterns)

### E. Loading States & Skeleton Screens

Following Airbnb's approach (`airbnb-search-results.png`):
* **Skeleton loading** → Gray placeholders matching content structure
* **Progressive loading** → Images load first, then details
* **Smooth transitions** → Between loading and loaded states

---

## 4. Layout Patterns *(Airbnb-Inspired)*

### A. Search Interface Design

Following patterns from `airbnb-homepage-full.png`:

* **Prominent search bar** → Pill-shaped design with clear visual hierarchy
* **Tab navigation** → Clean separation between content types (Places, Reports, Favorites)
* **Smart defaults** → Location detection and contextual suggestions
* **Progressive disclosure** → Show basic info first, details on demand

### B. Grid Systems & Spacing

Adopting Airbnb's clean grid approach:

* **8px base unit** → All spacing multiples of 8px for consistency
* **Responsive breakpoints**:
  - Mobile: Single column cards
  - Tablet: Two-column grid
  - Desktop: Multi-column with sidebar
* **Generous whitespace** → Prevents cognitive overload
* **Consistent gutters** → 16px between cards, 24px between sections

### C. Navigation Patterns

* **Bottom tab bar** → Primary navigation (Map, Search, Reports, Profile)
* **Top app bar** → Context-aware with back navigation and actions
* **Floating Action Button** → Quick report submission (accessible from anywhere)
* **Breadcrumbs** → For deep navigation (RTL: right → left)

---

## 5. Motion & Feedback *(Enhanced with Airbnb-inspired animations)*

### A. Haptic Feedback

* **Success** → Quick, light vibration (report submitted, place saved)
* **Error** → Slightly longer, stronger vibration (submission failed)
* **Selection** → Subtle feedback on card taps and button presses

### B. Micro-Animations *(Following modern interaction patterns)*

* **Smooth map pin drop-in** → Bouncy entrance with scale animation
* **Card hover effects** → Subtle lift and shadow increase
* **Skeleton screens** → Shimmer effect during loading
* **Button interactions**:
  - Press → Subtle scale-down (0.95)
  - Release → Spring back with slight overshoot
  - Loading → Spinner or progress indication
* **Page transitions** → Smooth slide animations (RTL-aware)

### C. Loading States

* **Progressive loading** → Content appears in logical order
* **Optimistic UI** → Show expected results before confirmation
* **Error recovery** → Smooth transitions to error states with clear CTAs

---

## 6. Voice & Microcopy

Tone = **professional, clear, confident**. Concise messaging, clean Hebrew, like a reliable service.

**Examples**

* Onboarding → *"ברוכה הבאה לרולי - מוצאי מקומות נגישים בקלות"*
* Success → *"התוכן עודכן בהצלחה"*
* Empty state → *"אין תוצאות באזור זה - הוסיפי מקום חדש"*

---

## 7. Accessibility Standards *(Enhanced)*

Drawing from Airbnb's accessibility commitment:

* **Color Contrast** → All text must meet WCAG 2.1 AA standards
* **Color-Blind Testing** → Run protanopia/deuteranopia simulations
* **Motor Accessibility** → Minimum touch sizes (48px), generous spacing between tappable elements
* **Keyboard & Screen Reader Support** → Proper ARIA labels, focus states, logical tab order
* **Triple Encoding** → Always combine color + shape + icon for status indicators
* **Loading States** → Screen reader announcements for dynamic content changes

---

## 8. Implementation References

**Key Screenshots for Development:**

1. **`airbnb-homepage-full.png`** → Homepage card layouts, search interface, navigation patterns
2. **`airbnb-search-results.png`** → Grid systems, loading states, badge patterns, trust indicators
3. **`airbnb-property-detail.png`** → Detail page structure, image galleries, interaction patterns

**Development Checklist:**

- [ ] Implement card-based layout system with Airbnb-inspired proportions
- [ ] Create skeleton loading states for all async content
- [ ] Build trust badge system with proper visual hierarchy
- [ ] Ensure all touch targets meet 48px minimum requirement
- [ ] Test color combinations for color-blind accessibility
- [ ] Implement RTL-native design patterns
- [ ] Add subtle hover/touch feedback animations
- [ ] Create consistent grid spacing (8px base unit)
- [ ] Build responsive breakpoints following mobile-first approach
- [ ] Test with Hebrew content for proper RTL behavior

