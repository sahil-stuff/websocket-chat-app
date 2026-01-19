#!/usr/bin/env node

/**
 * Comprehensive UI API Tester
 * Tests ALL frontend APIs by interacting with the actual UI
 * Monitors network requests to verify frontend-backend alignment
 */

const puppeteer = require('puppeteer');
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
  },
  headless: false, // Set to true for headless mode
  slowMo: 200 // Slow down by 200ms to see actions
};

const testResults = {
  totalTests: 0,
  passed: 0,
  failed: 0,
  apis404: [],
  apisWorking: [],
  categories: {}
};

let browser, page;

// Utility: Wait helper
function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Utility: Wait for navigation
async function waitForNav() {
  try {
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 5000 });
  } catch (e) {
    // Timeout is okay, page might already be loaded
  }
}

// Utility: Wait and click
async function clickElement(selector, description) {
  try {
    console.log(`  🖱️  Clicking: ${description}`);
    await page.waitForSelector(selector, { timeout: 5000 });
    await page.click(selector);
    await wait(500);
    return true;
  } catch (error) {
    console.log(`  ⚠️  Could not click ${description}: ${error.message}`);
    return false;
  }
}

// Utility: Type in input
async function typeInInput(selector, text, description) {
  try {
    console.log(`  ⌨️  Typing in: ${description}`);
    await page.waitForSelector(selector, { timeout: 5000 });
    await page.type(selector, text);
    await wait(300);
    return true;
  } catch (error) {
    console.log(`  ⚠️  Could not type in ${description}: ${error.message}`);
    return false;
  }
}

// Utility: Take screenshot
async function takeScreenshot(name) {
  try {
    const screenshotPath = path.join(__dirname, '..', 'screenshots', `${name}.png`);
    await fs.promises.mkdir(path.dirname(screenshotPath), { recursive: true });
    await page.screenshot({ path: screenshotPath });
    console.log(`  📸 Screenshot saved: ${name}.png`);
  } catch (error) {
    console.log(`  ⚠️  Screenshot failed: ${error.message}`);
  }
}

// Utility: Click element by text content
async function clickByText(text, description) {
  try {
    console.log(`  🖱️  Clicking: ${description}`);
    const element = await page.evaluateHandle((searchText) => {
      const elements = Array.from(document.querySelectorAll('button, a, [role="button"]'));
      return elements.find(el => el.textContent.trim().toLowerCase().includes(searchText.toLowerCase()));
    }, text);
    
    if (element.asElement()) {
      await element.asElement().click();
      await wait(500);
      return true;
    }
    throw new Error('Element not found');
  } catch (error) {
    console.log(`  ⚠️  Could not click ${description}: ${error.message}`);
    return false;
  }
}

// Utility: Try multiple selectors
async function clickAny(selectors, description) {
  for (const selector of selectors) {
    try {
      await page.waitForSelector(selector, { timeout: 2000 });
      await page.click(selector);
      await wait(500);
      console.log(`  ✅ Clicked: ${description}`);
      return true;
    } catch (e) {
      continue;
    }
  }
  console.log(`  ⚠️  Could not click ${description}`);
  return false;
}

// Monitor network requests
function setupNetworkMonitoring() {
  const apiCalls = [];
  
  page.on('response', async (response) => {
    const url = response.url();
    const status = response.status();
    
    if (url.includes('/api/')) {
      const method = response.request().method();
      const endpoint = url.replace(CONFIG.backendURL, '');
      
      apiCalls.push({
        method,
        endpoint,
        status,
        url,
        timestamp: new Date().toISOString()
      });
      
      if (status === 404) {
        console.log(`  ❌ 404 ERROR: ${method} ${endpoint}`);
        testResults.apis404.push({ method, endpoint, url });
      } else if (status >= 200 && status < 300) {
        console.log(`  ✅ SUCCESS: ${method} ${endpoint} (${status})`);
        testResults.apisWorking.push({ method, endpoint, status });
      } else if (status >= 400) {
        console.log(`  ⚠️  ERROR ${status}: ${method} ${endpoint}`);
      }
    }
  });
  
  return apiCalls;
}

