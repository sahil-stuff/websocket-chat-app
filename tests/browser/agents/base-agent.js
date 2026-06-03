/**
 * Base Agent Class
 * All specialized agents extend this class
 */

const browserManager = require('../utils/browser-manager');
const testHelpers = require('../utils/test-helpers');
const logger = require('../utils/logger');
const config = require('../config/test-config');

class BaseAgent {
  constructor(name) {
    this.name = name;
    this.page = null;
    this.pageId = null;
    this.results = [];
    this.startTime = null;
    this.endTime = null;
    this.screenshots = [];
  }

  /**
   * Initialize agent
   */
  async initialize() {
    try {
      logger.info(`[${this.name}] Initializing agent...`);
      this.startTime = Date.now();
      
      // Create incognito page for isolated testing
      const { page, id } = await browserManager.createIncognitoPage(this.name);
      this.page = page;
      this.pageId = id;
      
      logger.info(`[${this.name}] Agent initialized`);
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
      
      if (this.pageId) {
        await browserManager.closePage(this.pageId);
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
   * Take screenshot
   */
  async takeScreenshot(name) {
    if (!config.screenshots.enabled) return null;
    
    try {
      const screenshotPath = await browserManager.screenshot(
        this.pageId,
        `${this.name}-${name}`
      );
      
      this.screenshots.push(screenshotPath);
      return screenshotPath;
    } catch (error) {
      logger.error(`[${this.name}] Failed to take screenshot:`, error);
      return null;
    }
  }

  /**
   * Navigate to URL
   */
  async navigateTo(url) {
    const fullUrl = url.startsWith('http') ? url : `${config.baseURL}${url}`;
    return await testHelpers.navigateTo(this.page, fullUrl);
  }

  /**
   * Wait for element
   */
  async waitForElement(selector, options = {}) {
    return await testHelpers.waitForElement(this.page, selector, options);
  }

  /**
   * Click element
   */
  async clickElement(selector, options = {}) {
    return await testHelpers.clickElement(this.page, selector, options);
  }

  /**
   * Type text
   */
  async typeText(selector, text, options = {}) {
    return await testHelpers.typeText(this.page, selector, text, options);
  }

  /**
   * Get element text
   */
  async getElementText(selector) {
    return await testHelpers.getElementText(this.page, selector);
  }

  /**
   * Element exists
   */
  async elementExists(selector) {
    return await testHelpers.elementExists(this.page, selector);
  }

  /**
   * Wait for text
   */
  async waitForText(text, options = {}) {
    return await testHelpers.waitForText(this.page, text, options);
  }

  /**
   * Sleep
   */
  async sleep(ms) {
    return await testHelpers.sleep(ms);
  }

  /**
   * Login helper
   */
  async login(email, password) {
    try {
      logger.debug(`[${this.name}] Logging in as ${email}`);
      
      await this.navigateTo('/login');
      await this.sleep(2000);
      
      // Use actual selectors from the login page
      await this.page.waitForSelector('#loginEmail', { timeout: 10000 });
      await this.page.type('#loginEmail', email);
      await this.page.type('#loginPassword', password);
      await this.page.click('button[type="submit"]');
      
      // Wait for navigation to home
      await this.page.waitForNavigation({ timeout: 15000 }).catch(() => {});
      await this.sleep(2000);
      
      const currentUrl = this.page.url();
      const isLoggedIn = !currentUrl.includes('/login');
      
      if (isLoggedIn) {
        logger.info(`[${this.name}] Login successful`);
      } else {
        logger.error(`[${this.name}] Login failed - still on login page`);
      }
      
      return isLoggedIn;
    } catch (error) {
      logger.error(`[${this.name}] Login error:`, error);
      return false;
    }
  }

  /**
   * Logout helper
   */
  async logout() {
    try {
      logger.debug(`[${this.name}] Logging out`);
      
      // Click user menu
      await this.clickElement('[data-testid="user-menu"]');
      await this.sleep(500);
      
      // Click logout
      await this.clickElement('[data-testid="logout-button"]');
      await this.sleep(1000);
      
      // Check if logged out
      const currentUrl = await testHelpers.getCurrentURL(this.page);
      const isLoggedOut = currentUrl.includes('/login');
      
      if (isLoggedOut) {
        logger.info(`[${this.name}] Logout successful`);
      }
      
      return isLoggedOut;
    } catch (error) {
      logger.error(`[${this.name}] Logout error:`, error);
      return false;
    }
  }

  /**
   * Find button by text content (Puppeteer-compatible)
   */
  async findButtonByText(text) {
    try {
      const button = await this.page.evaluateHandle((txt) => {
        const buttons = Array.from(document.querySelectorAll('button, [role="button"], a'));
        return buttons.find(b => b.textContent.trim().includes(txt)) || null;
      }, text);
      const jsHandle = button.asElement();
      return jsHandle;
    } catch (e) {
      return null;
    }
  }

  /**
   * Click button by text content
   */
  async clickButtonByText(text) {
    try {
      const clicked = await this.page.evaluate((txt) => {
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
    };
  }

  /**
   * Run a test with error handling
   */
  async runTest(testName, testFn) {
    const startTime = Date.now();
    let passed = false;
    let error = null;
    let screenshot = null;
    
    try {
      logger.subsection(`[${this.name}] Running: ${testName}`);
      await testFn();
      passed = true;
    } catch (err) {
      error = err.message;
      logger.error(`[${this.name}] Test failed: ${testName}`, err);
      
      // Take screenshot on failure
      if (config.screenshots.onFailure) {
        screenshot = await this.takeScreenshot(`${testName}-failure`);
      }
    }
    
    const duration = Date.now() - startTime;
    
    this.recordResult(testName, passed, {
      duration,
      error,
      screenshot,
    });
    
    return passed;
  }
}

module.exports = BaseAgent;
