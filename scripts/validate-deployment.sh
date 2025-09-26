#!/bin/bash

# Deployment Validation Script for Rolly MVP
# This script validates that all deployment components are properly configured

set -e

echo "🔍 Rolly MVP Deployment Validation"
echo "=================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    local status=$1
    local message=$2

    case $status in
        "success")
            echo -e "${GREEN}✅ $message${NC}"
            ;;
        "warning")
            echo -e "${YELLOW}⚠️  $message${NC}"
            ;;
        "error")
            echo -e "${RED}❌ $message${NC}"
            ;;
        "info")
            echo -e "${BLUE}ℹ️  $message${NC}"
            ;;
    esac
}

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check file existence
check_file() {
    local file=$1
    local description=$2

    if [ -f "$file" ]; then
        print_status "success" "$description exists: $file"
        return 0
    else
        print_status "error" "$description missing: $file"
        return 1
    fi
}

# Function to check directory existence
check_directory() {
    local dir=$1
    local description=$2

    if [ -d "$dir" ]; then
        print_status "success" "$description exists: $dir"
        return 0
    else
        print_status "error" "$description missing: $dir"
        return 1
    fi
}

# Initialize counters
total_checks=0
passed_checks=0

# Helper function to run check and count
run_check() {
    ((total_checks++))
    if "$@"; then
        ((passed_checks++))
    fi
}

print_status "info" "Starting deployment validation..."
echo ""

# 1. Check required tools
echo "🛠️  Checking Required Tools"
echo "============================="

check_docker() {
    if command_exists docker; then
        print_status "success" "Docker is installed"
        docker --version
        return 0
    else
        print_status "error" "Docker is not installed"
        return 1
    fi
}

check_docker_compose() {
    if command_exists docker-compose; then
        print_status "success" "Docker Compose is installed"
        docker-compose --version
        return 0
    else
        print_status "error" "Docker Compose is not installed"
        return 1
    fi
}

check_node() {
    if command_exists node; then
        print_status "success" "Node.js is installed"
        node --version
        return 0
    else
        print_status "error" "Node.js is not installed"
        return 1
    fi
}

check_npm() {
    if command_exists npm; then
        print_status "success" "npm is installed"
        npm --version
        return 0
    else
        print_status "error" "npm is not installed"
        return 1
    fi
}

run_check check_docker
run_check check_docker_compose
run_check check_node
run_check check_npm

echo ""

# 2. Check deployment files
echo "📁 Checking Deployment Files"
echo "============================"

run_check check_file "Dockerfile" "Dockerfile"
run_check check_file ".dockerignore" "Docker ignore file"
run_check check_file "deploy/staging.docker-compose.yml" "Staging Docker Compose"
run_check check_file "deploy/production.docker-compose.yml" "Production Docker Compose"
run_check check_file "scripts/deploy-staging.sh" "Staging deployment script"
run_check check_file "scripts/deploy-production.sh" "Production deployment script"

echo ""

# 3. Check CI/CD files
echo "🔄 Checking CI/CD Configuration"
echo "==============================="

run_check check_directory ".github" "GitHub directory"
run_check check_directory ".github/workflows" "GitHub workflows directory"
run_check check_file ".github/workflows/ci.yml" "CI workflow"
run_check check_file ".github/workflows/cd-staging.yml" "Staging CD workflow"
run_check check_file ".github/workflows/cd-production.yml" "Production CD workflow"
run_check check_file ".github/README.md" "CI/CD documentation"

echo ""

# 4. Check environment files
echo "🌍 Checking Environment Configuration"
echo "====================================="

run_check check_file ".env.example" "Environment example file"
run_check check_file ".env.staging" "Staging environment file"
run_check check_file ".env.production" "Production environment file"

# Check environment variables in .env.example
if [ -f ".env.example" ]; then
    required_vars=(
        "NEXT_PUBLIC_SUPABASE_URL"
        "NEXT_PUBLIC_SUPABASE_ANON_KEY"
        "SUPABASE_SERVICE_ROLE_KEY"
        "NEXT_PUBLIC_MAPBOX_TOKEN"
        "NEXTAUTH_SECRET"
        "NEXTAUTH_URL"
        "GOOGLE_CLIENT_ID"
        "GOOGLE_CLIENT_SECRET"
        "DATABASE_URL"
        "ENCRYPTION_KEY"
    )

    print_status "info" "Checking required environment variables in .env.example..."

    for var in "${required_vars[@]}"; do
        if grep -q "^$var=" .env.example; then
            print_status "success" "Environment variable $var is documented"
            ((passed_checks++))
        else
            print_status "warning" "Environment variable $var not found in .env.example"
        fi
        ((total_checks++))
    done
fi

echo ""

# 5. Check package.json scripts
echo "📦 Checking Package.json Scripts"
echo "================================"

required_scripts=(
    "build"
    "build:staging"
    "build:production"
    "start"
    "test"
    "test:e2e"
    "test:a11y"
    "test:security"
    "test:performance"
    "lint"
    "type-check"
    "validate"
    "docker:build"
    "docker:build:staging"
    "docker:build:production"
)

