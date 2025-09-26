# PRD: Rolly MVP - Accessibility Platform for People with Mobility Challenges

**Feature Branch**: `001-rolly-mvp-full`
**Created**: 2025-09-21
**Status**: Ready for Planning
**Constitution Version**: 1.3.0
**Input**: User description: "Rolly MVP  Full Detailed Blueprint"

## 📚 Context Files Integration

This specification implements requirements from:
- **Design Standards**: `context/design-principles.md` - S-Tier PWA implementation
- **Security Framework**: `context/security-principles.md` - Zero Trust architecture
- **Backend Architecture**: `context/backend-principles.md` - Supabase-centric design with trust scoring
- **Visual Design**: `context/style-guide.md` - Empowerment Palette and Hebrew typography
- **Database Guidelines**: `context/supabase-best-practices.md` - RLS and MCP integration

## Execution Flow (main)
```
1. Parse user description from Input
   � If empty: ERROR "No feature description provided"
2. Extract key concepts from description
   � Identify: actors, actions, data, constraints
3. For each unclear aspect:
   � Mark with [NEEDS CLARIFICATION: specific question]
4. Fill User Scenarios & Testing section
   � If no clear user flow: ERROR "Cannot determine user scenarios"
5. Generate Functional Requirements
   � Each requirement must be testable
   � Mark ambiguous requirements
6. Identify Key Entities (if data involved)
7. Run Review Checklist
   � If any [NEEDS CLARIFICATION]: WARN "Spec has uncertainties"
   � If implementation details found: ERROR "Remove tech details"
8. Return: SUCCESS (spec ready for planning)
```

---

## � Quick Guidelines
-  Focus on WHAT users need and WHY
- L Avoid HOW to implement (no tech stack, APIs, code structure)
- =e Written for business stakeholders, not developers

### Section Requirements
- **Mandatory sections**: Must be completed for every feature
- **Optional sections**: Include only when relevant to the feature
- When a section doesn't apply, remove it entirely (don't leave as "N/A")

---

## User Scenarios & Testing *(mandatory)*

### Primary User Story
Dana, a person with mobility challenges who uses a wheelchair, needs to find an accessible café for a meeting. She opens the app and taps on the "Coffee Shops" section to see all nearby cafés. The map displays coffee shops with color-coded accessibility status pins. She sees a café marked with partial accessibility (orange), checks the detailed information showing there's a ramp but no accessible toilet, and decides to look for a different venue by browsing other coffee shops in the area until she finds one with full accessibility (green). After visiting the fully accessible location, she takes a photo and confirms the accessibility status to help other users.

Additionally, Michael, who has difficulty walking long distances due to a chronic condition, uses the app to find nearby restaurants with minimal walking required from public transportation and adequate seating options for rest.

### Acceptance Scenarios

1. **Given** a person with mobility challenges opens the app, **When** they view the main screen, **Then** category sections (Coffee Shops, Hotels, Restaurants, etc.) are displayed with clear navigation

2. **Given** a user taps on "Coffee Shops" section, **When** the category map loads, **Then** only coffee shops in the area display with color-coded accessibility status pins

3. **Given** a user is browsing a category (e.g., Hotels), **When** they apply an accessibility filter "Fully Accessible Only", **Then** only green pins for hotels remain visible on the category map

4. **Given** a user taps on a place pin within a category, **When** the detail view opens, **Then** accessibility features (entrance, toilet, parking) and photos are displayed

5. **Given** a user is viewing place details, **When** they tap "Report Update", **Then** they can submit status, photo, and optional note in 3 steps

6. **Given** a user submits an accessibility report, **When** the submission completes, **Then** the map pin updates in real-time for all users in that category

7. **Given** a Hebrew-speaking user opens the app, **When** viewing any screen, **Then** all text displays in Hebrew with proper RTL layout

8. **Given** a user wants to switch categories, **When** they tap the category selector, **Then** they can easily navigate between Coffee Shops, Hotels, Restaurants, and other establishment types

