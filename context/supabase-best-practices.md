# Supabase Best Practices Guide

## 🚨 Critical Security

### Row Level Security (RLS) - MANDATORY
- **Enable RLS on ALL public tables**
- Tables via Dashboard = RLS enabled by default
- SQL editor tables = manual RLS required

```sql
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;
```

### API Key Security
- **NEVER expose service role key** on frontend
- Service role = admin privileges, server-only
- Store keys in environment variables

---

## 🔐 Authentication

### Production Requirements
- Strong password policies + email verification
- Multi-factor authentication (MFA)
- Rate limiting on auth endpoints
- Custom SMTP for auth emails

### Auth Roles
- `anon`: Unauthenticated requests
- `authenticated`: Logged-in users

---

## 🛡️ RLS Implementation

### Policy Patterns
```sql
-- User-owned data
CREATE POLICY "users_own_data" ON profiles
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

-- Multi-tenant
CREATE POLICY "tenant_isolation" ON projects
    FOR ALL TO authenticated
    USING (tenant_id = auth.jwt() ->> 'tenant_id');

-- Role-based
CREATE POLICY "role_based" ON documents
    FOR SELECT TO authenticated
    USING (
        auth.jwt() ->> 'role' = 'admin' OR
        auth.uid() = owner_id
    );
```

### Performance Tips
- Add indexes on policy columns
- Use `select` in policy functions
- Always filter queries
- Minimize joins in policies

### Helper Functions
- `auth.uid()`: Current user ID
- `auth.jwt()`: JWT claims access
- `auth.jwt() ->> 'claim'`: Extract specific claim

---

## 🏠 Local Development

### Setup with MCP Integration
```bash
# Install CLI
npm install supabase --save-dev

# Initialize project
npx supabase init

# Start local stack
npx supabase start
# Access: http://localhost:54323 (Studio)
# MCP connects to: postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

### MCP Configuration (AI-Enhanced Development)
```json
// mcp.json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres", "postgresql://postgres:postgres@127.0.0.1:54322/postgres"]
    }
  }
}
```

### AI-Assisted Workflow Benefits
- **Natural Language Queries**: Ask Claude to analyze your schema
- **Schema Design**: Get AI suggestions for table structure and relationships
- **RLS Policy Generation**: AI-assisted Row Level Security policy creation
- **Query Optimization**: Real-time query performance suggestions
- **Migration Planning**: AI-guided database migration strategies

### Environment Variables
```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=local-anon-key

# Production
NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=prod-anon-key
```

### Migration Workflow
```bash
# Create migration
npx supabase migration new migration_name

# Test locally
npx supabase db reset

# Deploy to production
npx supabase db push
```

### Type Generation
```bash
# Local types
npx supabase gen types typescript --local > types/supabase.ts

# Production types
npx supabase gen types typescript --project-id ID > types/supabase.ts
```

---

## 🚀 Production Checklist

### Security
- [ ] RLS enabled with policies on all tables
- [ ] MFA configured for users
- [ ] Custom SMTP setup
- [ ] Rate limits configured
- [ ] Environment variables secured

### Performance
- [ ] Database indexes created
- [ ] Load testing completed
- [ ] Monitoring setup
- [ ] Read replicas configured (if needed)

### Backup & Recovery
- [ ] Point in Time Recovery enabled (>4GB databases)
- [ ] Migration rollback strategy documented

---

## 🧪 Testing RLS

### Local Testing
```bash
# Connect to local DB
npx supabase db shell

# Test as user
psql> SET SESSION AUTHORIZATION 'authenticated';
psql> SET request.jwt.claims TO '{"sub":"user-id","role":"authenticated"}';
psql> SELECT * FROM table_name;
```

### Common Test Scenarios
- Authenticated vs anonymous access
- Cross-user data access attempts
- Role-based permission boundaries

---

## 🔧 Troubleshooting

### Common Issues
```bash
# Port conflicts
npx supabase stop && npx supabase start

# Check status
npx supabase status

# View logs
npx supabase logs
```

### Performance Debug
```sql
-- Check query performance
SELECT query, calls, mean_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC;
```

---

## 🔄 Development vs Production Workflows

### Environment Strategy
- **Local**: Supabase CLI + Docker for development
- **Staging**: Separate Supabase project for testing
- **Production**: Main Supabase project with strict access

### Development Workflow (MCP-Enhanced)
```bash
# 1. Local development with AI assistance
npx supabase start                    # Start local stack + enable MCP
# Use Claude for: schema design, RLS policies, query optimization
npx supabase migration new feature    # Create migration
npx supabase db reset                 # Test migration locally

