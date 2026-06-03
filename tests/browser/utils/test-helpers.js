/**
 * Test Helper Functions
 * Common utilities for test execution
 */

const config = require('../config/test-config');
const logger = require('./logger');

class TestHelpers {
  /**
   * Wait for element with timeout
   */
  async waitForElement(page, selector, options = {}) {
    const timeout = options.timeout || config.timeouts.element;
    
    try {
      await page.waitForSelector(selector, { timeout, ...options });
      return true;
    } catch (error) {
      logger.error(`Element not found: ${selector}`, error);
      return false;
    }
  }

  /**
   * Wait for navigation
   */
  async waitForNavigation(page, options = {}) {
    const timeout = options.timeout || config.timeouts.navigation;
    
    try {
      await page.waitForNavigation({ timeout, ...options });
      return true;
    } catch (error) {
      logger.error('Navigation timeout', error);
      return false;
    }
  }

  /**
   * Click element with retry
   */
  async clickElement(page, selector, options = {}) {
    const maxAttempts = options.maxAttempts || config.retry.maxAttempts;
    const delay = options.delay || config.retry.delay;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await page.waitForSelector(selector, { timeout: config.timeouts.element });
        await page.click(selector);
        logger.debug(`Clicked element: ${selector}`);
        return true;
      } catch (error) {
        logger.warn(`Click attempt ${attempt} failed for ${selector}`);
        
        if (attempt < maxAttempts) {
          await this.sleep(delay);
        } else {
          logger.error(`Failed to click element after ${maxAttempts} attempts: ${selector}`, error);
          return false;
        }
      }
    }
  }

  /**
   * Type text into input
   */
  async typeText(page, selector, text, options = {}) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      await page.click(selector);
      await page.type(selector, text, { delay: options.delay || 50 });
      logger.debug(`Typed text into ${selector}`);
      return true;
    } catch (error) {
      logger.error(`Failed to type text into ${selector}`, error);
      return false;
    }
  }

  /**
   * Get element text
   */
  async getElementText(page, selector) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      const text = await page.$eval(selector, el => el.textContent);
      return text.trim();
    } catch (error) {
      logger.error(`Failed to get text from ${selector}`, error);
      return null;
    }
  }

  /**
   * Check if element exists
   */
  async elementExists(page, selector) {
    try {
      const element = await page.$(selector);
      return element !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Wait for text to appear
   */
  async waitForText(page, text, options = {}) {
    const timeout = options.timeout || config.timeouts.element;
    
    try {
      await page.waitForFunction(
        (searchText) => document.body.textContent.includes(searchText),
        { timeout },
        text
      );
      return true;
    } catch (error) {
      logger.error(`Text not found: ${text}`, error);
      return false;
    }
  }

  /**
   * Sleep/delay
   */
  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Scroll to element
   */
  async scrollToElement(page, selector) {
    try {
      await page.evaluate((sel) => {
        const element = document.querySelector(sel);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, selector);
      await this.sleep(500);
      return true;
    } catch (error) {
      logger.error(`Failed to scroll to ${selector}`, error);
      return false;
    }
  }

  /**
   * Upload file
   */
  async uploadFile(page, selector, filePath) {
    try {
      const inputUploadHandle = await page.$(selector);
      await inputUploadHandle.uploadFile(filePath);
      logger.debug(`File uploaded: ${filePath}`);
      return true;
    } catch (error) {
      logger.error(`Failed to upload file: ${filePath}`, error);
      return false;
    }
  }

  /**
   * Wait for API response
   */
  async waitForAPIResponse(page, urlPattern, options = {}) {
    const timeout = options.timeout || config.timeouts.api;
    
    try {
      const response = await page.waitForResponse(
        (response) => response.url().includes(urlPattern) && response.status() === 200,
        { timeout }
      );
      
      const data = await response.json();
      logger.debug(`API response received: ${urlPattern}`);
      return data;
    } catch (error) {
      logger.error(`API response timeout: ${urlPattern}`, error);
      return null;
    }
  }

  /**
   * Execute JavaScript in page context
   */
  async evaluate(page, fn, ...args) {
    try {
      const result = await page.evaluate(fn, ...args);
      return result;
    } catch (error) {
      logger.error('Failed to evaluate function', error);
      return null;
    }
  }

  /**
   * Get console errors from page
   */
  async getConsoleErrors(page) {
    const errors = [];
    
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    return errors;
  }

  /**
   * Check for console errors
   */
  async hasConsoleErrors(page) {
    const errors = await this.getConsoleErrors(page);
    return errors.length > 0;
  }

  /**
   * Clear input field
   */
  async clearInput(page, selector) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      await page.click(selector, { clickCount: 3 });
      await page.keyboard.press('Backspace');
      return true;
    } catch (error) {
      logger.error(`Failed to clear input ${selector}`, error);
      return false;
    }
  }

  /**
   * Select dropdown option
   */
  async selectOption(page, selector, value) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      await page.select(selector, value);
      logger.debug(`Selected option ${value} in ${selector}`);
      return true;
    } catch (error) {
      logger.error(`Failed to select option in ${selector}`, error);
      return false;
    }
  }

  /**
   * Check checkbox
   */
  async checkCheckbox(page, selector) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      const isChecked = await page.$eval(selector, el => el.checked);
      
      if (!isChecked) {
        await page.click(selector);
      }
      
      return true;
    } catch (error) {
      logger.error(`Failed to check checkbox ${selector}`, error);
      return false;
    }
  }

  /**
   * Uncheck checkbox
   */
  async uncheckCheckbox(page, selector) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      const isChecked = await page.$eval(selector, el => el.checked);
      
      if (isChecked) {
        await page.click(selector);
      }
      
      return true;
    } catch (error) {
      logger.error(`Failed to uncheck checkbox ${selector}`, error);
      return false;
    }
  }

  /**
   * Get element attribute
   */
  async getAttribute(page, selector, attribute) {
    try {
      await page.waitForSelector(selector, { timeout: config.timeouts.element });
      const value = await page.$eval(selector, (el, attr) => el.getAttribute(attr), attribute);
      return value;
    } catch (error) {
      logger.error(`Failed to get attribute ${attribute} from ${selector}`, error);
      return null;
    }
  }

  /**
   * Wait for element to be hidden
   */
  async waitForElementHidden(page, selector, options = {}) {
    const timeout = options.timeout || config.timeouts.element;
    
    try {
      await page.waitForSelector(selector, { hidden: true, timeout });
      return true;
    } catch (error) {
      logger.error(`Element still visible: ${selector}`, error);
      return false;
    }
  }

  /**
   * Get current URL
   */
  async getCurrentURL(page) {
    try {
      return page.url();
    } catch (error) {
      logger.error('Failed to get current URL', error);
      return null;
    }
  }

  /**
   * Navigate to URL
   */
  async navigateTo(page, url, options = {}) {
    const timeout = options.timeout || config.timeouts.navigation;
    
    try {
      await page.goto(url, { timeout, waitUntil: 'networkidle2' });
      logger.debug(`Navigated to: ${url}`);
      return true;
    } catch (error) {
      logger.error(`Failed to navigate to ${url}`, error);
      return false;
    }
  }

  /**
   * Reload page
   */
  async reloadPage(page, options = {}) {
    const timeout = options.timeout || config.timeouts.navigation;
    
    try {
      await page.reload({ timeout, waitUntil: 'networkidle2' });
      logger.debug('Page reloaded');
      return true;
    } catch (error) {
      logger.error('Failed to reload page', error);
      return false;
    }
  }

  /**
   * Go back
   */
  async goBack(page, options = {}) {
    const timeout = options.timeout || config.timeouts.navigation;
    
    try {
      await page.goBack({ timeout, waitUntil: 'networkidle2' });
      logger.debug('Navigated back');
      return true;
    } catch (error) {
      logger.error('Failed to go back', error);
      return false;
    }
  }

  /**
   * Generate random string
   */
  randomString(length = 10) {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Generate random email
   */
  randomEmail() {
    return `test_${this.randomString(8)}@example.com`;
  }

  /**
   * Format duration
   */
  formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }
}

module.exports = new TestHelpers();