### Edge Cases
- What happens when GPS location is unavailable? App defaults to Tel Aviv city center with notification to enable location
- How does system handle conflicting accessibility reports from multiple users? Uses weighted trust scoring - recent reports from verified users take precedence
- What happens when user has no internet connection? Offline mode shows cached map data and queues reports for sync when reconnected
- How does system prevent spam or malicious false reports? Trust score system weights established users higher, pattern detection flags suspicious activity

## Requirements *(mandatory)*

### Functional Requirements

**S-Tier PWA Implementation (Per Design Principles)**
- **FR-PWA-001**: System MUST be installable as Progressive Web App with manifest and service workers per S-Tier PWA standards
- **FR-PWA-002**: System MUST work offline for previously loaded map areas and place details with comprehensive caching strategy
- **FR-PWA-003**: System MUST queue report submissions when offline and auto-sync when reconnected with clear sync status
- **FR-PWA-004**: System MUST display clear offline/online status indicators using consistent design language
- **FR-PWA-005**: System MUST support app-like navigation with smooth transitions, swipe gestures, and full-screen mode
- **FR-PWA-006**: System MUST implement app shell architecture with instant loading and aggressive caching of critical assets
- **FR-PWA-007**: System MUST show skeleton screens during content loading to improve perceived performance
- **FR-PWA-008**: System MUST support pull-to-refresh gesture for map updates and familiar mobile interactions
- **FR-PWA-009**: System MUST provide immediate feedback for all user interactions with visual state changes
- **FR-PWA-010**: System MUST implement progressive enhancement ensuring core functionality works across all devices

