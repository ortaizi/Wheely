<!--
Sync Impact Report
==================
Version change: 1.2.0 → 1.3.0 (Aligned with context files and added comprehensive references)
Modified principles:
  - Aligned all technical standards with context/design-principles.md
  - Integrated S-Tier security requirements from context/security-principles.md
  - Updated backend architecture to match context/backend-principles.md
  - Enhanced visual design with context/style-guide.md specifications
  - Synchronized Supabase workflows with context/supabase-best-practices.md
Added sections:
  - Context Files Reference section with detailed guidance
  - MCP Integration for AI-assisted development
  - Enhanced PWA requirements from design principles
  - Comprehensive security model from security principles
Removed sections: None
Templates requiring updates:
  ✅ plan-template.md - Context file references needed
  ✅ spec-template.md - S-Tier design requirements needed
  ✅ tasks-template.md - Context consultation tasks needed
  ✅ CLAUDE.md - Context file integration needed
Follow-up TODOs: Update all templates to reference context files
-->

# Rolly Constitution

## Core Principles

### I. Accessibility-First

All features must prioritize accessibility for users with mobility challenges. Design and UI components must follow WCAG 2.1 AA standards as minimum, with AAA preferred. All new functionality is evaluated for ease of use for wheelchair users. Touch targets must be at least 48×48px. Color alone must never convey meaning—use icons alongside colors (green check, orange warning, red cross). High contrast ratios (≥4.5:1 for normal text, ≥3:1 for large text) are mandatory.

**Rationale**: As a platform dedicated to helping people with mobility challenges navigate the world, accessibility is not just a feature but the core mission. Every decision must be evaluated through the lens of accessibility impact. Physical accessibility information must be paired with digital accessibility.

### II. Mobile-First & PWA Excellence

The app must be designed mobile-first with Progressive Web App capabilities as a core requirement. Implement service workers for offline functionality, Web App Manifest for installability, and app-like navigation patterns. Core features must work offline with automatic sync when connection restores. Use skeleton screens and perceived performance optimizations. Support native gestures (swipe, pull-to-refresh) and provide full-screen mode.

**Rationale**: Users need reliable access to accessibility information regardless of network conditions. PWA capabilities ensure the app works like a native app while maintaining web flexibility. Mobile-first ensures the primary use case (on-the-go navigation) is optimized.

### III. Map & Community-Centric

The core of the app is real-time, community-driven data on accessibility. Map pins must accurately represent the latest reported accessibility status with clear visual indicators. Reports from trusted users or verified sources take precedence in displayed data. Users must be able to contribute updates quickly and reliably, even offline. Progressive disclosure for place details—show essential info first, expand for more.

**Rationale**: The value of the platform comes from accurate, timely community data. Without community trust and participation, the map becomes useless for those who depend on it for daily navigation. Visual clarity prevents navigation mistakes.

### IV. Test-First & Data Accuracy (NON-NEGOTIABLE)

Unit tests and integration tests MUST be written before implementing features. Map data updates, filtering, and reporting flows must be fully tested. Data accuracy is enforced via validation, conflict resolution, and user reputation scoring. Visual regression tests for RTL layouts. Performance tests for PWA metrics. Accessibility audits automated in CI. Security tests for all data inputs and RLS policies.

**Rationale**: Incorrect accessibility information can have serious real-world consequences for users with mobility challenges. Test-first development ensures reliability and prevents regression of critical accessibility data. PWA performance directly impacts usability.

### V. Simple, Minimalist, RTL-Optimized Design with Modern Visual Language

UI must be intuitive and Hebrew-first, with complete RTL support using logical CSS properties (marginInlineStart, not marginLeft). Design follows the Heebo font family for optimal Hebrew + Latin readability. Each screen has a single primary purpose. Labels, buttons, and navigation should be simple, short, and actionable. Avoid unnecessary complexity; follow YAGNI principles. Minimize cognitive load through progressive disclosure and clear visual hierarchy.

**Visual Standards**: Follow the modern card-based layout system inspired by world-class platforms. Use 8px base unit spacing, rounded corners (12px radius), and clean grid systems. Implement triple encoding (color + shape + icon) for accessibility status indicators using the updated Empowerment Palette.

**Rationale**: The app serves Hebrew-speaking users in Israel. Complex interfaces create barriers for users who may already face physical challenges. Simplicity ensures the app remains accessible and usable under stress. RTL must be native, not an afterthought. Modern visual language builds trust and professionalism.

### VI. Performance & Offline-First

