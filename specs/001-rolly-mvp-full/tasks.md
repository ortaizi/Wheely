# Tasks: Rolly MVP - Wheelchair Accessibility Platform

**Input**: Design documents from `/specs/001-rolly-mvp-full/`
**Prerequisites**: research.md, data-model.md, contracts/, quickstart.md

## Execution Flow Summary
Based on research.md: Next.js 14 + Supabase + Mapbox + PWA architecture
Entities from data-model.md: User, Place, Report, Category, Photo
API contracts: 6 REST endpoints + 6 Supabase RPC functions
User stories: Map discovery, Hebrew/RTL, report submission, offline PWA, trust system

## Phase 3.1: Project Setup & Dependencies

- [x] T001 Initialize Next.js 14 project with TypeScript and App Router structure
- [x] T002 [P] Install core dependencies: Supabase, Mapbox GL JS, Tailwind CSS, PWA packages
- [x] T003 [P] Configure environment variables in .env.local per security requirements
- [x] T004 [P] Set up ESLint, Prettier, and TypeScript configuration
- [x] T005 [P] Initialize Supabase local development with PostGIS extension
- [x] T006 Configure Tailwind CSS with Hebrew/RTL support and logical properties

## Phase 3.2: Database Schema & Security (TDD Setup)

- [x] T007 [P] Create initial database migration in supabase/migrations/001_initial_schema.sql
- [x] T008 [P] Implement RLS policies for all tables per security requirements
- [x] T009 [P] Create Supabase RPC functions from contracts/supabase-rpc.sql
- [x] T010 [P] Set up database triggers for confidence score calculation
- [x] T011 Seed categories table with Hebrew/English place types

## Phase 3.3: Contract Tests First (MUST FAIL BEFORE IMPLEMENTATION)

**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

- [x] T012 [P] Contract test GET /api/places in tests/api/places.test.ts
- [x] T013 [P] Contract test GET /api/places/{id} in tests/api/place-details.test.ts
- [x] T014 [P] Contract test POST /api/reports in tests/api/reports.test.ts
- [x] T015 [P] Contract test POST /api/reports/{id}/photos in tests/api/photo-upload.test.ts
- [x] T016 [P] Contract test GET /api/categories in tests/api/categories.test.ts
- [x] T017 [P] Contract test GET /api/user/profile in tests/api/user-profile.test.ts

## Phase 3.4: Integration Tests (User Stories)

**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

- [x] T018 [P] Integration test: Map discovery & place viewing in tests/e2e/map-discovery.spec.ts
- [x] T019 [P] Integration test: Hebrew/RTL interface in tests/e2e/hebrew-rtl.spec.ts
- [x] T020 [P] Integration test: Report submission flow in tests/e2e/report-submission.spec.ts
- [x] T021 [P] Integration test: PWA offline functionality in tests/e2e/pwa-offline.spec.ts
- [x] T022 [P] Integration test: Trust system & data accuracy in tests/e2e/trust-system.spec.ts

## Phase 3.5: Core Data Models (ONLY after tests are failing)

- [x] T023 [P] User model with trust scoring in lib/types/user.ts
- [x] T024 [P] Place model with PostGIS coordinates in lib/types/place.ts
- [x] T025 [P] Report model with validation in lib/types/report.ts
- [x] T026 [P] Category model with Hebrew/English names in lib/types/category.ts
- [x] T027 [P] Photo model with storage security in lib/types/photo.ts

## Phase 3.6: Authentication & Security

- [x] T028 Implement NextAuth.js configuration in lib/auth/config.ts
- [x] T029 Create authentication middleware in middleware.ts
- [x] T030 Set up RLS helper functions in lib/supabase/rls.ts
- [x] T031 Implement input sanitization utilities in lib/utils/security.ts

## Phase 3.7: Core Services Layer

- [x] T032 [P] PlaceService with proximity queries in lib/services/place-service.ts
- [x] T033 [P] ReportService with trust scoring in lib/services/report-service.ts
- [x] T034 [P] UserService with profile management in lib/services/user-service.ts
- [x] T035 [P] PhotoService with secure upload in lib/services/photo-service.ts
- [x] T036 [P] CategoryService for place types in lib/services/category-service.ts

