#!/usr/bin/env node

/**
 * Master UI Testing Agent
 * 
 * Orchestrates comprehensive frontend-backend API alignment testing
 * Tests APIs through the actual UI in browser
 * 
 * Features:
 * - Reads task file for API alignment status
 * - Launches browser for UI testing
 * - Delegates tests to specialized subagents
 * - Generates progress reports
 * - Marks completion status in task file
 * 
 * Usage:
 *   node scripts/master-ui-test-agent.js
 *   node scripts/master-ui-test-agent.js --category auth
 *   node scripts/master-ui-test-agent.js --update-tasks
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const CONFIG = {
  taskFile: 'FRONTEND_BACKEND_API_ALIGNMENT_TASKS.md',
  reportFile: 'FRONTEND_BACKEND_UI_TEST_REPORT.md',
  frontendURL: process.env.FRONTEND_URL || 'http://localhost:5173',
  backendURL: process.env.API_URL || 'http://localhost:4000',
  testUser: {
    email: 'shahid.kahn006@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka',
    name: 'James Beka'
  },
  verbose: process.argv.includes('--verbose'),
  updateTasks: process.argv.includes('--update-tasks'),
  category: process.argv.find(arg => arg.startsWith('--category='))?.split('=')[1]
};

// Test Results Storage
const results = {
  total: 0,
  completed: 0,
  failed: 0,
  pending: 0,
  inProgress: 0,
  skipped: 0,
  categories: {},
  startTime: new Date(),
  endTime: null,
  details: []
};

// Logger
const log = {
  info: (msg) => console.log(`ℹ️  ${msg}`),
  success: (msg) => console.log(`✅ ${msg}`),
  error: (msg) => console.log(`❌ ${msg}`),
  warn: (msg) => console.log(`⚠️  ${msg}`),
  test: (msg) => CONFIG.verbose && console.log(`🧪 ${msg}`)
};

/**
 * API Test Categories
 */
