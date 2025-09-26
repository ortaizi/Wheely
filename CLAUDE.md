# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: Rolly - Wheelchair Accessibility Platform

A community-driven mobile web app helping wheelchair users in Israel navigate the world by providing real-time accessibility information about public and commercial places.

## 📚 Essential Documentation Reference

**⚠️ CRITICAL & MANDATORY: ALL development MUST be aligned with PRD.md**

**ALWAYS consult these files before any development work:**

- **🎯 PRIMARY REQUIREMENT**: `PRD.md` - Product Requirements Document - ALL features, UI/UX, and technical decisions MUST align with this document
- **Design & UI/UX**: `context/design-principles.md` - S-Tier PWA design guidelines with mobile-first, accessibility, and Hebrew/RTL requirements
- **Security**: `context/security-principles.md` - S-Tier security framework with RLS, authentication, and privacy compliance
- **Backend Architecture**: `context/backend-principles.md` - Supabase-centric architecture with real-time updates and data integrity
- **Database**: `context/supabase-best-practices.md` - Local development, RLS policies, migrations, and MCP integration
- **Brand & Style**: `context/style-guide.md` - Visual design language, color accessibility, and Hebrew typography

## 🚨 CRITICAL ALIGNMENT REQUIREMENT

**IMPORTANT**: Every feature, component, API, database schema, UI element, and technical decision MUST be validated against `PRD.md`. The PRD contains the definitive requirements including:

- User scenarios and acceptance criteria
- Functional requirements (FR-XXX)
- Security requirements (FR-SEC-XXX)
- Performance targets (FR-PERF-XXX)
- PWA requirements (FR-PWA-XXX)
- Category navigation structure
- Trust system specifications
- Testing requirements (TR-XXX)

**Before implementing ANY feature**: Cross-reference with PRD.md to ensure full compliance with specified requirements.

## 🚨 CRITICAL PROCESS MANAGEMENT RULES

**NEVER start multiple processes! Always manage ONE process properly:**

### Development Server Management
- **ALWAYS check for existing processes**: Use `BashOutput` to check running dev servers before starting new ones
- **KILL ALL before starting**: Run `pkill -f "npm run dev"` to kill ALL existing dev servers before starting a new one
- **ONE SERVER ONLY**: Run exactly ONE `npm run dev` process on port 3000
- **Use background properly**: Use `run_in_background: true` for dev server, then check with `BashOutput`
- **Never stack commands**: Don't run multiple dev servers "just in case"

### Browser Tab Management
- **🚨 CRITICAL: ONE TAB ONLY**: Never open multiple browser tabs with Playwright
- **🚨 ALWAYS CLOSE EXISTING TABS FIRST**: Before ANY browser operation, run `mcp__playwright__browser_close` to close all tabs
- **Check existing tabs**: Use `browser_tabs` action with "list" to see what's open before creating new tabs
- **Navigate, don't create**: Use `browser_navigate` to change pages, NEVER create new tabs
- **One tab rule**: Only ONE tab should be open at any time - close immediately after use
- **🚨 VIOLATION = IMMEDIATE STOP**: If you catch yourself with multiple tabs open, STOP and close all tabs first

### Process Checking Commands
```bash
# Before starting dev server - check what's running
ps aux | grep "npm run dev"

# Kill all dev processes
pkill -f "npm run dev"

# Wait then start ONE server
sleep 3 && npm run dev
```

**VIOLATION = IMMEDIATE STOP**: If you catch yourself starting multiple processes, STOP and clean up first.

### Proper Browser Testing Workflow
**MANDATORY SEQUENCE - Follow these steps EXACTLY:**

1. **ALWAYS start by closing any existing browser**: Run `mcp__playwright__browser_close`
2. **Navigate to the URL**: Run `mcp__playwright__browser_navigate` with the target URL
3. **Take screenshot or perform test**: Do your testing
4. **IMMEDIATELY close browser**: Run `mcp__playwright__browser_close` when done

**❌ NEVER DO:**
- Open multiple browser tabs
- Navigate without closing existing browsers first
- Leave browsers open after testing

**✅ ALWAYS DO:**
- Close existing browser before any browser operation
- Use ONE tab only
- Close browser immediately after use

**🚨 IF YOU GET "Browser is already in use" ERROR:**
This happens because Playwright MCP uses persistent browser profiles that get locked.