## Phase 3.8: API Route Implementation

- [x] T037 GET /api/places endpoint with geospatial filtering in app/api/places/route.ts
- [x] T038 GET /api/places/[id] endpoint with detailed info in app/api/places/[id]/route.ts
- [x] T039 POST /api/reports endpoint with validation in app/api/reports/route.ts
- [x] T040 POST /api/reports/[id]/photos endpoint in app/api/reports/[id]/photos/route.ts
- [x] T041 GET /api/categories endpoint in app/api/categories/route.ts
- [x] T042 GET /api/user/profile endpoint in app/api/user/profile/route.ts

## Phase 3.9: Map Integration & UI Components

- [x] T043 [P] MapboxMap component with accessibility overlays in components/map/MapboxMap.tsx
- [x] T044 [P] PlaceMarker component with color-blind safe design in components/map/PlaceMarker.tsx
- [x] T045 [P] PlaceDetails component with progressive disclosure in components/places/PlaceDetails.tsx
- [x] T046 [P] ReportForm component with photo upload in components/reports/ReportForm.tsx
- [x] T047 [P] FilterControls component for accessibility status in components/map/FilterControls.tsx

## Phase 3.10: Hebrew/RTL Support & Accessibility

- [x] T048 Configure Next.js i18n with Hebrew locale in next.config.js
- [x] T049 [P] Hebrew translations file in locales/he.json
- [x] T050 [P] RTL-aware layout components in components/layout/RTLLayout.tsx
- [x] T051 [P] Implement Noto Sans Hebrew font loading in app/layout.tsx
- [x] T052 Accessibility testing setup with axe-core in tests/accessibility/

## Phase 3.11: PWA & Offline Functionality

- [x] T053 [P] PWA manifest configuration in public/manifest.json
- [x] T054 [P] Service Worker with caching strategies in public/sw.js
- [x] T055 [P] Offline queue for reports in lib/offline/report-queue.ts
- [x] T056 [P] Background sync implementation in lib/offline/background-sync.ts
- [x] T057 PWA installation prompt component in components/pwa/InstallPrompt.tsx

## Phase 3.12: Page Implementation

- [x] T058 Main map page with place discovery in app/page.tsx
- [x] T059 Place detail page in app/places/[id]/page.tsx
- [x] T060 User profile page in app/profile/page.tsx
- [x] T061 Report submission page in app/reports/new/page.tsx
- [x] T062 Error and loading pages in app/error.tsx and app/loading.tsx

## Phase 3.13: Real-time Features

- [x] T063 [P] Supabase real-time subscriptions in lib/realtime/subscriptions.ts
- [x] T064 [P] Real-time place updates hook in hooks/useRealtimePlaces.ts
- [x] T065 [P] Optimistic UI updates in hooks/useOptimisticReports.ts

## Phase 3.14: Performance & Security Hardening

- [x] T066 [P] Bundle optimization and code splitting configuration
- [x] T067 [P] Image optimization for map markers and photos
- [x] T068 [P] Rate limiting middleware in lib/middleware/rate-limit.ts
- [x] T069 [P] Content Security Policy headers in next.config.js
- [x] T070 Performance monitoring setup with Web Vitals

## Phase 3.15: Testing & Quality Assurance

- [x] T071 [P] Unit tests for trust scoring algorithm in tests/unit/trust-scoring.test.ts
- [x] T072 [P] Unit tests for geospatial calculations in tests/unit/geospatial.test.ts
- [x] T073 [P] Security tests for RLS policies in tests/security/rls-policies.test.ts
- [x] T074 [P] Accessibility compliance tests in tests/accessibility/wcag.test.ts
- [x] T075 [P] Performance tests with Lighthouse CI in tests/performance/lighthouse.test.ts

## Phase 3.16: Production Readiness

- [x] T076 [P] Environment-specific configuration for staging/production
- [x] T077 [P] Error tracking setup with Sentry
- [x] T078 [P] Analytics implementation with Mixpanel
- [x] T079 [P] Monitoring and observability setup
- [x] T080 Final deployment configuration and CI/CD pipeline

