# Implementation Plan: Rolly MVP - Wheelchair Accessibility Platform

**Branch**: `001-rolly-mvp-full` | **Date**: 2025-09-21 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-rolly-mvp-full/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → ✅ LOADED: Feature spec successfully loaded
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Project Type: web (PWA with frontend+backend)
   → Structure Decision: Next.js + Supabase (PWA)
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary

**Primary Requirement**: Build a wheelchair accessibility platform (Rolly MVP) that enables users to discover, report, and verify accessibility information for places in Israel through a real-time, community-driven map interface.

**Technical Approach**: Progressive Web App (PWA) built with Next.js 14 and Supabase, implementing S-Tier design principles with offline-first functionality, color-blind safe accessibility indicators, Hebrew/RTL support, and Zero Trust security architecture. The platform uses PostGIS for geospatial queries, real-time subscriptions for instant updates, and a trust-weighted scoring system for data accuracy.

## Technical Context

**Language/Version**: TypeScript, Next.js 14 (App Router), Node.js 18.17+
**Primary Dependencies**: Supabase client libraries, Mapbox GL JS, Tailwind CSS, DOMPurify, NextAuth.js
**Storage**: Supabase PostgreSQL with PostGIS extension, Supabase Storage for photos
**Testing**: Vitest (unit), Playwright (E2E), axe-core (accessibility), Lighthouse CI (performance)
**Target Platform**: Progressive Web App (PWA) targeting iOS Safari, Android Chrome, Desktop browsers
**Project Type**: web - Next.js PWA with Supabase backend
**Performance Goals**: <3s initial load, <2s map load, <1s report submission, 90+ Lighthouse scores
**Constraints**: Offline-capable, WCAG 2.1 AA compliance, Hebrew/RTL native support, Israel PPL compliance
**Scale/Scope**: 1000+ concurrent users, real-time updates <3s, unlimited places/reports, 5MB photo uploads

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

✅ **Accessibility-First**: Specified WCAG 2.1 AA compliance, 48×48px touch targets, color-blind safe indicators
✅ **Mobile-First & PWA Excellence**: S-Tier PWA requirements with offline-first, service workers, manifest
✅ **Map & Community-Centric**: Real-time community data with trust scoring and progressive disclosure
✅ **Test-First & Data Accuracy**: Comprehensive testing requirements with security-first approach
✅ **Simple, Minimalist, RTL-Optimized**: Hebrew-first interface with Noto Sans Hebrew typography
✅ **Performance & Offline-First**: <3s loads, aggressive caching, offline report submission
✅ **Observability & Real-Time Feedback**: <3s update propagation, structured logging, audit trails
✅ **Security-First & Zero Trust**: Comprehensive RLS, server-side validation, defense-in-depth

**Constitutional Compliance**: ✅ PASS - All core principles addressed in specification

## Project Structure

### Documentation (this feature)
```
specs/001-rolly-mvp-full/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Next.js PWA Structure (Option 2: Web application)
app/                     # Next.js 14 App Router
├── (auth)/             # Auth-protected routes
├── globals.css         # Tailwind CSS + RTL styles
├── layout.tsx          # Root layout with PWA manifest
├── page.tsx            # Map interface homepage
└── manifest.json       # PWA manifest

components/             # Reusable UI components
├── map/               # Map-related components
├── accessibility/     # Accessibility indicators
└── ui/               # Design system components

lib/                   # Utility functions and core logic
├── supabase/         # Supabase client and types
├── auth/             # Authentication logic
├── mapbox/           # Map utilities
└── utils/            # General utilities

middleware.ts          # Route protection and security headers
public/               # Static assets and service worker
└── sw.js            # Service worker for offline functionality

tests/               # Test files
├── e2e/            # Playwright E2E tests
├── integration/    # Integration tests
└── unit/           # Unit tests with Vitest
```

**Structure Decision**: Option 2 (Web application) - Next.js PWA with Supabase backend due to frontend + backend requirements and PWA nature

## Phase 0: Outline & Research

### Research Tasks Identified

1. **Mapbox Integration Best Practices** - Research optimal Mapbox GL JS setup for PWA with offline tile caching
2. **PostGIS Geospatial Patterns** - Research proximity queries, indexing strategies for place discovery
3. **Supabase RLS Patterns** - Research Row Level Security implementation for multi-tenant community data
4. **PWA Offline Strategies** - Research service worker patterns for map caching and report queue sync
5. **Hebrew/RTL Implementation** - Research Next.js RTL setup with Tailwind CSS logical properties
6. **Real-time Subscriptions** - Research Supabase real-time patterns for map pin updates
7. **Trust Scoring Algorithms** - Research weighted aggregation patterns for community data accuracy
8. **Accessibility Testing Tools** - Research axe-core integration and WCAG compliance automation

All technical context areas are specified - no NEEDS CLARIFICATION remaining.

## Phase 1: Design & Contracts

### Phase 1 Execution Plan

1. **Extract entities from feature spec** → `data-model.md`:
   - Place (PostGIS geography, accessibility status, confidence score)
   - Report (user submissions with trust weighting)
   - User (trust scoring system)
   - Photo (secure storage with RLS)
   - Category (place classifications)

2. **Generate API contracts** from functional requirements:
   - REST endpoints for CRUD operations
   - GraphQL-like RPC functions for complex queries
   - Real-time subscription schemas
   - Photo upload contracts with security validation

3. **Generate contract tests** from contracts:
   - Security-first test approach per constitution
   - RLS policy validation tests
   - API endpoint schema validation
   - Real-time subscription tests

4. **Extract test scenarios** from user stories:
   - Map discovery and filtering scenarios
   - Accessibility reporting flow scenarios
   - Offline functionality scenarios
   - Hebrew/RTL interface scenarios

5. **Update CLAUDE.md** with current technical decisions and context

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Security tests before implementation (per constitution)
- Database schema and RLS policies first
- Core map functionality and real-time updates
- PWA features and offline capabilities
- Hebrew/RTL interface implementation
- Accessibility compliance validation

**Ordering Strategy**:
- Test-First Development: All tests before implementation
- Security-First: RLS policies and validation before features
- Progressive Enhancement: Core functionality before advanced features
- Accessibility Integration: Built-in, not bolted-on

**Estimated Output**: 40-50 numbered, ordered tasks covering security, database, PWA, map, reporting, and accessibility features

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)
**Phase 4**: Implementation (execute tasks.md following constitutional principles)
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking
*No constitutional violations identified - all requirements align with established principles*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | No violations | All requirements align with constitution |

## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command) - research.md generated
- [x] Phase 1: Design complete (/plan command) - data-model.md, contracts/, quickstart.md, CLAUDE.md updated
- [x] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS - No constitutional violations in design
- [x] All NEEDS CLARIFICATION resolved
- [x] Complexity deviations documented (none required)

---
*Based on Constitution v1.3.0 - See `.specify/memory/constitution.md`*