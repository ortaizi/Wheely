# Quickstart: Rolly MVP Development

**Date**: 2025-09-21 | **Feature**: Wheelchair Accessibility Platform

This quickstart guide validates the complete Rolly MVP implementation by walking through all core user stories and technical functionality.

## Prerequisites

Before starting, ensure you have:

- [ ] Node.js 18.17+ installed
- [ ] Supabase CLI installed (`npm install -g supabase`)
- [ ] Mapbox account with API token
- [ ] Git repository initialized

## Environment Setup

### 1. Install Dependencies

```bash
# Install core dependencies
npm install next@14 react react-dom typescript
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs
npm install mapbox-gl @types/mapbox-gl
npm install tailwindcss postcss autoprefixer
npm install @headlessui/react @heroicons/react
npm install dompurify @types/dompurify
npm install workbox-webpack-plugin

# Install development dependencies
npm install -D @types/node @types/react @types/react-dom
npm install -D vitest @vitejs/plugin-react
npm install -D playwright @playwright/test
npm install -D @axe-core/playwright
npm install -D prettier eslint eslint-config-next
```

### 2. Configure Environment Variables

```bash
# Copy environment template
cp .env.example .env.local

# Edit .env.local with your credentials
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_MAPBOX_TOKEN=your_mapbox_access_token
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
```

### 3. Initialize Supabase

```bash
# Initialize Supabase project
npx supabase init

# Start local Supabase (enables MCP integration)
npx supabase start

# Note the local database URL for MCP:
# postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

### 4. Deploy Database Schema

```bash
# Create migration from data model
npx supabase migration new initial_schema

# Copy the DDL from data-model.md to the migration file
# Then apply migrations
npx supabase db reset
```

## Core User Story Validation

### Story 1: Map Discovery & Place Viewing

**Scenario**: Dana opens the app to find wheelchair accessible cafes nearby.

**Steps to Validate**:

1. **Start Development Server**
   ```bash
   npm run dev
   ```

2. **Open Browser** to `http://localhost:3000`

