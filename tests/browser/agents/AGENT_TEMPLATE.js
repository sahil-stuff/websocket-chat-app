/**
 * [AGENT NAME] Agent Template
 * Copy this file to create new testing agents
 * 
 * Instructions:
 * 1. Copy this file and rename it (e.g., social-agent.js)
 * 2. Update the class name and constructor
 * 3. Add your test methods
 * 4. Register the agent in master-orchestrator.js
 * 5. Run: npm run test:browser
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class TemplateAgent extends BaseAgent {
  constructor() {
    super('TemplateAgent'); // Change this to your agent name
  }

  /**
   * Main run method - executes all tests
   */
  async run() {
    logger.section(`[${this.name}] Starting Tests`);
    
    // Define all your tests here
    const tests = [
      () => this.testExample1(),
      () => this.testExample2(),
      () => this.testExample3(),
      // Add more tests...
    ];
    
    // Run all tests sequentially
    for (const test of tests) {
      await test();
      await this.sleep(1000); // Brief pause between tests
    }
    
    logger.section(`[${this.name}] Tests Complete`);
    return this.getSummary();
  }

  /**
   * Example Test 1
   * Test description goes here
   */
  async testExample1() {
    await this.runTest('Example test 1', async () => {
      // 1. Login (if needed)
      await this.login(
        config.testUsers.user1.email,
        config.testUsers.user1.password
      );
      await this.sleep(2000);
      
      // 2. Navigate to page
      await this.navigateTo('/your-page');
      await this.sleep(2000);
      
      // 3. Take screenshot (optional)
      await this.takeScreenshot('example-page');
      
      // 4. Interact with elements
      await this.clickElement('#your-button');
      await this.typeText('#your-input', 'test text');
      
      // 5. Wait for results
      await this.sleep(1000);
      
      // 6. Verify results
      const resultText = await this.getElementText('#result');
      if (resultText !== 'expected value') {
        throw new Error(`Expected "expected value" but got "${resultText}"`);
      }
      
      // 7. Take success screenshot
      await this.takeScreenshot('example-success');
      
      logger.info(`[${this.name}] Example test 1 passed`);
    });
  }

  /**
   * Example Test 2
   * Another test description
   */
  async testExample2() {
    await this.runTest('Example test 2', async () => {
      // Test logic here
      
      // Check if element exists
      const hasElement = await this.elementExists('#my-element');
      if (!hasElement) {
        throw new Error('Required element not found');
      }
      
      // Wait for text to appear
      const textAppeared = await this.waitForText('Success', { timeout: 5000 });
      if (!textAppeared) {
        throw new Error('Success message did not appear');
      }
      
      logger.info(`[${this.name}] Example test 2 passed`);
    });
  }

  /**
   * Example Test 3 - Multi-user test
   * Tests real-time functionality with multiple users
   */
  async testExample3() {
    await this.runTest('Example multi-user test', async () => {
      // Create second browser instance for user 2
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('template-agent-user2');
      
      try {
        // User 1 already logged in from previous test
        
        // Login user 2 in second page
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('input[type="email"]', { timeout: 10000 });
        await page2.type('input[type="email"]', config.testUsers.user2.email);
        await page2.type('input[type="password"]', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 10000 });
        await this.sleep(2000);
        
        // Navigate both users to the same page
        await this.navigateTo('/shared-page');
        await page2.goto(`${config.baseURL}/shared-page`);
        await this.sleep(2000);
        
        // User 1 performs action
        await this.clickElement('#action-button');
        await this.sleep(1000);
        
        // Verify user 2 sees the update
        await page2.waitForFunction(
          () => document.body.textContent.includes('Updated'),
          { timeout: 5000 }
        );
        
        logger.info(`[${this.name}] Multi-user test passed`);
      } finally {
        // Always cleanup second page
        await browserManager.closePage(pageId2);
      }
    });
  }

  /**
   * Example Test 4 - Form submission
   */
  async testFormSubmission() {
    await this.runTest('Form submission', async () => {
      // Navigate to form page
      await this.navigateTo('/form-page');
      await this.sleep(1000);
      
      // Fill form fields
      await this.typeText('input[name="name"]', 'Test User');
      await this.typeText('input[name="email"]', 'test@example.com');
      await this.selectOption('select[name="category"]', 'option1');
      await this.checkCheckbox('input[name="agree"]');
      
      // Take screenshot before submission
      await this.takeScreenshot('form-filled');
      
      // Submit form
      await this.clickElement('button[type="submit"]');
      await this.sleep(2000);
      
      // Verify success message
      const hasSuccess = await this.waitForText('Success', { timeout: 5000 });
      if (!hasSuccess) {
        throw new Error('Form submission failed');
      }
      
      // Take screenshot after submission
      await this.takeScreenshot('form-submitted');
      
      logger.info(`[${this.name}] Form submission test passed`);
    });
  }

  /**
   * Example Test 5 - File upload
   */
  async testFileUpload() {
    await this.runTest('File upload', async () => {
      // Navigate to upload page
      await this.navigateTo('/upload-page');
      await this.sleep(1000);
      
      // Find file input
      const fileInput = await this.page.$('input[type="file"]');
      if (!fileInput) {
        throw new Error('File input not found');
      }
      
      // Upload file (you need to have a test file)
      // await fileInput.uploadFile('tests/browser/fixtures/test-image.jpg');
      
      // For now, just verify the input exists
      logger.info(`[${this.name}] File upload test passed (input found)`);
    });
  }

  /**
   * Example Test 6 - API response validation
   */
  async testAPIResponse() {
    await this.runTest('API response validation', async () => {
      // Navigate to page that makes API call
      await this.navigateTo('/api-page');
      
      // Wait for API response
      const testHelpers = require('../utils/test-helpers');
      const apiData = await testHelpers.waitForAPIResponse(
        this.page,
        '/api/your-endpoint',
        { timeout: 10000 }
      );
      
      if (!apiData) {
        throw new Error('API response not received');
      }
      
      // Validate response data
      if (!apiData.success) {
        throw new Error('API returned error');
      }
      
      logger.info(`[${this.name}] API response validation passed`);
    });
  }

  /**
   * Example Test 7 - Responsive design
   */
  async testResponsiveDesign() {
    await this.runTest('Responsive design', async () => {
      // Test mobile viewport
      await this.page.setViewport(config.viewports.mobile);
      await this.navigateTo('/your-page');
      await this.sleep(1000);
      await this.takeScreenshot('mobile-view');
      
      // Test tablet viewport
      await this.page.setViewport(config.viewports.tablet);
      await this.sleep(1000);
      await this.takeScreenshot('tablet-view');
      
      // Test desktop viewport
      await this.page.setViewport(config.viewports.desktop);
      await this.sleep(1000);
      await this.takeScreenshot('desktop-view');
      
      logger.info(`[${this.name}] Responsive design test passed`);
    });
  }
}

