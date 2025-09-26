#!/bin/bash

# Staging Deployment Script for Rolly MVP
# This script deploys the application to staging environment

set -e  # Exit on any error

echo "🚀 Starting Rolly staging deployment..."

# Environment variables
ENVIRONMENT="staging"
COMPOSE_FILE="deploy/staging.docker-compose.yml"
BACKUP_DIR="./backups/staging"
DEPLOYMENT_LOG="./logs/staging-deploy-$(date +%Y%m%d_%H%M%S).log"

# Create necessary directories
mkdir -p logs backups/staging

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$DEPLOYMENT_LOG"
}

# Function to check if required environment variables are set
check_env_vars() {
    log "🔍 Checking required environment variables..."

    local required_vars=(
        "STAGING_SUPABASE_URL"
        "STAGING_SUPABASE_ANON_KEY"
        "STAGING_SUPABASE_SERVICE_ROLE_KEY"
        "STAGING_MAPBOX_TOKEN"
        "STAGING_NEXTAUTH_SECRET"
        "STAGING_GOOGLE_CLIENT_ID"
        "STAGING_GOOGLE_CLIENT_SECRET"
        "STAGING_ENCRYPTION_KEY"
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
        log "Please set these variables before deploying."
        exit 1
    fi

    log "✅ All required environment variables are set"
}

# Function to backup current staging deployment
backup_current() {
    log "💾 Creating backup of current staging deployment..."

    if [ -f "$COMPOSE_FILE" ]; then
        docker-compose -f "$COMPOSE_FILE" down --volumes || true

        # Backup Redis data if it exists
        if docker volume ls | grep -q "redis-staging-data"; then
            docker run --rm -v redis-staging-data:/data -v "$(pwd)/$BACKUP_DIR":/backup alpine tar czf /backup/staging-backup-$(date +%Y%m%d_%H%M%S).tar.gz -C /data . || true
            log "✅ Staging data backup completed"
        fi
    fi
}

# Function to build and deploy
deploy() {
    log "🔨 Building and deploying staging environment..."

    # Load staging environment variables
    if [ -f ".env.staging" ]; then
        log "📋 Loading staging environment variables..."
        export $(cat .env.staging | grep -v '^#' | xargs)
    else
        log "⚠️  .env.staging file not found, using system environment variables"
    fi

    # Build Docker image
    log "🐳 Building Docker image..."
    docker-compose -f "$COMPOSE_FILE" build --no-cache

    # Start services
    log "🚀 Starting staging services..."
    docker-compose -f "$COMPOSE_FILE" up -d

    # Wait for services to be healthy
    log "⏳ Waiting for services to be healthy..."
    sleep 30

    # Check service health
    if docker-compose -f "$COMPOSE_FILE" ps | grep -q "Up"; then
        log "✅ Staging deployment successful!"
    else
        log "❌ Staging deployment failed!"
        docker-compose -f "$COMPOSE_FILE" logs
        exit 1
    fi
}

# Function to run post-deployment tests
run_tests() {
    log "🧪 Running post-deployment tests..."

    # Basic health check
    local staging_url="https://staging.rolly.co.il"
    local max_retries=10
    local retry_count=0

    while [ $retry_count -lt $max_retries ]; do
        if curl -f -s "$staging_url/api/health" > /dev/null; then
            log "✅ Health check passed"
            break
        else
            log "⏳ Health check failed, retrying... ($((retry_count + 1))/$max_retries)"
            sleep 10
            ((retry_count++))
        fi
    done

    if [ $retry_count -eq $max_retries ]; then
        log "❌ Health check failed after $max_retries attempts"
        exit 1
    fi

    # Run accessibility tests
    if command -v npm &> /dev/null; then
        log "🔍 Running accessibility tests..."
        npm run test:a11y:staging || log "⚠️  Accessibility tests failed"
    fi

    # Run security tests
    if command -v npm &> /dev/null; then
        log "🔒 Running security tests..."
        npm run test:security:staging || log "⚠️  Security tests failed"
    fi
}

# Function to send deployment notification
send_notification() {
    log "📱 Sending deployment notification..."

    # Slack notification (if webhook URL is set)
    if [ -n "$SLACK_WEBHOOK_URL" ]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"🚀 Rolly staging deployment completed successfully!\nEnvironment: $ENVIRONMENT\nTimestamp: $(date)\nURL: https://staging.rolly.co.il\"}" \
            "$SLACK_WEBHOOK_URL" || log "⚠️  Failed to send Slack notification"
    fi

    # Email notification (if configured)
    if [ -n "$NOTIFICATION_EMAIL" ] && command -v mail &> /dev/null; then
        echo "Rolly staging deployment completed successfully at $(date)" | \
            mail -s "Rolly Staging Deployment Success" "$NOTIFICATION_EMAIL" || \
            log "⚠️  Failed to send email notification"
    fi
}

# Function to cleanup old deployments
cleanup() {
    log "🧹 Cleaning up old deployments..."

    # Remove old backup files (keep last 30 days)
    find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete || true

    # Remove old log files (keep last 60 days)
    find "./logs" -name "staging-deploy-*.log" -mtime +60 -delete || true

    # Remove unused Docker images
    docker image prune -f || true

    log "✅ Cleanup completed"
}

# Main deployment flow
main() {
    log "🎯 Starting Rolly staging deployment process..."

    check_env_vars
    backup_current
    deploy
    run_tests
    send_notification
    cleanup

    log "🎉 Staging deployment completed successfully!"
    log "📍 Staging URL: https://staging.rolly.co.il"
    log "📊 Monitoring: Check logs at ./logs/"

    # Display deployment summary
    echo ""
    echo "═══════════════════════════════════════"
    echo "🎉 STAGING DEPLOYMENT SUMMARY"
    echo "═══════════════════════════════════════"
    echo "Environment: $ENVIRONMENT"
    echo "Deployment Time: $(date)"
    echo "Application URL: https://staging.rolly.co.il"
    echo "Log File: $DEPLOYMENT_LOG"
    echo "═══════════════════════════════════════"
}

# Execute main function
main "$@"