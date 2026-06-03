/**
 * Multi-User Base Agent Class
 * Supports testing with multiple users in different browsers (Chrome + Firefox)
 * All multi-user agents extend this class
 */

const browserManager = require('../utils/browser-manager');
const testHelpers = require('../utils/test-helpers');
const logger = require('../utils/logger');
const config = require('../config/test-config');

class MultiUserBaseAgent {
  constructor(name) {
    this.name = name;
    this.users = {
      user1: {
        page: null,
        pageId: null,
        browser: 'chrome',
        credentials: config.testUsers.user1,
      },
      user2: {
        page: null,
        pageId: null,
        browser: 'firefox',
        credentials: config.testUsers.user2,
      },
    };
    this.results = [];
    this.startTime = null;
    this.endTime = null;
    this.screenshots = [];
  }

  /**
   * Initialize agent with dual browsers
   */
  async initialize() {
    try {
      logger.info(`[${this.name}] Initializing multi-user agent...`);
      this.startTime = Date.now();
      
      // Create Chrome page for user1
      logger.info(`[${this.name}] Launching Chrome for user1...`);
      const { page: page1, id: id1 } = await browserManager.createIncognitoPage(
        `${this.name}-user1`,
        'chrome'
      );
      this.users.user1.page = page1;
      this.users.user1.pageId = id1;
      
      // Create Firefox page for user2
      logger.info(`[${this.name}] Launching Firefox for user2...`);
      const { page: page2, id: id2 } = await browserManager.createIncognitoPage(
        `${this.name}-user2`,
        'firefox'
      );
      this.users.user2.page = page2;
      this.users.user2.pageId = id2;
      
      logger.info(`[${this.name}] Multi-user agent initialized (Chrome + Firefox)`);
      return true;
    } catch (error) {
      logger.error(`[${this.name}] Failed to initialize:`, error);
      return false;
    }
  }

  /**
   * Cleanup agent
   */
  async cleanup() {
    try {
      logger.info(`[${this.name}] Cleaning up...`);
      
      if (this.users.user1.pageId) {
        await browserManager.closePage(this.users.user1.pageId);
      }
      
      if (this.users.user2.pageId) {
        await browserManager.closePage(this.users.user2.pageId);
      }
      
      this.endTime = Date.now();
      logger.info(`[${this.name}] Cleanup complete`);
    } catch (error) {
      logger.error(`[${this.name}] Cleanup failed:`, error);
    }
  }

  /**
   * Run all tests for this agent
   */
  async run() {
    throw new Error('run() must be implemented by subclass');
  }

  /**
   * Record test result
   */
  recordResult(testName, passed, details = {}) {
    const result = {
      agent: this.name,
      test: testName,
      passed,
      timestamp: new Date().toISOString(),
      duration: details.duration || 0,
      error: details.error || null,
      screenshot: details.screenshot || null,
      ...details,
    };
    
    this.results.push(result);
    
    const status = passed ? '✅ PASS' : '❌ FAIL';
    logger.info(`[${this.name}] ${status}: ${testName}`);
    
    if (!passed && details.error) {
      logger.error(`[${this.name}] Error:`, details.error);
    }
    
    return result;
  }

  /**
   * Take screenshot for a specific user
   */
  async takeScreenshot(userKey, name) {
    if (!config.screenshots.enabled) return null;
    
    try {
      const user = this.users[userKey];
      const screenshotPath = await browserManager.screenshot(
        user.pageId,
        `${this.name}-${userKey}-${name}`
      );
      
      this.screenshots.push(screenshotPath);
      return screenshotPath;
    } catch (error) {
      logger.error(`[${this.name}] Failed to take screenshot for ${userKey}:`, error);
      return null;
    }
  }

  /**
   * Navigate to URL for a specific user
   */
  async navigateTo(userKey, url) {
    const user = this.users[userKey];
    const fullUrl = url.startsWith('http') ? url : `${config.baseURL}${url}`;
    return await testHelpers.navigateTo(user.page, fullUrl);
  }

  /**
   * Wait for element for a specific user
   */
  async waitForElement(userKey, selector, options = {}) {
    const user = this.users[userKey];
    return await testHelpers.waitForElement(user.page, selector, options);
  }

  /**
   * Click element for a specific user
   */
  async clickElement(userKey, selector, options = {}) {
    const user = this.users[userKey];
    return await testHelpers.clickElement(user.page, selector, options);
  }

  /**
   * Type text for a specific user
   */
  async typeText(userKey, selector, text, options = {}) {
    const user = this.users[userKey];
    return await testHelpers.typeText(user.page, selector, text, options);
  }

  /**
   * Get element text for a specific user
   */
  async getElementText(userKey, selector) {
    const user = this.users[userKey];
    return await testHelpers.getElementText(user.page, selector);
  }

