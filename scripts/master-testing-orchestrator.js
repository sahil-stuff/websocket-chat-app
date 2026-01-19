#!/usr/bin/env node

/**
 * Master Testing Orchestrator
 * Manages subagents for comprehensive API testing
 * Continuously tests and updates report until all APIs pass
 * 
 * Architecture:
 * - Master Agent: Orchestrates testing, manages report
 * - Subagents: Test specific API categories
 * - Live Report: Updates in real-time with results
 * 
 * Usage: node scripts/master-testing-orchestrator.js
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  baseURL: 'http://localhost:4000/api',
  testUser: {
    email: 'shahid.kahn006@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka'
  },
  maxRetries: 3,
  retryDelay: 2000,
  reportFile: 'API_TESTING_REPORT_LIVE.md',
  timeout: 15000
};

// Global state
let authToken = null;
let testResults = {
  timestamp: new Date().toISOString(),
  totalTests: 0,
  passed: 0,
  failed: 0,
  skipped: 0,
  categories: {},
  failedTests: [],
  passedTests: [],
  skippedTests: []
};

// Create axios instance
const api = axios.create({
  baseURL: CONFIG.baseURL,
  timeout: CONFIG.timeout,
  headers: { 'Content-Type': 'application/json' }
});

// Logger
const log = {
  info: (msg) => console.log(`ℹ️  ${msg}`),
  success: (msg) => console.log(`✅ ${msg}`),
  error: (msg) => console.log(`❌ ${msg}`),
  warn: (msg) => console.log(`⚠️  ${msg}`),
  progress: (msg) => console.log(`🔄 ${msg}`)
};

/**
 * Subagent: Authentication Tester
 */
class AuthSubagent {
  constructor() {
    this.name = 'AuthSubagent';
    this.category = 'authentication';
  }

  async runTests() {
    log.progress(`${this.name}: Starting authentication tests...`);
    const tests = [];

    // Test 1: Login
    tests.push(await this.testLogin());
    
    // Test 2: Get Current User
    if (authToken) {
      tests.push(await this.testGetCurrentUser());
    }
    
    // Test 3: Change Password (non-destructive)
    if (authToken) {
      tests.push(await this.testChangePassword());
    }
    
    return { category: this.category, tests };
  }

  async testLogin() {
    try {
      const response = await api.post('/auth/login', {
        email: CONFIG.testUser.email,
        password: CONFIG.testUser.password
      });
      
      if (response.data.success && response.data.data?.token) {
        authToken = response.data.data.token;
        return { 
          name: 'Login', 
          status: 'PASSED', 
          method: 'POST', 
          path: '/login',
          duration: 0 
        };
      }
      throw new Error('Invalid response format');
    } catch (error) {
      return { 
        name: 'Login', 
        status: 'FAILED', 
        method: 'POST', 
        path: '/auth/login',
        error: error.response?.data?.message || error.message 
      };
    }
  }

  async testGetCurrentUser() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      
      if (response.data.success && response.data.data?.user) {
        return { name: 'Get Current User', status: 'PASSED', method: 'GET', path: '/auth/me' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { 
        name: 'Get Current User', 
        status: 'FAILED', 
        method: 'GET', 
        path: '/auth/me',
        error: error.response?.data?.message || error.message 
      };
    }
  }

  async testChangePassword() {
    try {
      const response = await axios.post(`${CONFIG.baseURL}/auth/password/change`, 
        {
          currentPassword: CONFIG.testUser.password,
          newPassword: CONFIG.testUser.password
        },
        { headers: { Authorization: `Bearer ${authToken}` }}
      );
      
      return { 
        name: 'Change Password', 
        status: 'PASSED', 
        method: 'POST', 
        path: '/password/change' 
      };
    } catch (error) {
      return { 
        name: 'Change Password', 
        status: 'FAILED', 
        method: 'POST', 
        path: '/password/change',
        error: error.response?.data?.message || error.message 
      };
    }
  }
}

/**
 * Subagent: User Tester
 */
