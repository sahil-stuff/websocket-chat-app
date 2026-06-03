/**
 * Browser Manager
 * Manages Puppeteer browser instances and pages
 * Supports both Chrome and Firefox for multi-browser testing
 */

const puppeteer = require('puppeteer');
const config = require('../config/test-config');
const logger = require('./logger');

class BrowserManager {
  constructor() {
    this.browsers = new Map();
    this.pages = new Map();
  }

  /**
   * Launch a new browser instance
   * @param {string} id - Browser instance ID
   * @param {string} browserType - 'chrome' or 'firefox'
   */
  async launchBrowser(id = 'default', browserType = 'chrome') {
    try {
      logger.info(`Launching ${browserType} browser: ${id}`);
      
      let browser;
      if (browserType === 'firefox') {
        // Launch Firefox with Puppeteer
        browser = await puppeteer.launch({
          ...config.browser,
          product: 'firefox',
          extraPrefsFirefox: {
            // Firefox-specific preferences
            'media.navigator.streams.fake': true,
            'media.navigator.permission.disabled': true,
          },
        });
      } else {
        // Launch Chrome (default)
        browser = await puppeteer.launch(config.browser);
      }
      
      const browserData = { browser, type: browserType };
      this.browsers.set(id, browserData);
      
      logger.info(`${browserType} browser launched successfully: ${id}`);
      return browserData;
    } catch (error) {
      logger.error(`Failed to launch ${browserType} browser ${id}:`, error);
      throw error;
    }
  }

  /**
   * Create a new page (tab) in a browser
   * @param {string} browserId - Browser instance ID
   * @param {string} pageId - Page ID (optional)
   * @param {string} browserType - 'chrome' or 'firefox' (optional)
   */
  async createPage(browserId = 'default', pageId = null, browserType = 'chrome') {
    try {
      let browserData = this.browsers.get(browserId);
      
      if (!browserData) {
        browserData = await this.launchBrowser(browserId, browserType);
      }

      const page = await browserData.browser.newPage();
      const id = pageId || `page-${Date.now()}`;
      
      // Set viewport
      await page.setViewport(config.viewports.desktop);
      
      // Enable console logging
      page.on('console', (msg) => {
        const type = msg.type();
        const text = msg.text();
        
        if (type === 'error') {
          logger.error(`[${browserData.type} Console] ${text}`);
        } else if (config.logging.level === 'debug') {
          logger.debug(`[${browserData.type} Console] ${text}`);
        }
      });

      // Enable page error logging
      page.on('pageerror', (error) => {
        logger.error(`[${browserData.type} Page Error] ${error.message}`);
      });

      // Enable request failure logging
      page.on('requestfailed', (request) => {
        logger.warn(`[${browserData.type} Request Failed] ${request.url()}`);
      });

      this.pages.set(id, { page, browserId, browserType: browserData.type });
      
      logger.debug(`Page created: ${id} in browser ${browserId}`);
      return { page, id };
    } catch (error) {
      logger.error(`Failed to create page:`, error);
      throw error;
    }
  }

  /**
   * Get an existing page
   */
  getPage(pageId) {
    const pageData = this.pages.get(pageId);
    return pageData ? pageData.page : null;
  }

  /**
   * Close a specific page
   */
  async closePage(pageId) {
    try {
      const pageData = this.pages.get(pageId);
      
      if (pageData) {
        await pageData.page.close();
        this.pages.delete(pageId);
        logger.debug(`Page closed: ${pageId}`);
      }
    } catch (error) {
      logger.error(`Failed to close page ${pageId}:`, error);
    }
  }

  /**
   * Close a specific browser
   */
  async closeBrowser(browserId = 'default') {
    try {
      const browserData = this.browsers.get(browserId);
      
      if (browserData) {
        // Close all pages in this browser
        for (const [pageId, pageData] of this.pages.entries()) {
          if (pageData.browserId === browserId) {
            await this.closePage(pageId);
          }
        }
        
        await browserData.browser.close();
        this.browsers.delete(browserId);
        logger.info(`Browser closed: ${browserId}`);
      }
    } catch (error) {
      logger.error(`Failed to close browser ${browserId}:`, error);
    }
  }