**ROOT CAUSE**: Persistent browser profiles in `~/Library/Caches/ms-playwright/mcp-{channel}-profile` have lock files from previous sessions.

**SOLUTION OPTIONS:**
1. **PREFERRED**: Use isolated mode - Add `--isolated` flag to Playwright MCP configuration
2. **MANUAL**: User must manually delete the browser profile directory:
   - macOS: `rm -rf ~/Library/Caches/ms-playwright/mcp-*`
   - Windows: Delete `%USERPROFILE%\AppData\Local\ms-playwright\mcp-*`

**ALWAYS PREFER ISOLATED MODE** to prevent this issue in future.

## Visual Development

### Design Principles
- Comprehensive design checklist in `/context/design-principles.md`
- Brand style guide in `/context/style-guide.md`
- When making visual (front-end, UI/UX) changes, always refer to these files for guidance

### Quick Visual Check
IMMEDIATELY after implementing any front-end change:
1. **Identify what changed** - Review the modified components/pages
2. **Navigate to affected pages** - Use `mcp__playwright__browser_navigate` to visit each changed view
3. **Verify design compliance** - Compare against `/context/design-principles.md` and `/context/style-guide.md`
4. **Validate feature implementation** - Ensure the change fulfills the user's specific request
5. **Check acceptance criteria** - Review any provided context files or requirements
6. **Capture evidence** - Take full page screenshot at desktop viewport (1440px) of each changed view
7. **Check for errors** - Run `mcp__playwright__browser_console_messages`

This verification ensures changes meet design standards and user requirements.

### Comprehensive Design Review
Invoke the `@design-reviewer` subagent for thorough design validation when:
- Completing significant UI/UX features
- Before finalizing PRs with visual changes
- Needing comprehensive accessibility and responsiveness testing

## Core Architecture

### Technology Stack (Current Implementation Plan)
- **Frontend**: Next.js 14 (App Router), TypeScript, PWA with Hebrew/RTL support
- **Backend**: Supabase PostgreSQL with PostGIS extension for geospatial queries
- **Maps**: Mapbox GL JS v2.x with offline tile caching and custom accessibility overlays
- **Storage**: Supabase Storage with RLS policies and cryptographically secure filenames
- **Testing**: Vitest (unit), Playwright (E2E), axe-core (accessibility), Lighthouse CI (performance)
- **PWA**: Service Workers with Cache-First strategy for maps, Network-First for reports
- **Styling**: Tailwind CSS with logical properties, Heebo font family (H1: 32px/Bold, H2: 24px/Bold, H3: 20px/Medium, Body: 16px/Regular), modern card-based layouts with 8px base unit spacing
- **Security**: Zero Trust architecture with comprehensive RLS on all tables
- **Real-time**: Supabase Realtime subscriptions with geographic filtering

### Key Data Entities (Per PRD.md)
- **Places**: Physical locations with PostGIS geography(POINT), accessibility status, confidence scores, walking_distance_from_transport, terrain_difficulty, seating_availability
- **Reports**: User-submitted accessibility updates with photos, weighted trust scores, walking_difficulty_info, seating_info (append-only for users)
- **Users**: Community members with server-side trust scores (weighted: account age 20%, report count 30%, verification status 30%, community feedback 20%), optional disability_type
- **Categories**: Place classifications with main sections (Coffee Shops, Hotels, Restaurants, Healthcare, Shopping, Transportation, Entertainment) and subcategories
- **Photos**: Visual evidence with cryptographically secure UUID-based filenames, RLS-protected storage

## Development Commands

### Feature Development Workflow

```bash
# Create new feature specification
.specify/scripts/bash/create-new-feature.sh "Feature description"

# After spec creation, plan implementation
# Run from repository root after /specify command creates spec

# Check prerequisites before implementation
.specify/scripts/bash/check-implementation-prerequisites.sh <feature-num>

# Update AI context after planning
.specify/scripts/bash/update-agent-context.sh claude
```

### GitHub Integration

**Use GitHub CLI (`gh`) for all GitHub interactions:**

```bash
# Create pull requests
gh pr create --title "Feature: Add accessibility reporting" --body "Description"

# View and manage issues
gh issue list
gh issue create --title "Bug report" --body "Description"

# View repository information
gh repo view
gh pr list
gh pr view <number>

# Work with releases
gh release list
gh release create v1.0.0 --title "Initial Release"
```

### Project Setup (Once implemented)