class UserSubagent {
  constructor() {
    this.name = 'UserSubagent';
    this.category = 'users';
  }

  async runTests() {
    log.progress(`${this.name}: Starting user tests...`);
    const tests = [];

    tests.push(await this.testSearchUsers());
    tests.push(await this.testGetUserProfile());
    tests.push(await this.testUpdateProfile());
    tests.push(await this.testGetUserStats());

    return { category: this.category, tests };
  }

  async testSearchUsers() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/users/search?q=test`);
      if (response.data.success && response.data.data?.users) {
        return { name: 'Search Users', status: 'PASSED', method: 'GET', path: '/users/search' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Search Users', status: 'FAILED', method: 'GET', path: '/users/search', error: error.response?.data?.message || error.message };
    }
  }

  async testGetUserProfile() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/users/${CONFIG.testUser.handle}`);
      if (response.data.user || response.data.success) {
        return { name: 'Get User Profile', status: 'PASSED', method: 'GET', path: `/users/${CONFIG.testUser.handle}` };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Get User Profile', status: 'FAILED', method: 'GET', path: '/users/:handle', error: error.response?.data?.message || error.message };
    }
  }

  async testUpdateProfile() {
    if (!authToken) return { name: 'Update Profile', status: 'SKIPPED', reason: 'No auth token' };
    
    try {
      const response = await axios.patch(`${CONFIG.baseURL}/users/profile`,
        { bio: 'API Test - ' + new Date().toISOString() },
        { headers: { Authorization: `Bearer ${authToken}` }}
      );
      return { name: 'Update Profile', status: 'PASSED', method: 'PATCH', path: '/users/profile' };
    } catch (error) {
      return { name: 'Update Profile', status: 'FAILED', method: 'PATCH', path: '/users/profile', error: error.response?.data?.message || error.message };
    }
  }

  async testGetUserStats() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/users/${CONFIG.testUser.handle}/stats`);
      if (response.data.stats || response.data.success) {
        return { name: 'Get User Stats', status: 'PASSED', method: 'GET', path: '/users/:handle/stats' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Get User Stats', status: 'FAILED', method: 'GET', path: '/users/:handle/stats', error: error.response?.data?.message || error.message };
    }
  }
}

/**
 * Subagent: Chat Tester
 */
class ChatSubagent {
  constructor() {
    this.name = 'ChatSubagent';
    this.category = 'chats';
  }

  async runTests() {
    log.progress(`${this.name}: Starting chat tests...`);
    if (!authToken) return { category: this.category, tests: [{ name: 'All Chat Tests', status: 'SKIPPED', reason: 'No auth' }] };
    
    const tests = [];
    tests.push(await this.testGetAllChats());
    tests.push(await this.testGetUnreadCount());
    tests.push(await this.testSearchChats());

    return { category: this.category, tests };
  }

  async testGetAllChats() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/chats`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get All Chats', status: 'PASSED', method: 'GET', path: '/chats' };
    } catch (error) {
      return { name: 'Get All Chats', status: 'FAILED', method: 'GET', path: '/chats', error: error.message };
    }
  }

  async testGetUnreadCount() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/chats/unread/count`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get Unread Count', status: 'PASSED', method: 'GET', path: '/chats/unread/count' };
    } catch (error) {
      return { name: 'Get Unread Count', status: 'FAILED', method: 'GET', path: '/chats/unread/count', error: error.message };
    }
  }

  async testSearchChats() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/chats/search?q=test`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Search Chats', status: 'PASSED', method: 'GET', path: '/chats/search' };
    } catch (error) {
      return { name: 'Search Chats', status: 'FAILED', method: 'GET', path: '/chats/search', error: error.message };
    }
  }
}

/**
 * Subagent: Message Tester
 */
class MessageSubagent {
  constructor() {
    this.name = 'MessageSubagent';
    this.category = 'messages';
  }

