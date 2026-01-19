#!/usr/bin/env node

/**
 * Automated Browser API Tester
 * Tests all frontend APIs by making actual HTTP calls
 * and comparing against expected backend routes
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  frontendURL: 'http://localhost:5173',
  backendURL: 'http://localhost:4000',
  testUser: {
    email: 'shahid.kahn006@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka',
    name: 'James Beka'
  }
};

let authToken = null;
let userId = null;

const results = {
  total: 0,
  passed: 0,
  failed: 0,
  categories: {},
  details: []
};

const log = {
  info: (msg) => console.log(`ℹ️  ${msg}`),
  success: (msg) => console.log(`✅ ${msg}`),
  error: (msg) => console.log(`❌ ${msg}`),
  warn: (msg) => console.log(`⚠️  ${msg}`)
};

// Test Authentication APIs
async function testAuthentication() {
  const category = 'Authentication';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Login
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Login API');
    const response = await axios.post(`${CONFIG.backendURL}/api/auth/login`, {
      email: CONFIG.testUser.email,
      password: CONFIG.testUser.password
    });
    
    if (response.data.success && response.data.data.token) {
      authToken = response.data.data.token;
      userId = response.data.data.user._id || response.data.data.user.id;
      log.success('Login: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Login',
        status: 'PASSED',
        endpoint: '/api/auth/login',
        method: 'POST'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Login: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Login',
      status: 'FAILED',
      endpoint: '/api/auth/login',
      method: 'POST',
      error: error.message
    });
  }
  
  // Test 2: Get Current User
  if (authToken) {
    try {
      results.total++;
      results.categories[category].total++;
      
      log.info('Testing: Get Current User');
      const response = await axios.get(`${CONFIG.backendURL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      
      if (response.data.data && response.data.data.user) {
        log.success('Get Current User: PASSED ✅');
        results.passed++;
        results.categories[category].passed++;
        results.categories[category].tests.push({
          name: 'Get Current User',
          status: 'PASSED',
          endpoint: '/api/auth/me',
          method: 'GET'
        });
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      log.error(`Get Current User: FAILED - ${error.message}`);
      results.failed++;
      results.categories[category].failed++;
      results.categories[category].tests.push({
        name: 'Get Current User',
        status: 'FAILED',
        endpoint: '/api/auth/me',
        method: 'GET',
        error: error.message
      });
    }
  }
  
  // Test 3: Logout
  if (authToken) {
    try {
      results.total++;
      results.categories[category].total++;
      
      log.info('Testing: Logout');
      const response = await axios.post(`${CONFIG.backendURL}/api/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      
      if (response.data.success) {
        log.success('Logout: PASSED ✅');
        results.passed++;
        results.categories[category].passed++;
        results.categories[category].tests.push({
          name: 'Logout',
          status: 'PASSED',
          endpoint: '/api/auth/logout',
          method: 'POST'
        });
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      log.error(`Logout: FAILED - ${error.message}`);
      results.failed++;
      results.categories[category].failed++;
      results.categories[category].tests.push({
        name: 'Logout',
        status: 'FAILED',
        endpoint: '/api/auth/logout',
        method: 'POST',
        error: error.message
      });
    }
  }
}

// Test User APIs
async function testUsers() {
  const category = 'Users';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Re-login to get fresh token
  if (!authToken) {
    const loginRes = await axios.post(`${CONFIG.backendURL}/api/auth/login`, {
      email: CONFIG.testUser.email,
      password: CONFIG.testUser.password
    });
    authToken = loginRes.data.data.token;
  }
  
  // Test 1: Get User Profile
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get User Profile');
    const response = await axios.get(`${CONFIG.backendURL}/api/users/${CONFIG.testUser.handle}`);
    
    if (response.data.success || response.data.data) {
      log.success('Get User Profile: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get User Profile',
        status: 'PASSED',
        endpoint: `/api/users/${CONFIG.testUser.handle}`,
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get User Profile: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get User Profile',
      status: 'FAILED',
      endpoint: `/api/users/${CONFIG.testUser.handle}`,
      method: 'GET',
      error: error.message
    });
  }
  
  // Test 2: Search Users
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Search Users');
    const response = await axios.get(`${CONFIG.backendURL}/api/users/search?q=test`);
    
    if (response.data.success && Array.isArray(response.data.data.users)) {
      log.success('Search Users: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Search Users',
        status: 'PASSED',
        endpoint: '/api/users/search',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Search Users: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Search Users',
      status: 'FAILED',
      endpoint: '/api/users/search',
      method: 'GET',
      error: error.message
    });
  }
  
  // Test 3: Update Profile
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Update Profile');
    const response = await axios.patch(`${CONFIG.backendURL}/api/users/profile`, {
      bio: 'Updated via automated testing'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success) {
      log.success('Update Profile: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Update Profile',
        status: 'PASSED',
        endpoint: '/api/users/profile',
        method: 'PATCH'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Update Profile: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Update Profile',
      status: 'FAILED',
      endpoint: '/api/users/profile',
      method: 'PATCH',
      error: error.message
    });
  }
}

// Test Chat APIs
async function testChats() {
  const category = 'Chats';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Get All Chats
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get All Chats');
    const response = await axios.get(`${CONFIG.backendURL}/api/chats`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && Array.isArray(response.data.data.chats)) {
      log.success('Get All Chats: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get All Chats',
        status: 'PASSED',
        endpoint: '/api/chats',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get All Chats: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get All Chats',
      status: 'FAILED',
      endpoint: '/api/chats',
      method: 'GET',
      error: error.message
    });
  }
  
  // Test 2: Get Unread Count
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get Unread Count');
    const response = await axios.get(`${CONFIG.backendURL}/api/chats/unread/count`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success) {
      log.success('Get Unread Count: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get Unread Count',
        status: 'PASSED',
        endpoint: '/api/chats/unread/count',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get Unread Count: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get Unread Count',
      status: 'FAILED',
      endpoint: '/api/chats/unread/count',
      method: 'GET',
      error: error.message
    });
  }
}

// Test Friends APIs
async function testFriends() {
  const category = 'Friends';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Get Friends List
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get Friends List');
    const response = await axios.get(`${CONFIG.backendURL}/api/friends`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && Array.isArray(response.data.data.friends)) {
      log.success('Get Friends List: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get Friends List',
        status: 'PASSED',
        endpoint: '/api/friends',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get Friends List: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get Friends List',
      status: 'FAILED',
      endpoint: '/api/friends',
      method: 'GET',
      error: error.message
    });
  }
  
  // Test 2: Get Friend Requests
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get Friend Requests');
    const response = await axios.get(`${CONFIG.backendURL}/api/friends/requests`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && Array.isArray(response.data.data.requests)) {
      log.success('Get Friend Requests: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get Friend Requests',
        status: 'PASSED',
        endpoint: '/api/friends/requests',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get Friend Requests: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get Friend Requests',
      status: 'FAILED',
      endpoint: '/api/friends/requests',
      method: 'GET',
      error: error.message
    });
  }
}

// Test Stories APIs
async function testStories() {
  const category = 'Stories';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Get All Stories
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get All Stories');
    const response = await axios.get(`${CONFIG.backendURL}/api/stories`);
    
    if (response.data.success && Array.isArray(response.data.data.stories)) {
      log.success('Get All Stories: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get All Stories',
        status: 'PASSED',
        endpoint: '/api/stories',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get All Stories: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get All Stories',
      status: 'FAILED',
      endpoint: '/api/stories',
      method: 'GET',
      error: error.message
    });
  }
  
  // Test 2: Get Friends Stories
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get Friends Stories');
    const response = await axios.get(`${CONFIG.backendURL}/api/stories/friends`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && Array.isArray(response.data.data.stories)) {
      log.success('Get Friends Stories: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get Friends Stories',
        status: 'PASSED',
        endpoint: '/api/stories/friends',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get Friends Stories: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get Friends Stories',
      status: 'FAILED',
      endpoint: '/api/stories/friends',
      method: 'GET',
      error: error.message
    });
  }
}

// Test Posts APIs
async function testPosts() {
  const category = 'Posts';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Get User Posts
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get User Posts');
    const response = await axios.get(`${CONFIG.backendURL}/api/posts/${CONFIG.testUser.handle}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && Array.isArray(response.data.data.posts)) {
      log.success('Get User Posts: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get User Posts',
        status: 'PASSED',
        endpoint: `/api/posts/${CONFIG.testUser.handle}`,
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get User Posts: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get User Posts',
      status: 'FAILED',
      endpoint: `/api/posts/${CONFIG.testUser.handle}`,
      method: 'GET',
      error: error.message
    });
  }
}

// Test Groups APIs
async function testGroups() {
  const category = 'Groups';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Get User Groups
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Get User Groups');
    const response = await axios.get(`${CONFIG.backendURL}/api/groups`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && Array.isArray(response.data.data.groups)) {
      log.success('Get User Groups: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Get User Groups',
        status: 'PASSED',
        endpoint: '/api/groups',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Get User Groups: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Get User Groups',
      status: 'FAILED',
      endpoint: '/api/groups',
      method: 'GET',
      error: error.message
    });
  }
}

// Test Communities APIs
async function testCommunities() {
  const category = 'Communities';
  results.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  log.info(`\n📦 Testing ${category}...`);
  
  // Test 1: Discover Communities
  try {
    results.total++;
    results.categories[category].total++;
    
    log.info('Testing: Discover Communities');
    const response = await axios.get(`${CONFIG.backendURL}/api/communities/discover`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success) {
      log.success('Discover Communities: PASSED ✅');
      results.passed++;
      results.categories[category].passed++;
      results.categories[category].tests.push({
        name: 'Discover Communities',
        status: 'PASSED',
        endpoint: '/api/communities/discover',
        method: 'GET'
      });
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    log.error(`Discover Communities: FAILED - ${error.message}`);
    results.failed++;
    results.categories[category].failed++;
    results.categories[category].tests.push({
      name: 'Discover Communities',
      status: 'FAILED',
      endpoint: '/api/communities/discover',
      method: 'GET',
      error: error.message
    });
  }
}

// Generate Report
function generateReport() {
  const report = `# Browser API Testing Results

**Generated:** ${new Date().toISOString()}  
**Total Tests:** ${results.total}  
**Passed:** ${results.passed}  
**Failed:** ${results.failed}  
**Success Rate:** ${((results.passed / results.total) * 100).toFixed(1)}%

## Summary by Category

${Object.entries(results.categories).map(([category, stats]) => `
### ${category}
- Total: ${stats.total}
- Passed: ${stats.passed}
- Failed: ${stats.failed}
- Success Rate: ${stats.total > 0 ? ((stats.passed / stats.total) * 100).toFixed(0) : 0}%

${stats.tests.map(test => {
  const icon = test.status === 'PASSED' ? '✅' : '❌';
  return `${icon} **${test.name}** - ${test.method} ${test.endpoint}${test.error ? `\n   Error: ${test.error}` : ''}`;
}).join('\n')}
`).join('\n')}

---
*Automated Browser API Testing Complete*
`;

  fs.writeFileSync(path.join(__dirname, '..', 'BROWSER_API_TEST_RESULTS.md'), report);
  console.log('\n✅ Report saved to BROWSER_API_TEST_RESULTS.md');
}

// Main
async function main() {
  console.log('\n🚀 Automated Browser API Testing\n');
  console.log('Testing backend APIs directly...\n');
  
  try {
    await testAuthentication();
    await testUsers();
    await testChats();
    await testFriends();
    await testStories();
    await testPosts();
    await testGroups();
    await testCommunities();
    
    console.log('\n' + '='.repeat(60));
    console.log('TESTING COMPLETE');
    console.log('='.repeat(60));
    console.log(`Total: ${results.total} | Passed: ${results.passed} | Failed: ${results.failed}`);
    console.log(`Success Rate: ${((results.passed / results.total) * 100).toFixed(1)}%`);
    console.log('='.repeat(60) + '\n');
    
    generateReport();
    
    process.exit(results.failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

main();