Initial load must be under 3 seconds on 4G networks. Implement aggressive caching strategies for maps and frequently accessed data. Lazy-load images and non-critical content. Network status must be clearly communicated. Offline report submission with queued sync. Service workers must handle network interruptions gracefully. Lighthouse score targets: 90+ across all metrics.

**Rationale**: Users rely on this app for critical navigation decisions. Performance issues or network dependencies can leave users stranded. Offline capability ensures the app remains useful in poor connectivity areas common in some locations.

### VII. Observability & Real-Time Feedback

Map pins and place details must reflect new reports within 3 seconds. All updates must be logged for audit and troubleshooting purposes. Implement structured logging for all reporting events. Provide immediate user feedback for all actions—loading states, success confirmations, error messages. Show sync status for offline submissions. Security events must be logged for audit.

**Rationale**: Users rely on real-time information to make navigation decisions. Immediate feedback confirms their contributions are valued and ensures the community sees the impact of their reports instantly. Trust requires transparency.

### VIII. Security-First & Zero Trust Architecture

Implement defense-in-depth with multiple security layers. Apply principle of least privilege—every component has minimum required permissions only. Never trust client-side data or validation. All authentication and authorization handled server-side. User-generated content must be sanitized to prevent XSS attacks. Implement comprehensive Row Level Security on all database tables. Protect against common threats (SQL injection, CSRF, clickjacking). Comply with Israel's Protection of Privacy Law (PPL) Amendment No. 13.

**Rationale**: The platform handles sensitive location data and photos from vulnerable users. A security breach could expose users to physical harm or privacy violations. Trust in the platform depends on robust security. Legal compliance is mandatory for operation in Israel.

## Technical Standards

### Technology Stack

**📖 Complete Details**: See `context/design-principles.md`, `context/backend-principles.md`, `context/security-principles.md`

- **Frontend**: Next.js 14 (App Router), S-Tier PWA implementation following `context/design-principles.md`
- **Backend**: Supabase-centric monolithic architecture per `context/backend-principles.md`
- **Database**: PostgreSQL with PostGIS for geospatial queries, RLS on ALL tables
- **Storage**: Supabase Storage with cryptographically secure filenames and RLS policies
- **Maps**: Mapbox API with accessibility overlays using Empowerment Palette from `context/style-guide.md`
- **PWA**: Service Workers, Web App Manifest, offline-first per S-Tier PWA requirements
- **Styling**: Tailwind CSS + Heebo font family, RTL-first design, logical CSS properties, modern card-based layouts with 8px base unit spacing
- **Security**: Zero Trust Architecture implementing `context/security-principles.md`
- **Testing**: Vitest, Playwright, accessibility audits, visual regression for RTL
- **Development**: MCP integration for AI-assisted database development per `context/supabase-best-practices.md`

### PWA Technical Requirements

**📖 S-Tier PWA Standards**: Follow complete implementation guide in `context/design-principles.md`