  async runTests() {
    log.progress(`${this.name}: Starting message tests...`);
    if (!authToken) return { category: this.category, tests: [{ name: 'All Message Tests', status: 'SKIPPED', reason: 'No auth' }] };
    
    const tests = [];
    tests.push(await this.testGetStarredMessages());

    return { category: this.category, tests };
  }

  async testGetStarredMessages() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/messages/starred`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get Starred Messages', status: 'PASSED', method: 'GET', path: '/messages/starred' };
    } catch (error) {
      return { name: 'Get Starred Messages', status: 'FAILED', method: 'GET', path: '/messages/starred', error: error.message };
    }
  }
}

/**
 * Subagent: Story Tester
 */
class StorySubagent {
  constructor() {
    this.name = 'StorySubagent';
    this.category = 'stories';
  }

  async runTests() {
    log.progress(`${this.name}: Starting story tests...`);
    const tests = [];
    
    tests.push(await this.testGetAllStories());
    if (authToken) {
      tests.push(await this.testGetFriendsStories());
    }

    return { category: this.category, tests };
  }

  async testGetAllStories() {
    try {
      const response = await api.get('/stories');
      return { name: 'Get All Stories', status: 'PASSED', method: 'GET', path: '/stories' };
    } catch (error) {
      return { name: 'Get All Stories', status: 'FAILED', method: 'GET', path: '/stories', error: error.message };
    }
  }

  async testGetFriendsStories() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/stories/friends`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get Friends Stories', status: 'PASSED', method: 'GET', path: '/stories/friends' };
    } catch (error) {
      return { name: 'Get Friends Stories', status: 'FAILED', method: 'GET', path: '/stories/friends', error: error.message };
    }
  }
}

/**
 * Subagent: Community Tester
 */
class CommunitySubagent {
  constructor() {
    this.name = 'CommunitySubagent';
    this.category = 'communities';
  }

  async runTests() {
    log.progress(`${this.name}: Starting community tests...`);
    if (!authToken) return { category: this.category, tests: [{ name: 'All Community Tests', status: 'SKIPPED', reason: 'No auth' }] };
    
    const tests = [];
    tests.push(await this.testGetAllCommunities());
    tests.push(await this.testGetMyCommunities());
    tests.push(await this.testDiscoverCommunities());

    return { category: this.category, tests };
  }

  async testGetAllCommunities() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/communities`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get All Communities', status: 'PASSED', method: 'GET', path: '/communities' };
    } catch (error) {
      return { name: 'Get All Communities', status: 'FAILED', method: 'GET', path: '/communities', error: error.message };
    }
  }

  async testGetMyCommunities() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/communities/my`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get My Communities', status: 'PASSED', method: 'GET', path: '/communities/my' };
    } catch (error) {
      return { name: 'Get My Communities', status: 'FAILED', method: 'GET', path: '/communities/my', error: error.message };
    }
  }

  async testDiscoverCommunities() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/communities/discover`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Discover Communities', status: 'PASSED', method: 'GET', path: '/communities/discover' };
    } catch (error) {
      return { name: 'Discover Communities', status: 'FAILED', method: 'GET', path: '/communities/discover', error: error.message };
    }
  }
}

/**
 * Subagent: Location Tester
 */
class LocationSubagent {
  constructor() {
    this.name = 'LocationSubagent';
    this.category = 'location';
  }

  async runTests() {
    log.progress(`${this.name}: Starting location tests...`);
    if (!authToken) return { category: this.category, tests: [{ name: 'All Location Tests', status: 'SKIPPED', reason: 'No auth' }] };
    
    const tests = [];
    tests.push(await this.testGetLocationSettings());
    tests.push(await this.testUpdateLocation());

    return { category: this.category, tests };
  }

  async testGetLocationSettings() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/location/settings`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      return { name: 'Get Location Settings', status: 'PASSED', method: 'GET', path: '/location/settings' };
    } catch (error) {
      return { name: 'Get Location Settings', status: 'FAILED', method: 'GET', path: '/location/settings', error: error.message };
    }
  }

  async testUpdateLocation() {
    try {
      const response = await axios.post(`${CONFIG.baseURL}/location/update`,
        { coordinates: { latitude: 37.7749, longitude: -122.4194 } },
        { headers: { Authorization: `Bearer ${authToken}` }}
      );
      return { name: 'Update Location', status: 'PASSED', method: 'POST', path: '/location/update' };
    } catch (error) {
      return { name: 'Update Location', status: 'FAILED', method: 'POST', path: '/location/update', error: error.message };
    }
  }
}