3. **Verify Map Interface**
   - [ ] Map loads within 2 seconds
   - [ ] Current location detected (or defaults to Tel Aviv)
   - [ ] Accessibility pins visible with color-blind safe indicators:
     - [ ] Trustworthy Teal (#008080) for accessible places
     - [ ] Cautionary Orange (#FF7F50) for partial accessibility
     - [ ] Alerting Red (#CD5C5C) for not accessible
   - [ ] Each pin shows shape + icon combination (not just color)

4. **Test Place Details**
   - [ ] Click on any map pin
   - [ ] Place detail card opens with progressive disclosure
   - [ ] Essential accessibility info shown first
   - [ ] Trust badge displayed (Community/Verified)
   - [ ] Recent reports and photos visible
   - [ ] Distance from user location calculated

5. **Test Filtering**
   - [ ] Apply "Fully Accessible Only" filter
   - [ ] Map updates dynamically to show only green pins
   - [ ] Filter by category (cafe, hospital, etc.)
   - [ ] Search by place name works correctly

**Expected Performance**:
- Map load: < 2 seconds
- Filter application: < 1 second
- Smooth transitions between states

### Story 2: Hebrew/RTL Interface

**Scenario**: Hebrew-speaking user navigates the interface.

**Steps to Validate**:

1. **Set Browser Language** to Hebrew (he-IL)

2. **Verify RTL Layout**
   - [ ] Text flows right-to-left
   - [ ] Navigation menu aligned to right
   - [ ] Map controls mirrored appropriately
   - [ ] Icons flipped where culturally appropriate

3. **Test Typography**
   - [ ] Noto Sans Hebrew font loads correctly
   - [ ] Text remains readable at all sizes
   - [ ] Line spacing optimized for Hebrew text

4. **Verify Translations**
   - [ ] All interface elements in Hebrew
   - [ ] Place categories in Hebrew
   - [ ] Error messages in Hebrew
   - [ ] Success confirmations in Hebrew

**Accessibility Check**:
- [ ] Screen reader works with Hebrew content
- [ ] Keyboard navigation follows RTL patterns
- [ ] High contrast mode compatible

### Story 3: Accessibility Report Submission

**Scenario**: User reports accessibility status for a cafe they just visited.

**Steps to Validate**:

1. **Authentication Setup**
   ```bash
   # Ensure Supabase Auth is configured
   # Test with Google OAuth or email authentication
   ```

2. **Submit Report Flow**
   - [ ] Click "Report Update" on place detail
   - [ ] Report form opens with 3 steps or less
   - [ ] Select accessibility status (accessible/partial/not accessible)
   - [ ] Add optional note (max 500 characters)
   - [ ] Upload photo (JPEG/PNG, max 5MB)

3. **Verify Security**
   - [ ] User can only submit one report per place per day
   - [ ] Note content sanitized (XSS prevention)
   - [ ] Photo uploads to user-specific folder
   - [ ] RLS policies prevent data tampering

4. **Real-time Updates**
   - [ ] Report submission completes within 1 second
   - [ ] Map pin updates immediately for user
   - [ ] Other users see update within 3 seconds
   - [ ] Place confidence score recalculated
   - [ ] Hebrew success message displayed

**Trust Score Validation**:
- [ ] User trust score affects report weighting
- [ ] Verified users have higher impact
- [ ] Time decay applied to older reports

### Story 4: Offline Functionality (PWA)

**Scenario**: User loses internet connection but continues using the app.

**Steps to Validate**:

1. **Install PWA**
   - [ ] "Install App" prompt appears in browser
   - [ ] App installs with proper manifest
   - [ ] Launches in full-screen mode
   - [ ] App icon appears on device

2. **Test Offline Capabilities**
   ```bash
   # In browser dev tools, set network to offline
   ```
   - [ ] Previously loaded map areas remain accessible
   - [ ] Place details cached and viewable
   - [ ] Clear offline indicator shown
   - [ ] Core functionality works without network

3. **Offline Report Submission**
   - [ ] User can submit report while offline
   - [ ] Report queued for sync
   - [ ] Queue status visible to user
   - [ ] Automatic sync when connection restored

4. **Service Worker Functionality**
   - [ ] App shell cached on first visit
   - [ ] Map tiles cached for offline use
   - [ ] Background sync works correctly
   - [ ] Cache updates don't break user experience

**Performance Targets**:
- [ ] Initial cache: < 5MB
- [ ] Offline-first load: < 1 second
- [ ] Sync completion: < 3 seconds after reconnection

### Story 5: Data Accuracy & Trust System

**Scenario**: Multiple users report conflicting accessibility information.

**Steps to Validate**:

1. **Create Test Users** with different trust scores
   ```sql
   -- Create test users with varying trust levels
   INSERT INTO users (email, trust_score, verified) VALUES
   ('new.user@test.com', 1.0, false),
   ('experienced@test.com', 2.0, false),
   ('verified@test.com', 2.5, true);
   ```

2. **Submit Conflicting Reports**
   - [ ] New user reports place as "not accessible"
   - [ ] Experienced user reports same place as "accessible"
   - [ ] Verified user reports same place as "partial"

3. **Verify Trust Weighting**
   - [ ] Place status reflects weighted consensus
   - [ ] More recent reports weighted higher
   - [ ] Verified users have greater impact
   - [ ] Confidence score calculated correctly

4. **Test Gaming Prevention**
   - [ ] Rate limiting prevents spam reports
   - [ ] Pattern detection flags suspicious activity
   - [ ] Abuse reporting mechanism works
   - [ ] Human moderation queue functions

## Security Validation

### 1. Row Level Security (RLS)

```sql
-- Test RLS policies
SET ROLE authenticated;
SET request.jwt.claims TO '{"sub":"user-1-uuid","role":"authenticated"}';

-- Should succeed: User can read all places
SELECT * FROM places LIMIT 1;

-- Should succeed: User can insert own report
INSERT INTO reports (place_id, user_id, status) VALUES
  ('place-uuid', 'user-1-uuid', 'accessible');

-- Should fail: User cannot insert report for another user
INSERT INTO reports (place_id, user_id, status) VALUES
  ('place-uuid', 'user-2-uuid', 'accessible');

-- Should fail: User cannot modify trust score
UPDATE users SET trust_score = 5.0 WHERE id = 'user-1-uuid';
```

### 2. Input Validation

```bash
# Test XSS prevention
curl -X POST localhost:3000/api/reports \
  -H "Content-Type: application/json" \
  -d '{"note":"<script>alert(\"xss\")</script>","status":"accessible"}'

# Should return sanitized note without script tags
```

### 3. File Upload Security

```bash
# Test file type validation
# Should reject: executable files, oversized files
# Should accept: JPEG/PNG under 5MB with proper MIME types
```

## Performance & Accessibility Testing

### 1. Lighthouse CI

```bash
# Install Lighthouse CI
npm install -g @lhci/cli

# Run performance audit
lhci autorun

# Verify scores:
# - Performance: 90+
# - Accessibility: 90+
# - Best Practices: 90+
# - SEO: 90+
# - PWA: 90+
```

### 2. WCAG Compliance

```bash
# Run accessibility tests
npm run test:a11y

# Should verify:
# - Color contrast ≥4.5:1 ratio
# - Touch targets ≥48×48px
# - Keyboard navigation
# - Screen reader compatibility
# - ARIA labels and roles
```

### 3. RTL Testing

```bash
# Visual regression test for RTL layouts
npm run test:rtl

# Should verify:
# - No layout breaks in RTL mode
# - Icons properly mirrored
# - Text alignment correct
# - Navigation patterns work
```

## API Testing

### 1. Contract Validation

```bash
# Test API endpoints match OpenAPI spec
npm run test:contracts

# Validate:
# - Request/response schemas
# - Authentication requirements
# - Error handling
# - Rate limiting
```

### 2. Real-time Functionality

```javascript
// Test Supabase real-time subscriptions
const subscription = supabase
  .channel('place-updates')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'places'
  }, (payload) => {
    console.log('Place updated:', payload);
    // Should receive updates within 3 seconds
  })
  .subscribe();
```

## Production Readiness Checklist

### 1. Environment Configuration

- [ ] Production Supabase project configured
- [ ] Mapbox production token set
- [ ] CDN configured for static assets
- [ ] Domain and SSL certificate configured

### 2. Security Hardening

- [ ] All RLS policies enabled and tested
- [ ] Rate limiting configured
- [ ] CORS policies restrictive
- [ ] Security headers implemented
- [ ] Audit logging enabled

### 3. Performance Optimization

- [ ] Bundle size optimized (< 200KB initial)
- [ ] Images optimized and compressed
- [ ] Caching strategies implemented
- [ ] CDN for global performance

### 4. Monitoring & Observability

- [ ] Error tracking (Sentry) configured
- [ ] Analytics (Mixpanel) implemented
- [ ] Performance monitoring enabled
- [ ] Uptime monitoring configured

## Troubleshooting

### Common Issues

1. **Map not loading**
   - Check Mapbox token validity
   - Verify CORS settings
   - Check browser console for errors

2. **Authentication failing**
   - Verify Supabase configuration
   - Check RLS policies
   - Validate JWT tokens

3. **Offline functionality not working**
   - Check service worker registration
   - Verify cache configuration
   - Test in supported browsers

4. **Hebrew/RTL issues**
   - Verify font loading
   - Check CSS logical properties
   - Test with actual Hebrew content

### Performance Issues

1. **Slow map loading**
   - Check network conditions
   - Verify PostGIS indexes
   - Optimize proximity queries

2. **Poor real-time performance**
   - Check subscription filters
   - Verify RLS policy efficiency
   - Monitor database connections

## Next Steps

After completing quickstart validation:

1. **Run Full Test Suite**
   ```bash
   npm run test        # Unit tests
   npm run test:e2e    # End-to-end tests
   npm run test:a11y   # Accessibility tests
   npm run test:perf   # Performance tests
   ```

2. **Deploy to Staging**
   ```bash
   npm run build
   npm run deploy:staging
   ```

3. **User Acceptance Testing**
   - Test with real wheelchair users
   - Validate Hebrew content with native speakers
   - Verify accessibility with assistive technologies

4. **Production Deployment**
   ```bash
   npm run deploy:production
   ```

---

**Quickstart Status**: Ready for validation - All core user stories and technical requirements testable