- **Mobile-First & App-Like**: Full-screen mode, smooth transitions, native gestures
- **Performance**: Sub-3-second loads, skeleton screens, lazy loading per design principles
- **Offline-First**: Service workers, background sync, offline report submission with queue
- **Touch Optimized**: 48×48px minimum targets, generous spacing for motor impairments
- **Visual Design**: Empowerment Palette colors (Teal Modern #008080, Emerald Green #2ECC71, Coral Orange #FF7F50, Crimson Red #E74C3C), Heebo font typography, modern card-based layouts from `context/style-guide.md`
- **RTL Excellence**: Hebrew-first interface, mirrored navigation, cultural adaptation
- **Accessibility**: WCAG 2.1 AA minimum, keyboard navigation, high contrast (≥4.5:1)

### Comprehensive Security Standards

**📖 Complete Security Framework**: Implement all requirements from `context/security-principles.md`

**Zero Trust Architecture**
- Principle of least privilege across all components
- Defense-in-depth with multiple security layers
- Never trust client-side data or validation
- Data Access Layer (DAL) isolates all database interactions

**Authentication & Authorization**
- Server-side authentication as single source of truth per security principles
- Comprehensive RLS on ALL tables following `context/supabase-best-practices.md`
- Trust scores managed server-side only, implementing weighted aggregation algorithm
- JWT tokens with proper claims segregation (`auth.uid()`, `auth.jwt()`)

**User-Generated Content Security**
- Server-side sanitization using DOMPurify implementing `context/security-principles.md`
- AI-based content moderation for photos
- Abuse reporting mechanism with human moderator queue
- Rate limiting following security framework

**Storage Security (Supabase-Specific)**
- RLS policies on Storage buckets per `context/supabase-best-practices.md`
- Cryptographically secure UUID-based filenames
- User folder isolation: `/reports-photos/user_id/timestamp.jpg`
- Signed URLs for temporary access control

**API & Real-time Security**
- Rate limiting preventing DoS attacks
- Real-time subscriptions secured via RLS policies
- Security headers (CSP, X-Frame-Options) per security principles

### Data Privacy & Legal Compliance

**Israel PPL Amendment No. 13 Compliance**
- Explicit consent for location data collection
- Clear privacy policy in Hebrew and English
- Data minimization—collect only necessary data
- Location data anonymization for historical records
- Right to deletion implementation
- Data Protection Officer designation if required

**Privacy by Design**
- Minimal PII collection
- Anonymous browsing supported
- Progressive registration (anonymous → registered → verified)
- Temporary data retention policies
- Secure data transmission and storage
- Regular privacy audits

### Performance Requirements

- **Initial load**: < 3 seconds on 4G (target < 2 seconds)
- **Time to Interactive**: < 3.5 seconds
- **Map load time**: < 2 seconds on 4G connection
- **Report submission**: < 1 second response time
- **Real-time updates**: visible within 3 seconds
- **Offline capability**: Core features work without connection
- **Bundle size**: < 200KB for initial JavaScript
- **Lighthouse scores**: 90+ for Performance, Accessibility, Best Practices, SEO, PWA

### UI/UX Implementation Checklist

**📖 Complete Standards**: Follow `context/design-principles.md` and `context/style-guide.md`

Every feature must validate against:
- [ ] **S-Tier PWA**: Mobile-first responsive design per design principles
- [ ] **Accessibility**: Touch targets minimum 48×48px, WCAG 2.1 AA compliance
- [ ] **Performance**: Skeleton screens, sub-3-second loads, offline functionality
- [ ] **Visual Design**: Empowerment Palette colors (Teal Modern #008080 for brand, Emerald Green #2ECC71 for fully accessible, Coral Orange #FF7F50 for partially accessible, Crimson Red #E74C3C for not accessible)
- [ ] **Typography**: Noto Sans Hebrew with proper RTL layout
- [ ] **Icons**: Map pins with color + shape + icon (accessibility compliance)
- [ ] **Hebrew/RTL**: Tested with actual Hebrew content, mirrored navigation
- [ ] **Trust System**: Confidence badges (Community Sourced vs Verified) implemented
- [ ] **Progressive Disclosure**: Essential accessibility info first, expandable details
- [ ] **Network States**: Clear offline/online indicators, sync status

### Security Implementation Checklist

Every feature must validate against:
- [ ] Input validation on client AND server
- [ ] Server-side sanitization of user content
- [ ] RLS policies tested and verified
- [ ] No secrets exposed in client code
- [ ] Rate limiting implemented where appropriate
- [ ] File upload restrictions enforced
- [ ] XSS prevention measures in place
- [ ] CSRF protection enabled
- [ ] Security headers configured
- [ ] Audit logging implemented

## Development Workflow

### AI-Assisted Development with MCP Integration

**📖 Complete MCP Guide**: See `context/supabase-best-practices.md` for AI-enhanced database development

**MCP Benefits for Rolly Development**
- **Natural Language Queries**: Ask Claude to analyze database schema and relationships
- **Schema Design**: AI-assisted table structure for places, reports, users with PostGIS
- **RLS Policy Generation**: AI-guided Row Level Security policy creation
- **Query Optimization**: Real-time performance suggestions for geospatial queries
- **Migration Planning**: AI-assisted database migration strategies

**Development Workflow with MCP**
```bash
# 1. Start local Supabase with MCP connection
npx supabase start                    # Enables MCP: postgresql://postgres:postgres@127.0.0.1:54322/postgres

# 2. AI-assisted development
# Ask Claude: "Design tables for wheelchair accessibility reporting"
# Ask Claude: "Create RLS policies for community data isolation"
# Ask Claude: "Optimize PostGIS queries for map pin loading"

# 3. Traditional CLI for deployment
npx supabase migration new feature    # Create migration
npx supabase db reset                 # Test locally
```

### Branching Strategy

- Feature branches named by task: `feature/[name]`, `fix/[name]`, `security/[name]`
- Main branch protected; PRs required for all changes
- Branch naming follows pattern: `[type]/[description]`
  - Types: `feature`, `fix`, `docs`, `test`, `refactor`, `perf`, `a11y`, `security`

### Code Review Requirements

- Mandatory PR review before merge
- Security review for data handling changes
- Accessibility compliance verified in every PR (automated + manual)
- PWA checklist completed for UI changes
- RTL layout screenshots required for UI changes
- Test coverage must not decrease
- All tests must pass before merge
- Lighthouse CI checks must pass
- Security scanning via automated tools
- At least one approval required (two for security changes)

### CI/CD Pipeline

- Automated tests run on each PR
- Security vulnerability scanning
- Visual regression tests for RTL layouts
- Lighthouse CI for performance budgets
- Accessibility checks via axe-core
- PWA validation checks
- Bundle size analysis
- RLS policy tests
- Deployment gated by passing tests
- Performance budget enforced in CI

### Release Policy

- Semantic versioning (MAJOR.MINOR.PATCH)
- MAJOR: Breaking changes to API, data model, security architecture, or PWA features
- MINOR: New features, backward compatible, design system updates, security enhancements
- PATCH: Bug fixes, performance improvements, accessibility fixes, security patches

### Community Data Handling

- Conflicting reports trigger confidence scoring algorithm
- Reports weighted by user reputation and verification status
- Historical data preserved for audit trail with anonymization
- Automated flagging of suspicious patterns
- Content moderation queue for reported abuse
- Rate limiting on report submissions
- Offline reports queued and synced when online
- Real-time updates via secured WebSocket subscriptions

## Governance

The constitution supersedes all other practices; all contributors must follow it. Amendments require documentation, team approval, and migration plan. Complexity must be justified and audited in PRs. Design decisions must reference `/context/design-principles.md`. Security decisions must reference `/context/security-principles.md`. Use `/specs/` directory for runtime development guidance.

### Amendment Process

1. Propose changes via PR with justification
2. Document impact on existing code and processes
3. Obtain approval from at least two maintainers
4. Security changes require additional security review
5. Update version number following semantic versioning
6. Create migration plan if breaking changes introduced
7. Update all dependent documentation
8. Verify templates and guidance files updated

### Compliance Review

- Every PR must pass constitution compliance check
- Security audits required quarterly
- PWA and accessibility audits required for releases
- Privacy compliance review annually
- Violations must be justified in PR description
- Recurring violations trigger constitution review
- Quarterly review of constitution effectiveness
- Performance metrics tracked and reviewed monthly
- Security incidents require immediate review

### Context Files Reference

**⚠️ CRITICAL & MANDATORY: ALL development MUST be aligned with PRD.md**

**MANDATORY CONSULTATION**: All development must reference relevant context files in this priority order:

**🎯 PRIMARY REQUIREMENT**
- `/PRD.md` - **Product Requirements Document** - ALL features, UI/UX, and technical decisions MUST align with this document

**Design & User Experience**
- `/context/design-principles.md` - **S-Tier PWA implementation** (mobile-first, performance, accessibility)
- `/context/style-guide.md` - **Visual design system** (Empowerment Palette with updated colors, Heebo typography, RTL, modern card-based layouts)

**Architecture & Backend**
- `/context/backend-principles.md` - **Supabase-centric architecture** (PostGIS, RPC functions, real-time)
- `/context/supabase-best-practices.md` - **Database development workflows** (RLS, MCP integration, environments)

**Security & Compliance**
- `/context/security-principles.md` - **Zero Trust security framework** (authentication, RLS, content moderation)

**Development Process**
- `/.specify/templates/` - Development templates and workflows
- `/specs/` - Feature specifications and requirements

**🚨 CRITICAL ALIGNMENT REQUIREMENT**
Every feature, component, API, database schema, UI element, and technical decision MUST be validated against `PRD.md`. The PRD contains the definitive requirements including:
- User scenarios and acceptance criteria
- Functional requirements (FR-XXX)
- Security requirements (FR-SEC-XXX)
- Performance targets (FR-PERF-XXX)
- PWA requirements (FR-PWA-XXX)
- Category navigation structure
- Trust system specifications
- Testing requirements (TR-XXX)

**Context File Usage Requirements**
- **Before ANY development**: Cross-reference with PRD.md for requirement alignment
- **Before UI/UX work**: Read `PRD.md`, then `design-principles.md` and `style-guide.md`
- **Before backend work**: Read `PRD.md`, then `backend-principles.md` and `supabase-best-practices.md`
- **Before security implementation**: Read `PRD.md`, then `security-principles.md`
- **All implementations must cite relevant PRD sections and context sections**

**Version**: 1.3.0 | **Ratified**: 2025-09-21 | **Last Amended**: 2025-09-21