# 2. Push to staging
git push origin feature-branch        # Trigger staging deploy
npx supabase db push --project-id staging-project-id

# 3. Production deployment
git push origin main                  # Merge to main
npx supabase db push --project-id production-project-id
```

### MCP Development Examples
```bash
# Instead of manually writing SQL, ask Claude:
# "Show me all tables in my database"
# "Create RLS policy for university student isolation"
# "Optimize this query for performance"
# "Design a schema for course management"
# "Generate migration for adding new table"
```

### Branching Strategy
```
main (production) ← develop (staging) ← feature-branches (local)
```

### Environment Configuration
```typescript
// lib/supabase-config.ts
const configs = {
  development: {
    url: 'http://localhost:54321',
    anonKey: process.env.SUPABASE_ANON_KEY_LOCAL!
  },
  staging: {
    url: process.env.SUPABASE_URL_STAGING!,
    anonKey: process.env.SUPABASE_ANON_KEY_STAGING!
  },
  production: {
    url: process.env.SUPABASE_URL_PROD!,
    anonKey: process.env.SUPABASE_ANON_KEY_PROD!
  }
}

const config = configs[process.env.NODE_ENV as keyof typeof configs]
export const supabase = createClient(config.url, config.anonKey)
```

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy Supabase

on:
  push:
    branches: [develop, main]

jobs:
  deploy-staging:
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: supabase/setup-cli@v1
      - run: supabase db push --project-id ${{ secrets.STAGING_PROJECT_ID }}

  deploy-production:
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: supabase/setup-cli@v1
      - run: supabase db push --project-id ${{ secrets.PROD_PROJECT_ID }}
```

### Migration Management
```bash
# Pull existing schema (one-time)
npx supabase db pull --project-id prod-id

# Generate migration from changes
npx supabase db diff --use-migra -f migration_name

# Preview before deploying
npx supabase db push --dry-run --project-id prod-id
```

### Environment Isolation Best Practices
- **Separate projects**: Different Supabase projects for each environment
- **No shared data**: Staging starts without production data
- **Environment-specific secrets**: Different API keys per environment
- **Access control**: Restrict production access to qualified team members
- **Testing first**: Always test in staging before production

### Data Management
```sql
-- Development: Use seed data
-- supabase/seed.sql
INSERT INTO profiles (user_id, full_name) VALUES
  ('dev-user-1', 'Dev User'),
  ('dev-user-2', 'Test Admin');

-- Staging: Sanitized production data or realistic test data
-- Production: Real user data with proper RLS
```

### Troubleshooting Environment Issues
```bash
# Check which project you're linked to
npx supabase status

# Switch project context
npx supabase link --project-ref new-project-id

# Reset local environment
npx supabase stop && npx supabase start
```

---

## 🎯 Project-Specific (Spike)

### Academic Data Security
```sql
-- University isolation
CREATE POLICY "university_isolation" ON student_courses
    FOR ALL TO authenticated
    USING (
        university_id = auth.jwt() ->> 'university_id' AND
        student_id = auth.uid()
    );
```

### Environment-Aware Client
```typescript
const supabaseUrl = process.env.NODE_ENV === 'development'
  ? 'http://localhost:54321'
  : process.env.NEXT_PUBLIC_SUPABASE_URL!

export const supabase = createClient(supabaseUrl, anonKey)
```

---

## 📋 Quick Commands

```bash
# Development (MCP-Enhanced)
npx supabase start          # Start local + enable MCP connection
npx supabase stop           # Stop local + disable MCP
npx supabase db reset       # Reset & migrate

# Production
npx supabase db push        # Deploy migrations
npx supabase gen types      # Generate types

# Debugging
npx supabase status         # Check services + connection string
npx supabase logs           # View logs

# MCP Integration
# Ask Claude: "What's my database schema?"
# Ask Claude: "Create student_courses table with RLS"
# Ask Claude: "Show me query performance issues"
```

---

## 📚 Resources

- [RLS Guide](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Production Checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
- [Local Development](https://supabase.com/docs/guides/local-development)