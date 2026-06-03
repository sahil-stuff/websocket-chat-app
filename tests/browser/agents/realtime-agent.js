/**
 * Real-Time Features Agent
 * Tests WebSocket connections, online status, notifications, and real-time updates
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class RealtimeAgent extends BaseAgent {
  constructor() {
    super('RealtimeAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Real-Time Features Tests`);
    
    const tests = [
      () => this.testWebSocketConnection(),
      () => this.testOnlineStatus(),
      () => this.testPresenceUpdates(),
      () => this.testNotifications(),
      () => this.testNotificationBadge(),
      () => this.testRealTimeMessageDelivery(),
      () => this.testRealTimePostUpdates(),
      () => this.testRealTimeFriendRequest(),
      () => this.testConnectionRecovery(),
      () => this.testMultiUserSync(),
      () => this.testTypingIndicators(),
      () => this.testReadReceipts(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Real-Time Features Tests Complete`);
    return this.getSummary();
  }

  async testWebSocketConnection() {
    await this.runTest('WebSocket connection', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(3000);
      
      // Check if WebSocket is connected
      const wsConnected = await this.page.evaluate(() => {
        return window.socket && window.socket.connected;
      });
      
      if (wsConnected) {
        logger.info(`[${this.name}] WebSocket connected`);
        await this.takeScreenshot('websocket-connected');
      } else {
        logger.warn(`[${this.name}] WebSocket not connected`);
      }
      
      logger.info(`[${this.name}] WebSocket connection test completed`);
    });
  }

  async testOnlineStatus() {
    await this.runTest('Online status', async () => {
      await this.navigateTo('/');
      await this.sleep(2000);
      
      const onlineIndicators = await this.page.$$('[data-testid="online-indicator"]') ||
                              await this.page.$$('[class*="online-status"]') ||
                              await this.page.$$('.status-online');
      
      if (onlineIndicators.length > 0) {
        logger.info(`[${this.name}] Online indicators found: ${onlineIndicators.length}`);
        await this.takeScreenshot('online-status');
      } else {
        logger.warn(`[${this.name}] No online indicators found`);
      }
      
      logger.info(`[${this.name}] Online status test completed`);
    });
  }

  async testPresenceUpdates() {
    await this.runTest('Presence updates', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('realtime-agent-user2');
      try {
        await page2.goto(`${config.baseURL}/login`, { waitUntil: 'networkidle2', timeout: 30000 });
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await new Promise(r => setTimeout(r, 5000));
        
        await this.navigateTo('/');
        await this.sleep(3000);
        
        const user2Online = await this.page.evaluate((handle) => {
          return document.body.innerText.includes(handle);
        }, config.testUsers.user2.handle);
        
        if (user2Online) {
          logger.info(`[${this.name}] User 2 presence detected`);
        }
        await this.takeScreenshot('presence-update');
        logger.info(`[${this.name}] Presence updates test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }

  async testNotifications() {
    await this.runTest('Notifications', async () => {
      const notificationBell = await this.page.$('[data-testid="notifications"]') ||
                              await this.page.$('button[aria-label*="notification"]') ||
                              await this.page.$('[class*="notification-bell"]');
      
      if (notificationBell) {
        await notificationBell.click();
        await this.sleep(1000);
        await this.takeScreenshot('notifications-panel');
        
        const notificationItems = await this.page.$$('[data-testid="notification-item"]') ||
                                 await this.page.$$('[class*="notification-item"]');
        
        if (notificationItems.length > 0) {
          logger.info(`[${this.name}] Notifications found: ${notificationItems.length}`);
        }
      }
      
      logger.info(`[${this.name}] Notifications test completed`);
    });
  }

  async testNotificationBadge() {
    await this.runTest('Notification badge', async () => {
      const badge = await this.page.$('[data-testid="notification-badge"]') ||
                   await this.page.$('[class*="notification-badge"]') ||
                   await this.page.$('.badge');
      
      if (badge) {
        const count = await badge.evaluate(el => el.textContent);
        logger.info(`[${this.name}] Notification badge count: ${count}`);
        await this.takeScreenshot('notification-badge');
      }
      
      logger.info(`[${this.name}] Notification badge test completed`);
    });
  }

  async testRealTimeMessageDelivery() {
    await this.runTest('Real-time message delivery', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('realtime-agent-user2');
      
      try {
        // User 2 logs in
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 30000 }).catch(() => {});
        await this.sleep(2000);
        
        // Both users navigate to chat
        await this.navigateTo('/chat');
        await page2.goto(`${config.baseURL}/chat`);
        await this.sleep(2000);
        
        // User 1 sends message
        const testMessage = `Real-time test ${Date.now()}`;
        const messageInput = await this.page.$('textarea[placeholder*="message"]') ||
                            await this.page.$('input[placeholder*="message"]');
        
        if (messageInput) {
          await messageInput.type(testMessage);
          await this.page.keyboard.press('Enter');
          await this.sleep(2000);
          
          // Check if User 2 received it
          const messageReceived = await page2.waitForFunction(
            (msg) => document.body.textContent.includes(msg),
            { timeout: 5000 },
            testMessage
          ).catch(() => false);
          
          if (messageReceived) {
            logger.info(`[${this.name}] Real-time message delivery working`);
            await this.takeScreenshot('realtime-message-delivered');
          } else {
            logger.warn(`[${this.name}] Message not received in real-time`);
          }
        }
        
        logger.info(`[${this.name}] Real-time message delivery test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }

  async testRealTimePostUpdates() {
    await this.runTest('Real-time post updates', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('realtime-agent-user2');
      
      try {
        // User 2 logs in
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 30000 }).catch(() => {});
        await this.sleep(2000);
        
        // Both users on home page
        await this.navigateTo('/');
        await page2.goto(`${config.baseURL}/`);
        await this.sleep(2000);
        
        // User 1 creates post
        const createPostButton = await this.page.$('[data-testid="create-post"]');
        if (createPostButton) {
          await createPostButton.click();
          await this.sleep(500);
          
          const postInput = await this.page.$('textarea[placeholder*="post"]');
          if (postInput) {
            const testPost = `Real-time post ${Date.now()}`;
            await postInput.type(testPost);
            
            const submitButton = await this.page.$('button[type="submit"]');
            if (submitButton) {
              await submitButton.click();
              await this.sleep(2000);
              
              // Check if User 2 sees it
              const postVisible = await page2.waitForFunction(
                (post) => document.body.textContent.includes(post),
                { timeout: 5000 },
                testPost
              ).catch(() => false);
              
              if (postVisible) {
                logger.info(`[${this.name}] Real-time post update working`);
              }
            }
          }
        }
        
        logger.info(`[${this.name}] Real-time post updates test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }

  async testRealTimeFriendRequest() {
    await this.runTest('Real-time friend request', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('realtime-agent-user2');
      
      try {
        // User 2 logs in
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 30000 }).catch(() => {});
        await this.sleep(2000);
        
        // User 1 sends friend request
        await this.navigateTo('/friends');
        await this.sleep(2000);
        
        const addFriendButton = await this.page.$('[data-testid="add-friend"]');
        if (addFriendButton) {
          await addFriendButton.click();
          await this.sleep(2000);
          
          // User 2 should receive notification
          await page2.goto(`${config.baseURL}/friends`);
          await this.sleep(2000);
          
          const notificationBadge = await page2.$('[data-testid="notification-badge"]');
          if (notificationBadge) {
            logger.info(`[${this.name}] Real-time friend request notification received`);
          }
        }
        
        logger.info(`[${this.name}] Real-time friend request test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }

  async testConnectionRecovery() {
    await this.runTest('Connection recovery', async () => {
      // Simulate disconnect and reconnect
      const disconnected = await this.page.evaluate(() => {
        if (window.socket) {
          window.socket.disconnect();
          return true;
        }
        return false;
      });
      
      if (disconnected) {
        await this.sleep(2000);
        await this.takeScreenshot('disconnected');
        
        // Reconnect
        await this.page.evaluate(() => {
          if (window.socket) {
            window.socket.connect();
          }
        });
        
        await this.sleep(3000);
        
        const reconnected = await this.page.evaluate(() => {
          return window.socket && window.socket.connected;
        });
        
        if (reconnected) {
          logger.info(`[${this.name}] Connection recovery successful`);
          await this.takeScreenshot('reconnected');
        }
      }
      
      logger.info(`[${this.name}] Connection recovery test completed`);
    });
  }

  async testMultiUserSync() {
    await this.runTest('Multi-user sync', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('realtime-agent-user2');
      const { page: page3, id: pageId3 } = await browserManager.createIncognitoPage('realtime-agent-user3');
      
      try {
        // User 2 logs in
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 30000 }).catch(() => {});
        
        // User 3 logs in (using user1 credentials for testing)
        await page3.goto(`${config.baseURL}/login`);
        await page3.waitForSelector('input[type="email"]', { timeout: 10000 });
        await page3.type('input[type="email"]', config.testUsers.user1.email);
        await page3.type('input[type="password"]', config.testUsers.user1.password);
        await page3.click('button[type="submit"]');
        await page3.waitForNavigation({ timeout: 10000 });
        
        await this.sleep(3000);
        
        // All users should see each other online
        logger.info(`[${this.name}] Multi-user sync test completed`);
        await this.takeScreenshot('multi-user-sync');
      } finally {
        await browserManager.closePage(pageId2);
        await browserManager.closePage(pageId3);
      }
    });
  }

  async testTypingIndicators() {
    await this.runTest('Typing indicators', async () => {
      await this.navigateTo('/chat');
      await this.sleep(2000);
      
      const messageInput = await this.page.$('textarea[placeholder*="message"]') ||
                          await this.page.$('input[placeholder*="message"]');
      
      if (messageInput) {
        await messageInput.type('Testing typing indicator...');
        await this.sleep(2000);
        
        // Check for typing indicator
        const typingIndicator = await this.page.$('[data-testid="typing-indicator"]') ||
                               await this.page.$('[class*="typing"]');
        
        if (typingIndicator) {
          logger.info(`[${this.name}] Typing indicator found`);
          await this.takeScreenshot('typing-indicator');
        }
      }
      
      logger.info(`[${this.name}] Typing indicators test completed`);
    });
  }

  async testReadReceipts() {
    await this.runTest('Read receipts', async () => {
      const readReceipts = await this.page.$$('[data-testid="read-receipt"]') ||
                          await this.page.$$('[class*="read-receipt"]') ||
                          await this.page.$$('.message-read');
      
      if (readReceipts.length > 0) {
        logger.info(`[${this.name}] Read receipts found: ${readReceipts.length}`);
        await this.takeScreenshot('read-receipts');
      }
      
      logger.info(`[${this.name}] Read receipts test completed`);
    });
  }
}

module.exports = RealtimeAgent;