## Dependencies

**Critical Path Dependencies:**
- Setup (T001-T006) → Database (T007-T011) → Tests (T012-T022) → Implementation (T023+)
- Tests T012-T022 MUST be written and failing before any implementation tasks
- Database schema (T007-T011) blocks all service layer tasks (T032-T036)
- Services (T032-T036) block API routes (T037-T042)
- Models (T023-T027) block all UI components (T043-T047)
- Authentication (T028-T031) blocks user-related features (T034, T042, T060)
- Map integration (T043-T044) blocks page implementation (T058-T061)

**Blocking Relationships:**
- T007 → T032, T033, T034, T035, T036 (database schema blocks services)
- T023-T027 → T043-T047 (models block UI components)
- T028-T031 → T039, T042, T060, T061 (auth blocks protected features)
- T032-T036 → T037-T042 (services block API routes)
- T043-T047 → T058-T062 (components block pages)

## Parallel Execution Examples

**Phase 3.2 - Database Setup (can run together):**
```bash
Task: "Create initial database migration in supabase/migrations/001_initial_schema.sql"
Task: "Implement RLS policies for all tables per security requirements"
Task: "Create Supabase RPC functions from contracts/supabase-rpc.sql"
Task: "Set up database triggers for confidence score calculation"
```

**Phase 3.3 - Contract Tests (can run together):**
```bash
Task: "Contract test GET /api/places in tests/api/places.test.ts"
Task: "Contract test GET /api/places/{id} in tests/api/place-details.test.ts"
Task: "Contract test POST /api/reports in tests/api/reports.test.ts"
Task: "Contract test POST /api/reports/{id}/photos in tests/api/photo-upload.test.ts"
```

**Phase 3.5 - Data Models (can run together):**
```bash
Task: "User model with trust scoring in lib/types/user.ts"
Task: "Place model with PostGIS coordinates in lib/types/place.ts"
Task: "Report model with validation in lib/types/report.ts"
Task: "Category model with Hebrew/English names in lib/types/category.ts"
Task: "Photo model with storage security in lib/types/photo.ts"
```

## Validation Checklist

**Contract Coverage:**
- [x] GET /api/places → T012, T037
- [x] GET /api/places/{id} → T013, T038
- [x] POST /api/reports → T014, T039
- [x] POST /api/reports/{id}/photos → T015, T040
- [x] GET /api/categories → T016, T041
- [x] GET /api/user/profile → T017, T042

**Entity Coverage:**
- [x] User → T023 (model), T034 (service), T042 (API)
- [x] Place → T024 (model), T032 (service), T037-T038 (API)
- [x] Report → T025 (model), T033 (service), T039 (API)
- [x] Category → T026 (model), T036 (service), T041 (API)
- [x] Photo → T027 (model), T035 (service), T040 (API)

**User Story Coverage:**
- [x] Map discovery → T018, T043-T045, T058
- [x] Hebrew/RTL → T019, T048-T051
- [x] Report submission → T020, T046, T061
- [x] PWA offline → T021, T053-T057
- [x] Trust system → T022, T033, T071

**Security Requirements:**
- [x] RLS policies → T008, T073
- [x] Input sanitization → T031
- [x] Rate limiting → T068
- [x] CSP headers → T069
- [x] Photo security → T035, T040

## Notes

- **Test-First Approach**: Tasks T012-T022 MUST fail before implementing any features
- **Hebrew/RTL Priority**: All UI components must support RTL from the start
- **Security Critical**: RLS policies and input validation are non-negotiable
- **Performance Targets**: Sub-3s load times, 90+ Lighthouse scores
- **Accessibility First**: WCAG 2.1 AA compliance throughout development
- **PWA Requirements**: Offline functionality for core features
- **Real-time Updates**: Live map updates within 3 seconds

This task breakdown follows the constitutional principles of accessibility-first development, test-driven development, and Hebrew/RTL support while maintaining the security and performance requirements outlined in the specification documents.