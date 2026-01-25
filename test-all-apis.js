/**
 * Comprehensive API Testing Script
 * Tests all backend endpoints systematically
 */

const axios = require('axios');
const fs = require('fs');

const API_BASE = 'http://localhost:4000/api';
const FRONTEND_URL = 'http://localhost:5173';

// Test users
const USER1 = {
  email: 'bekajames@gmail.com',
  password: 'Apply@2021',
  handle: 'hehe_beka'
};

const USER2 = {
  email: 'blackaevin@gmail.com',
  password: 'Apply@2021',
  handle: 'yo_aevin'
};

// Store tokens
let user1Token = null;
let user2Token = null;
let testResults = [];

// Helper function to log results
function logResult(category, test, status, details = '') {
  const result = {
    category,
    test,
    status, // PASSED, FAILED, PARTIAL
    details,
    timestamp: new Date().toISOString()
  };
  testResults.push(result);
  
  const emoji = status === 'PASSED' ? '✅' : status === 'FAILED' ? '❌' : '⚠️';
  console.log(`${emoji} [${category}] ${test}: ${status}`);
  if (details) console.log(`   ${details}`);
}

// Helper function to make API calls
async function apiCall(method, endpoint, data = null, token = null) {
  try {
    const config = {
      method,
      url: `${API_BASE}${endpoint}`,
      headers: {}
    };
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (data) {
      config.headers['Content-Type'] = 'application/json';
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status
    };
  }
}

// Test 1: Authentication
async function testAuthentication() {
  console.log('\n========== TESTING AUTHENTICATION ==========\n');
  
  // Test 1.1: Login User 1
  const login1 = await apiCall('POST', '/auth/login', {
    email: USER1.email,
    password: USER1.password
  });
  
  if (login1.success && login1.data.token) {
    user1Token = login1.data.token;
    logResult('AUTH', 'Login User 1', 'PASSED', `Token received: ${user1Token.substring(0, 20)}...`);
  } else {
    logResult('AUTH', 'Login User 1', 'FAILED', JSON.stringify(login1.error));
  }
  
  // Test 1.2: Login User 2
  const login2 = await apiCall('POST', '/auth/login', {
    email: USER2.email,
    password: USER2.password
  });
  
  if (login2.success && login2.data.token) {
    user2Token = login2.data.token;
    logResult('AUTH', 'Login User 2', 'PASSED', `Token received: ${user2Token.substring(0, 20)}...`);
  } else {
    logResult('AUTH', 'Login User 2', 'FAILED', JSON.stringify(login2.error));
  }
  
  // Test 1.3: Invalid Login
  const invalidLogin = await apiCall('POST', '/auth/login', {
    email: 'wrong@email.com',
    password: 'wrongpassword'
  });
  
  if (!invalidLogin.success) {
    logResult('AUTH', 'Invalid Login (should fail)', 'PASSED', 'Correctly rejected invalid credentials');
  } else {
    logResult('AUTH', 'Invalid Login (should fail)', 'FAILED', 'Should have rejected invalid credentials');
  }
}

// Test 2: User Profile
async function testUserProfile() {
  console.log('\n========== TESTING USER PROFILE ==========\n');
  
  if (!user1Token) {
    logResult('PROFILE', 'Skipped', 'FAILED', 'No auth token available');
    return;
  }
  
  // Test 2.1: Get Own Profile
  const ownProfile = await apiCall('GET', `/users/profile/${USER1.handle}`, null, user1Token);
  
  if (ownProfile.success && ownProfile.data.data?.user) {
    const user = ownProfile.data.data.user;
    logResult('PROFILE', 'Get Own Profile', 'PASSED', `Name: ${user.name}, Handle: ${user.handle}`);
    
    // Check avatar
    if (user.avatar) {
      logResult('PROFILE', 'Avatar Field', 'PASSED', `Avatar: ${user.avatar}`);
    } else {
      logResult('PROFILE', 'Avatar Field', 'FAILED', 'No avatar field in response');
    }
  } else {
    logResult('PROFILE', 'Get Own Profile', 'FAILED', JSON.stringify(ownProfile.error));
  }
  
  // Test 2.2: Get Other User Profile
  const otherProfile = await apiCall('GET', `/users/profile/${USER2.handle}`, null, user1Token);
  
  if (otherProfile.success && otherProfile.data.data?.user) {
    logResult('PROFILE', 'Get Other User Profile', 'PASSED', `Found user: ${otherProfile.data.data.user.name}`);
  } else {
    logResult('PROFILE', 'Get Other User Profile', 'FAILED', JSON.stringify(otherProfile.error));
  }
  
  // Test 2.3: Search Users
  const search = await apiCall('GET', '/users/search?q=aevin', null, user1Token);
  
  if (search.success && search.data.data?.users) {
    logResult('PROFILE', 'Search Users', 'PASSED', `Found ${search.data.data.users.length} users`);
  } else {
    logResult('PROFILE', 'Search Users', 'FAILED', JSON.stringify(search.error));
  }
}