  /**
   * Close all browsers and pages
   */
  async closeAll() {
    try {
      logger.info('Closing all browsers and pages...');
      
      // Close all pages
      for (const pageId of this.pages.keys()) {
        await this.closePage(pageId);
      }
      
      // Close all browsers
      for (const browserId of this.browsers.keys()) {
        await this.closeBrowser(browserId);
      }
      
      logger.info('All browsers closed');
    } catch (error) {
      logger.error('Failed to close all browsers:', error);
    }
  }

  /**
   * Create an incognito page (isolated context)
   * Uses separate browser instances for true isolation
   * @param {string} browserId - Base browser ID
   * @param {string} browserType - 'chrome' or 'firefox'
   */
  async createIncognitoPage(browserId = 'default', browserType = 'chrome') {
    try {
      // Each incognito page gets its own browser instance for true isolation
      const uniqueId = `${browserId}-incognito-${Date.now()}`;
      const browserData = await this.launchBrowser(uniqueId, browserType);

      const page = await browserData.browser.newPage();
      const id = `incognito-${uniqueId}`;

      await page.setViewport(config.viewports.desktop);

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          logger.error(`[${browserType} Incognito Console] ${msg.text()}`);
        }
      });

      page.on('pageerror', (error) => {
        logger.error(`[${browserType} Incognito Page Error] ${error.message}`);
      });

      this.pages.set(id, { page, browserId: uniqueId, browserType, incognito: true });

      logger.debug(`${browserType} incognito page created: ${id}`);
      return { page, id };
    } catch (error) {
      logger.error(`Failed to create ${browserType} incognito page:`, error);
      throw error;
    }
  }

  /**
   * Set network conditions
   */
  async setNetworkConditions(pageId, conditions) {
    try {
      const page = this.getPage(pageId);
      
      if (page) {
        const client = await page.target().createCDPSession();
        await client.send('Network.emulateNetworkConditions', conditions);
        logger.debug(`Network conditions set for page ${pageId}`);
      }
    } catch (error) {
      logger.error(`Failed to set network conditions for ${pageId}:`, error);
    }
  }

  /**
   * Take screenshot
   */
  async screenshot(pageId, name, options = {}) {
    try {
      const page = this.getPage(pageId);
      
      if (page) {
        const path = `${config.screenshots.path}/${name}-${Date.now()}.png`;
        await page.screenshot({
          path,
          fullPage: config.screenshots.fullPage,
          ...options,
        });
        
        logger.debug(`Screenshot saved: ${path}`);
        return path;
      }
    } catch (error) {
      logger.error(`Failed to take screenshot for ${pageId}:`, error);
    }
  }

  /**
   * Get browser metrics
   */
  async getMetrics(pageId) {
    try {
      const page = this.getPage(pageId);
      
      if (page) {
        const metrics = await page.metrics();
        return metrics;
      }
    } catch (error) {
      logger.error(`Failed to get metrics for ${pageId}:`, error);
      return null;
    }
  }

  /**
   * Get performance timing
   */
  async getPerformanceTiming(pageId) {
    try {
      const page = this.getPage(pageId);
      
      if (page) {
        const timing = await page.evaluate(() => {
          const perf = window.performance.timing;
          return {
            loadTime: perf.loadEventEnd - perf.navigationStart,
            domContentLoaded: perf.domContentLoadedEventEnd - perf.navigationStart,
            responseTime: perf.responseEnd - perf.requestStart,
          };
        });
        
        return timing;
      }
    } catch (error) {
      logger.error(`Failed to get performance timing for ${pageId}:`, error);
      return null;
    }
  }
}

module.exports = new BrowserManager();
