#!/usr/bin/env node

/**
 * Dual-Browser Test Runner
 * Runs comprehensive tests with Chrome (user1) and Firefox (user2)
 */

const { execSync } = require('child_process');
const logger = require('./utils/logger');

async function main() {
  logger.section('DUAL-BROWSER TESTING SYSTEM');
  logger.info('Starting comprehensive tests with Chrome + Firefox...');
  logger.info('User 1: bekajames@gmail.com (Chrome)');
  logger.info('User 2: blackaevin@gmail.com (Firefox)');
  logger.info('');
  
  try {
    // Check if Firefox is available
    logger.info('Checking Firefox availability...');
    try {
      execSync('which firefox || where firefox', { stdio: 'ignore' });
      logger.info('✅ Firefox found');
    } catch (error) {
      logger.warn('⚠️  Firefox not found - some tests may fail');
      logger.warn('Install Firefox: https://www.mozilla.org/firefox/');
    }
    
    logger.info('');
    logger.info('Running master orchestrator...');
    logger.info('');
    
    // Run the master orchestrator
    execSync('node tests/browser/master-orchestrator.js', {
      stdio: 'inherit',
      env: {
        ...process.env,
        TEST_HEADLESS: process.env.TEST_HEADLESS || 'true',
        TEST_LOG_LEVEL: process.env.TEST_LOG_LEVEL || 'info',
      },
    });
    
    logger.section('TESTS COMPLETE');
    logger.info('Check reports in: tests/browser/reports/');
    logger.info('- summary.html (visual report)');
    logger.info('- detailed-report.json (machine-readable)');
    logger.info('- screenshots/ (test screenshots)');
    
    process.exit(0);
  } catch (error) {
    logger.error('Test execution failed:', error);
    process.exit(1);
  }
}

main();