**📖 Reference**: `context/supabase-best-practices.md` - Complete setup with MCP integration

```bash
# Install dependencies
npm install

# Set up Supabase local development (with MCP integration)
npx supabase init
npx supabase start  # Enables MCP connection for AI-assisted development

# Set up environment variables
cp .env.example .env.local
# Configure: NEXT_PUBLIC_MAPBOX_TOKEN, SUPABASE_URL, SUPABASE_ANON_KEY

# Run development server
npm run dev

# Run tests (when implemented)
npm run test
npm run test:watch

# Build for production
npm run build
```

## 🤖 Available AI Agents & Tools

### Specialized Agents
Use these agents for focused expertise:

| Agent | Purpose | When to Use |
|-------|---------|-------------|
| `architect-review` | Architecture validation | System design reviews |
| `backend-architect` | API & database design | Backend planning & optimization |
| `business-analyst` | Requirements analysis | Feature specification & user stories |
| `code-reviewer` | Code quality assurance | PR reviews & refactoring |
| `debugger` | Issue diagnosis | Bug hunting & troubleshooting |
| `design-reviewer` | UI/UX validation | Design system compliance |
| `devops-troubleshooter` | Infrastructure issues | Deployment & environment problems |
| `docs-architect` | Documentation strategy | Technical writing & structure |
| `error-detective` | Error investigation | Log analysis & error tracking |
| `frontend-developer` | React/Next.js development | Component building & UI logic |
| `performance-engineer` | Performance optimization | Speed & efficiency improvements |
| `security-auditor` | Security assessment | Vulnerability analysis & RLS validation |
| `tdd-orchestrator` | Test-driven development | Test strategy & implementation |
| `test-automator` | Test automation | E2E & unit test creation |
| `ui-ux-designer` | Design implementation | Accessibility & Hebrew/RTL design |

### MCP Integrations
Available MCP servers for enhanced AI capabilities:

- **Supabase MCP**: Direct database queries & schema analysis via natural language
- **Playwright MCP**: Browser automation & E2E testing with visual feedback
- **MarkItDown MCP**: Document conversion & content analysis
- **Context7 MCP**: Up-to-date library documentation & code examples

### Usage Examples
```bash
# Use agents for specialized tasks
/agent backend-architect "Design user trust scoring system"
/agent security-auditor "Review RLS policies for places table"
/agent ui-ux-designer "Create accessible report submission form"

# Query database via MCP
"Show me the current database schema"
"Help me optimize this geospatial query"
"Design RLS policies for multi-tenant data"
```

## Constitutional Principles (MUST FOLLOW)

1. **Accessibility-First**: Every feature must prioritize wheelchair users and people with various mobility challenges. Follow WCAG standards with triple encoding (color + shape + icon).

2. **Test-First Development**: Write tests BEFORE implementation. Security tests first, then functionality. No exceptions.

3. **Map & Community-Centric**: Real-time updates are critical. Reports must reflect immediately with category-based navigation.

4. **Hebrew/RTL Design**: UI is Hebrew-first with Heebo font family. Use logical CSS properties (marginInlineStart, not marginLeft).

5. **S-Tier PWA Excellence**: App-like experience with offline functionality, service workers, and installability.

6. **Observability**: Log all accessibility report events for audit and troubleshooting.

## UI/UX Design Principles

**📖 Required Reading**: `context/design-principles.md` - Complete S-Tier PWA design guidelines

### Core Design Philosophy (From Style Guide)
- **Modern Simplicity**: Clean interfaces with purposeful whitespace, inspired by world-class platforms
- **Intuitive Navigation**: Clear information hierarchy with effortless interaction patterns
- **Professional Trust**: Sophisticated visual distinction between verified vs. community data
- **Empathy-First**: Design acknowledges user anxiety about accessibility barriers
- **Low Cognitive Load**: Large buttons, simple icons, minimal effort for key information

### Key Design Requirements (Per PRD.md)
1. **Mobile-First & Responsive**: Core content prioritized, 48×48px minimum touch targets, card-based layouts
2. **Performance & Offline-First**: Sub-3-second loads, service workers, offline report submission with skeleton screens
3. **App-Like Navigation**: Full-screen PWA mode, smooth transitions, familiar gestures, category-based navigation
4. **Visual & Accessibility**: WCAG compliance, color-blind safe palette with triple encoding, semantic HTML/ARIA
5. **Hebrew/RTL Support**: Right-to-left layouts, Heebo font family, mirrored icons, native RTL design patterns
6. **Category Navigation**: Clear sections (Coffee Shops, Hotels, Restaurants, Healthcare, Shopping, Transportation, Entertainment)
7. **Trust System**: Visual badges for Community Reports, Verified, and Official Audits with distinct styling