module.exports = TemplateAgent;

/**
 * USAGE INSTRUCTIONS:
 * 
 * 1. Copy this file:
 *    cp tests/browser/agents/AGENT_TEMPLATE.js tests/browser/agents/my-agent.js
 * 
 * 2. Update class name:
 *    class MyAgent extends BaseAgent {
 *      constructor() {
 *        super('MyAgent');
 *      }
 *    }
 * 
 * 3. Add your tests:
 *    async testMyFeature() {
 *      await this.runTest('My feature test', async () => {
 *        // Test logic
 *      });
 *    }
 * 
 * 4. Register in master-orchestrator.js:
 *    const MyAgent = require('./agents/my-agent');
 *    
 *    registerAgents() {
 *      this.agents.push(new MyAgent());
 *    }
 * 
 * 5. Run tests:
 *    npm run test:browser
 * 
 * AVAILABLE HELPER METHODS:
 * 
 * Navigation:
 * - this.navigateTo(url)
 * - this.goBack()
 * - this.reloadPage()
 * 
 * Element Interaction:
 * - this.clickElement(selector)
 * - this.typeText(selector, text)
 * - this.clearInput(selector)
 * - this.selectOption(selector, value)
 * - this.checkCheckbox(selector)
 * - this.uncheckCheckbox(selector)
 * 
 * Element Queries:
 * - this.waitForElement(selector)
 * - this.elementExists(selector)
 * - this.getElementText(selector)
 * - this.getAttribute(selector, attr)
 * - this.waitForText(text)
 * 
 * Authentication:
 * - this.login(email, password)
 * - this.logout()
 * 
 * Utilities:
 * - this.sleep(ms)
 * - this.takeScreenshot(name)
 * - this.scrollToElement(selector)
 * 
 * TIPS:
 * 
 * 1. Always use try-finally for cleanup in multi-user tests
 * 2. Take screenshots at key points for debugging
 * 3. Use descriptive test names
 * 4. Add logger.info() for important steps
 * 5. Throw errors with clear messages
 * 6. Use config.testUsers for test credentials
 * 7. Add sleep() after navigation and actions
 * 8. Check element existence before interacting
 * 9. Use waitForText() for async operations
 * 10. Test both success and failure scenarios
 */
