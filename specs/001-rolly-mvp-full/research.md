# Research: Rolly MVP Technical Decisions

**Date**: 2025-09-21 | **Feature**: Wheelchair Accessibility Platform

## Research Summary

This document consolidates research findings for all technical decisions required for the Rolly MVP implementation. All research areas were pre-specified in the Technical Context - no unknowns required resolution.

---

## 1. Mapbox Integration Best Practices

**Decision**: Mapbox GL JS v2.x with custom accessibility overlay styling
**Rationale**:
- Native PWA support with offline tile caching capabilities
- Excellent mobile performance and gesture support
- Custom marker rendering for color-blind safe accessibility indicators
- Compatible with Supabase PostGIS geography data types

**Implementation Approach**:
- Use `mapbox-gl` npm package with custom marker icons
- Implement offline tile caching via Service Worker
- Custom cluster rendering for dense accessibility data
- Empowerment Palette color integration (#008080, #FF7F50, #CD5C5C)

**Alternatives Considered**:
- Google Maps API: Rejected due to offline limitations and cost
- OpenLayers: Rejected due to larger bundle size and complexity
- React Map GL: Considered but vanilla JS preferred for PWA optimization

---

## 2. PostGIS Geospatial Patterns

**Decision**: Use `geography(POINT)` column type with GIST indexing for proximity queries
**Rationale**:
- Accurate distance calculations for "Find Nearby Places" feature
- Excellent performance for bounding box queries at city scale
- Native Supabase integration with `ST_DWithin` functions

**Implementation Approach**:
```sql
-- Places table with geospatial optimization
ALTER TABLE places ADD COLUMN location geography(POINT);
CREATE INDEX places_location_idx ON places USING GIST (location);

-- Proximity query pattern
SELECT * FROM places
WHERE ST_DWithin(location, ST_Point(lon, lat)::geography, 1000);
```

**Performance Considerations**:
- GIST index for sub-50ms queries up to 100K places
- Bounding box pre-filtering for mobile viewport optimization
- Clustering for dense urban areas (>50 places per 500m)

**Alternatives Considered**:
- `geometry` type: Rejected due to projection complexity
- Pre-computed distance tables: Rejected due to storage overhead

---

## 3. Supabase RLS Patterns

**Decision**: Comprehensive Row Level Security with user isolation and community data sharing
**Rationale**:
- Zero Trust architecture requirement from constitution
- Community data requires read access for all, write access per user
- Trust scoring system needs server-side protection

**RLS Policy Patterns**:
```sql
-- Places: Read access for all, no direct user updates
CREATE POLICY "places_select" ON places FOR SELECT TO authenticated USING (true);

-- Reports: Users can insert own reports, read all reports
CREATE POLICY "reports_insert" ON reports FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reports_select" ON reports FOR SELECT TO authenticated USING (true);

-- Users: Own profile access only
CREATE POLICY "users_own_data" ON users FOR ALL TO authenticated
  USING (auth.uid() = id);

-- Photos: User folder isolation in storage
CREATE POLICY "photos_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'reports-photos' AND name ~ ('^' || auth.uid()::text || '/'));
```

**Security Considerations**:
- Trust scores server-side only (no client updates)
- Photo uploads restricted to user-specific folders
- Rate limiting via Supabase Edge Functions

**Alternatives Considered**:
- Application-level security: Rejected due to Zero Trust requirement
- Firebase Security Rules: Rejected due to Supabase commitment

---

## 4. PWA Offline Strategies

**Decision**: Service Worker with Cache-First strategy for maps, Network-First for reports
**Rationale**:
- Maps data changes infrequently, benefits from aggressive caching
- Reports need real-time accuracy but must work offline
- Queue-based sync for offline report submissions

**Service Worker Strategy**:
```javascript
// Cache Strategy Implementation
- App Shell: Cache-First (HTML, CSS, JS bundles)
- Map Tiles: Cache-First with 7-day expiry
- API Data: Network-First with 5-minute cache fallback
- User Reports: Queue offline submissions, sync on reconnect
```

**Offline Queue Pattern**:
- IndexedDB for offline report storage
- Background sync for automatic submission when online
- Progressive enhancement: core functionality works offline

**Performance Targets**:
- Initial cache: <5MB for core functionality
- Offline-first load: <1s for cached content
- Sync queue: Handle 100+ offline reports

**Alternatives Considered**:
- Network-Only: Rejected due to offline requirement
- Cache-Only: Rejected due to real-time data needs

---

## 5. Hebrew/RTL Implementation

**Decision**: Tailwind CSS with logical properties and Next.js i18n
**Rationale**:
- Native RTL support without external dependencies
- Logical CSS properties align with constitutional requirements
- Noto Sans Hebrew font for optimal Hebrew rendering

**Implementation Approach**:
```css
/* Logical Properties Pattern */
.card {
  margin-inline-start: 1rem; /* Not margin-left */
  padding-inline: 1rem;      /* Not padding-left/right */
  border-inline-start: 2px solid; /* Not border-left */
}

/* RTL-aware positioning */
.icon {
  transform: rtl:scale(-1, 1); /* Mirror icons in RTL */
}
```

**Next.js Configuration**:
- `next-i18next` for translation management
- `dir="rtl"` attribute on HTML element
- Custom CSS-in-JS for dynamic RTL switching

**Typography**:
- Primary: Noto Sans Hebrew (Google Fonts)
- Fallback: system Hebrew fonts
- Line-height: 1.5 for optimal readability

**Alternatives Considered**:
- react-rtl: Rejected due to unnecessary complexity
- Manual CSS transforms: Rejected due to maintenance overhead

---

## 6. Real-time Subscriptions

**Decision**: Supabase Real-time with selective table subscriptions
**Rationale**:
- Native PostgreSQL change detection via logical replication
- Selective subscriptions reduce bandwidth and battery usage
- RLS-secured real-time data access

**Subscription Strategy**:
```javascript
// Map Pin Updates - Subscribe to places table changes
const subscription = supabase
  .channel('places-changes')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'places',
    filter: `location=in.(${mapBounds})`
  }, handlePlaceUpdate)
  .subscribe()

// Report Submissions - Subscribe to new reports only
const reportSub = supabase
  .channel('new-reports')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'reports'
  }, handleNewReport)
  .subscribe()
```

**Performance Optimization**:
- Geographic filtering to reduce unnecessary updates
- Debounced UI updates to prevent flicker
- Optimistic UI updates for user's own submissions

**Alternatives Considered**:
- WebSocket polling: Rejected due to battery impact
- Server-Sent Events: Rejected due to Supabase integration benefits

---

## 7. Trust Scoring Algorithms

**Decision**: Weighted aggregation with time decay and user reputation
**Rationale**:
- Democratic approach values community input
- Recent reports weighted higher than historical data
- User reputation prevents gaming the system

**Scoring Algorithm**:
```sql
-- Confidence Score Calculation
SELECT
  place_id,
  SUM(
    CASE status
      WHEN 'accessible' THEN 1.0
      WHEN 'partial' THEN 0.5
      WHEN 'not_accessible' THEN 0.0
    END *
    user_trust_score *
    EXP(-EXTRACT(EPOCH FROM (NOW() - created_at)) / 2592000) -- 30-day decay
  ) / SUM(user_trust_score) as confidence_score
FROM reports r
JOIN users u ON r.user_id = u.id
GROUP BY place_id;
```

**Trust Score Components**:
- Account age: 20% weight (established users more trusted)
- Report count: 30% weight (experienced reporters)
- Verification status: 30% weight (official audits)
- Community feedback: 20% weight (peer validation)

**Gaming Prevention**:
- Rate limiting on report submissions
- Pattern detection for suspicious activity
- Human moderation queue for flagged content

**Alternatives Considered**:
- Simple voting: Rejected due to gaming vulnerability
- ML-based scoring: Rejected due to complexity and data requirements

---

## 8. Accessibility Testing Tools

**Decision**: axe-core integration with Playwright for automated WCAG compliance
**Rationale**:
- Industry standard for accessibility testing
- Seamless integration with existing E2E test suite
- Covers WCAG 2.1 AA requirements comprehensively

**Testing Setup**:
```javascript
// Playwright + axe-core integration
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Map interface accessibility', async ({ page }) => {
  await page.goto('/');

  const accessibilityScanResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();

  expect(accessibilityScanResults.violations).toEqual([]);
});
```

**Testing Coverage**:
- Color contrast verification (≥4.5:1 ratio)
- Touch target size validation (≥48×48px)
- Keyboard navigation testing
- Screen reader compatibility
- RTL layout accessibility

**CI Integration**:
- Automated accessibility checks on every PR
- Performance budget enforcement via Lighthouse CI
- Visual regression testing for RTL layouts

**Alternatives Considered**:
- WAVE: Rejected due to limited automation capabilities
- Pa11y: Rejected due to less comprehensive WCAG coverage

---

## Implementation Dependencies

Based on research findings, the following technology stack is confirmed:

**Core Framework**: Next.js 14 with App Router
**Database**: Supabase PostgreSQL with PostGIS
**Map Engine**: Mapbox GL JS v2.x
**Styling**: Tailwind CSS with logical properties
**Testing**: Vitest + Playwright + axe-core
**PWA**: Native Service Worker implementation
**I18n**: Next.js i18n with Hebrew/RTL support

**No additional research required** - all technical decisions are documented and justified.

---

**Phase 0 Status**: ✅ Complete - All research consolidated, no NEEDS CLARIFICATION remaining