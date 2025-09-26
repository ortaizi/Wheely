#!/usr/bin/env node

/**
 * Environment Validation Script for Rolly MVP
 * Validates environment configuration for development, staging, and production
 */

const fs = require('fs');
const path = require('path');

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function getEnvironment() {
  return process.env.NEXT_PUBLIC_ENVIRONMENT || process.env.NODE_ENV || 'development';
}

function validateRequiredEnvVars(environment) {
  log('blue', `\n🔍 Validating required environment variables for ${environment}...`);

  const baseRequiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_MAPBOX_TOKEN',
    'NEXTAUTH_SECRET',
  ];

  const productionRequiredVars = [
    ...baseRequiredVars,
    'SUPABASE_SERVICE_ROLE_KEY',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'ENCRYPTION_KEY',
    'NEXT_PUBLIC_SENTRY_DSN',
    'NEXT_PUBLIC_MIXPANEL_TOKEN',
  ];

  const requiredVars = environment === 'production' ? productionRequiredVars : baseRequiredVars;
  const missingVars = [];
  const presentVars = [];

  requiredVars.forEach(varName => {
    if (process.env[varName]) {
      presentVars.push(varName);
    } else {
      missingVars.push(varName);
    }
  });

  // Display results
  if (presentVars.length > 0) {
    log('green', `✅ Present variables (${presentVars.length}):`);
    presentVars.forEach(varName => {
      const value = process.env[varName];
      const maskedValue = value.length > 10 ? `${value.substring(0, 10)}...` : value;
      console.log(`   ${varName}: ${maskedValue}`);
    });
  }

  if (missingVars.length > 0) {
    log('red', `❌ Missing variables (${missingVars.length}):`);
    missingVars.forEach(varName => {
      console.log(`   ${varName}`);
    });

    if (environment === 'production') {
      log('red', '\n❌ Missing required environment variables for production deployment!');
      process.exit(1);
    } else {
      log('yellow', `\n⚠️  Missing environment variables for ${environment}. Application may not function correctly.`);
    }
  } else {
    log('green', `✅ All required environment variables are present for ${environment}`);
  }
}

function validateEnvironmentFile(environment) {
  log('blue', `\n📁 Checking environment file for ${environment}...`);

  const envFile = `.env.${environment}`;
  const envFilePath = path.join(process.cwd(), envFile);

  if (fs.existsSync(envFilePath)) {
    log('green', `✅ Environment file found: ${envFile}`);

    // Read and validate env file structure
    const envContent = fs.readFileSync(envFilePath, 'utf8');
    const envLines = envContent.split('\n').filter(line => line.trim() && !line.startsWith('#'));

    log('cyan', `   📋 Contains ${envLines.length} environment variables`);

    // Check for common issues
    const issues = [];
    envLines.forEach((line, index) => {
      if (!line.includes('=')) {
        issues.push(`Line ${index + 1}: Invalid format (missing =)`);
      }
      if (line.includes(' = ')) {
        issues.push(`Line ${index + 1}: Spaces around = sign`);
      }
    });

    if (issues.length > 0) {
      log('yellow', '   ⚠️  Potential issues found:');
      issues.forEach(issue => console.log(`     ${issue}`));
    } else {
      log('green', '   ✅ Environment file format is valid');
    }
  } else {
    if (environment === 'production') {
      log('red', `❌ Environment file not found: ${envFile}`);
      log('red', '   Production deployment requires environment file!');
      process.exit(1);
    } else {
      log('yellow', `⚠️  Environment file not found: ${envFile}`);
      log('yellow', `   Consider creating ${envFile} for ${environment} configuration`);
    }
  }
}

function validateNextConfig() {
  log('blue', '\n⚙️  Validating Next.js configuration...');

  const nextConfigPath = path.join(process.cwd(), 'next.config.js');

  if (fs.existsSync(nextConfigPath)) {
    log('green', '✅ next.config.js found');

    const configContent = fs.readFileSync(nextConfigPath, 'utf8');

    // Check for environment-specific configurations
    const checks = [
      { pattern: /NODE_ENV/, name: 'Environment detection' },
      { pattern: /withSentryConfig/, name: 'Sentry integration' },
      { pattern: /headers\(\)/, name: 'Security headers' },
      { pattern: /i18n/, name: 'Internationalization' },
      { pattern: /images/, name: 'Image optimization' },
    ];

    checks.forEach(check => {
      if (check.pattern.test(configContent)) {
        log('green', `   ✅ ${check.name} configured`);
      } else {
        log('yellow', `   ⚠️  ${check.name} not found`);
      }
    });
  } else {
    log('red', '❌ next.config.js not found');
    log('red', '   Next.js configuration is required for proper functionality');
    process.exit(1);
  }
}