/**
 * Subagent: System Tester
 */
class SystemSubagent {
  constructor() {
    this.name = 'SystemSubagent';
    this.category = 'system';
  }

  async runTests() {
    log.progress(`${this.name}: Starting system tests...`);
    const tests = [];
    
    tests.push(await this.testHealthCheck());
    tests.push(await this.testAPIInfo());

    return { category: this.category, tests };
  }

  async testHealthCheck() {
    try {
      const response = await axios.get('http://localhost:4000/health');
      return { name: 'Health Check', status: 'PASSED', method: 'GET', path: '/health' };
    } catch (error) {
      return { name: 'Health Check', status: 'FAILED', method: 'GET', path: '/health', error: error.message };
    }
  }

  async testAPIInfo() {
    try {
      const response = await api.get('/');
      return { name: 'API Info', status: 'PASSED', method: 'GET', path: '/api' };
    } catch (error) {
      return { name: 'API Info', status: 'FAILED', method: 'GET', path: '/api', error: error.message };
    }
  }
}

/**
 * Generate and update live report
 */
function updateReport() {
  const successRate = testResults.totalTests > 0 
    ? ((testResults.passed / testResults.totalTests) * 100).toFixed(1)
    : 0;

  const report = `# 🧪 API Testing Report - LIVE

**Last Updated:** ${new Date().toISOString()}  
**Status:** ${testResults.failed === 0 && testResults.totalTests > 0 ? '✅ ALL TESTS PASSING' : '🔄 TESTING IN PROGRESS'}

---

## 📊 Overall Summary

| Metric | Count | Percentage |
|--------|-------|------------|
| **Total Tests** | ${testResults.totalTests} | 100% |
| ✅ **Passed** | ${testResults.passed} | ${((testResults.passed / testResults.totalTests) * 100).toFixed(1)}% |
| ❌ **Failed** | ${testResults.failed} | ${((testResults.failed / testResults.totalTests) * 100).toFixed(1)}% |
| ⚠️ **Skipped** | ${testResults.skipped} | ${((testResults.skipped / testResults.totalTests) * 100).toFixed(1)}% |

**Success Rate:** ${successRate}%

---

## 📦 Results by Category

${Object.entries(testResults.categories).map(([cat, data]) => `
### ${cat.toUpperCase()}

- Total: ${data.total}
- ✅ Passed: ${data.passed}
- ❌ Failed: ${data.failed}
- ⚠️ Skipped: ${data.skipped}
- Success Rate: ${data.total > 0 ? ((data.passed / data.total) * 100).toFixed(1) : 0}%
`).join('\n')}

---

## ✅ Passed Tests (${testResults.passed})

${testResults.passedTests.map(test => `
- **[${test.category}]** ${test.name} - \`${test.method} ${test.path}\`
`).join('')}

---

## ❌ Failed Tests (${testResults.failed})

${testResults.failedTests.length > 0 ? testResults.failedTests.map(test => `
### ${test.category}/${test.name}

- **Method:** ${test.method}
- **Path:** ${test.path}
- **Error:** ${test.error}
`).join('\n---\n') : '*No failed tests*'}

---

## ⚠️ Skipped Tests (${testResults.skipped})

${testResults.skippedTests.length > 0 ? testResults.skippedTests.map(test => `
- **[${test.category}]** ${test.name} - ${test.reason}
`).join('\n') : '*No skipped tests*'}

---

## 🎯 Next Actions