// Test 3: Friend System
async function testFriendSystem() {
  console.log('\n========== TESTING FRIEND SYSTEM ==========\n');
  
  if (!user1Token || !user2Token) {
    logResult('FRIENDS', 'Skipped', 'FAILED', 'No auth tokens available');
    return;
  }
  
  // Test 3.1: Get Friends List
  const friendsList = await apiCall('GET', '/friends', null, user1Token);
  
  if (friendsList.success) {
    logResult('FRIENDS', 'Get Friends List', 'PASSED', `Friends count: ${friendsList.data.data?.friends?.length || 0}`);
  } else {
    logResult('FRIENDS', 'Get Friends List', 'FAILED', JSON.stringify(friendsList.error));
  }
  
  // Test 3.2: Get Friend Requests
  const requests = await apiCall('GET', '/friends/requests', null, user1Token);
  
  if (requests.success) {
    logResult('FRIENDS', 'Get Friend Requests', 'PASSED', `Requests count: ${requests.data.data?.requests?.length || 0}`);
  } else {
    logResult('FRIENDS', 'Get Friend Requests', 'FAILED', JSON.stringify(requests.error));
  }
}

// Test 4: Messaging
async function testMessaging() {
  console.log('\n========== TESTING MESSAGING ==========\n');
  
  if (!user1Token) {
    logResult('MESSAGING', 'Skipped', 'FAILED', 'No auth token available');
    return;
  }
  
  // Test 4.1: Get Chats
  const chats = await apiCall('GET', '/chats', null, user1Token);
  
  if (chats.success) {
    logResult('MESSAGING', 'Get Chats', 'PASSED', `Chats count: ${chats.data.data?.chats?.length || 0}`);
  } else {
    logResult('MESSAGING', 'Get Chats', 'FAILED', JSON.stringify(chats.error));
  }
}

// Test 5: Stories
async function testStories() {
  console.log('\n========== TESTING STORIES ==========\n');
  
  if (!user1Token) {
    logResult('STORIES', 'Skipped', 'FAILED', 'No auth token available');
    return;
  }
  
  // Test 5.1: Get Stories
  const stories = await apiCall('GET', '/stories', null, user1Token);
  
  if (stories.success) {
    logResult('STORIES', 'Get Stories', 'PASSED', `Stories count: ${stories.data.data?.stories?.length || 0}`);
  } else {
    logResult('STORIES', 'Get Stories', 'FAILED', JSON.stringify(stories.error));
  }
}

// Test 6: Posts
async function testPosts() {
  console.log('\n========== TESTING POSTS ==========\n');
  
  if (!user1Token) {
    logResult('POSTS', 'Skipped', 'FAILED', 'No auth token available');
    return;
  }
  
  // Test 6.1: Get Feed
  const feed = await apiCall('GET', '/posts/feed', null, user1Token);
  
  if (feed.success) {
    logResult('POSTS', 'Get Feed', 'PASSED', `Posts count: ${feed.data.data?.posts?.length || 0}`);
  } else {
    logResult('POSTS', 'Get Feed', 'FAILED', JSON.stringify(feed.error));
  }
}

// Test 7: Online Users
async function testOnlineUsers() {
  console.log('\n========== TESTING ONLINE USERS ==========\n');
  
  if (!user1Token) {
    logResult('ONLINE', 'Skipped', 'FAILED', 'No auth token available');
    return;
  }
  
  // Test 7.1: Get Online Users
  const online = await apiCall('GET', '/users/online', null, user1Token);
  
  if (online.success) {
    logResult('ONLINE', 'Get Online Users', 'PASSED', `Online count: ${online.data.data?.users?.length || 0}`);
  } else {
    logResult('ONLINE', 'Get Online Users', 'FAILED', JSON.stringify(online.error));
  }
}

// Test 8: Groups
async function testGroups() {
  console.log('\n========== TESTING GROUPS ==========\n');
  
  if (!user1Token) {
    logResult('GROUPS', 'Skipped', 'FAILED', 'No auth token available');
    return;
  }
  
  // Test 8.1: Get Groups
  const groups = await apiCall('GET', '/groups', null, user1Token);
  
  if (groups.success) {
    logResult('GROUPS', 'Get Groups', 'PASSED', `Groups count: ${groups.data.data?.groups?.length || 0}`);
  } else {
    logResult('GROUPS', 'Get Groups', 'FAILED', JSON.stringify(groups.error));
  }
}

// Generate Report
function generateReport() {
  console.log('\n========== TEST SUMMARY ==========\n');
  
  const passed = testResults.filter(r => r.status === 'PASSED').length;
  const failed = testResults.filter(r => r.status === 'FAILED').length;
  const partial = testResults.filter(r => r.status === 'PARTIAL').length;
  const total = testResults.length;
  
  console.log(`Total Tests: ${total}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⚠️  Partial: ${partial}`);
  console.log(`Success Rate: ${((passed / total) * 100).toFixed(2)}%`);
  
  // Save detailed report
  const report = {
    summary: { total, passed, failed, partial },
    timestamp: new Date().toISOString(),
    results: testResults
  };
  
  fs.writeFileSync('test-results.json', JSON.stringify(report, null, 2));
  console.log('\n📄 Detailed report saved to test-results.json');
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Comprehensive API Testing...\n');
  console.log(`Backend: ${API_BASE}`);
  console.log(`Frontend: ${FRONTEND_URL}\n`);
  
  try {
    await testAuthentication();
    await testUserProfile();
    await testFriendSystem();
    await testMessaging();
    await testStories();
    await testPosts();
    await testOnlineUsers();
    await testGroups();
    
    generateReport();
  } catch (error) {
    console.error('\n❌ Fatal error during testing:', error);
  }
}

// Run tests
runAllTests();
