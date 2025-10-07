#!/usr/bin/env node

/**
 * =============================================================================
 * CHATWORLD ENVIRONMENT SWITCHER
 * =============================================================================
 * Modern environment management system for hybrid architecture
 *
 * USAGE:
 *   node env-switch.js dev       # Switch to development (local DB)
 *   node env-switch.js prod      # Switch to production (AWS RDS)
 *   node env-switch.js status    # Show current environment
 *   node env-switch.js validate  # Validate configuration
 *
 * NPM SHORTCUTS:
 *   npm run env:dev
 *   npm run env:prod
 *   npm run env:status
 * =============================================================================
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Environment configurations
const ENVIRONMENTS = {
  development: {
    name: 'Development',
    emoji: '🛠️',
    envFile: '.env.local',
    dbName: 'chatworld_dev',
    dbHost: 'localhost',
    description: 'Local development with fake data',
    color: '\x1b[36m', // Cyan
    safetyLevel: 'SAFE'
  },
  production: {
    name: 'Production',
    emoji: '🚀',
    envFile: '.env.production',
    dbName: 'postgres',
    dbHost: 'chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com',
    description: 'AWS RDS with real user data',
    color: '\x1b[31m', // Red
    safetyLevel: 'CRITICAL'
  }
};

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';

class EnvironmentManager {
  constructor() {
    this.rootDir = __dirname;
    this.mainEnvFile = path.join(this.rootDir, '.env');
  }

  /**
   * Get current active environment
   */
  getCurrentEnvironment() {
    if (!fs.existsSync(this.mainEnvFile)) {
      return null;
    }

    const content = fs.readFileSync(this.mainEnvFile, 'utf8');

    // Check which environment is active
    if (content.includes('DB_HOST=localhost') && content.includes('chatworld_dev')) {
      return 'development';
    } else if (content.includes('chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com')) {
      return 'production';
    }

    return 'unknown';
  }

  /**
   * Switch to specified environment
   */
  switchEnvironment(targetEnv) {
    const envConfig = ENVIRONMENTS[targetEnv];

    if (!envConfig) {
      console.error(`${RED}❌ Unknown environment: ${targetEnv}${RESET}`);
      console.log(`Available: development, production`);
      process.exit(1);
    }

    const sourceEnvFile = path.join(this.rootDir, envConfig.envFile);

    if (!fs.existsSync(sourceEnvFile)) {
      console.error(`${RED}❌ Environment file not found: ${envConfig.envFile}${RESET}`);
      process.exit(1);
    }

    // Safety confirmation for production
    if (targetEnv === 'production') {
      console.log(`${RED}${BOLD}⚠️  WARNING: SWITCHING TO PRODUCTION ENVIRONMENT${RESET}`);
      console.log(`${RED}This will connect to REAL user data on AWS RDS${RESET}`);
      console.log('');
      console.log('Make sure:');
      console.log('  1. You have proper authorization');
      console.log('  2. Your IP is whitelisted in AWS Security Groups');
      console.log('  3. You understand the implications');
      console.log('');

      // In automated scripts, set ENV_SWITCH_CONFIRM=yes
      if (process.env.ENV_SWITCH_CONFIRM !== 'yes') {
        console.log(`${YELLOW}To confirm, re-run with: ENV_SWITCH_CONFIRM=yes node env-switch.js prod${RESET}`);
        process.exit(0);
      }
    }

    // Copy the environment file
    try {
      console.log(`${envConfig.color}${BOLD}`);
      console.log('═══════════════════════════════════════════════════════');
      console.log(`${envConfig.emoji}  SWITCHING TO ${envConfig.name.toUpperCase()}`);
      console.log('═══════════════════════════════════════════════════════');
      console.log(`${RESET}`);

      fs.copyFileSync(sourceEnvFile, this.mainEnvFile);

      console.log(`${GREEN}✅ Environment switched successfully${RESET}`);
      console.log('');
      this.showStatus();

      console.log('');
      console.log(`${BOLD}Next steps:${RESET}`);
      console.log(`  ${targetEnv === 'development' ? 'npm run dev' : 'npm start'}`);

    } catch (error) {
      console.error(`${RED}❌ Failed to switch environment:${RESET}`, error.message);
      process.exit(1);
    }
  }

  /**
   * Show current environment status
   */
  showStatus() {
    const currentEnv = this.getCurrentEnvironment();

    if (!currentEnv || currentEnv === 'unknown') {
      console.log(`${YELLOW}⚠️  No environment configured${RESET}`);
      console.log('Run: node env-switch.js dev  (or prod)');
      return;
    }

    const envConfig = ENVIRONMENTS[currentEnv];

    console.log(`${envConfig.color}${BOLD}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`${envConfig.emoji}  CURRENT ENVIRONMENT: ${envConfig.name.toUpperCase()}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`${RESET}`);
    console.log('');
    console.log(`${BOLD}Configuration:${RESET}`);
    console.log(`  Environment:     ${envConfig.color}${currentEnv}${RESET}`);
    console.log(`  Database:        ${envConfig.dbName}`);
    console.log(`  Host:            ${envConfig.dbHost}`);
    console.log(`  Description:     ${envConfig.description}`);
    console.log(`  Safety Level:    ${this.getSafetyBadge(envConfig.safetyLevel)}`);
    console.log('');

    // Check if .env file exists
    if (fs.existsSync(this.mainEnvFile)) {
      const stats = fs.statSync(this.mainEnvFile);
      const lastModified = new Date(stats.mtime).toLocaleString();
      console.log(`  Last modified:   ${lastModified}`);
    }
  }

  /**
   * Validate environment configuration
   */
  validateEnvironment() {
    console.log(`${BOLD}Validating environment configuration...${RESET}`);
    console.log('');

    const checks = [];

    // Check 1: .env file exists
    checks.push({
      name: 'Main .env file exists',
      status: fs.existsSync(this.mainEnvFile),
      critical: true
    });

    // Check 2: Required environment files exist
    checks.push({
      name: '.env.local exists',
      status: fs.existsSync(path.join(this.rootDir, '.env.local')),
      critical: true
    });

    checks.push({
      name: '.env.production exists',
      status: fs.existsSync(path.join(this.rootDir, '.env.production')),
      critical: true
    });

    // Check 3: .gitignore includes .env files
    const gitignorePath = path.join(this.rootDir, '.gitignore');
    if (fs.existsSync(gitignorePath)) {
      const gitignore = fs.readFileSync(gitignorePath, 'utf8');
      checks.push({
        name: '.env files in .gitignore',
        status: gitignore.includes('.env'),
        critical: true
      });
    }

    // Check 4: Current environment is valid
    const currentEnv = this.getCurrentEnvironment();
    checks.push({
      name: 'Valid environment active',
      status: currentEnv && currentEnv !== 'unknown',
      critical: false
    });

    // Check 5: Required Node.js version
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.split('.')[0].slice(1));
    checks.push({
      name: 'Node.js version >= 16',
      status: majorVersion >= 16,
      critical: true,
      details: `Current: ${nodeVersion}`
    });

    // Display results
    let allPassed = true;
    let criticalFailed = false;

    checks.forEach(check => {
      const icon = check.status ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`;
      const critical = check.critical ? `${RED}[CRITICAL]${RESET}` : '';

      console.log(`${icon} ${check.name} ${critical}`);

      if (check.details) {
        console.log(`   ${check.details}`);
      }

      if (!check.status) {
        allPassed = false;
        if (check.critical) criticalFailed = true;
      }
    });

    console.log('');

    if (allPassed) {
      console.log(`${GREEN}${BOLD}✅ All checks passed!${RESET}`);
    } else if (criticalFailed) {
      console.log(`${RED}${BOLD}❌ Critical issues found - please fix before proceeding${RESET}`);
      process.exit(1);
    } else {
      console.log(`${YELLOW}${BOLD}⚠️  Some non-critical issues found${RESET}`);
    }
  }

  /**
   * List all available environments
   */
  listEnvironments() {
    console.log(`${BOLD}Available Environments:${RESET}`);
    console.log('');

    Object.entries(ENVIRONMENTS).forEach(([key, config]) => {
      const exists = fs.existsSync(path.join(this.rootDir, config.envFile));
      const statusIcon = exists ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`;

      console.log(`${statusIcon} ${config.emoji}  ${BOLD}${config.name}${RESET}`);
      console.log(`   Command:     node env-switch.js ${key === 'development' ? 'dev' : 'prod'}`);
      console.log(`   File:        ${config.envFile}`);
      console.log(`   Database:    ${config.dbName}@${config.dbHost}`);
      console.log(`   Description: ${config.description}`);
      console.log('');
    });
  }

  /**
   * Get safety badge for display
   */
  getSafetyBadge(level) {
    switch(level) {
      case 'SAFE':
        return `${GREEN}${BOLD}✓ SAFE${RESET} (Local data only)`;
      case 'CRITICAL':
        return `${RED}${BOLD}⚠ CRITICAL${RESET} (Real user data)`;
      default:
        return level;
    }
  }

  /**
   * Show help information
   */
  showHelp() {
    console.log(`${BOLD}Chatworld Environment Manager${RESET}`);
    console.log('');
    console.log('USAGE:');
    console.log('  node env-switch.js <command>');
    console.log('');
    console.log('COMMANDS:');
    console.log(`  ${BOLD}dev${RESET}         Switch to development environment (local)`);
    console.log(`  ${BOLD}prod${RESET}        Switch to production environment (AWS RDS)`);
    console.log(`  ${BOLD}status${RESET}      Show current environment status`);
    console.log(`  ${BOLD}validate${RESET}    Validate environment configuration`);
    console.log(`  ${BOLD}list${RESET}        List all available environments`);
    console.log(`  ${BOLD}help${RESET}        Show this help message`);
    console.log('');
    console.log('NPM SHORTCUTS:');
    console.log('  npm run env:dev');
    console.log('  npm run env:prod');
    console.log('  npm run env:status');
    console.log('  npm run env:validate');
    console.log('');
    console.log('EXAMPLES:');
    console.log(`  ${GREEN}# Switch to development${RESET}`);
    console.log('  node env-switch.js dev');
    console.log('  npm run dev');
    console.log('');
    console.log(`  ${RED}# Switch to production (requires confirmation)${RESET}`);
    console.log('  ENV_SWITCH_CONFIRM=yes node env-switch.js prod');
    console.log('  npm start');
  }
}

// Main execution
const manager = new EnvironmentManager();
const command = process.argv[2];

switch(command) {
  case 'dev':
  case 'development':
  case 'local':
    manager.switchEnvironment('development');
    break;

  case 'prod':
  case 'production':
    manager.switchEnvironment('production');
    break;

  case 'status':
    manager.showStatus();
    break;

  case 'validate':
    manager.validateEnvironment();
    break;

  case 'list':
    manager.listEnvironments();
    break;

  case 'help':
  case '--help':
  case '-h':
    manager.showHelp();
    break;

  default:
    console.log(`${RED}❌ Unknown command: ${command}${RESET}`);
    console.log('');
    manager.showHelp();
    process.exit(1);
}