### Color-Blind Safe Accessibility Indicators (Triple Encoding)
- **Fully Accessible**: Emerald Green (#2ECC71) + rounded pin + wheelchair icon
- **Partially Accessible**: Coral Orange (#FF7F50) + triangular pin + broken wheelchair icon
- **Not Accessible**: Crimson Red (#E74C3C) + square pin + X icon
- **Brand Primary**: Teal Modern (#008080) for logo, links, primary buttons

### Trust System Visual Design (Confidence Badges)
- **Community Report**: Clean gray badge with subtle styling, group icon, label "דיווח קהילתי"
- **Verified**: Professional blue badge with crisp styling, shield + check icon, label "מאומת"
- **Official Audit**: Premium gold badge with certification icon, label "ביקורת רשמית"

## Current Project State

### Completed
- Project constitution established (v1.3.0)
- MVP specification created (branch: `001-rolly-mvp-full`)
- Core feature requirements defined in PRD.md with detailed functional requirements (FR-XXX)
- S-Tier UI/UX design principles documented with modern visual language
- Category navigation structure defined (Coffee Shops, Hotels, Restaurants, Healthcare, Shopping, Transportation, Entertainment)

### Pending Implementation
- Next.js 14 project initialization with PWA manifest
- Supabase database schema
- Map integration (Mapbox) with accessibility overlays
- PWA configuration (service workers, offline caching)
- Hebrew/RTL support setup with proper CSS logical properties
- Testing framework setup (including visual regression tests)

## Feature Specifications

Active specifications in `/specs/`:
- `001-rolly-mvp-full/spec.md` - Core MVP with category-based navigation, map filtering, place details, and accessibility reporting
- **PRD.md** - Complete product requirements with functional requirements (FR-001 to FR-025), security requirements (FR-SEC-001 to FR-SEC-013), and performance targets (FR-PERF-001 to FR-PERF-005)

## Database Schema (To Be Implemented)

**📖 Reference**: `context/backend-principles.md` - Complete schema design with trust scoring

### Core Tables Structure
```sql
-- Core tables with RLS and trust scoring
places (id, name, address, lat, lng, category, current_accessibility_status, confidence_score)
reports (id, place_id, user_id, status, photo_url, note, timestamp) -- append-only for users
users (id, email, trust_score, created_at) -- trust_score server-side only
photos (id, url, place_id, report_id, timestamp) -- cryptographically secure filenames
```

### Key Implementation Details
- **PostGIS Integration**: `geography(POINT)` column with GIST index for proximity queries
- **Automated Aggregation**: PostgreSQL triggers update `confidence_score` when reports change
- **Trust-Weighted Logic**: `confidence_score = SUM(report_status * user_trust_score) / SUM(user_trust_score)`

## Security Requirements

**📖 Reference**: `context/security-principles.md` - Complete S-Tier security framework

### Critical Security Measures (MANDATORY)
- **Row Level Security (RLS)**: Enable on ALL tables with strict policies based on `auth.uid()`
- **Zero Trust Architecture**: No component implicitly trusted, server-side validation only
- **API Keys**: Environment variables only, never client-side exposure
- **Photo Security**: Randomized filenames, RLS on storage buckets, content moderation
- **Israel PPL Compliance**: Enhanced consent, data minimization, location anonymization

## Testing Strategy

### Required Test Coverage (Per PRD.md Testing Requirements)
- **Security tests (TR-SEC-001 to TR-SEC-005)**: RLS policies, input validation, XSS prevention, authentication flows, file upload restrictions, rate limiting
- **Accessibility tests (TR-A11Y-001 to TR-A11Y-004)**: 48×48px touch targets, triple encoding verification, WCAG 2.1 AA compliance, keyboard navigation
- **RTL & Hebrew tests (TR-RTL-001 to TR-RTL-003)**: Actual Hebrew content testing, visual regression tests, navigation patterns
- **PWA & Performance tests (TR-PWA-001 to TR-PWA-004)**: Offline functionality, performance budgets, real-time updates, service worker caching
- **Data Integrity tests (TR-DATA-001 to TR-DATA-003)**: Trust scoring algorithm, conflict resolution, PostGIS proximity queries
- Category navigation and filtering
- Trust badge system validation
- Progressive disclosure functionality

### Test Execution Order
1. Write security tests first
2. Write contract tests
3. Verify tests fail
4. Implement security measures
5. Implement features
6. Make all tests pass

## Performance Targets (Per PRD.md)

- **Initial load**: < 3 seconds on 4G networks (target sub-2s)
- **Map load**: < 2 seconds on 4G connection
- **Report submission**: < 1 second response time
- **Real-time updates**: < 3 seconds visibility across all clients
- **Time to Interactive**: < 3.5 seconds
- **Lighthouse score**: 90+ all metrics (Performance, Accessibility, Best Practices, SEO, PWA)
- **Offline functionality**: Core features work without connection, with queued sync
- **Touch targets**: Minimum 48×48px for accessibility
- **Bundle size**: < 200KB for initial JavaScript

## Branching Strategy

```bash
# Feature branches
git checkout -b feature/[description]

# Bug fixes
git checkout -b fix/[description]

# Always work in branches, never directly on main
```

## Specification System

The project uses a specification-driven development approach:

1. **Specifications** define WHAT to build (`/specify` command)
2. **Plans** define HOW to build it (`/plan` command)
3. **Tasks** break down implementation (`/tasks` command)

All specifications must align with the constitution principles.

## Important File Locations

### Core Documentation
- **Constitution**: `.specify/memory/constitution.md`
- **Context Files**: `context/` folder with all implementation guidelines:
  - `context/design-principles.md` - S-Tier PWA design guidelines
  - `context/security-principles.md` - Security framework and RLS
  - `context/backend-principles.md` - Supabase architecture and trust scoring
  - `context/supabase-best-practices.md` - Database development and MCP
  - `context/style-guide.md` - Brand, colors, and Hebrew typography

### Development Files
- **Spec templates**: `.specify/templates/`
- **Feature specs**: `specs/[feature-number]/`
- **Scripts**: `.specify/scripts/bash/`

## Development Priorities

1. Accessibility for wheelchair users
2. Data accuracy and trust
3. Real-time community updates
4. Hebrew/RTL support
5. Simple, clear UI

## Common Pitfalls to Avoid

### Development Process
- Creating features without specifications
- Implementing before writing tests
- Not enabling RLS on ALL Supabase tables (security critical)
- Hardcoding credentials or API keys in client-side code

### UI/UX Design
- Using green/orange/red without shapes/icons (color-blind accessibility)
- Using left/right CSS instead of logical properties (marginInlineStart/End)
- Touch targets smaller than 48×48px (motor accessibility)
- Complex UI that creates barriers for users with disabilities
- Not implementing offline-first functionality
- Missing skeleton screens or loading states
- Not testing RTL layout with actual Hebrew content

### Security & Data
- Exposing service role keys on frontend
- Trusting client-side validation without server-side checks
- Not implementing trust scoring system for data integrity
- Missing content moderation for user-generated photos

## Next Steps for New Developers

### Essential Reading Order
1. **PRD.md**: Product Requirements Document - MANDATORY reference for ALL development decisions
2. **Constitution**: `.specify/memory/constitution.md` - Project mission and principles
3. **Style Guide**: `context/style-guide.md` - Modern visual language with Heebo typography and card-based layouts
4. **Design Guidelines**: `context/design-principles.md` - S-Tier PWA design requirements
5. **Security Framework**: `context/security-principles.md` - RLS and trust architecture
6. **Backend Architecture**: `context/backend-principles.md` - Database and API design
7. **Database Setup**: `context/supabase-best-practices.md` - Local development with MCP

### Development Workflow
1. Check active feature specs in `specs/`
2. Use specification workflow for new features
3. Follow test-first development with security tests first
4. Ensure all changes support accessibility and PWA requirements
5. Test with real Hebrew content and RTL layout
6. Verify offline functionality works correctly
7. Always enable RLS on new tables
- always run the server in port 3000, kill all process if the port in use important !
- run the server only in port 3000, if its in use kill the process and run the server in 3000
- run the server in the backround
- dont repeatedly trying browser commands that were failing, think  clearly.
- always manage one process properly , dont start muiltiple processes
- run the server only and only on port 3000, if it is in use kill the process and run in port 3000