function validateDockerConfig() {
  log('blue', '\n🐳 Validating Docker configuration...');

  const dockerfilePath = path.join(process.cwd(), 'Dockerfile');
  const dockerignorePath = path.join(process.cwd(), '.dockerignore');

  if (fs.existsSync(dockerfilePath)) {
    log('green', '✅ Dockerfile found');

    const dockerContent = fs.readFileSync(dockerfilePath, 'utf8');

    // Check for multi-stage build
    if (dockerContent.includes('FROM') && dockerContent.includes('AS')) {
      log('green', '   ✅ Multi-stage build configured');
    } else {
      log('yellow', '   ⚠️  Multi-stage build not detected');
    }

    // Check for security best practices
    if (dockerContent.includes('USER') && !dockerContent.includes('USER root')) {
      log('green', '   ✅ Non-root user configured');
    } else {
      log('yellow', '   ⚠️  Non-root user not configured');
    }

    // Check for health check
    if (dockerContent.includes('HEALTHCHECK')) {
      log('green', '   ✅ Health check configured');
    } else {
      log('yellow', '   ⚠️  Health check not configured');
    }
  } else {
    log('yellow', '⚠️  Dockerfile not found (optional for development)');
  }

  if (fs.existsSync(dockerignorePath)) {
    log('green', '✅ .dockerignore found');
  } else {
    log('yellow', '⚠️  .dockerignore not found (recommended for Docker builds)');
  }
}

function validateDeploymentScripts() {
  log('blue', '\n🚀 Validating deployment scripts...');

  const scriptsDir = path.join(process.cwd(), 'scripts');
  const stagingScript = path.join(scriptsDir, 'deploy-staging.sh');
  const productionScript = path.join(scriptsDir, 'deploy-production.sh');

  if (fs.existsSync(stagingScript)) {
    log('green', '✅ Staging deployment script found');

    // Check if script is executable
    try {
      fs.accessSync(stagingScript, fs.constants.X_OK);
      log('green', '   ✅ Script is executable');
    } catch (error) {
      log('yellow', '   ⚠️  Script is not executable (run: chmod +x scripts/deploy-staging.sh)');
    }
  } else {
    log('yellow', '⚠️  Staging deployment script not found');
  }

  if (fs.existsSync(productionScript)) {
    log('green', '✅ Production deployment script found');

    // Check if script is executable
    try {
      fs.accessSync(productionScript, fs.constants.X_OK);
      log('green', '   ✅ Script is executable');
    } catch (error) {
      log('yellow', '   ⚠️  Script is not executable (run: chmod +x scripts/deploy-production.sh)');
    }
  } else {
    log('yellow', '⚠️  Production deployment script not found');
  }
}

function validatePackageJson() {
  log('blue', '\n📦 Validating package.json scripts...');

  const packageJsonPath = path.join(process.cwd(), 'package.json');

  if (fs.existsSync(packageJsonPath)) {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    const scripts = packageJson.scripts || {};

    const environmentScripts = [
      'build:staging',
      'build:production',
      'deploy:staging',
      'deploy:production',
      'test:security',
      'validate:staging',
      'validate:production',
    ];

    environmentScripts.forEach(script => {
      if (scripts[script]) {
        log('green', `   ✅ ${script} script configured`);
      } else {
        log('yellow', `   ⚠️  ${script} script not found`);
      }
    });
  } else {
    log('red', '❌ package.json not found');
    process.exit(1);
  }
}

function generateEnvironmentReport(environment) {
  log('magenta', '\n📊 Environment Configuration Report');
  log('magenta', '═'.repeat(50));

  console.log(`Environment: ${environment}`);
  console.log(`Node Version: ${process.version}`);
  console.log(`Platform: ${process.platform}`);
  console.log(`Architecture: ${process.arch}`);
  console.log(`Working Directory: ${process.cwd()}`);
  console.log(`Timestamp: ${new Date().toISOString()}`);

  // Environment-specific recommendations
  log('cyan', '\n📋 Environment-specific recommendations:');

  if (environment === 'development') {
    console.log('   • Use .env.local for local development secrets');
    console.log('   • Enable debug mode for development');
    console.log('   • Consider using local Supabase instance');
  } else if (environment === 'staging') {
    console.log('   • Enable all monitoring and analytics for testing');
    console.log('   • Use staging-specific API keys');
    console.log('   • Test all production features in staging');
  } else if (environment === 'production') {
    console.log('   • Ensure all monitoring is configured');
    console.log('   • Use production API keys and secrets');
    console.log('   • Enable strict security settings');
    console.log('   • Verify backup and disaster recovery plans');
  }
}

function main() {
  const environment = getEnvironment();

  log('cyan', '🔧 Rolly MVP Environment Validator');
  log('cyan', '═'.repeat(40));

  validateRequiredEnvVars(environment);
  validateEnvironmentFile(environment);
  validateNextConfig();
  validateDockerConfig();
  validateDeploymentScripts();
  validatePackageJson();
  generateEnvironmentReport(environment);

  log('green', '\n🎉 Environment validation completed!');

  if (environment === 'production') {
    log('magenta', '\n🚨 Production Deployment Checklist:');
    console.log('   □ All tests passing in staging');
    console.log('   □ Security audit completed');
    console.log('   □ Performance benchmarks met');
    console.log('   □ Backup strategy verified');
    console.log('   □ Monitoring and alerting configured');
    console.log('   □ DNS and SSL certificates ready');
    console.log('   □ Team notified of deployment');
  }
}

// Run the validator
if (require.main === module) {
  main();
}

module.exports = {
  validateRequiredEnvVars,
  validateEnvironmentFile,
  validateNextConfig,
  validateDockerConfig,
  validateDeploymentScripts,
  validatePackageJson,
  getEnvironment,
};