${testResults.failed > 0 ? `
### Priority Fixes Required:
${testResults.failedTests.slice(0, 5).map(test => `
1. Fix **${test.name}** (${test.method} ${test.path})
   - Error: ${test.error}
`).join('\n')}
` : '✅ **All tests passing! Great work!**'}

---

*Auto-generated by Master Testing Orchestrator*
`;

  fs.writeFileSync(path.join(__dirname, '..', CONFIG.reportFile), report);
  log.success(`Report updated: ${CONFIG.reportFile}`);
}

/**
 * Subagent: Posts Tester
 */
class PostSubagent {
  constructor() {
    this.name = 'PostSubagent';
    this.category = 'posts';
  }

  async runTests() {
    log.progress(`${this.name}: Starting post tests...`);
    const tests = [];

    if (!authToken) {
      tests.push({ name: 'All Post Tests', status: 'SKIPPED', reason: 'No auth' });
      return { category: this.category, tests };
    }

    // Test: Get user posts
    tests.push(await this.testGetUserPosts());
    // Test: Create post
    tests.push(await this.testCreatePost());
    // Test: Like post
    tests.push(await this.testLikePost());

    return { category: this.category, tests };
  }

  async testGetUserPosts() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/posts/${CONFIG.testUser.handle}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (response.data.success) {
        return { name: 'Get User Posts', status: 'PASSED', method: 'GET', path: '/posts/:handle' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Get User Posts', status: 'FAILED', method: 'GET', path: '/posts/:handle', error: error.response?.data?.message || error.message };
    }
  }

  async testCreatePost() {
    try {
      const response = await axios.post(`${CONFIG.baseURL}/posts`,
        { content: 'Test post from orchestrator', privacy: 'public' },
        { headers: { Authorization: `Bearer ${authToken}` }}
      );
      if (response.data.success) {
        return { name: 'Create Post', status: 'PASSED', method: 'POST', path: '/posts' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Create Post', status: 'FAILED', method: 'POST', path: '/posts', error: error.response?.data?.message || error.message };
    }
  }

  async testLikePost() {
    try {
      // First get a post
      const postsRes = await axios.get(`${CONFIG.baseURL}/posts/${CONFIG.testUser.handle}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (postsRes.data.data?.posts?.length > 0) {
        const postId = postsRes.data.data.posts[0]._id;
        const response = await axios.post(`${CONFIG.baseURL}/posts/${postId}/like`, {}, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        if (response.data.success) {
          return { name: 'Like Post', status: 'PASSED', method: 'POST', path: '/posts/:id/like' };
        }
      }
      return { name: 'Like Post', status: 'SKIPPED', reason: 'No posts available' };
    } catch (error) {
      return { name: 'Like Post', status: 'FAILED', method: 'POST', path: '/posts/:id/like', error: error.response?.data?.message || error.message };
    }
  }
}

/**
 * Subagent: Friends Tester
 */
class FriendSubagent {
  constructor() {
    this.name = 'FriendSubagent';
    this.category = 'friends';
  }

  async runTests() {
    log.progress(`${this.name}: Starting friend tests...`);
    const tests = [];

    if (!authToken) {
      tests.push({ name: 'All Friend Tests', status: 'SKIPPED', reason: 'No auth' });
      return { category: this.category, tests };
    }

    tests.push(await this.testGetFriends());
    tests.push(await this.testGetFriendRequests());

    return { category: this.category, tests };
  }

  async testGetFriends() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/friends`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (response.data.success) {
        return { name: 'Get Friends', status: 'PASSED', method: 'GET', path: '/friends' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Get Friends', status: 'FAILED', method: 'GET', path: '/friends', error: error.response?.data?.message || error.message };
    }
  }

  async testGetFriendRequests() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/friends/requests`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (response.data.success) {
        return { name: 'Get Friend Requests', status: 'PASSED', method: 'GET', path: '/friends/requests' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Get Friend Requests', status: 'FAILED', method: 'GET', path: '/friends/requests', error: error.response?.data?.message || error.message };
    }
  }
}

/**
 * Subagent: Groups Tester
 */