  /**
   * Element exists for a specific user
   */
  async elementExists(userKey, selector) {
    const user = this.users[userKey];
    return await testHelpers.elementExists(user.page, selector);
  }

  /**
   * Wait for text for a specific user
   */
  async waitForText(userKey, text, options = {}) {
    const user = this.users[userKey];
    return await testHelpers.waitForText(user.page, text, options);
  }

  /**
   * Sleep
   */
  async sleep(ms) {
    return await testHelpers.sleep(ms);
  }

  /**
   * Login helper for a specific user
   */
  async login(userKey) {
    try {
      const user = this.users[userKey];
      const { email, password } = user.credentials;
      
      logger.debug(`[${this.name}] Logging in ${userKey} (${user.browser}) as ${email}`);
      
      await this.navigateTo(userKey, '/login');
      await this.sleep(2000);
      
      // Use actual selectors from the login page
      await user.page.waitForSelector('#loginEmail', { timeout: 10000 });
      await user.page.type('#loginEmail', email);
      await user.page.type('#loginPassword', password);
      await user.page.click('button[type="submit"]');
      
      // Wait for navigation to home
      await user.page.waitForNavigation({ timeout: 15000 }).catch(() => {});
      await this.sleep(2000);
      
      const currentUrl = user.page.url();
      const isLoggedIn = !currentUrl.includes('/login');
      
      if (isLoggedIn) {
        logger.info(`[${this.name}] ${userKey} (${user.browser}) login successful`);
      } else {
        logger.error(`[${this.name}] ${userKey} (${user.browser}) login failed`);
      }
      
      return isLoggedIn;
    } catch (error) {
      logger.error(`[${this.name}] ${userKey} login error:`, error);
      return false;
    }
  }

  /**
   * Login both users
   */
  async loginBothUsers() {
    logger.info(`[${this.name}] Logging in both users...`);
    
    const [user1Result, user2Result] = await Promise.all([
      this.login('user1'),
      this.login('user2'),
    ]);
    
    return user1Result && user2Result;
  }

  /**
   * Logout helper for a specific user
   */
  async logout(userKey) {
    try {
      const user = this.users[userKey];
      logger.debug(`[${this.name}] Logging out ${userKey}`);
      
      // Click user menu
      await this.clickElement(userKey, '[data-testid="user-menu"]');
      await this.sleep(500);
      
      // Click logout
      await this.clickElement(userKey, '[data-testid="logout-button"]');
      await this.sleep(1000);
      
      // Check if logged out
      const currentUrl = await testHelpers.getCurrentURL(user.page);
      const isLoggedOut = currentUrl.includes('/login');
      
      if (isLoggedOut) {
        logger.info(`[${this.name}] ${userKey} logout successful`);
      }
      
      return isLoggedOut;
    } catch (error) {
      logger.error(`[${this.name}] ${userKey} logout error:`, error);
      return false;
    }
  }

  /**
   * Click button by text content for a specific user
   */
  async clickButtonByText(userKey, text) {
    try {
      const user = this.users[userKey];
      const clicked = await user.page.evaluate((txt) => {
        const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
        const btn = buttons.find(b => b.textContent.trim().includes(txt));
        if (btn) { btn.click(); return true; }
        return false;
      }, text);
      if (clicked) await this.sleep(500);
      return clicked;
    } catch (e) {
      return false;
    }
  }

  /**
   * Get summary
   */
  getSummary() {
    const total = this.results.length;
    const passed = this.results.filter(r => r.passed).length;
    const failed = total - passed;
    const duration = this.endTime - this.startTime;
    
    return {
      agent: this.name,
      total,
      passed,
      failed,
      passRate: total > 0 ? ((passed / total) * 100).toFixed(2) : 0,
      duration,
      durationFormatted: testHelpers.formatDuration(duration),
      results: this.results,
      screenshots: this.screenshots,
      browsers: 'Chrome + Firefox',
    };
  }

  /**
   * Run a test with error handling
   */
  async runTest(testName, testFn) {
    const startTime = Date.now();
    let passed = false;
    let error = null;
    let screenshots = [];
    
    try {
      logger.subsection(`[${this.name}] Running: ${testName}`);
      await testFn();
      passed = true;
    } catch (err) {
      error = err.message;
      logger.error(`[${this.name}] Test failed: ${testName}`, err);
      
      // Take screenshots on failure for both users
      if (config.screenshots.onFailure) {
        const ss1 = await this.takeScreenshot('user1', `${testName}-failure`);
        const ss2 = await this.takeScreenshot('user2', `${testName}-failure`);
        screenshots = [ss1, ss2].filter(Boolean);
      }
    }
    
    const duration = Date.now() - startTime;
    
    this.recordResult(testName, passed, {
      duration,
      error,
      screenshot: screenshots.length > 0 ? screenshots.join(', ') : null,
    });
    
    return passed;
  }
}

module.exports = MultiUserBaseAgent;
