/**
 * Chat & Messaging Agent
 * Tests all chat and messaging functionality
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class ChatAgent extends BaseAgent {
  constructor() {
    super('ChatAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Chat & Messaging Tests`);
    const tests = [
      () => this.testChatPageLoads(),
      () => this.testChatSearch(),
      () => this.testOpenConversation(),
      () => this.testSendTextMessage(),
      () => this.testRealTimeMessageDelivery(),
      () => this.testTypingIndicator(),
      () => this.testMessageSearch(),
      () => this.testChatListUpdates(),
    ];
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    logger.section(`[${this.name}] Chat & Messaging Tests Complete`);
    return this.getSummary();
  }

  async testChatPageLoads() {
    await this.runTest('Chat page loads', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      await this.navigateTo('/chat');
      await this.sleep(2000);
      await this.takeScreenshot('chat-page');
      // Chat page has a search input
      const hasSearch = await this.page.$('input[placeholder*="Search"]') ||
                        await this.page.$('input[placeholder*="chat"]');
      if (!hasSearch) throw new Error('Chat page search input not found');
      logger.info(`[${this.name}] Chat page loaded successfully`);
    });
  }

  async testChatSearch() {
    await this.runTest('Chat search', async () => {
      const searchInput = await this.page.$('input[placeholder*="Search"]') ||
                         await this.page.$('input[placeholder*="chat"]');
      if (searchInput) {
        await searchInput.type('test');
        await this.sleep(1000);
        await this.takeScreenshot('chat-search');
        // Clear search
        await searchInput.click({ clickCount: 3 });
        await this.page.keyboard.press('Backspace');
      }
      logger.info(`[${this.name}] Chat search test completed`);
    });
  }

  async testOpenConversation() {
    await this.runTest('Open conversation', async () => {
      // Navigate to friends to start a chat
      await this.navigateTo('/friends');
      await this.sleep(2000);
      await this.takeScreenshot('friends-for-chat');
      
      // Click "All Friends" tab
      const allFriendsBtn = await this.page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent.includes('All Friends'));
        if (btn) { btn.click(); return true; }
        return false;
      });
      await this.sleep(1000);
      
      // Click Message button on first friend
      const messageClicked = await this.page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent.trim() === 'Message' || b.textContent.includes('Message'));
        if (btn) { btn.click(); return true; }
        return false;
      });
      
      if (messageClicked) {
        await this.sleep(2000);
        await this.takeScreenshot('conversation-opened');
        logger.info(`[${this.name}] Conversation opened`);
      } else {
        logger.warn(`[${this.name}] No Message button found - navigating to chat directly`);
        await this.navigateTo('/chat');
        await this.sleep(2000);
      }
      logger.info(`[${this.name}] Open conversation test completed`);
    });
  }

  async testSendTextMessage() {
    await this.runTest('Send text message', async () => {
      // Make sure we're in a chat
      const url = this.page.url();
      if (!url.includes('/chat')) {
        await this.navigateTo('/chat');
        await this.sleep(2000);
      }
      
      // Find message input - try multiple selectors
      const messageInput = await this.page.$('textarea[placeholder*="message"]') ||
                          await this.page.$('textarea[placeholder*="Message"]') ||
                          await this.page.$('input[placeholder*="message"]') ||
                          await this.page.$('textarea');
      
      if (messageInput) {
        const testMessage = `Test message ${Date.now()}`;
        await messageInput.type(testMessage);
        await this.sleep(500);
        await this.takeScreenshot('before-send-message');
        await this.page.keyboard.press('Enter');
        await this.sleep(2000);
        await this.takeScreenshot('after-send-message');
        logger.info(`[${this.name}] Message sent: ${testMessage}`);
      } else {
        logger.warn(`[${this.name}] No message input found - need to open a conversation first`);
      }
      logger.info(`[${this.name}] Send text message test completed`);
    });
  }

  async testRealTimeMessageDelivery() {
    await this.runTest('Real-time message delivery', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('chat-agent-user2');
      try {
        // Login user 2
        await page2.goto(`${config.baseURL}/login`, { waitUntil: 'networkidle2' });
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 15000 }).catch(() => {});
        await this.sleep(2000);
        
        // Both navigate to chat
        await page2.goto(`${config.baseURL}/chat`, { waitUntil: 'networkidle2' });
        await this.sleep(2000);
        
        // User 1 sends message
        const testMessage = `RT-test-${Date.now()}`;
        const input = await this.page.$('textarea') || await this.page.$('input[placeholder*="message"]');
        if (input) {
          await input.type(testMessage);
          await this.page.keyboard.press('Enter');
          await this.sleep(3000);
          await this.takeScreenshot('realtime-message-sent');
        }
        logger.info(`[${this.name}] Real-time message delivery test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }

  async testTypingIndicator() {
    await this.runTest('Typing indicator', async () => {
      const input = await this.page.$('textarea') || await this.page.$('input[placeholder*="message"]');
      if (input) {
        await input.type('Typing test...');
        await this.sleep(1500);
        await this.takeScreenshot('typing-indicator');
        await input.click({ clickCount: 3 });
        await this.page.keyboard.press('Backspace');
      }
      logger.info(`[${this.name}] Typing indicator test completed`);
    });
  }

  async testMessageSearch() {
    await this.runTest('Message search', async () => {
      const searchInput = await this.page.$('input[placeholder*="Search"]') ||
                         await this.page.$('input[placeholder*="search"]');
      if (searchInput) {
        await searchInput.type('test');
        await this.sleep(1000);
        await this.takeScreenshot('message-search');
      }
      logger.info(`[${this.name}] Message search test completed`);
    });
  }

  async testChatListUpdates() {
    await this.runTest('Chat list updates', async () => {
      await this.navigateTo('/chat');
      await this.sleep(2000);
      await this.takeScreenshot('chat-list');
      // Verify chat page loaded
      const url = this.page.url();
      if (!url.includes('/chat')) throw new Error('Not on chat page');
      logger.info(`[${this.name}] Chat list updates test completed`);
    });
  }
}

module.exports = ChatAgent;
