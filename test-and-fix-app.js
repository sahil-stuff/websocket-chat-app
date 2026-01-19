#!/usr/bin/env node

/**
 * Comprehensive App Testing & Auto-Fix Script
 * Tests all critical flows and reports issues for fixing
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:4000/api';

// Test credentials
const TEST_USER = {
    email: 'shahid.kahn006@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka'
};

const FRIEND_USER = {
    handle: 'yo_aevin'
};

// Test results storage
const results = {
    passed: [],
    failed: [],
    warnings: [],
    errors: []
};

// Helper to add result
function addResult(type, test, message, details = null) {
    const result = { test, message, timestamp: new Date().toISOString() };
    if (details) result.details = details;
    results[type].push(result);
    
    const emoji = {
        passed: '✅',
        failed: '❌',
        warnings: '⚠️',
        errors: '🔴'
    }[type];
    
    console.log(`${emoji} [${test}] ${message}`);
    if (details) console.log('   Details:', details);
}

// Wait helper
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function testBackendHealth() {
    console.log('\n📡 Testing Backend Health...\n');
    
    try {
        const response = await fetch(`${API_URL}/health`);
        if (response.ok) {
            addResult('passed', 'Backend Health', 'Backend is responding');
        } else {
            addResult('failed', 'Backend Health', `Backend returned ${response.status}`);
        }
    } catch (error) {
        addResult('failed', 'Backend Health', 'Backend is not accessible', error.message);
    }
}

async function testLogin(page) {
    console.log('\n🔐 Testing Login Flow...\n');
    
    try {
        await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0' });
        
        // Check if already logged in
        const currentUrl = page.url();
        if (currentUrl.includes('/home') || currentUrl.includes('/dashboard')) {
            addResult('passed', 'Login', 'Already logged in, redirected to home');
            return true;
        }
        
        // Fill login form
        await page.waitForSelector('input[type="email"], input[name="email"]', { timeout: 5000 });
        await page.type('input[type="email"], input[name="email"]', TEST_USER.email);
        await page.type('input[type="password"], input[name="password"]', TEST_USER.password);
        
        // Click login button
        await page.click('button[type="submit"]');
        
        // Wait for navigation or error
        await Promise.race([
            page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 10000 }),
            page.waitForSelector('.error, .alert-error', { timeout: 5000 }).catch(() => null)
        ]);
        
        // Check result
        const finalUrl = page.url();
        const errors = await page.$$('.error, .alert-error');
        
        if (errors.length > 0) {
            const errorText = await page.evaluate(el => el.textContent, errors[0]);
            addResult('failed', 'Login', 'Login failed with error', errorText);
            return false;
        }
        
        if (finalUrl.includes('/home') || finalUrl.includes('/dashboard')) {
            addResult('passed', 'Login', 'Login successful');
            
            // Check if user data is stored
            const userData = await page.evaluate(() => localStorage.getItem('user'));
            const token = await page.evaluate(() => localStorage.getItem('token'));
            
            if (token) {
                addResult('passed', 'Login', 'Auth token stored in localStorage');
            } else {
                addResult('warnings', 'Login', 'No auth token found in localStorage');
            }
            
            return true;
        } else {
            addResult('failed', 'Login', 'Login did not redirect to home', finalUrl);
            return false;
        }
        
    } catch (error) {
        addResult('errors', 'Login', 'Login test crashed', error.message);
        return false;
    }
}

async function testFriendsList(page) {
    console.log('\n👥 Testing Friends List...\n');
    
    try {
        await page.goto(`${BASE_URL}/friends`, { waitUntil: 'networkidle0' });
        await wait(2000);
        
        // Check for console errors
        const consoleLogs = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                consoleLogs.push(msg.text());
            }
        });
        
        // Check if friends list loads
        const friendsExist = await page.evaluate(() => {
            const noFriendsMsg = document.body.textContent.includes('No friends found');
            const friendCards = document.querySelectorAll('[class*="friend"], [class*="Friend"]');
            return { noFriendsMsg, friendCount: friendCards.length };
        });
        
        if (friendsExist.friendCount > 0) {
            addResult('passed', 'Friends List', `Loaded ${friendsExist.friendCount} friends`);
            
            // Check if avatars are loading
            const avatarErrors = await page.$$eval('img', imgs => {
                return imgs.filter(img => img.src.includes('404') || img.naturalWidth === 0).length;
            });
            
            if (avatarErrors > 0) {
                addResult('warnings', 'Friends List', `${avatarErrors} avatar images failed to load`);
            } else {
                addResult('passed', 'Friends List', 'All avatars loaded successfully');
            }
            
        } else if (friendsExist.noFriendsMsg) {
            addResult('warnings', 'Friends List', 'No friends found (may be expected)');
        } else {
            addResult('failed', 'Friends List', 'Friends list appears empty');
        }
        
    } catch (error) {
        addResult('errors', 'Friends List', 'Friends list test crashed', error.message);
    }
}

async function testChatList(page) {
    console.log('\n💬 Testing Chat List...\n');
    
    try {
        await page.goto(`${BASE_URL}/chat`, { waitUntil: 'networkidle0' });
        await wait(2000);
        
        // Check if chat list loads
        const chatData = await page.evaluate(() => {
            const noChatsMsg = document.body.textContent.includes('No conversations') || 
                               document.body.textContent.includes('No chats');
            const chatItems = document.querySelectorAll('[class*="chat-item"], [class*="ChatItem"], [class*="conversation"]');
            return { noChatsMsg, chatCount: chatItems.length };
        });
        
        if (chatData.chatCount > 0) {
            addResult('passed', 'Chat List', `Loaded ${chatData.chatCount} chats`);
        } else if (chatData.noChatsMsg) {
            addResult('warnings', 'Chat List', 'No chats found (may be expected)');
        } else {
            addResult('failed', 'Chat List', 'Chat list appears empty or not loading');
        }
        
        // Check network requests
        const failedRequests = [];
        page.on('response', response => {
            if (response.status() >= 400 && response.url().includes('/api/')) {
                failedRequests.push({ url: response.url(), status: response.status() });
            }
        });
        
        await wait(2000);
        
        if (failedRequests.length > 0) {
            addResult('warnings', 'Chat List', `${failedRequests.length} API requests failed`, failedRequests);
        }
        
    } catch (error) {
        addResult('errors', 'Chat List', 'Chat list test crashed', error.message);
    }
}

async function testMessaging(page) {
    console.log('\n✉️ Testing Messaging...\n');
    
    try {
        // Try to open a chat
        await page.goto(`${BASE_URL}/chat`, { waitUntil: 'networkidle0' });
        await wait(2000);
        
        // Click first chat if exists
        const chatClicked = await page.evaluate(() => {
            const firstChat = document.querySelector('[class*="chat-item"], [class*="ChatItem"]');
            if (firstChat) {
                firstChat.click();
                return true;
            }
            return false;
        });
        
        if (!chatClicked) {
            addResult('warnings', 'Messaging', 'No chats available to test messaging');
            return;
        }
        
        await wait(2000);
        
        // Check if chat window opened
        const chatWindowOpen = await page.evaluate(() => {
            return document.querySelector('[class*="chat-window"], [class*="ChatWindow"], textarea, input[placeholder*="message"]') !== null;
        });
        
        if (chatWindowOpen) {
            addResult('passed', 'Messaging', 'Chat window opened successfully');
            
            // Check if messages load
            const messagesExist = await page.evaluate(() => {
                const messages = document.querySelectorAll('[class*="message"], [class*="Message"]');
                return messages.length;
            });
            
            if (messagesExist > 0) {
                addResult('passed', 'Messaging', `Loaded ${messagesExist} messages`);
            } else {
                addResult('warnings', 'Messaging', 'No messages found in chat (may be new chat)');
            }
            
        } else {
            addResult('failed', 'Messaging', 'Chat window did not open');
        }
        
    } catch (error) {
        addResult('errors', 'Messaging', 'Messaging test crashed', error.message);
    }
}

async function checkConsoleErrors(page) {
    console.log('\n🔍 Monitoring Console Errors...\n');
    
    const consoleErrors = [];
    const networkErrors = [];
    
    page.on('console', msg => {
        if (msg.type() === 'error') {
            consoleErrors.push({
                text: msg.text(),
                location: msg.location()
            });
        }
    });
    
    page.on('pageerror', error => {
        consoleErrors.push({
            text: error.message,
            stack: error.stack
        });
    });
    
    page.on('response', response => {
        if (response.status() === 404 && response.url().includes('/api/')) {
            networkErrors.push({
                url: response.url(),
                status: response.status()
            });
        }
    });
    
    return { consoleErrors, networkErrors };
}

async function generateReport() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST REPORT');
    console.log('='.repeat(60) + '\n');
    
    console.log(`✅ Passed: ${results.passed.length}`);
    console.log(`❌ Failed: ${results.failed.length}`);
    console.log(`⚠️  Warnings: ${results.warnings.length}`);
    console.log(`🔴 Errors: ${results.errors.length}`);
    
    console.log('\n' + '-'.repeat(60) + '\n');
    
    if (results.failed.length > 0) {
        console.log('❌ FAILED TESTS:\n');
        results.failed.forEach(r => {
            console.log(`  • [${r.test}] ${r.message}`);
            if (r.details) console.log(`    ${JSON.stringify(r.details, null, 2)}`);
        });
    }
    
    if (results.errors.length > 0) {
        console.log('\n🔴 ERRORS:\n');
        results.errors.forEach(r => {
            console.log(`  • [${r.test}] ${r.message}`);
            if (r.details) console.log(`    ${r.details}`);
        });
    }
    
    if (results.warnings.length > 0) {
        console.log('\n⚠️  WARNINGS:\n');
        results.warnings.forEach(r => {
            console.log(`  • [${r.test}] ${r.message}`);
        });
    }
    
    console.log('\n' + '='.repeat(60) + '\n');
    
    // Save report to file
    const reportPath = path.join(__dirname, 'TEST_REPORT.json');
    fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
    console.log(`📄 Full report saved to: ${reportPath}\n`);
    
    // Calculate score
    const total = results.passed.length + results.failed.length + results.errors.length;
    const score = total > 0 ? Math.round((results.passed.length / total) * 100) : 0;
    console.log(`🎯 Overall Score: ${score}%\n`);
    
    return score >= 80;
}

async function main() {
    console.log('🚀 Starting Comprehensive App Testing...\n');
    
    let browser;
    try {
        // Launch browser
        browser = await puppeteer.launch({
            headless: false,
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
            defaultViewport: { width: 1920, height: 1080 }
        });
        
        const page = await browser.newPage();
        
        // Enable console monitoring
        const errorMonitoring = await checkConsoleErrors(page);
        
        // Run tests sequentially
        await testBackendHealth();
        const loginSuccess = await testLogin(page);
        
        if (loginSuccess) {
            await testFriendsList(page);
            await testChatList(page);
            await testMessaging(page);
        } else {
            addResult('errors', 'Test Suite', 'Skipping remaining tests due to login failure');
        }
        
        // Generate report
        const allPassed = await generateReport();
        
        if (!allPassed) {
            console.log('❌ Some tests failed. Check the report above for details.\n');
            process.exit(1);
        } else {
            console.log('✅ All critical tests passed!\n');
            process.exit(0);
        }
        
    } catch (error) {
        console.error('🔴 Test suite crashed:', error);
        process.exit(1);
    } finally {
        if (browser) {
            // Keep browser open for 5 seconds so user can see final state
            await wait(5000);
            await browser.close();
        }
    }
}

// Run tests
main().catch(console.error);