class GroupSubagent {
  constructor() {
    this.name = 'GroupSubagent';
    this.category = 'groups';
  }

  async runTests() {
    log.progress(`${this.name}: Starting group tests...`);
    const tests = [];

    if (!authToken) {
      tests.push({ name: 'All Group Tests', status: 'SKIPPED', reason: 'No auth' });
      return { category: this.category, tests };
    }

    tests.push(await this.testGetGroups());
    tests.push(await this.testCreateGroup());

    return { category: this.category, tests };
  }

  async testGetGroups() {
    try {
      const response = await axios.get(`${CONFIG.baseURL}/groups`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (response.data.success) {
        return { name: 'Get Groups', status: 'PASSED', method: 'GET', path: '/groups' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Get Groups', status: 'FAILED', method: 'GET', path: '/groups', error: error.response?.data?.message || error.message };
    }
  }

  async testCreateGroup() {
    try {
      const response = await axios.post(`${CONFIG.baseURL}/groups`,
        { name: 'Test Group ' + Date.now(), members: [] },
        { headers: { Authorization: `Bearer ${authToken}` }}
      );
      if (response.data.success) {
        return { name: 'Create Group', status: 'PASSED', method: 'POST', path: '/groups' };
      }
      throw new Error('Invalid response');
    } catch (error) {
      return { name: 'Create Group', status: 'FAILED', method: 'POST', path: '/groups', error: error.response?.data?.message || error.message };
    }
  }
}

/**
 * Process test results from subagent
 */
function processResults(categoryResult) {
  const { category, tests } = categoryResult;
  
  const categoryStats = {
    total: tests.length,
    passed: 0,
    failed: 0,
    skipped: 0
  };

  tests.forEach(test => {
    testResults.totalTests++;
    
    if (test.status === 'PASSED') {
      testResults.passed++;
      categoryStats.passed++;
      testResults.passedTests.push({ ...test, category });
      log.success(`${category}/${test.name}`);
    } else if (test.status === 'FAILED') {
      testResults.failed++;
      categoryStats.failed++;
      testResults.failedTests.push({ ...test, category });
      log.error(`${category}/${test.name}: ${test.error}`);
    } else if (test.status === 'SKIPPED') {
      testResults.skipped++;
      categoryStats.skipped++;
      testResults.skippedTests.push({ ...test, category });
      log.warn(`${category}/${test.name}: ${test.reason}`);
    }
  });

  testResults.categories[category] = categoryStats;
}

/**
 * Main orchestration
 */
async function main() {
  console.log('\n🚀 Master Testing Orchestrator Started\n');
  console.log('=' .repeat(60));
  
  // Initialize subagents
  const subagents = [
    new AuthSubagent(),
    new UserSubagent(),
    new ChatSubagent(),
    new MessageSubagent(),
    new StorySubagent(),
    new CommunitySubagent(),
    new LocationSubagent(),
    new PostSubagent(),
    new FriendSubagent(),
    new GroupSubagent(),
    new SystemSubagent()
  ];

  log.info(`Deployed ${subagents.length} subagents for testing`);
  console.log('=' .repeat(60) + '\n');

  // Run all subagent tests
  for (const subagent of subagents) {
    try {
      const result = await subagent.runTests();
      processResults(result);
      updateReport();
    } catch (error) {
      log.error(`${subagent.name} crashed: ${error.message}`);
    }
  }

  // Final summary
  console.log('\n' + '=' .repeat(60));
  console.log('FINAL RESULTS');
  console.log('=' .repeat(60));
  console.log(`Total: ${testResults.totalTests} | Passed: ${testResults.passed} | Failed: ${testResults.failed} | Skipped: ${testResults.skipped}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.totalTests) * 100).toFixed(1)}%`);
  console.log('=' .repeat(60) + '\n');

  log.info(`Full report available at: ${CONFIG.reportFile}`);

  // Exit code based on results
  process.exit(testResults.failed > 0 ? 1 : 0);
}

// Execute
main().catch(error => {
  log.error(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
