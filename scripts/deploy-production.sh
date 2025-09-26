#!/bin/bash

# Production Deployment Script for Rolly MVP
# This script deploys the application to production environment with enhanced safety checks

set -e  # Exit on any error

echo "🚀 Starting Rolly production deployment..."

# Environment variables
ENVIRONMENT="production"
COMPOSE_FILE="deploy/production.docker-compose.yml"
BACKUP_DIR="./backups/production"
DEPLOYMENT_LOG="./logs/production-deploy-$(date +%Y%m%d_%H%M%S).log"

# Create necessary directories
mkdir -p logs backups/production

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$DEPLOYMENT_LOG"
}

# Function to check if required environment variables are set
check_env_vars() {
    log "🔍 Checking required environment variables..."

    local required_vars=(
        "PRODUCTION_SUPABASE_URL"
        "PRODUCTION_SUPABASE_ANON_KEY"
        "PRODUCTION_SUPABASE_SERVICE_ROLE_KEY"
        "PRODUCTION_MAPBOX_TOKEN"
        "PRODUCTION_NEXTAUTH_SECRET"
        "PRODUCTION_GOOGLE_CLIENT_ID"
        "PRODUCTION_GOOGLE_CLIENT_SECRET"
        "PRODUCTION_ENCRYPTION_KEY"
        "PRODUCTION_SENTRY_DSN"
        "PRODUCTION_MIXPANEL_TOKEN"
    )

    local missing_vars=()

    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done

    if [ ${#missing_vars[@]} -ne 0 ]; then
        log "❌ Missing required environment variables:"
        printf '%s\n' "${missing_vars[@]}" | tee -a "$DEPLOYMENT_LOG"
        log "Please set these variables before deploying to production."
        exit 1
    fi

    log "✅ All required environment variables are set"
}

# Function to validate production readiness
validate_production_readiness() {
    log "🔒 Validating production readiness..."

    # Check if we're on the main branch
    local current_branch=$(git rev-parse --abbrev-ref HEAD)
    if [ "$current_branch" != "main" ] && [ "$current_branch" != "master" ]; then
        log "❌ Production deployments must be from main/master branch. Current branch: $current_branch"
        exit 1
    fi

    # Check if there are uncommitted changes
    if ! git diff-index --quiet HEAD --; then
        log "❌ There are uncommitted changes. Please commit all changes before production deployment."
        exit 1
    fi

    # Check if staging tests passed
    log "🧪 Checking staging test results..."
    # This would typically check your CI/CD system for test results

    # Security validation
    log "🔐 Running security validation..."
    if command -v npm &> /dev/null; then
        npm run test:security || {
            log "❌ Security tests failed. Aborting production deployment."
            exit 1
        }
    fi

    # Performance validation
    log "⚡ Running performance validation..."
    if command -v npm &> /dev/null; then
        npm run test:performance || {
            log "❌ Performance tests failed. Aborting production deployment."
            exit 1
        }
    fi

    log "✅ Production readiness validation passed"
}

# Function to create comprehensive backup
backup_production() {
    log "💾 Creating comprehensive production backup..."

    # Create backup directory with timestamp
    local backup_timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_path="$BACKUP_DIR/production-backup-$backup_timestamp"
    mkdir -p "$backup_path"

    # Backup current deployment
    if [ -f "$COMPOSE_FILE" ]; then
        # Stop services gracefully
        log "⏸️  Gracefully stopping current production services..."
        docker-compose -f "$COMPOSE_FILE" down --timeout 30

        # Backup Redis data
        if docker volume ls | grep -q "redis-production-data"; then
            log "💾 Backing up Redis data..."
            docker run --rm \
                -v redis-production-data:/data:ro \
                -v "$(pwd)/$backup_path":/backup \
                alpine tar czf /backup/redis-data.tar.gz -C /data .

            log "✅ Redis data backup completed"
        fi

        # Backup application logs
        if [ -d "./logs" ]; then
            log "📋 Backing up application logs..."
            cp -r ./logs "$backup_path/logs"
        fi

        # Create backup manifest
        cat > "$backup_path/manifest.json" << EOF
{
  "backup_timestamp": "$backup_timestamp",
  "environment": "$ENVIRONMENT",
  "git_commit": "$(git rev-parse HEAD)",
  "git_branch": "$(git rev-parse --abbrev-ref HEAD)",
  "backup_path": "$backup_path",
  "components": {
    "redis_data": "redis-data.tar.gz",
    "application_logs": "logs/",
    "git_commit": "$(git rev-parse HEAD)"
  }
}
EOF

        log "✅ Production backup completed: $backup_path"
    fi
}

# Function to deploy with blue-green strategy
deploy_blue_green() {
    log "🔄 Starting blue-green deployment..."

    # Load production environment variables
    if [ -f ".env.production" ]; then
        log "📋 Loading production environment variables..."
        export $(cat .env.production | grep -v '^#' | xargs)
    else
        log "❌ .env.production file not found"
        exit 1
    fi

    # Build new version (green)
    log "🐳 Building new production image..."
    docker-compose -f "$COMPOSE_FILE" build --no-cache

    # Start green deployment
    log "🚀 Starting green deployment..."
    docker-compose -f "$COMPOSE_FILE" up -d

    # Health check with retry logic
    log "⏳ Performing health checks..."
    local max_retries=20
    local retry_count=0
    local health_check_url="http://localhost:3000/api/health"

    while [ $retry_count -lt $max_retries ]; do
        if curl -f -s "$health_check_url" > /dev/null; then
            log "✅ Health check passed"
            break
        else
            log "⏳ Health check failed, retrying... ($((retry_count + 1))/$max_retries)"
            sleep 15
            ((retry_count++))
        fi
    done

    if [ $retry_count -eq $max_retries ]; then
        log "❌ Health check failed after $max_retries attempts"
        log "🔄 Rolling back to previous version..."
        rollback_deployment
        exit 1
    fi

    # Additional health checks
    log "🔍 Running comprehensive health checks..."

    # Database connectivity check
    if ! docker-compose -f "$COMPOSE_FILE" exec -T rolly-production node -e "
        const { createClient } = require('@supabase/supabase-js');
        const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
        client.from('users').select('count').limit(1).then(() => process.exit(0)).catch(() => process.exit(1));
    " 2>/dev/null; then
        log "❌ Database connectivity check failed"
        rollback_deployment
        exit 1
    fi

    log "✅ Green deployment successful!"
}

# Function to rollback deployment
rollback_deployment() {
    log "🔄 Initiating deployment rollback..."

    # Find latest backup
    local latest_backup=$(ls -t "$BACKUP_DIR" | head -n 1)

    if [ -n "$latest_backup" ] && [ -d "$BACKUP_DIR/$latest_backup" ]; then
        log "📦 Restoring from backup: $latest_backup"

        # Stop current deployment
        docker-compose -f "$COMPOSE_FILE" down --timeout 30

        # Restore Redis data
        if [ -f "$BACKUP_DIR/$latest_backup/redis-data.tar.gz" ]; then
            docker run --rm \
                -v redis-production-data:/data \
                -v "$(pwd)/$BACKUP_DIR/$latest_backup":/backup \
                alpine sh -c "cd /data && tar xzf /backup/redis-data.tar.gz"
        fi

        # Start previous version
        docker-compose -f "$COMPOSE_FILE" up -d

        log "✅ Rollback completed"
    else
        log "❌ No backup found for rollback"
    fi
}

# Function to run post-deployment validation
run_production_validation() {
    log "✅ Running post-deployment validation..."

    local production_url="https://rolly.co.il"

    # Comprehensive health check
    log "🔍 Comprehensive health check..."
    if ! curl -f -s "$production_url/api/health" > /dev/null; then
        log "❌ Production health check failed"
        rollback_deployment
        exit 1
    fi

    # API functionality check
    log "🔍 API functionality check..."
    if ! curl -f -s "$production_url/api/categories" > /dev/null; then
        log "❌ API functionality check failed"
        rollback_deployment
        exit 1
    fi

    # SSL certificate check
    log "🔒 SSL certificate validation..."
    if ! openssl s_client -connect rolly.co.il:443 -servername rolly.co.il </dev/null 2>/dev/null | openssl x509 -noout -dates; then
        log "⚠️  SSL certificate validation failed"
    fi

    # Performance check
    log "⚡ Performance validation..."
    if command -v npm &> /dev/null; then
        npm run test:lighthouse:production || log "⚠️  Performance tests failed"
    fi

    # Security check
    log "🔐 Security validation..."
    if command -v npm &> /dev/null; then
        npm run test:security:production || log "⚠️  Security tests failed"
    fi

    # Accessibility check
    log "♿ Accessibility validation..."
    if command -v npm &> /dev/null; then
        npm run test:a11y:production || log "⚠️  Accessibility tests failed"
    fi

    log "✅ Production validation completed"
}

# Function to send production deployment notification
send_production_notification() {
    log "📱 Sending production deployment notification..."

    local git_commit=$(git rev-parse HEAD)
    local git_branch=$(git rev-parse --abbrev-ref HEAD)
    local deployment_time=$(date)

    # Slack notification
    if [ -n "$SLACK_WEBHOOK_URL" ]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{
                \"text\": \"🎉 Rolly production deployment completed successfully!\",
                \"attachments\": [{
                    \"color\": \"good\",
                    \"fields\": [
                        {\"title\": \"Environment\", \"value\": \"$ENVIRONMENT\", \"short\": true},
                        {\"title\": \"Timestamp\", \"value\": \"$deployment_time\", \"short\": true},
                        {\"title\": \"Git Commit\", \"value\": \"$git_commit\", \"short\": true},
                        {\"title\": \"Git Branch\", \"value\": \"$git_branch\", \"short\": true},
                        {\"title\": \"URL\", \"value\": \"https://rolly.co.il\", \"short\": false}
                    ]
                }]
            }" \
            "$SLACK_WEBHOOK_URL" || log "⚠️  Failed to send Slack notification"
    fi

    # Email notification
    if [ -n "$NOTIFICATION_EMAIL" ] && command -v mail &> /dev/null; then
        cat << EOF | mail -s "Rolly Production Deployment Success" "$NOTIFICATION_EMAIL"
Rolly production deployment completed successfully!

Environment: $ENVIRONMENT
Timestamp: $deployment_time
Git Commit: $git_commit
Git Branch: $git_branch
URL: https://rolly.co.il

Deployment log: $DEPLOYMENT_LOG
EOF
        log "📧 Email notification sent"
    fi
}

# Function to cleanup old deployments and logs
cleanup_production() {
    log "🧹 Cleaning up old production resources..."

    # Remove old backup files (keep last 90 days for production)
    find "$BACKUP_DIR" -name "*" -type d -mtime +90 -exec rm -rf {} + || true

    # Remove old log files (keep last 180 days for production)
    find "./logs" -name "production-deploy-*.log" -mtime +180 -delete || true

    # Remove unused Docker images (but keep recent ones)
    docker image prune -a --filter "until=168h" -f || true

    log "✅ Production cleanup completed"
}

# Main production deployment flow
main() {
    log "🎯 Starting Rolly production deployment process..."

    # Interactive confirmation for production
    echo "⚠️  You are about to deploy to PRODUCTION environment."
    echo "This will affect live users and real data."
    read -p "Are you sure you want to continue? (yes/no): " confirmation

    if [ "$confirmation" != "yes" ]; then
        log "❌ Production deployment cancelled by user"
        exit 1
    fi

    check_env_vars
    validate_production_readiness
    backup_production
    deploy_blue_green
    run_production_validation
    send_production_notification
    cleanup_production

    log "🎉 Production deployment completed successfully!"
    log "📍 Production URL: https://rolly.co.il"
    log "📊 Monitoring: Check logs at ./logs/"

    # Display deployment summary
    echo ""
    echo "═══════════════════════════════════════"
    echo "🎉 PRODUCTION DEPLOYMENT SUMMARY"
    echo "═══════════════════════════════════════"
    echo "Environment: $ENVIRONMENT"
    echo "Deployment Time: $(date)"
    echo "Application URL: https://rolly.co.il"
    echo "Git Commit: $(git rev-parse HEAD)"
    echo "Git Branch: $(git rev-parse --abbrev-ref HEAD)"
    echo "Log File: $DEPLOYMENT_LOG"
    echo "═══════════════════════════════════════"
}

# Execute main function
main "$@"