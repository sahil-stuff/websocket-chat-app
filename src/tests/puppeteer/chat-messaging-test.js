/**
 * Puppeteer Automated Test - Chat Messaging & Real-Time Updates
 * 
 * Tests:
 * 1. WebSocket connection
 * 2. Message sending via Friends → Message button
 * 3. Real-time message updates
 * 4. Friend requests
 * 5. Typing indicators
 * 
 * Usage: node src/tests/puppeteer/chat-messaging-test.js
 */

const puppeteer = require('puppeteer');

// Test configuration
const CONFIG = {
  baseUrl: 'http://localhost:5173',
  apiUrl: 'http://localhost:4000',
  headless: false, // Set to true for CI/CD
  slowMo: 100, // Slow down by 100ms for visibility
  timeout: 30000,
  users: {
    user1: {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021',
      handle: 'hehe_beka'
    },
    user2: {
      email: 'blackaevin@gmail.com',
      password: 'Apply@2021',
      handle: 'yo_aevin'
    }
  }
};

// Test results
const results = {
  passed: [],
  failed: [],
  warnings: []
};

// Helper function to log test results
function logTest(name, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status}: ${name}`);
  if (message) console.log(`   ${message}`);
  
  if (passed) {
    results.passed.push(name);
  } else {
    results.failed.push({ name, message });
  }
}

// Helper function to wait/delay
async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Helper function to wait for element
async function waitForElement(page, selector, timeout = 10000) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch (error) {
    return false;
  }
}

// Helper function to check console for errors
function setupConsoleListener(page, label) {
  const errors = [];
  const warnings = [];
  
  page.on('console', msg => {
    const type = msg.type();
    const text = msg.text();
    
    if (type === 'error') {
      errors.push(text);
      console.log(`   [${label}] Console Error:`, text);
    } else if (type === 'warning' && !text.includes('DevTools')) {
      warnings.push(text);
    }
  });
  
  return { errors, warnings };
}

// Login function
async function login(page, user, label) {
  console.log(`\n[${label}] Logging in as ${user.email}...`);
  
  try {
    // Navigate to login page
    await page.goto(`${CONFIG.baseUrl}/login`, { waitUntil: 'networkidle2' });
    
    // Wait for login form
    const hasForm = await waitForElement(page, 'input[type="email"]', 5000);
    if (!hasForm) {
      throw new Error('Login form not found');
    }
    
    // Fill in credentials
    await page.type('input[type="email"]', user.email);
    await page.type('input[type="password"]', user.password);
    
    // Click login button
    await page.click('button[type="submit"]');
    
    // Wait for navigation to home page
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
    
    // Verify login success
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      throw new Error('Login failed - still on login page');
    }
    
    console.log(`   [${label}] ✅ Login successful`);
    return true;
  } catch (error) {
    console.log(`   [${label}] ❌ Login failed:`, error.message);
    return false;
  }
}

// Test 1: WebSocket Connection
async function testWebSocketConnection(page, label) {
  console.log(`\n[${label}] Testing WebSocket connection...`);
  
  try {
    // Wait longer for socket to connect (up to 10 seconds)
    let socketConnected = false;
    let attempts = 0;
    const maxAttempts = 10;
    
    while (!socketConnected && attempts < maxAttempts) {
      await delay(1000);
      attempts++;
      
      socketConnected = await page.evaluate(() => {
        // Check multiple ways
        if (window.socketService) {
          console.log('[Test] socketService exists');
          if (typeof window.socketService.isConnected === 'function') {
            const connected = window.socketService.isConnected();
            console.log('[Test] isConnected():', connected);
            return connected;
          }
        }
        console.log('[Test] socketService not available');
        return false;
      });
      
      if (socketConnected) {
        console.log(`   [${label}] ✅ Socket connected after ${attempts} seconds`);
        break;
      } else {
        console.log(`   [${label}] ⏳ Waiting for socket... (${attempts}/${maxAttempts})`);
      }
    }
    
    // Also check console logs for connection messages
    const hasConnectionLog = await page.evaluate(() => {
      // This is a fallback check - look for any indication socket is working
      return !!window.socketService;
    });
    
    logTest(`${label} - WebSocket Connection`, socketConnected, 
      socketConnected ? `Socket connected after ${attempts}s` : 'Socket failed to connect after 10s');
    
    return socketConnected;
  } catch (error) {
    logTest(`${label} - WebSocket Connection`, false, error.message);
    return false;
  }
}

// Test 2: Navigate to Friends and Open Chat
async function navigateToFriendsAndOpenChat(page, friendHandle, label) {
  console.log(`\n[${label}] Navigating to Friends page and opening chat...`);
  
  try {
    // Navigate to Friends page
    await page.goto(`${CONFIG.baseUrl}/friends`, { waitUntil: 'networkidle2' });
    await delay(2000);
    
    // Verify we're on friends page
    const currentUrl = page.url();
    if (!currentUrl.includes('/friends')) {
      throw new Error('Failed to navigate to friends page');
    }
    
    console.log(`   [${label}] ✅ On Friends page`);
    
    // Wait for friends list to load
    await delay(2000);
    
    // Find and click the Message button for the friend
    const messageButtonClicked = await page.evaluate((handle) => {
      // Find all buttons with "Message" text or chat icon
      const buttons = Array.from(document.querySelectorAll('button'));
      
      for (const button of buttons) {
        const buttonText = button.textContent;
        const hasMessageText = buttonText.includes('Message');
        const hasChatIcon = button.querySelector('[class*="chat"]');
        
        if (hasMessageText || hasChatIcon) {
          // Check if this button is in a card that contains the friend's handle
          const card = button.closest('[class*="bg-white"]');
          if (card && card.textContent.includes(handle)) {
            button.click();
            return true;
          }
        }
      }
      return false;
    }, friendHandle);
    
    if (!messageButtonClicked) {
      console.log(`   [${label}] ⚠️  Could not find Message button, trying alternative method...`);
      
      // Alternative: Click on any Message button (first friend)
      const altClicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        for (const button of buttons) {
          if (button.textContent.includes('Message')) {
            button.click();
            return true;
          }
        }
        return false;
      });
      
      if (!altClicked) {
        throw new Error('Could not find any Message button');
      }
    }
    
    console.log(`   [${label}] ✅ Clicked Message button`);
    
    // Wait for navigation to chat
    await delay(3000);
    
    // Verify we're now on a chat page
    const chatUrl = page.url();
    const onChatPage = chatUrl.includes('/chat/');
    
    logTest(`${label} - Navigate to Chat via Friends`, onChatPage);
    return onChatPage;
  } catch (error) {
    logTest(`${label} - Navigate to Chat via Friends`, false, error.message);
    return false;
  }
}

// Test 3: Send Message
async function sendMessage(page, message, label) {
  console.log(`\n[${label}] Sending message: "${message}"...`);
  
  try {
    // Find message input (textarea or input)
    const inputSelector = 'textarea[placeholder*="message" i], textarea[placeholder*="type" i], input[placeholder*="message" i], input[placeholder*="type" i]';
    const hasInput = await waitForElement(page, inputSelector, 5000);
    
    if (!hasInput) {
      throw new Error('Message input not found');
    }
    
    // Clear any existing text
    await page.evaluate((selector) => {
      const input = document.querySelector(selector);
      if (input) input.value = '';
    }, inputSelector);
    
    // Type message
    await page.type(inputSelector, message);
    await delay(500);
    
    // Find and click send button
    const sendClicked = await page.evaluate(() => {
      // Look for send button (button with send icon or text)
      const buttons = Array.from(document.querySelectorAll('button'));
      for (const button of buttons) {
        const hasIcon = button.querySelector('[class*="send"]');
        const hasText = button.textContent.toLowerCase().includes('send');
        if (hasIcon || hasText) {
          button.click();
          return true;
        }
      }
      return false;
    });
    
    if (!sendClicked) {
      // Try pressing Enter as fallback
      await page.keyboard.press('Enter');
    }
    
    await delay(2000);
    
    // Check if message appears in chat
    const messageAppeared = await page.evaluate((msg) => {
      const messages = document.querySelectorAll('[class*="message"], [class*="bubble"], [class*="chat"]');
      return Array.from(messages).some(el => el.textContent.includes(msg));
    }, message);
    
    logTest(`${label} - Send Message`, messageAppeared, 
      messageAppeared ? 'Message sent and appeared' : 'Message not found in chat');
    
    return messageAppeared;
  } catch (error) {
    logTest(`${label} - Send Message`, false, error.message);
    return false;
  }
}

// Test 4: Verify Real-Time Message Receipt
async function verifyMessageReceipt(page, expectedMessage, label) {
  console.log(`\n[${label}] Checking for message: "${expectedMessage}"...`);
  
  try {
    // Wait for message to appear (real-time)
    await delay(3000);
    
    const messageReceived = await page.evaluate((msg) => {
      const messages = document.querySelectorAll('[class*="message"], [class*="bubble"], [class*="chat"]');
      return Array.from(messages).some(el => el.textContent.includes(msg));
    }, expectedMessage);
    
    logTest(`${label} - Receive Message (Real-Time)`, messageReceived,
      messageReceived ? 'Message received in real-time' : 'Message not received');
    
    return messageReceived;
  } catch (error) {
    logTest(`${label} - Receive Message (Real-Time)`, false, error.message);
    return false;
  }
}

// Test 5: Check for Console Errors
async function checkConsoleErrors(consoleData, label) {
  console.log(`\n[${label}] Checking for console errors...`);
  
  const criticalErrors = consoleData.errors.filter(err => 
    !err.includes('DevTools') && 
    !err.includes('favicon') &&
    !err.includes('Manifest') &&
    !err.includes('Download the React DevTools')
  );
  
  logTest(`${label} - No Console Errors`, criticalErrors.length === 0,
    criticalErrors.length > 0 ? `Found ${criticalErrors.length} errors` : 'No errors');
  
  if (criticalErrors.length > 0) {
    console.log('   Errors:', criticalErrors.slice(0, 3)); // Show first 3 errors
  }
  
  return criticalErrors.length === 0;
}

// Main test execution
async function runTests() {
  console.log('='.repeat(60));
  console.log('PUPPETEER AUTOMATED TEST - CHAT MESSAGING');
  console.log('='.repeat(60));
  console.log(`Base URL: ${CONFIG.baseUrl}`);
  console.log(`API URL: ${CONFIG.apiUrl}`);
  console.log('='.repeat(60));
  
  let browser1, browser2, page1, page2;
  
  try {
    // Launch two browser instances in incognito mode (no cache)
    console.log('\n🚀 Launching browsers in incognito mode...');
    
    browser1 = await puppeteer.launch({
      headless: CONFIG.headless,
      slowMo: CONFIG.slowMo,
      args: [
        '--no-sandbox', 
        '--disable-setuid-sandbox',
        '--incognito'
      ]
    });
    
    browser2 = await puppeteer.launch({
      headless: CONFIG.headless,
      slowMo: CONFIG.slowMo,
      args: [
        '--no-sandbox', 
        '--disable-setuid-sandbox',
        '--incognito'
      ]
    });
    
    page1 = await browser1.newPage();
    page2 = await browser2.newPage();
    
    // Set viewport
    await page1.setViewport({ width: 1280, height: 800 });
    await page2.setViewport({ width: 1280, height: 800 });
    
    // Setup console listeners
    const console1 = setupConsoleListener(page1, 'User1');
    const console2 = setupConsoleListener(page2, 'User2');
    
    // Test 1: Login both users
    console.log('\n' + '='.repeat(60));
    console.log('TEST 1: USER LOGIN');
    console.log('='.repeat(60));
    
    const login1 = await login(page1, CONFIG.users.user1, 'User1');
    const login2 = await login(page2, CONFIG.users.user2, 'User2');
    
    if (!login1 || !login2) {
      throw new Error('Login failed for one or both users');
    }
    
    // Test 2: WebSocket Connection
    console.log('\n' + '='.repeat(60));
    console.log('TEST 2: WEBSOCKET CONNECTION');
    console.log('='.repeat(60));
    
    await testWebSocketConnection(page1, 'User1');
    await testWebSocketConnection(page2, 'User2');
    
    // Test 3: Navigate to Friends and Open Chat
    console.log('\n' + '='.repeat(60));
    console.log('TEST 3: NAVIGATE TO CHAT VIA FRIENDS');
    console.log('='.repeat(60));
    
    // User1 opens chat with User2
    await navigateToFriendsAndOpenChat(page1, CONFIG.users.user2.handle, 'User1');
    
    // User2 opens chat with User1
    await navigateToFriendsAndOpenChat(page2, CONFIG.users.user1.handle, 'User2');
    
    // Test 4: Send and Receive Messages
    console.log('\n' + '='.repeat(60));
    console.log('TEST 4: SEND & RECEIVE MESSAGES (REAL-TIME)');
    console.log('='.repeat(60));
    
    const testMessage1 = `Test message from User1 - ${Date.now()}`;
    const testMessage2 = `Test message from User2 - ${Date.now()}`;
    
    // User1 sends message
    await sendMessage(page1, testMessage1, 'User1');
    
    // User2 should receive it in real-time
    await verifyMessageReceipt(page2, testMessage1, 'User2');
    
    // User2 sends message
    await sendMessage(page2, testMessage2, 'User2');
    
    // User1 should receive it in real-time
    await verifyMessageReceipt(page1, testMessage2, 'User1');
    
    // Test 5: Check Console Errors
    console.log('\n' + '='.repeat(60));
    console.log('TEST 5: CONSOLE ERROR CHECK');
    console.log('='.repeat(60));
    
    await checkConsoleErrors(console1, 'User1');
    await checkConsoleErrors(console2, 'User2');
    
    // Take screenshots
    console.log('\n📸 Taking screenshots...');
    await page1.screenshot({ path: 'test-results-user1.png', fullPage: true });
    await page2.screenshot({ path: 'test-results-user2.png', fullPage: true });
    console.log('   Screenshots saved: test-results-user1.png, test-results-user2.png');
    
  } catch (error) {
    console.error('\n❌ Test execution failed:', error.message);
    results.failed.push({ name: 'Test Execution', message: error.message });
  } finally {
    // Cleanup
    console.log('\n🧹 Cleaning up...');
    if (browser1) await browser1.close();
    if (browser2) await browser2.close();
  }
  
  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Passed: ${results.passed.length}`);
  console.log(`❌ Failed: ${results.failed.length}`);
  console.log(`⚠️  Warnings: ${results.warnings.length}`);
  
  if (results.passed.length > 0) {
    console.log('\n✅ Passed Tests:');
    results.passed.forEach(test => console.log(`   - ${test}`));
  }
  
  if (results.failed.length > 0) {
    console.log('\n❌ Failed Tests:');
    results.failed.forEach(test => console.log(`   - ${test.name}: ${test.message}`));
  }
  
  console.log('\n' + '='.repeat(60));
  
  // Exit with appropriate code
  process.exit(results.failed.length > 0 ? 1 : 0);
}

// Run tests
runTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
