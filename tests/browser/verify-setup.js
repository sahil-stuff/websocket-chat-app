#!/usr/bin/env node

/**
 * Setup Verification Script
 * Verifies that the testing system is properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Testing System Setup...\n');

let allGood = true;

// Check required files
const requiredFiles = [
  'master-orchestrator.js',
  'config/test-config.js',
  'agents/base-agent.js',
  'agents/auth-agent.js',
  'agents/chat-agent.js',
  'agents/AGENT_TEMPLATE.js',
  'utils/browser-manager.js',
  'utils/logger.js',
  'utils/test-helpers.js',
  'README.md',
  'QUICK_START.md',
  'TESTING_SYSTEM_OVERVIEW.md',
];

console.log('📁 Checking required files...');
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`  ✅ ${file}`);
  } else {
    console.log(`  ❌ ${file} - MISSING`);
    allGood = false;
  }
});

// Check required directories
const requiredDirs = [
  'reports',
  'reports/screenshots',
  'logs',
  'fixtures',
  'temp',
];

console.log('\n📂 Checking required directories...');
requiredDirs.forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  if (fs.existsSync(dirPath)) {
    console.log(`  ✅ ${dir}/`);
  } else {
    console.log(`  ❌ ${dir}/ - MISSING`);
    allGood = false;
  }
});

// Check Puppeteer installation
console.log('\n📦 Checking dependencies...');
try {
  require('puppeteer');
  console.log('  ✅ Puppeteer installed');
} catch (error) {
  console.log('  ❌ Puppeteer not installed');
  console.log('     Run: npm install');
  allGood = false;
}

// Check package.json scripts
console.log('\n📜 Checking npm scripts...');
const packageJsonPath = path.join(__dirname, '../../package.json');
if (fs.existsSync(packageJsonPath)) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const requiredScripts = [
    'test:browser',
    'test:browser:headed',
    'test:browser:verbose',
  ];
  
  requiredScripts.forEach(script => {
    if (packageJson.scripts && packageJson.scripts[script]) {
      console.log(`  ✅ ${script}`);
    } else {
      console.log(`  ❌ ${script} - MISSING`);
      allGood = false;
    }
  });
} else {
  console.log('  ❌ package.json not found');
  allGood = false;
}

// Check configuration
console.log('\n⚙️  Checking configuration...');
try {
  const config = require('./config/test-config');
  
  if (config.baseURL) {
    console.log(`  ✅ Base URL: ${config.baseURL}`);
  } else {
    console.log('  ❌ Base URL not configured');
    allGood = false;
  }
  
  if (config.apiURL) {
    console.log(`  ✅ API URL: ${config.apiURL}`);
  } else {
    console.log('  ❌ API URL not configured');
    allGood = false;
  }
  
  if (config.testUsers && config.testUsers.user1 && config.testUsers.user2) {
    console.log('  ✅ Test users configured');
  } else {
    console.log('  ❌ Test users not configured');
    allGood = false;
  }
} catch (error) {
  console.log('  ❌ Configuration error:', error.message);
  allGood = false;
}

// Check if backend is running
console.log('\n🔌 Checking services...');
const http = require('http');

function checkService(url, name) {
  return new Promise((resolve) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'GET',
      timeout: 3000,
    };
    
    const req = http.request(options, (res) => {
      console.log(`  ✅ ${name} is running (${url})`);
      resolve(true);
    });
    
    req.on('error', () => {
      console.log(`  ⚠️  ${name} is not running (${url})`);
      console.log(`     Start with: ${name === 'Backend' ? 'node index.js' : 'cd client && npm run dev'}`);
      resolve(false);
    });
    
    req.on('timeout', () => {
      req.destroy();
      console.log(`  ⚠️  ${name} timeout (${url})`);
      resolve(false);
    });
    
    req.end();
  });
}

(async () => {
  const config = require('./config/test-config');
  await checkService(config.apiURL, 'Backend');
  await checkService(config.baseURL, 'Frontend');
  
  // Final summary
  console.log('\n' + '='.repeat(60));
  if (allGood) {
    console.log('✅ Setup verification complete - All checks passed!');
    console.log('\n🚀 You can now run tests:');
    console.log('   npm run test:browser');
    console.log('\n📊 View reports:');
    console.log('   open tests/browser/reports/summary.html');
  } else {
    console.log('❌ Setup verification failed - Please fix the issues above');
    console.log('\n📖 See documentation:');
    console.log('   tests/browser/README.md');
    console.log('   tests/browser/QUICK_START.md');
  }
  console.log('='.repeat(60));
})();
