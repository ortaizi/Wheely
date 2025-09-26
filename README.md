# Rolly - נגישות בכיסוי צפוי 🦽

**A community-driven accessibility platform helping wheelchair users and people with mobility challenges navigate Israel with confidence.**

[![PWA](https://img.shields.io/badge/PWA-enabled-blue.svg)](https://web.dev/progressive-web-apps/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Hebrew RTL](https://img.shields.io/badge/Hebrew-RTL_Ready-green.svg)](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Logical_Properties)
[![WCAG AA](https://img.shields.io/badge/WCAG-AA_Compliant-green.svg)](https://www.w3.org/WAI/WCAG21/quickref/)

---

## 🌟 Project Overview

**Rolly** is a Progressive Web App (PWA) designed to revolutionize accessibility navigation in Israel. Our platform combines **real-time community reporting** with **intelligent trust scoring** to provide accurate, up-to-date accessibility information for public and commercial places.

### Core Mission
Empower people with mobility challenges to navigate confidently by providing reliable, community-verified accessibility data in Hebrew-first interface with comprehensive offline support.

### Key Features
- 🗺️ **Interactive accessibility mapping** with Mapbox integration
- 📱 **S-Tier PWA** with offline functionality and native app experience
- 🏛️ **Category-based navigation** (Restaurants, Hotels, Healthcare, Shopping, etc.)
- 📸 **Community reporting** with photo evidence and trust scoring
- 🌐 **Hebrew-first RTL design** with cultural adaptation
- ♿ **WCAG AA+ compliance** with universal accessibility indicators
- 🔒 **Zero Trust security** with comprehensive RLS and privacy protection
- ⚡ **Sub-3-second performance** with aggressive caching and optimization

---

## 🏗️ Architecture & Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router) with TypeScript
- **Styling**: Tailwind CSS with Hebrew/RTL support
- **Maps**: Mapbox GL JS v2.x with offline tile caching
- **PWA**: Service Workers with Cache-First strategy for maps, Network-First for reports
- **Typography**: Heebo + Noto Sans Hebrew fonts
- **Accessibility**: axe-core integration with automated testing

### Backend
- **Database**: Supabase PostgreSQL with PostGIS extension
- **Authentication**: Supabase Auth with Zero Trust architecture
- **Storage**: Supabase Storage with RLS policies
- **Real-time**: Supabase Realtime subscriptions
- **Security**: Comprehensive Row Level Security (RLS) on all tables

### Development & Testing
- **Testing**: Vitest (unit), Playwright (E2E), Lighthouse CI (performance)
- **Security**: Automated vulnerability scanning, RLS policy testing
- **Performance**: Bundle analysis, Web Vitals monitoring, Performance budgets
- **Accessibility**: Automated axe-core checks, visual regression tests for RTL layouts

### AI-Enhanced Development
- **MCP Integration**: AI-assisted database development with natural language queries
- **Schema Design**: AI-guided table structure and RLS policy creation
- **Query Optimization**: Real-time performance suggestions for geospatial queries

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/ortaizi/Wheely-.git
cd wheely

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Configure: NEXT_PUBLIC_MAPBOX_TOKEN, SUPABASE_URL, SUPABASE_ANON_KEY

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Development with Supabase (Local)

```bash
# Install Supabase CLI
npm install -g @supabase/cli

# Initialize Supabase locally
npx supabase init
npx supabase start  # Enables MCP connection for AI-assisted development

# Run migrations (when available)
npx supabase migration up
```

---

## 📋 Available Scripts

### Development
```bash
npm run dev                 # Start development server
npm run build              # Build for production
npm run start              # Start production server
npm run lint               # Run ESLint
npm run type-check         # TypeScript type checking
```

### Testing
```bash
npm test                   # Run unit tests
npm run test:watch         # Run tests in watch mode
npm run test:e2e           # Run end-to-end tests
npm run test:e2e:headed    # Run E2E tests with browser
npm run test:a11y          # Run accessibility tests
npm run test:security      # Run security tests
```

### Performance & Analysis
```bash
npm run performance:lighthouse    # Run Lighthouse performance audit
npm run performance:bundle-size   # Analyze bundle size
npm run performance:analyze       # Bundle analysis
npm run build:analyze            # Build with bundle analyzer
```

### PWA & Deployment
```bash
npm run build:production     # Production build
npm run validate:production  # Validate production build
npm run deploy:staging       # Deploy to staging
npm run deploy:production    # Deploy to production
```

---

## 🏛️ Project Structure

```
rolly/
├── 📁 app/                    # Next.js App Router pages
│   ├── 📄 page.tsx           # Home page with category navigation
│   ├── 📄 layout.tsx         # Root layout with Hebrew/RTL setup
│   ├── 📁 places/            # Place-specific pages
│   ├── 📁 reports/           # Reporting functionality
│   └── 📁 auth/              # Authentication pages
├── 📁 components/            # Reusable UI components
│   ├── 📁 ui/                # Basic UI components (Button, Card, etc.)
│   ├── 📁 map/               # Mapbox integration components
│   ├── 📁 places/            # Place-related components
│   ├── 📁 reports/           # Report submission components
│   └── 📁 layout/            # Layout and navigation components
├── 📁 src/                   # Additional source components
│   └── 📁 components/        # Source-specific components
├── 📁 context/               # Essential documentation
│   ├── 📄 design-principles.md      # S-Tier PWA design guidelines
│   ├── 📄 style-guide.md            # Visual design system
│   ├── 📄 security-principles.md    # Zero Trust security framework
│   ├── 📄 backend-principles.md     # Supabase architecture
│   └── 📄 supabase-best-practices.md # Database development
├── 📁 lib/                   # Utility functions and configurations
├── 📁 public/                # Static assets
├── 📁 specs/                 # Feature specifications
├── 📁 .specify/              # Development templates and workflows
├── 📄 PRD.md                 # Product Requirements Document
├── 📄 CLAUDE.md              # AI development guidelines
├── 📄 tailwind.config.js     # Tailwind CSS with Hebrew/RTL support
├── 📄 next.config.js         # Next.js with PWA and security config
└── 📄 package.json           # Dependencies and scripts
```

---

## 🎨 Design System & Accessibility

### Color System (Empowerment Palette)
- **✅ Fully Accessible**: Trustworthy Teal (#008080) + rounded pin + wheelchair icon
- **⚠️ Partially Accessible**: Cautionary Orange (#FF7F50) + triangular pin + broken wheelchair
- **❌ Not Accessible**: Alerting Red (#CD5C5C) + square pin + X icon

### Typography
- **Primary Font**: Heebo (optimized for Hebrew + Latin)
- **Fallback**: Noto Sans Hebrew
- **RTL Support**: Native right-to-left layout with logical CSS properties

### Accessibility Features
- **WCAG AA+ Compliance**: All components tested with axe-core
- **Touch Targets**: Minimum 48×48px for motor accessibility
- **Color Independence**: All status indicators use color + shape + icon
- **Hebrew-First**: Native RTL design, not mirrored
- **Screen Reader**: Comprehensive ARIA labels and semantic HTML

---

## 🔒 Security & Privacy

### Zero Trust Architecture
- **Principle of Least Privilege**: Every component has minimum required permissions
- **Defense-in-Depth**: Multiple security layers across the application stack
- **Server-Side Validation**: Never trust client-side data or validation
- **Data Access Layer**: Isolated database interactions through validated API routes

### Row Level Security (RLS)
- **Comprehensive RLS**: Enabled on ALL database tables
- **User Isolation**: Strict policies based on `auth.uid()`
- **Trust Scores**: Server-side only, never client-modifiable
- **Content Moderation**: AI-based photo scanning and human review queue

### Privacy Compliance
- **Israel PPL Amendment No. 13**: Full compliance with privacy laws
- **Data Minimization**: Collect only necessary data for functionality
- **Location Anonymization**: Historical data privacy protection
- **User Rights**: Right to deletion and data portability

---

## 🌐 Internationalization & RTL Support

### Hebrew-First Design
- **Native RTL**: Right-to-left layout with proper text flow
- **Cultural Adaptation**: Navigation patterns adapted for RTL users
- **Logical Properties**: `margin-inline-start` instead of `margin-left`
- **Font Optimization**: Heebo font with Hebrew character support

### Supported Languages
- **Hebrew (עברית)**: Primary language with full RTL support
- **English**: Secondary language support

---

## ⚡ Performance & PWA Features

### Performance Targets
- **Initial Load**: < 3 seconds (target sub-2s on 4G)
- **Time to Interactive**: < 3.5 seconds
- **Map Load**: < 2 seconds on 4G connection
- **Report Submission**: < 1 second response time
- **Lighthouse Score**: 90+ across all metrics

### PWA Features
- **Offline Functionality**: Core features work without connection
- **Service Workers**: Cache-First for maps, Network-First for reports
- **Background Sync**: Offline report submission with queued sync
- **App-Like Experience**: Full-screen mode, smooth transitions
- **Push Notifications**: Real-time accessibility updates

### Caching Strategy
- **Map Tiles**: Aggressive caching with 30-day expiration
- **Static Assets**: Immutable caching for optimal performance
- **API Responses**: Smart caching with real-time updates
- **Images**: WebP/AVIF optimization with lazy loading

---

## 🧪 Testing Strategy

### Test Coverage Requirements
- **Security Tests**: RLS policies, input validation, XSS prevention
- **Accessibility Tests**: WCAG compliance, keyboard navigation, screen readers
- **Performance Tests**: Lighthouse CI, Core Web Vitals, bundle size
- **RTL Tests**: Hebrew content layout, mirrored navigation
- **PWA Tests**: Offline functionality, service workers, manifest validation

### Testing Hierarchy
1. **Security Tests First**: Write security tests before implementation
2. **Unit Tests**: Component logic and utility functions
3. **Integration Tests**: API routes and database interactions
4. **E2E Tests**: Complete user workflows
5. **Visual Regression**: RTL layout consistency

---

## 📊 Monitoring & Analytics

### Performance Monitoring
- **Web Vitals**: Continuous Core Web Vitals tracking
- **Bundle Analysis**: Automated bundle size monitoring
- **Lighthouse CI**: Performance budget enforcement
- **Real User Monitoring**: Production performance tracking

### Error Tracking
- **Sentry Integration**: Comprehensive error monitoring
- **Accessibility Logging**: WCAG violation tracking
- **Security Events**: Authentication and authorization monitoring

---

## 🤖 AI-Assisted Development

### MCP Integration Benefits
- **Natural Language Queries**: Ask Claude to analyze database schema
- **Schema Design**: AI-assisted table structure for places, reports, users
- **RLS Policy Generation**: AI-guided Row Level Security policy creation
- **Query Optimization**: Real-time performance suggestions
- **Migration Planning**: AI-assisted database migration strategies

### Available AI Agents
- **architect-review**: System design validation
- **security-auditor**: RLS policies and vulnerability analysis
- **ui-ux-designer**: Accessibility and Hebrew/RTL design
- **performance-engineer**: Speed and efficiency optimization
- **tdd-orchestrator**: Test-driven development guidance

---

## 🚦 Development Workflow

### Feature Development
1. **Specification Creation**: Use `/specify` command for feature specs
2. **Planning**: Use `/plan` command for implementation planning
3. **Task Breakdown**: Use `/tasks` command for development tasks
4. **Implementation**: Follow test-first development
5. **Review**: Security, accessibility, and performance validation

### Git Workflow
- **Feature Branches**: `feature/[description]`
- **Security Branches**: `security/[description]`
- **Bug Fixes**: `fix/[description]`
- **Main Branch**: Protected with required PR reviews

### Code Review Requirements
- Mandatory PR review before merge
- Security review for data handling changes
- Accessibility compliance verification
- RTL layout screenshots for UI changes
- Performance budget compliance

---

## 📈 Roadmap & Future Features

### Phase 1: MVP (Current)
- ✅ Core PWA implementation
- ✅ Category-based navigation
- ✅ Basic reporting system
- ✅ Hebrew/RTL support
- ✅ Security framework

### Phase 2: Enhanced Community Features
- 🔲 Advanced trust scoring algorithm
- 🔲 User verification system
- 🔲 Social features and community engagement
- 🔲 Gamification and rewards

### Phase 3: Advanced Accessibility
- 🔲 Voice navigation integration
- 🔲 AR accessibility overlays
- 🔲 Integration with assistive technologies
- 🔲 Real-time crowd-sourced data

### Phase 4: Ecosystem Expansion
- 🔲 API for third-party integrations
- 🔲 Municipal government partnerships
- 🔲 Business accessibility certification
- 🔲 Multi-city expansion

---

## 📚 Documentation

### Essential Reading (Priority Order)
1. **[PRD.md](./PRD.md)** - Product Requirements Document (MANDATORY)
2. **[Design Principles](./context/design-principles.md)** - S-Tier PWA design guidelines
3. **[Style Guide](./context/style-guide.md)** - Visual design system
4. **[Security Principles](./context/security-principles.md)** - Zero Trust framework
5. **[Backend Principles](./context/backend-principles.md)** - Supabase architecture
6. **[CLAUDE.md](./CLAUDE.md)** - AI development guidelines

### Development Resources
- **[Constitution](./.specify/memory/constitution.md)** - Project principles and standards
- **[Feature Specs](./specs/)** - Detailed feature specifications
- **[Development Templates](./.specify/templates/)** - Development workflows

---

## 🤝 Contributing

### Getting Started
1. Read the [Constitution](./.specify/memory/constitution.md) and [PRD.md](./PRD.md)
2. Review the [Design Principles](./context/design-principles.md) and [Style Guide](./context/style-guide.md)
3. Set up local development environment
4. Write tests first (security tests have priority)
5. Follow Hebrew/RTL design principles
6. Ensure accessibility compliance

### Development Principles (MUST FOLLOW)
1. **Accessibility-First**: Every feature must prioritize wheelchair users
2. **Test-First Development**: Write tests BEFORE implementation
3. **Hebrew/RTL Design**: UI is Hebrew-first with logical CSS properties
4. **Zero Trust Security**: Enable RLS on ALL tables, validate server-side
5. **Performance Budget**: Maintain sub-3-second loads and 90+ Lighthouse scores

---

## 📞 Support & Contact

### Development Support
- **GitHub Issues**: [Report bugs and feature requests](https://github.com/ortaizi/Wheely-/issues)
- **Documentation**: Check [CLAUDE.md](./CLAUDE.md) for AI development guidelines
- **Security**: Review [Security Principles](./context/security-principles.md) for security-related questions

### Community
- **Accessibility Focus**: This project prioritizes users with mobility challenges
- **Hebrew Community**: Primary interface in Hebrew with RTL support
- **Open Source**: Community contributions welcome following our constitution

---

## 📄 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Accessibility Community**: For guidance on inclusive design principles
- **Hebrew Typography**: Heebo and Noto Sans Hebrew font families
- **Open Source Community**: Next.js, Supabase, Tailwind CSS, and all contributors
- **Design Inspiration**: Airbnb, Pinterest, and other S-Tier PWA implementations

---

**Built with ❤️ for the accessibility community in Israel** 🇮🇱

*"Making every place accessible, one report at a time."*