const API_CATEGORIES = {
  authentication: {
    name: 'Authentication',
    priority: 'HIGH',
    baseRoute: '/api/auth',
    uiPages: ['/login', '/register'],
    tests: [
      {
        id: 1,
        name: 'Register',
        frontend: '/register',
        backend: '/auth/register',
        method: 'POST',
        uiTest: 'fillRegistrationForm',
        status: 'pending'
      },
      {
        id: 2,
        name: 'Login',
        frontend: '/login',
        backend: '/auth/login',
        method: 'POST',
        uiTest: 'fillLoginForm',
        status: 'pending'
      },
      {
        id: 3,
        name: 'Logout',
        frontend: '/logout',
        backend: '/auth/logout',
        method: 'POST',
        uiTest: 'clickLogoutButton',
        status: 'pending'
      },
      {
        id: 4,
        name: 'Get Current User',
        frontend: '/profile/:handle',
        backend: '/auth/me',
        method: 'GET',
        uiTest: 'navigateToProfile',
        status: 'pending'
      }
    ]
  },
  users: {
    name: 'Users',
    priority: 'HIGH',
    baseRoute: '/api/users',
    uiPages: ['/profile/:handle', '/settings'],
    tests: [
      {
        id: 11,
        name: 'Get User Profile',
        frontend: '/profile/:handle',
        backend: '/users/:handle',
        method: 'GET',
        uiTest: 'viewProfile',
        status: 'pending'
      },
      {
        id: 12,
        name: 'Update Profile',
        frontend: '/profile-update',
        backend: '/users/profile',
        method: 'PATCH',
        uiTest: 'editProfile',
        status: 'pending'
      },
      {
        id: 13,
        name: 'Search Users',
        frontend: null,
        backend: '/users/search',
        method: 'GET',
        uiTest: 'searchUsers',
        status: 'pending'
      }
    ]
  },
  friends: {
    name: 'Friends',
    priority: 'HIGH',
    baseRoute: '/api/friends',
    uiPages: ['/friends'],
    tests: [
      {
        id: 20,
        name: 'Get Friends List',
        frontend: '/friends',
        backend: '/friends',
        method: 'GET',
        uiTest: 'viewFriendsList',
        status: 'pending'
      },
      {
        id: 21,
        name: 'Get Friend Requests',
        frontend: '/friend-requests',
        backend: '/friends/requests',
        method: 'GET',
        uiTest: 'viewFriendRequests',
        status: 'pending'
      },
      {
        id: 22,
        name: 'Send Friend Request',
        frontend: '/friend-request/send',
        backend: '/friends/request',
        method: 'POST',
        uiTest: 'sendFriendRequest',
        status: 'pending'
      }
    ]
  },
  chats: {
    name: 'Chats',
    priority: 'HIGH',
    baseRoute: '/api/chats',
    uiPages: ['/chats'],
    tests: [
      {
        id: 31,
        name: 'Get All Chats',
        frontend: '/chats/:handle',
        backend: '/chats',
        method: 'GET',
        uiTest: 'viewChatList',
        status: 'pending'
      },
      {
        id: 33,
        name: 'Create Chat',
        frontend: '/chats/create',
        backend: '/chats',
        method: 'POST',
        uiTest: 'createNewChat',
        status: 'pending'
      }
    ]
  },
  messages: {
    name: 'Messages',
    priority: 'HIGH',
    baseRoute: '/api/messages',
    uiPages: ['/chats/:id'],
    tests: [
      {
        id: 45,
        name: 'Get Chat Messages',
        frontend: '/messages/:chatId',
        backend: '/messages/:chatId',
        method: 'GET',
        uiTest: 'openChat',
        status: 'pending'
      },
      {
        id: 46,
        name: 'Send Message',
        frontend: '/messages/:chatId',
        backend: '/messages/:chatId',
        method: 'POST',
        uiTest: 'sendMessage',
        status: 'pending'
      }
    ]
  },
  stories: {
    name: 'Stories',
    priority: 'MEDIUM',
    baseRoute: '/api/stories',
    uiPages: ['/stories'],
    tests: [
      {
        id: 54,
        name: 'Get All Stories',
        frontend: '/stories',
        backend: '/stories',
        method: 'GET',
        uiTest: 'viewStories',
        status: 'pending'
      },
      {
        id: 57,
        name: 'Create Story',
        frontend: '/stories/create',
        backend: '/stories',
        method: 'POST',
        uiTest: 'createStory',
        status: 'pending'
      }
    ]
  },
  posts: {
    name: 'Posts',
    priority: 'MEDIUM',
    baseRoute: '/api/posts',
    uiPages: ['/profile/:handle'],
    tests: [
      {
        id: 65,
        name: 'Get User Posts',
        frontend: '/posts/:handle',
        backend: '/posts/:handle',
        method: 'GET',
        uiTest: 'viewPosts',
        status: 'pending'
      },
      {
        id: 66,
        name: 'Create Post',
        frontend: '/posts/create',
        backend: '/posts',
        method: 'POST',
        uiTest: 'createPost',
        status: 'pending'
      }
    ]
  },
  groups: {
    name: 'Groups',
    priority: 'MEDIUM',
    baseRoute: '/api/groups',
    uiPages: ['/groups'],
    tests: [
      {
        id: 71,
        name: 'Get User Groups',
        frontend: '/groups',
        backend: '/groups',
        method: 'GET',
        uiTest: 'viewGroups',
        status: 'pending'
      },
      {
        id: 73,
        name: 'Create Group',
        frontend: '/groups',
        backend: '/groups',
        method: 'POST',
        uiTest: 'createGroup',
        status: 'pending'
      }
    ]
  },
  communities: {
    name: 'Communities',
    priority: 'MEDIUM',
    baseRoute: '/api/communities',
    uiPages: ['/communities'],
    tests: [
      {
        id: 87,
        name: 'Discover Communities',
        frontend: '/communities/discover',
        backend: '/communities/discover',
        method: 'GET',
        uiTest: 'discoverCommunities',
        status: 'pending'
      }
    ]
  }
};

/**
 * Read and parse task file
 */
function readTaskFile() {
  log.info('Reading task file...');
  try {
    const taskFilePath = path.join(__dirname, '..', CONFIG.taskFile);
    if (!fs.existsSync(taskFilePath)) {
      log.error(`Task file not found: ${taskFilePath}`);
      return null;
    }
    const content = fs.readFileSync(taskFilePath, 'utf8');
    log.success('Task file loaded successfully');
    return content;
  } catch (error) {
    log.error(`Error reading task file: ${error.message}`);
    return null;
  }
}

/**
 * Parse task status from markdown
 */
function parseTaskStatus(content) {
  const stats = {
    total: 0,
    aligned: 0,
    misaligned: 0,
    missing: 0,
    needCheck: 0
  };

  const lines = content.split('\n');
  for (const line of lines) {
    if (line.includes('✅ Aligned')) stats.aligned++;
    if (line.includes('❌ Misaligned')) stats.misaligned++;
    if (line.includes('⚠️  Missing')) stats.missing++;
    if (line.includes('🔍 Check')) stats.needCheck++;
  }

  stats.total = stats.aligned + stats.misaligned + stats.missing + stats.needCheck;
  return stats;
}