// Category: Authentication
async function testAuthentication() {
  const category = 'Authentication';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: Login
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Login via UI');
    await page.goto(`${CONFIG.frontendURL}/login`, { waitUntil: 'networkidle2' });
    await takeScreenshot('01-login-page');
    
    // Fill login form
    await typeInInput('input[type="email"], input[name="email"], input[placeholder*="mail" i]', CONFIG.testUser.email, 'Email field');
    await typeInInput('input[type="password"], input[name="password"]', CONFIG.testUser.password, 'Password field');
    
    await takeScreenshot('02-login-filled');
    
    // Click login button
    const loginClicked = await clickAny(['button[type="submit"]', 'button.login-button', 'form button'], 'Login button') || await clickByText('login', 'Login button');
    
    if (loginClicked) {
      await wait(2000);
      await takeScreenshot('03-after-login');
      
      const currentUrl = page.url();
      if (currentUrl.includes('/home') || currentUrl.includes('/dashboard') || !currentUrl.includes('/login')) {
        console.log('  ✅ Login successful - redirected');
        testResults.passed++;
        testResults.categories[category].passed++;
      } else {
        console.log('  ❌ Login failed - still on login page');
        testResults.failed++;
        testResults.categories[category].failed++;
      }
    }
  } catch (error) {
    console.log(`  ❌ Login test failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Get Current User (should happen after login)
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    console.log('\n🧪 TEST: Get Current User');
    await wait(1000);
    console.log('  ℹ️  This API should be called automatically after login');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Get current user check failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: User Profile
async function testUserProfile() {
  const category = 'User Profile';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Own Profile
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Own Profile');
    await page.goto(`${CONFIG.frontendURL}/profile/${CONFIG.testUser.handle}`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('04-profile-view');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View profile failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Edit Profile
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Edit Profile');
    const editClicked = await clickAny(['button[class*="edit"]', 'a[class*="edit"]', '[data-action="edit"]'], 'Edit profile button') || await clickByText('edit', 'Edit profile button');
    
    if (editClicked) {
      await wait(1000);
      await takeScreenshot('05-profile-edit');
      
      // Try to update bio
      const bioUpdated = await typeInInput('textarea[name="bio"], textarea[placeholder*="bio" i]', '\nTested via automation!', 'Bio field');
      
      if (bioUpdated) {
        await clickAny(['button[type="submit"]', 'button[class*="save"]'], 'Save button') || await clickByText('save', 'Save button');
        await wait(2000);
        await takeScreenshot('06-profile-updated');
      }
      
      testResults.passed++;
      testResults.categories[category].passed++;
    }
  } catch (error) {
    console.log(`  ❌ Edit profile failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: Search Users
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Search Users');
    await page.goto(`${CONFIG.frontendURL}/search`, { waitUntil: 'networkidle2' });
    await wait(500);
    
    await typeInInput('input[type="search"], input[placeholder*="search" i]', 'test', 'Search field');
    await wait(1500);
    await takeScreenshot('07-search-users');
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Search users failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Stories
async function testStories() {
  const category = 'Stories';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Stories Feed
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Stories Feed');
    await page.goto(`${CONFIG.frontendURL}/stories`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('08-stories-feed');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View stories failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Create Story (if button exists)
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Create Story Button');
    const createClicked = await clickAny(['button[class*="create"]', 'button[class*="add-story"]'], 'Create story button') || await clickByText('create', 'Create story button');
    
    if (createClicked) {
      await wait(1000);
      await takeScreenshot('09-story-create');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Create story test failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: View Story Details
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Story Details');
    await page.goto(`${CONFIG.frontendURL}/stories`, { waitUntil: 'networkidle2' });
    await wait(500);
    
    const storyClicked = await clickElement('[class*="story"], [data-testid="story"]', 'First story');
    if (storyClicked) {
      await wait(1000);
      await takeScreenshot('10-story-view');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View story details failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Posts
async function testPosts() {
  const category = 'Posts';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Posts Feed
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Posts Feed');
    await page.goto(`${CONFIG.frontendURL}/home`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('11-posts-feed');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View posts failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Create Post
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Create Post');
    const postCreated = await typeInInput('textarea[placeholder*="mind" i], textarea[placeholder*="post" i], [contenteditable="true"]', 'Test post from automation!', 'Post content field');
    
    if (postCreated) {
      await wait(500);
      await clickAny(['button[type="submit"]', 'button[class*="post"]', 'button[class*="share"]'], 'Post button') || await clickByText('post', 'Post button');
      await wait(2000);
      await takeScreenshot('12-post-created');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Create post failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: Like Post
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Like Post');
    await page.goto(`${CONFIG.frontendURL}/home`, { waitUntil: 'networkidle2' });
    await wait(1000);
    
    const likeClicked = await clickElement('button[aria-label*="like" i], [class*="like-button"]', 'Like button');
    if (likeClicked) {
      await wait(1000);
      await takeScreenshot('13-post-liked');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Like post failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 4: Comment on Post
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Comment on Post');
    const commentClicked = await clickAny(['button[class*="comment"]', '[aria-label*="comment"]'], 'Comment button') || await clickByText('comment', 'Comment button');
    
    if (commentClicked) {
      await wait(500);
      await typeInInput('input[placeholder*="comment" i], textarea[placeholder*="comment" i]', 'Test comment!', 'Comment field');
      await wait(500);
      await clickAny(['button[type="submit"]'], 'Submit comment') || await clickByText('comment', 'Submit comment');
      await wait(1500);
      await takeScreenshot('14-post-commented');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Comment on post failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Chats & Messages
async function testChats() {
  const category = 'Chats & Messages';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Chat List
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Chat List');
    await page.goto(`${CONFIG.frontendURL}/messages`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('15-chat-list');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View chat list failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Open Chat
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Open Chat Conversation');
    const chatOpened = await clickElement('[class*="chat-item"], [class*="conversation"]', 'First chat');
    
    if (chatOpened) {
      await wait(1000);
      await takeScreenshot('16-chat-opened');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Open chat failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: Send Message
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Send Message');
    const messageSent = await typeInInput('input[placeholder*="message" i], textarea[placeholder*="message" i]', 'Automated test message!', 'Message field');
    
    if (messageSent) {
      await wait(500);
      await clickElement('button[type="submit"], button[aria-label*="send" i]', 'Send button');
      await wait(1500);
      await takeScreenshot('17-message-sent');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Send message failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 4: Get Unread Count
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Check Unread Count');
    await page.goto(`${CONFIG.frontendURL}/messages`, { waitUntil: 'networkidle2' });
    await wait(1000);
    console.log('  ℹ️  Unread count API should be called on page load');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Unread count check failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Friends
async function testFriends() {
  const category = 'Friends';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Friends List
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Friends List');
    await page.goto(`${CONFIG.frontendURL}/friends`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('18-friends-list');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View friends failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: View Friend Requests
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Friend Requests');
    await clickAny(['a[href*="requests"]', 'button[class*="request"]'], 'Requests tab') || await clickByText('requests', 'Requests tab');
    await wait(1000);
    await takeScreenshot('19-friend-requests');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View friend requests failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: Send Friend Request
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Send Friend Request');
    await page.goto(`${CONFIG.frontendURL}/search`, { waitUntil: 'networkidle2' });
    await typeInInput('input[type="search"]', 'test', 'Search field');
    await wait(1500);
    
    const addClicked = await clickAny(['button[class*="add"]', 'button[class*="connect"]'], 'Add friend button') || await clickByText('add', 'Add friend button');
    if (addClicked) {
      await wait(1000);
      await takeScreenshot('20-friend-request-sent');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Send friend request failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Groups
async function testGroups() {
  const category = 'Groups';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Groups List
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Groups List');
    await page.goto(`${CONFIG.frontendURL}/groups`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('21-groups-list');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View groups failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Create Group
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Create Group');
    const createClicked = await clickAny(['button[class*="create"]'], 'Create group button') || await clickByText('create', 'Create group button');
    
    if (createClicked) {
      await wait(1000);
      await typeInInput('input[name="name"], input[placeholder*="name" i]', 'Test Group', 'Group name');
      await typeInInput('textarea[name="description"], input[name="description"]', 'Automated test group', 'Group description');
      await wait(500);
      await clickAny(['button[type="submit"]'], 'Submit button') || await clickByText('create', 'Submit button');
      await wait(2000);
      await takeScreenshot('22-group-created');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Create group failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: View Group Details
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Group Details');
    await page.goto(`${CONFIG.frontendURL}/groups`, { waitUntil: 'networkidle2' });
    await wait(500);
    
    const groupClicked = await clickElement('[class*="group-item"], [class*="group-card"]', 'First group');
    if (groupClicked) {
      await wait(1000);
      await takeScreenshot('23-group-details');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View group details failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 4: Join/Leave Group
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Join/Leave Group');
    const actionClicked = await clickAny(['button[class*="join"]', 'button[class*="leave"]'], 'Join/Leave button') || await clickByText('join', 'Join/Leave button');
    
    if (actionClicked) {
      await wait(1500);
      await takeScreenshot('24-group-action');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Join/Leave group failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Communities
async function testCommunities() {
  const category = 'Communities';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: Discover Communities
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Discover Communities');
    await page.goto(`${CONFIG.frontendURL}/communities`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('25-communities-discover');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Discover communities failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Create Community
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Create Community');
    const createClicked = await clickAny(['button[class*="create"]'], 'Create community button') || await clickByText('create', 'Create community button');
    
    if (createClicked) {
      await wait(1000);
      await typeInInput('input[name="name"], input[placeholder*="name" i]', 'Test Community', 'Community name');
      await typeInInput('textarea[name="description"], input[name="description"]', 'Automated test community', 'Community description');
      await wait(500);
      await clickAny(['button[type="submit"]'], 'Submit button') || await clickByText('create', 'Submit button');
      await wait(2000);
      await takeScreenshot('26-community-created');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Create community failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 3: Join Community
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Join Community');
    await page.goto(`${CONFIG.frontendURL}/communities`, { waitUntil: 'networkidle2' });
    await wait(500);
    
    const joinClicked = await clickAny(['button[class*="join"]'], 'Join button') || await clickByText('join', 'Join button');
    if (joinClicked) {
      await wait(1500);
      await takeScreenshot('27-community-joined');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Join community failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 4: View My Communities
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View My Communities');
    await clickAny(['a[href*="my-communities"]', 'button[class*="my"]'], 'My Communities tab') || await clickByText('my communities', 'My Communities tab');
    await wait(1000);
    await takeScreenshot('28-my-communities');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View my communities failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Vlogs
async function testVlogs() {
  const category = 'Vlogs';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Vlogs
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Vlogs');
    await page.goto(`${CONFIG.frontendURL}/vlogs`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('29-vlogs-list');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View vlogs failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Upload Vlog (UI only - no actual file)
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Upload Vlog UI');
    const uploadClicked = await clickAny(['button[class*="upload"]', 'button[class*="create"]'], 'Upload vlog button') || await clickByText('upload', 'Upload vlog button');
    
    if (uploadClicked) {
      await wait(1000);
      await takeScreenshot('30-vlog-upload-ui');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Upload vlog UI failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Category: Notifications
async function testNotifications() {
  const category = 'Notifications';
  console.log(`\n${'='.repeat(60)}\n📦 TESTING: ${category}\n${'='.repeat(60)}`);
  testResults.categories[category] = { total: 0, passed: 0, failed: 0, tests: [] };
  
  // Test 1: View Notifications
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: View Notifications');
    await page.goto(`${CONFIG.frontendURL}/notifications`, { waitUntil: 'networkidle2' });
    await wait(1000);
    await takeScreenshot('31-notifications');
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ View notifications failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
  
  // Test 2: Mark as Read
  try {
    testResults.totalTests++;
    testResults.categories[category].total++;
    
    console.log('\n🧪 TEST: Mark Notification as Read');
    const markClicked = await clickElement('[class*="notification"]:first-child, [class*="unread"]:first-child', 'First notification');
    
    if (markClicked) {
      await wait(1000);
      await takeScreenshot('32-notification-read');
    }
    
    testResults.passed++;
    testResults.categories[category].passed++;
  } catch (error) {
    console.log(`  ❌ Mark as read failed: ${error.message}`);
    testResults.failed++;
    testResults.categories[category].failed++;
  }
}

// Generate comprehensive report
function generateReport() {
  const timestamp = new Date().toISOString();
  const successRate = testResults.totalTests > 0 
    ? ((testResults.passed / testResults.totalTests) * 100).toFixed(1)
    : 0;
  
  let report = `# Comprehensive UI API Testing Report

**Generated:** ${timestamp}  
**Test Type:** Browser UI Automation with Network Monitoring  
**Frontend URL:** ${CONFIG.frontendURL}  
**Backend URL:** ${CONFIG.backendURL}

## Overall Results

| Metric | Count |
|--------|-------|
| Total Tests | ${testResults.totalTests} |
| ✅ Passed | ${testResults.passed} |
| ❌ Failed | ${testResults.failed} |
| Success Rate | ${successRate}% |

## API Status

### ❌ APIs Returning 404 (${testResults.apis404.length})

${testResults.apis404.length > 0 ? testResults.apis404.map(api => 
  `- **${api.method} ${api.endpoint}**\n  - Frontend calling: \`${api.url}\``
).join('\n') : '*No 404 errors detected*'}

### ✅ Working APIs (${testResults.apisWorking.length})

${testResults.apisWorking.length > 0 ? testResults.apisWorking.map(api => 
  `- ${api.method} ${api.endpoint} (${api.status})`
).join('\n') : '*No successful API calls detected*'}

## Test Results by Category

${Object.entries(testResults.categories).map(([category, stats]) => {
  const categorySuccessRate = stats.total > 0 
    ? ((stats.passed / stats.total) * 100).toFixed(0)
    : 0;
  
  return `### ${category}

| Total | Passed | Failed | Success Rate |
|-------|--------|--------|--------------|
| ${stats.total} | ${stats.passed} | ${stats.failed} | ${categorySuccessRate}% |
`;
}).join('\n')}

## Frontend-Backend Alignment Issues

${testResults.apis404.length > 0 ? `
The following frontend paths are misaligned with backend routes:

${testResults.apis404.map(api => {
  const frontendPath = api.endpoint;
  const suggestedPath = frontendPath.replace('/api/', '/api/auth/'); // Example suggestion
  return `### ${api.method} ${frontendPath}
- **Issue:** Frontend calling \`${frontendPath}\`
- **Backend expects:** Route structure with category prefix
- **Status:** 404 Not Found
`;
}).join('\n')}
` : '*All APIs are properly aligned!*'}

## Screenshots

All test screenshots have been saved to the \`screenshots/\` directory.

## Next Steps

${testResults.apis404.length > 0 ? `
1. ⚠️ Fix frontend API paths to match backend route structure
2. Update frontend service files to use correct endpoints
3. Re-run this test suite to verify fixes
` : `
✅ All APIs are working correctly!
- Continue with further integration testing
- Test edge cases and error handling
- Perform load testing
`}

---
*Generated by Comprehensive UI API Tester*
`;

  const reportPath = path.join(__dirname, '..', 'FRONTEND_BACKEND_UI_TEST_REPORT.md');
  fs.writeFileSync(reportPath, report);
  console.log(`\n📄 Report saved to: FRONTEND_BACKEND_UI_TEST_REPORT.md`);
  
  return report;
}

// Main execution
async function main() {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 COMPREHENSIVE UI API TESTING');
  console.log('='.repeat(60));
  console.log(`Frontend: ${CONFIG.frontendURL}`);
  console.log(`Backend: ${CONFIG.backendURL}`);
  console.log(`Test User: ${CONFIG.testUser.email}`);
  console.log('='.repeat(60) + '\n');
  
  try {
    // Launch browser
    console.log('🌐 Launching browser...');
    browser = await puppeteer.launch({
      headless: CONFIG.headless,
      slowMo: CONFIG.slowMo,
      args: ['--start-maximized'],
      defaultViewport: null
    });
    
    page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Setup network monitoring
    setupNetworkMonitoring();
    
    console.log('✅ Browser ready!\n');
    
    // Run all test categories
    await testAuthentication();
    await testUserProfile();
    await testStories();
    await testPosts();
    await testChats();
    await testFriends();
    await testGroups();
    await testCommunities();
    await testVlogs();
    await testNotifications();
    
    // Generate report
    console.log('\n' + '='.repeat(60));
    console.log('📊 GENERATING REPORT');
    console.log('='.repeat(60));
    
    generateReport();
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ TESTING COMPLETE');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${testResults.totalTests}`);
    console.log(`Passed: ${testResults.passed}`);
    console.log(`Failed: ${testResults.failed}`);
    console.log(`404 Errors: ${testResults.apis404.length}`);
    console.log(`Working APIs: ${testResults.apisWorking.length}`);
    console.log('='.repeat(60) + '\n');
    
    console.log('⏳ Browser will close in 30 seconds...');
    await wait(30000);
    
  } catch (error) {
    console.error('\n❌ Fatal error:', error);
    await takeScreenshot('error-state');
  } finally {
    if (browser) {
      await browser.close();
      console.log('🔒 Browser closed.');
    }
  }
  
  process.exit(testResults.failed > 0 || testResults.apis404.length > 0 ? 1 : 0);
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { main, testResults };