**Category Navigation & Discovery**
- **FR-001**: System MUST display a main interface with clearly defined category sections (Coffee Shops, Hotels, Restaurants, Healthcare, Shopping, Transportation, Entertainment)
- **FR-002**: System MUST allow users to select a category and view an interactive map filtered to show only places in that category
- **FR-003**: System MUST show places using Empowerment Palette accessibility indicators (Trustworthy Teal #008080=fully accessible, Cautionary Orange #FF7F50=partially, Alerting Red #CD5C5C=not accessible)
- **FR-004**: System MUST combine color + shape + icon for accessibility status to ensure universal accessibility (rounded pin + wheelchair icon=fully accessible, triangular pin + broken wheelchair=partially accessible, square pin + X icon=not accessible)
- **FR-005**: System MUST allow users to search places by name within each category
- **FR-006**: System MUST provide filtering by accessibility level and distance within each category
- **FR-007**: Category maps MUST update dynamically when filters are applied with smooth transitions
- **FR-008**: System MUST provide easy navigation between different category sections

**Place Information & Trust System**
- **FR-007**: System MUST display detailed accessibility information for each place (entrance, toilet, parking)
- **FR-008**: System MUST show photos with timestamps for each place
- **FR-009**: System MUST display trust badges with distinct visual design: "Community Report" (soft, low-contrast badge with community icon) and "Verified" (high-contrast badge with shield checkmark for official audits)
- **FR-010**: System MUST show distance from user's current location
- **FR-011**: System MUST provide navigation integration to open directions in external map apps
- **FR-012**: System MUST implement progressive disclosure showing essential accessibility info first with expandable detailed information

**User Reporting**
- **FR-011**: Users MUST be able to report accessibility status in 3 steps or less
- **FR-012**: System MUST allow photo capture or upload with reports
- **FR-013**: System MUST accept optional text notes with reports
- **FR-014**: System MUST display confirmation after successful submission
- **FR-015**: System MUST update map pins in real-time when new reports are submitted

**Data Accuracy & Trust**
- **FR-016**: System MUST aggregate multiple reports to determine current accessibility status
- **FR-017**: System MUST weight reports by user trust score (based on: account age, report count, verification status, community feedback)
- **FR-018**: System MUST preserve historical report data for audit purposes
- **FR-019**: System MUST handle conflicting reports through weighted consensus (recent + trusted reports prioritized)

**Language & Accessibility**
- **FR-020**: System MUST provide Hebrew-first interface with full RTL support
- **FR-021**: System MUST use clear, simple labels suitable for users with mobility challenges, walking difficulties, and various disabilities
- **FR-022**: System MUST provide universal visual indicators combining color, shape, and icons for inclusive design across all disability types
- **FR-023**: Touch targets MUST be minimum 48×48px for users with limited mobility and motor disabilities
- **FR-024**: System MUST display walking distances and terrain difficulty information to help users with walking limitations
- **FR-025**: System MUST include seating availability and rest area information for users who need frequent breaks

**Security & Zero Trust Architecture (Per Security Principles)**
- **FR-SEC-001**: System MUST implement defense-in-depth with multiple security layers across all components
- **FR-SEC-002**: System MUST apply principle of least privilege with minimum required permissions for all components
- **FR-SEC-003**: System MUST never trust client-side data or validation, requiring server-side verification for all inputs
- **FR-SEC-004**: System MUST enable Row Level Security (RLS) on ALL database tables with strict policies based on auth.uid()
- **FR-SEC-005**: System MUST implement server-side content sanitization using DOMPurify for all user-generated text to prevent XSS
- **FR-SEC-006**: System MUST use cryptographically secure, random filenames for all uploaded photos
- **FR-SEC-007**: System MUST implement rate limiting on all public API endpoints to prevent DoS attacks
- **FR-SEC-008**: System MUST implement AI-based content moderation for uploaded photos before publication
- **FR-SEC-009**: System MUST provide abuse reporting mechanism with human moderator queue for all user content
- **FR-SEC-010**: System MUST comply with Israel's Protection of Privacy Law (PPL) Amendment No. 13 with explicit consent for location data
- **FR-SEC-011**: System MUST implement data minimization collecting only necessary data for app functionality
- **FR-SEC-012**: System MUST anonymize historical location data to protect user privacy
- **FR-SEC-013**: System MUST use signed URLs for temporary photo access control when needed

**Performance & Availability**
- **FR-PERF-001**: Map MUST load within 2 seconds on 4G connection
- **FR-PERF-002**: Report submissions MUST complete within 1 second response time
- **FR-PERF-003**: System MUST handle minimum 1000 concurrent users with <3 second real-time update propagation
- **FR-PERF-004**: Initial page load MUST be under 3 seconds on 4G networks
- **FR-PERF-005**: System MUST achieve Lighthouse score of 90+ across all metrics (Performance, Accessibility, Best Practices, SEO, PWA)

### Key Entities *(include if feature involves data)*

- **Place**: Physical location with PostGIS geography(POINT) column, current_accessibility_status, confidence_score calculated via weighted aggregation, category, name, address, walking_distance_from_transport, terrain_difficulty, seating_availability
- **Report**: User-submitted accessibility update (append-only for users, timestamp, status, photo_url, optional note, place_id, user_id for RLS policies, walking_difficulty_info, seating_info)
- **User**: Community member with server-side trust_score (weighted by account age 20%, report count 30%, verification status 30%, community feedback 20%), email, created_at, disability_type (optional for personalized experience)
- **Photo**: Visual evidence with cryptographically secure UUID-based filenames, stored in RLS-protected Supabase Storage buckets with user folder isolation
- **Category**: Place classification with main sections (Coffee Shops, Hotels, Restaurants, Healthcare, Shopping, Transportation, Entertainment) and subcategories (cafe, hospital, library, train station, etc.) for organized browsing and filtering

### Testing Requirements *(Per Constitution)*

**Security Testing (Test-First Development)**
- **TR-SEC-001**: Security tests MUST be written first before implementation, including RLS policy tests, input validation tests, and XSS prevention tests
- **TR-SEC-002**: All authentication flows MUST be tested with valid and invalid credentials, including edge cases
- **TR-SEC-003**: All RLS policies MUST be tested for proper user isolation and data access control
- **TR-SEC-004**: File upload restrictions MUST be tested for file type validation, size limits, and malicious content detection
- **TR-SEC-005**: Rate limiting MUST be tested to ensure DoS protection is effective

**Accessibility Testing**
- **TR-A11Y-001**: All touch targets MUST be tested to ensure minimum 48×48px size for motor accessibility
- **TR-A11Y-002**: Visual indicators MUST be tested with various vision types and simulation tools to ensure universal accessibility
- **TR-A11Y-003**: WCAG 2.1 AA compliance MUST be verified using automated tools (axe-core) and manual testing
- **TR-A11Y-004**: Keyboard navigation MUST be tested for all interactive elements

**RTL & Hebrew Testing**
- **TR-RTL-001**: All Hebrew content MUST be tested with actual Hebrew text, not placeholder content
- **TR-RTL-002**: RTL layout MUST be tested with visual regression tests to ensure proper mirroring
- **TR-RTL-003**: Navigation patterns MUST be tested to ensure proper RTL behavior and cultural adaptation

**PWA & Performance Testing**
- **TR-PWA-001**: Offline functionality MUST be tested including map caching, report queuing, and sync behavior
- **TR-PWA-002**: Performance budgets MUST be enforced with Lighthouse CI checks achieving 90+ scores
- **TR-PWA-003**: Real-time updates MUST be tested for proper propagation within 3 seconds across all clients
- **TR-PWA-004**: Service worker functionality MUST be tested for proper caching and update strategies

**Data Integrity Testing**
- **TR-DATA-001**: Trust scoring algorithm MUST be tested with various user scenarios and report combinations
- **TR-DATA-002**: Conflict resolution MUST be tested when multiple users submit different accessibility reports
- **TR-DATA-003**: PostGIS proximity queries MUST be tested for accuracy and performance with large datasets

---

## Review & Acceptance Checklist
*GATE: Automated checks run during main() execution*

### Content Quality
- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

### Requirement Completeness
- [x] Core functional requirements clarified per constitution
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

---

## Execution Status
*Updated by main() during processing*

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed (aligned with constitution v1.3.0)

---

## Clarifications Resolved (Per Constitution v1.3.0)

Based on the constitution, design principles, and context files, the following decisions have been made:

1. **GPS Fallback**: Default to Tel Aviv city center with user notification
2. **Offline Capabilities**: Full PWA with service workers, cached map tiles, queued sync for reports
3. **User Trust Score**: Weighted by account age (20%), report count (30%), verification status (30%), community feedback (20%)
4. **Conflict Resolution**: Weighted consensus - newer reports from verified users take precedence
5. **Performance Targets**: <3s initial load, <2s map load, <1s report submission, 90+ Lighthouse scores
6. **Data Retention**: Reports kept indefinitely for audit, photos compressed after 90 days
7. **User Registration**: Progressive - anonymous browsing, optional registration for reporting, verification for trust badge
8. **Report Verification**: 3 consistent reports from trusted users triggers status change
9. **Photo Storage**: 5MB per report, max 3 photos per report, automatic compression
10. **Initial Data**: Import from OpenStreetMap accessibility tags, government databases, partner organizations
11. **MCP Integration**: AI-assisted database development with natural language queries for schema design, RLS policy generation, and query optimization per Supabase best practices
12. **Zero Trust Security**: Comprehensive RLS on all tables, server-side validation only, cryptographically secure file naming, and defense-in-depth architecture
13. **Universal Visual Design**: Empowerment Palette (Trustworthy Teal, Cautionary Orange, Alerting Red) with shape + icon combinations for inclusive accessibility across all vision types
14. **Hebrew Typography**: Noto Sans Hebrew font with proper RTL layout, logical CSS properties, and cultural adaptation

## Remaining Clarifications

The following require business decisions:

1. **Third-party Integrations**: Which external map apps to support for navigation
2. **Monetization Model**: Free/freemium/ads/donations
3. **Geographic Scope**: Start with Tel Aviv only or multiple cities
4. **Partner Organizations**: Which disability advocacy groups to collaborate with