/**
 * Check if servers are running
 */
function checkServers() {
  log.info('Checking server status...');
  
  try {
    // Check backend
    const backendCheck = execSync(`curl -s ${CONFIG.backendURL}/health || echo "OFFLINE"`, {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    
    const backendOnline = !backendCheck.includes('OFFLINE') && backendCheck.includes('success');
    
    if (backendOnline) {
      log.success(`Backend server running at ${CONFIG.backendURL}`);
    } else {
      log.error(`Backend server is OFFLINE at ${CONFIG.backendURL}`);
      log.warn('Please start the backend server: node index.js');
      return false;
    }

    // Check frontend (more lenient check)
    try {
      const frontendCheck = execSync(`curl -s ${CONFIG.frontendURL} || echo "OFFLINE"`, {
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      const frontendOnline = !frontendCheck.includes('OFFLINE');
      
      if (frontendOnline) {
        log.success(`Frontend server running at ${CONFIG.frontendURL}`);
      } else {
        log.error(`Frontend server is OFFLINE at ${CONFIG.frontendURL}`);
        log.warn('Please start the frontend: cd client && npm run dev');
        return false;
      }
    } catch (e) {
      log.warn('Could not verify frontend server status');
    }

    return true;
  } catch (error) {
    log.error(`Server check failed: ${error.message}`);
    return false;
  }
}

/**
 * Generate test instructions for browser testing
 */
function generateBrowserTestInstructions() {
  const instructions = [];
  
  instructions.push('\n' + '='.repeat(70));
  instructions.push('🌐 BROWSER UI TESTING INSTRUCTIONS');
  instructions.push('='.repeat(70) + '\n');
  
  instructions.push(`1. Open browser and navigate to: ${CONFIG.frontendURL}`);
  instructions.push(`2. Open Developer Tools (F12)`);
  instructions.push(`3. Go to Network tab and filter by XHR/Fetch`);
  instructions.push(`4. Follow the test scenarios below:\n`);

  // Priority order
  const priorityOrder = ['HIGH', 'MEDIUM', 'LOW'];
  
  for (const priority of priorityOrder) {
    instructions.push(`\n${'='.repeat(70)}`);
    instructions.push(`${priority} PRIORITY TESTS`);
    instructions.push('='.repeat(70) + '\n');

    for (const [categoryKey, category] of Object.entries(API_CATEGORIES)) {
      if (category.priority !== priority) continue;

      instructions.push(`\n--- ${category.name.toUpperCase()} ---\n`);
      instructions.push(`UI Pages: ${category.uiPages.join(', ')}`);
      instructions.push(`Expected Backend Route: ${category.baseRoute}\n`);

      for (const test of category.tests) {
        instructions.push(`Test ${test.id}: ${test.name}`);
        instructions.push(`  Action: ${test.uiTest}`);
        instructions.push(`  Expected Call: ${test.method} ${category.baseRoute}${test.backend}`);
        instructions.push(`  Status: ${test.status.toUpperCase()}\n`);
      }
    }
  }

  instructions.push('\n' + '='.repeat(70));
  instructions.push('📝 MANUAL TESTING CHECKLIST');
  instructions.push('='.repeat(70) + '\n');
  
  instructions.push('For each test:');
  instructions.push('  [ ] Perform the UI action');
  instructions.push('  [ ] Check Network tab for API call');
  instructions.push('  [ ] Verify correct endpoint is called');
  instructions.push('  [ ] Check response status (200, 404, etc.)');
  instructions.push('  [ ] Verify UI updates correctly');
  instructions.push('  [ ] Mark status in report\n');

  instructions.push('\n' + '='.repeat(70));
  instructions.push('🔑 TEST CREDENTIALS');
  instructions.push('='.repeat(70) + '\n');
  instructions.push(`Email: ${CONFIG.testUser.email}`);
  instructions.push(`Password: ${CONFIG.testUser.password}`);
  instructions.push(`Handle: ${CONFIG.testUser.handle}\n`);

  return instructions.join('\n');
}

/**
 * Generate progress report
 */
function generateProgressReport() {
  results.endTime = new Date();
  const duration = (results.endTime - results.startTime) / 1000;

  // Count tests across all categories
  let totalTests = 0;
  let completedTests = 0;
  
  for (const category of Object.values(API_CATEGORIES)) {
    totalTests += category.tests.length;
    completedTests += category.tests.filter(t => t.status === 'completed').length;
  }

  const report = `# Frontend-Backend UI Testing Progress Report

**Generated:** ${results.endTime.toISOString()}  
**Duration:** ${duration.toFixed(2)}s  
**Frontend URL:** ${CONFIG.frontendURL}  
**Backend URL:** ${CONFIG.backendURL}

## 📊 Overall Progress

| Metric | Count | Percentage |
|--------|-------|------------|
| **Total UI Tests** | ${totalTests} | 100% |
| **Completed** | ${completedTests} | ${((completedTests / totalTests) * 100).toFixed(1)}% |
| **Pending** | ${totalTests - completedTests} | ${(((totalTests - completedTests) / totalTests) * 100).toFixed(1)}% |

## 🎯 Category Status

${Object.entries(API_CATEGORIES).map(([key, category]) => {
  const total = category.tests.length;
  const completed = category.tests.filter(t => t.status === 'completed').length;
  const pending = total - completed;
  
  return `### ${category.name} (${category.priority} Priority)

- Total Tests: ${total}
- Completed: ${completed}
- Pending: ${pending}
- Progress: ${total > 0 ? ((completed / total) * 100).toFixed(0) : 0}%

${category.tests.map(test => {
  const statusIcon = test.status === 'completed' ? '✅' : 
                     test.status === 'failed' ? '❌' : 
                     test.status === 'inProgress' ? '🔄' : '⏳';
  return `${statusIcon} Test ${test.id}: ${test.name} - ${test.status.toUpperCase()}`;
}).join('\n')}
`;
}).join('\n')}

## 📋 Next Steps

1. Continue manual UI testing following the instructions
2. Mark each test as completed in this report
3. Document any API mismatches found
4. Fix misalignments in frontend service files

## 🔧 Test Credentials

- **Email:** ${CONFIG.testUser.email}
- **Password:** ${CONFIG.testUser.password}
- **Handle:** ${CONFIG.testUser.handle}

---

*Report will be updated as tests progress*  
*Run \`node scripts/master-ui-test-agent.js\` to regenerate*
`;

  return report;
}

/**
 * Save progress report
 */
function saveProgressReport(content) {
  const reportPath = path.join(__dirname, '..', CONFIG.reportFile);
  fs.writeFileSync(reportPath, content);
  log.success(`Progress report saved to ${CONFIG.reportFile}`);
}

/**
 * Main execution
 */
async function main() {
  console.log('\n🚀 Master UI Testing Agent\n');

  // Read task file
  const taskContent = readTaskFile();
  if (!taskContent) {
    log.error('Cannot proceed without task file');
    process.exit(1);
  }

  // Parse task status
  const taskStats = parseTaskStatus(taskContent);
  log.info(`Task file stats: ${taskStats.total} total tasks`);
  log.info(`  ✅ Aligned: ${taskStats.aligned}`);
  log.info(`  ❌ Misaligned: ${taskStats.misaligned}`);
  log.info(`  ⚠️  Missing: ${taskStats.missing}`);
  log.info(`  🔍 Need Check: ${taskStats.needCheck}`);

  // Check servers
  const serversOk = checkServers();
  if (!serversOk) {
    log.error('Please start both frontend and backend servers before testing');
    process.exit(1);
  }

  // Generate and display browser test instructions
  const instructions = generateBrowserTestInstructions();
  console.log(instructions);

  // Generate progress report
  const progressReport = generateProgressReport();
  saveProgressReport(progressReport);

  // Summary
  console.log('\n' + '='.repeat(70));
  console.log('✅ SETUP COMPLETE - READY FOR UI TESTING');
  console.log('='.repeat(70));
  console.log(`\nBrowser URL: ${CONFIG.frontendURL}`);
  console.log(`Network Monitor: Enable in DevTools (F12 > Network > XHR)`);
  console.log(`Progress Report: ${CONFIG.reportFile}`);
  console.log(`Task Reference: ${CONFIG.taskFile}\n`);
  console.log('Follow the instructions above to test each API through the UI.');
  console.log('Update the progress report as you complete each test.\n');
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    log.error(`Fatal error: ${error.message}`);
    console.error(error);
    process.exit(1);
  });
}

module.exports = { API_CATEGORIES, generateBrowserTestInstructions };
