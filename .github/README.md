# CI/CD Pipeline Documentation

This directory contains the complete CI/CD pipeline configuration for the Rolly MVP wheelchair accessibility platform.

## Overview

The CI/CD pipeline follows the constitutional principles of accessibility-first development, test-driven development, and security-first architecture. It ensures that every deployment meets the S-Tier PWA requirements and maintains the trust of the wheelchair accessibility community.

## Pipeline Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Development   │    │     Staging     │    │   Production    │
│                 │    │                 │    │                 │
│ • Feature dev   │───▶│ • Auto deploy  │───▶│ • Manual deploy │
│ • Local tests   │    │ • Full testing  │    │ • Blue-green    │
│ • PR validation │    │ • Integration   │    │ • Rollback      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Workflows

### 1. Continuous Integration (`ci.yml`)

**Trigger**: All pushes and pull requests to `main` and `develop` branches

**Jobs**:
1. **Code Quality** - ESLint, TypeScript, Prettier, Bundle Size
2. **Unit Tests** - Vitest with coverage reporting
3. **Security Tests** - Security validation and audit
4. **E2E Tests** - Playwright cross-browser testing
5. **Accessibility Tests** - axe-core WCAG 2.1 AA compliance
6. **Performance Tests** - Lighthouse CI validation
7. **Build Validation** - Multi-environment build testing
8. **Constitutional Compliance** - Custom compliance checks

**Quality Gates**:
- ✅ All linting and formatting checks pass
- ✅ 80%+ test coverage on unit tests
- ✅ Zero high/critical security vulnerabilities
- ✅ All E2E tests pass across browsers
- ✅ WCAG 2.1 AA accessibility compliance
- ✅ Lighthouse scores: 90+ (Performance, Accessibility, Best Practices, SEO)
- ✅ Constitutional principles validation

### 2. Staging Deployment (`cd-staging.yml`)

**Trigger**: Pushes to `develop` branch (after CI passes)

**Process**:
1. **Pre-deployment Validation**
   - Constitutional compliance check
   - Environment validation
   - Security validation
   - Build validation

2. **Deployment**
   - Environment setup with staging secrets
   - Docker build and deploy
   - Health check validation

3. **Post-deployment Testing**
   - Accessibility tests against live staging
   - Security tests against live staging
   - Performance tests with Lighthouse
   - Smoke tests for critical functionality

4. **Notification & Tagging**
   - Slack notifications
   - Deployment tag creation
   - Artifact preservation

### 3. Production Deployment (`cd-production.yml`)

**Trigger**: Manual workflow dispatch or release creation

**Process**:
1. **Pre-production Validation**
   - Staging environment health check
   - Production readiness validation
   - Security and performance validation

2. **Manual Approval**
   - Required approval from authorized personnel
   - Review of staging test results

3. **Backup**
   - Comprehensive production backup
   - Redis data backup
   - Application logs backup

4. **Blue-Green Deployment**
   - Zero-downtime deployment
   - Health checks with automatic rollback
   - Database connectivity validation

5. **Post-production Validation**
   - Comprehensive test suite against production
   - SSL certificate validation
   - Performance validation
   - Accessibility compliance check

6. **Notification & Documentation**
   - Success/failure notifications
   - Deployment tagging
   - Release notes update

## Environment Configuration

### Development
- Local development with hot reload
- Test database connections
- Debug mode enabled
- Development service worker

### Staging
- Production-like environment
- Full feature flags enabled
- Debug mode enabled for troubleshooting
- Staging database and services
- Real SSL certificates

### Production
- Full production configuration
- Security hardening enabled
- Debug mode disabled
- Production database and services
- CDN and caching optimization

## Required Secrets

### GitHub Secrets

#### Test Environment
- `TEST_SUPABASE_URL` - Test Supabase instance URL
- `TEST_SUPABASE_ANON_KEY` - Test Supabase anonymous key
- `TEST_SUPABASE_SERVICE_ROLE_KEY` - Test Supabase service role key
- `TEST_MAPBOX_TOKEN` - Test Mapbox access token
- `CODECOV_TOKEN` - Codecov upload token