if [ -f "package.json" ]; then
    for script in "${required_scripts[@]}"; do
        if npm run-script --silent | grep -q "^  $script$" 2>/dev/null || \
           grep -q "\"$script\":" package.json; then
            print_status "success" "Script '$script' is defined"
            ((passed_checks++))
        else
            print_status "error" "Script '$script' is missing"
        fi
        ((total_checks++))
    done
else
    print_status "error" "package.json not found"
    ((total_checks++))
fi

echo ""

# 6. Check application health endpoint
echo "🏥 Checking Health Endpoint"
echo "=========================="

run_check check_file "app/api/health/route.ts" "Health check API endpoint"

echo ""

# 7. Validate Docker configuration
echo "🐳 Validating Docker Configuration"
echo "=================================="

# Check if Dockerfile is valid
validate_dockerfile() {
    if docker build --no-cache --target production -t rolly-validation-test . >/dev/null 2>&1; then
        print_status "success" "Dockerfile builds successfully"
        # Clean up test image
        docker rmi rolly-validation-test >/dev/null 2>&1 || true
        return 0
    else
        print_status "error" "Dockerfile build failed"
        return 1
    fi
}

run_check validate_dockerfile

# Validate docker-compose files
validate_staging_compose() {
    if docker-compose -f deploy/staging.docker-compose.yml config >/dev/null 2>&1; then
        print_status "success" "Staging docker-compose.yml is valid"
        return 0
    else
        print_status "error" "Staging docker-compose.yml has syntax errors"
        return 1
    fi
}

validate_production_compose() {
    if docker-compose -f deploy/production.docker-compose.yml config >/dev/null 2>&1; then
        print_status "success" "Production docker-compose.yml is valid"
        return 0
    else
        print_status "error" "Production docker-compose.yml has syntax errors"
        return 1
    fi
}

run_check validate_staging_compose
run_check validate_production_compose

echo ""

# 8. Check deployment script permissions
echo "🔐 Checking Script Permissions"
echo "=============================="

deployment_scripts=(
    "scripts/deploy-staging.sh"
    "scripts/deploy-production.sh"
    "scripts/validate-deployment.sh"
)

for script in "${deployment_scripts[@]}"; do
    if [ -f "$script" ]; then
        if [ -x "$script" ]; then
            print_status "success" "Script $script is executable"
            ((passed_checks++))
        else
            print_status "warning" "Script $script is not executable (will be fixed)"
            chmod +x "$script"
            ((passed_checks++))
        fi
    else
        print_status "error" "Script $script not found"
    fi
    ((total_checks++))
done

echo ""

# 9. Constitutional compliance check
echo "⚖️  Constitutional Compliance Check"
echo "=================================="

# Check if constitutional principles are documented
run_check check_file "CLAUDE.md" "Project constitution (CLAUDE.md)"
run_check check_file "context/design-principles.md" "Design principles"
run_check check_file "context/security-principles.md" "Security principles"

# Check for accessibility-first indicators
check_accessibility_indicators() {
    if grep -q "accessibility" .github/workflows/ci.yml 2>/dev/null; then
        print_status "success" "Accessibility tests are in CI pipeline"
        return 0
    else
        print_status "error" "Accessibility tests not found in CI pipeline"
        return 1
    fi
}

check_security_indicators() {
    if grep -q "security" .github/workflows/ci.yml 2>/dev/null; then
        print_status "success" "Security tests are in CI pipeline"
        return 0
    else
        print_status "error" "Security tests not found in CI pipeline"
        return 1
    fi
}

run_check check_accessibility_indicators
run_check check_security_indicators

echo ""

# Final summary
echo "📊 Validation Summary"
echo "===================="

percentage=$((passed_checks * 100 / total_checks))

echo "Total checks: $total_checks"
echo "Passed checks: $passed_checks"
echo "Success rate: $percentage%"

if [ $percentage -ge 90 ]; then
    print_status "success" "Deployment configuration is excellent! ($percentage%)"
    exit_code=0
elif [ $percentage -ge 80 ]; then
    print_status "warning" "Deployment configuration is good but needs minor fixes ($percentage%)"
    exit_code=0
elif [ $percentage -ge 70 ]; then
    print_status "warning" "Deployment configuration needs attention ($percentage%)"
    exit_code=1
else
    print_status "error" "Deployment configuration has serious issues ($percentage%)"
    exit_code=1
fi

echo ""
echo "🎯 Next Steps"
echo "============="

if [ $percentage -lt 100 ]; then
    echo "1. Fix any failed checks listed above"
    echo "2. Re-run this validation script"
    echo "3. Test deployment in staging environment"
    echo "4. Review CI/CD pipeline configuration"
fi

echo "5. Set up required GitHub secrets"
echo "6. Test CI pipeline with a pull request"
echo "7. Validate staging deployment"
echo "8. Document any custom deployment procedures"

echo ""
print_status "info" "Validation complete! See details above."

exit $exit_code