#### Staging Environment
- `STAGING_SUPABASE_URL` - Staging Supabase instance URL
- `STAGING_SUPABASE_ANON_KEY` - Staging Supabase anonymous key
- `STAGING_SUPABASE_SERVICE_ROLE_KEY` - Staging Supabase service role key
- `STAGING_MAPBOX_TOKEN` - Staging Mapbox access token
- `STAGING_NEXTAUTH_SECRET` - NextAuth secret for staging
- `STAGING_GOOGLE_CLIENT_ID` - Google OAuth client ID
- `STAGING_GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `STAGING_DATABASE_URL` - Database connection string
- `STAGING_ENCRYPTION_KEY` - Data encryption key
- `STAGING_REDIS_PASSWORD` - Redis password
- `STAGING_SENTRY_DSN` - Sentry error tracking DSN
- `STAGING_MIXPANEL_TOKEN` - Mixpanel analytics token
- `STAGING_GA_ID` - Google Analytics ID

#### Production Environment
- `PRODUCTION_SUPABASE_URL` - Production Supabase instance URL
- `PRODUCTION_SUPABASE_ANON_KEY` - Production Supabase anonymous key
- `PRODUCTION_SUPABASE_SERVICE_ROLE_KEY` - Production Supabase service role key
- `PRODUCTION_MAPBOX_TOKEN` - Production Mapbox access token
- `PRODUCTION_NEXTAUTH_SECRET` - NextAuth secret for production
- `PRODUCTION_GOOGLE_CLIENT_ID` - Google OAuth client ID
- `PRODUCTION_GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `PRODUCTION_DATABASE_URL` - Production database connection string
- `PRODUCTION_ENCRYPTION_KEY` - Production data encryption key
- `PRODUCTION_REDIS_PASSWORD` - Production Redis password
- `PRODUCTION_SENTRY_DSN` - Production Sentry error tracking DSN
- `PRODUCTION_MIXPANEL_TOKEN` - Production Mixpanel analytics token
- `PRODUCTION_GA_ID` - Production Google Analytics ID

#### Infrastructure
- `PRODUCTION_SSH_KEY` - SSH private key for production server access
- `PRODUCTION_SERVER` - Production server SSH connection string
- `SLACK_WEBHOOK_URL` - Slack webhook for notifications
- `NOTIFICATION_EMAIL` - Email for deployment notifications

## Security Measures

### Code Security
- Dependency vulnerability scanning
- Secret scanning
- SAST (Static Application Security Testing)
- RLS (Row Level Security) policy validation

### Infrastructure Security
- Environment isolation
- Secret management via GitHub Secrets
- SSH key-based authentication
- Docker security scanning

### Runtime Security
- Content Security Policy validation
- HTTPS enforcement
- Rate limiting validation
- Input sanitization testing

## Performance Requirements

### Build Performance
- Build time < 5 minutes
- Test execution < 15 minutes
- Deployment time < 10 minutes

### Application Performance
- Lighthouse Performance Score ≥ 90
- First Contentful Paint < 2s
- Largest Contentful Paint < 3s
- Cumulative Layout Shift < 0.1

### Accessibility Requirements
- WCAG 2.1 AA compliance
- Screen reader compatibility
- Keyboard navigation support
- Color contrast ratio ≥ 4.5:1
- Touch target size ≥ 48×48px

## Monitoring and Alerting

### Deployment Monitoring
- Slack notifications for all deployments
- Email alerts for failures
- Deployment status tracking

### Application Monitoring
- Sentry error tracking
- Mixpanel user analytics
- Performance monitoring
- Uptime monitoring

### Constitutional Compliance Monitoring
- Accessibility compliance tracking
- Security posture monitoring
- Performance regression detection
- PWA functionality validation

## Rollback Procedures

### Automatic Rollback
- Health check failures trigger automatic rollback
- Database connectivity issues trigger rollback
- Performance degradation triggers rollback

### Manual Rollback
```bash
# Emergency rollback command
ssh production-server "cd /opt/rolly && docker-compose -f deploy/production.docker-compose.yml down && docker-compose -f deploy/production.docker-compose.yml up -d --force-recreate"
```

### Rollback Validation
- Health check validation
- Functionality smoke tests
- Performance validation
- Accessibility compliance check

## Troubleshooting

### Common Issues

#### CI Pipeline Failures
1. **Accessibility Tests Fail**
   - Check axe-core violations in test output
   - Validate WCAG 2.1 AA compliance
   - Review color contrast and keyboard navigation

2. **Performance Tests Fail**
   - Check Lighthouse scores
   - Validate bundle size limits
   - Review Core Web Vitals metrics

3. **Security Tests Fail**
   - Review dependency vulnerabilities
   - Check RLS policy violations
   - Validate input sanitization

#### Deployment Failures
1. **Health Check Failures**
   - Check application logs
   - Validate database connectivity
   - Review environment variables

2. **Docker Build Failures**
   - Check Dockerfile syntax
   - Validate build context
   - Review dependency conflicts

### Support Contacts
- **Technical Issues**: Development Team
- **Security Issues**: Security Team
- **Infrastructure Issues**: DevOps Team
- **Emergency Escalation**: On-call Engineer

## Contributing

### Adding New Tests
1. Follow constitutional testing principles
2. Ensure accessibility-first test design
3. Include Hebrew/RTL testing scenarios
4. Add performance impact validation

### Modifying Pipelines
1. Test changes in feature branch
2. Validate with staging deployment
3. Document configuration changes
4. Update this README

### Environment Updates
1. Update all three environments consistently
2. Test changes in staging first
3. Coordinate production updates
4. Maintain backup procedures

---

**Remember**: Every deployment affects real wheelchair users navigating Israel. The CI/CD pipeline is our commitment to reliability, accessibility, and trust in the community we serve.