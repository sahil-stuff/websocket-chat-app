/**
 * Authentication Agent
 * Tests all authentication-related functionality
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class AuthAgent extends BaseAgent {
  constructor() {
    super('AuthAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Authentication Tests`);
    const tests = [
      () => this.testLoginWithValidCredentials(),
      () => this.testLoginWithInvalidCredentials(),
      () => this.testRegistration(),
      () => this.testLogout(),
      () => this.testSessionPersistence(),
      () => this.testPasswordReset(),
      () => this.testTokenValidation(),
    ];
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    logger.section(`[${this.name}] Authentication Tests Complete`);
    return this.getSummary();
  }

  async testLoginWithValidCredentials() {
    await this.runTest('Login with valid credentials', async () => {
      const user = config.testUsers.user1;
      await this.navigateTo('/login');
      await this.page.waitForSelector('#loginEmail', { timeout: 10000 });
      await this.page.type('#loginEmail', user.email);
      await this.page.type('#loginPassword', user.password);
      await this.takeScreenshot('before-login');
      await this.page.click('button[type="submit"]');
      await this.page.waitForNavigation({ timeout: 15000 }).catch(() => {});
      await this.sleep(2000);
      await this.takeScreenshot('after-login');
      const currentUrl = this.page.url();
      if (currentUrl.includes('/login')) {
        throw new Error('Still on login page after login attempt');
      }
      // App shows user name in sidebar - verify we're logged in
      const bodyText = await this.page.evaluate(() => document.body.innerText);
      if (!bodyText.includes('Home') && !bodyText.includes('Chats')) {
        throw new Error('Home page content not found after login');
      }
      logger.info(`[${this.name}] Successfully logged in as ${user.email}`);
    });
  }

  async testLoginWithInvalidCredentials() {
    await this.runTest('Login with invalid credentials', async () => {
      // Force logout first by clearing storage
      await this.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await this.navigateTo('/login');
      await this.page.waitForSelector('#loginEmail', { timeout: 10000 });
      await this.page.type('#loginEmail', 'invalid@example.com');
      await this.page.type('#loginPassword', 'wrongpassword');
      await this.page.click('button[type="submit"]');
      await this.sleep(2000);
      const url = this.page.url();
      if (!url.includes('/login')) {
        throw new Error('Unexpectedly navigated away from login page with invalid credentials');
      }
      await this.takeScreenshot('invalid-login-rejected');
      logger.info(`[${this.name}] Invalid login correctly rejected`);
    });
  }

  async testRegistration() {
    await this.runTest('User registration', async () => {
      await this.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await this.navigateTo('/register');
      await this.page.waitForSelector('input[name="email"]', { timeout: 10000 });
      const randomSuffix = Date.now();
      const randomEmail = `test_${randomSuffix}@example.com`;
      const randomHandle = `tester_${randomSuffix}`;
      const password = 'TestPassword123!';
      await this.page.type('input[name="name"]', 'Test User');
      await this.page.type('input[name="email"]', randomEmail);
      await this.page.type('input[name="handle"]', randomHandle);
      await this.page.type('input[name="dateOfBirth"]', '2000-01-01');
      // Select gender
      const genderSelect = await this.page.$('select[name="gender"]');
      if (genderSelect) await this.page.select('select[name="gender"]', 'male');
      await this.page.type('input[name="password"]', password);
      await this.page.type('input[name="confirmPassword"]', password);
      // Select security questions
      const selects = await this.page.$$('select');
      if (selects.length >= 2) {
        // First security question select
        const q1Options = await selects[selects.length - 2].$$('option');
        if (q1Options.length > 1) {
          const val = await q1Options[1].evaluate(o => o.value);
          await selects[selects.length - 2].select(val);
        }
        // Second security question select
        const q2Options = await selects[selects.length - 1].$$('option');
        if (q2Options.length > 1) {
          const val = await q2Options[1].evaluate(o => o.value);
          await selects[selects.length - 1].select(val);
        }
      }
      // Fill security answers
      const secAnswers = await this.page.$$('input[name^="securityAnswer"]');
      for (const ans of secAnswers) { await ans.type('TestAnswer123'); }
      await this.takeScreenshot('before-registration');
      await this.page.click('button[type="submit"]');
      await this.sleep(4000);
      await this.takeScreenshot('after-registration');
      const url = this.page.url();
      if (url.includes('/register')) {
        throw new Error('Still on registration page after registration attempt');
      }
      logger.info(`[${this.name}] Registration successful for ${randomEmail}`);
    });
  }

  async testLogout() {
    await this.runTest('User logout', async () => {
      const currentUrl = this.page.url();
      if (currentUrl.includes('/login')) {
        await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      }
      await this.sleep(1000);
      await this.takeScreenshot('before-logout');
      // Click logout button in sidebar
      const loggedOut = await this.page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, a'));
        const logoutBtn = buttons.find(b => b.textContent.trim().toLowerCase().includes('logout'));
        if (logoutBtn) { logoutBtn.click(); return true; }
        return false;
      });
      await this.sleep(2000);
      await this.takeScreenshot('after-logout');
      const url = this.page.url();
      if (!url.includes('/login') && !url.includes('/')) {
        logger.warn(`[${this.name}] Unexpected URL after logout: ${url}`);
      }
      logger.info(`[${this.name}] Logout test completed`);
    });
  }

  async testSessionPersistence() {
    await this.runTest('Session persistence', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(1000);
      await this.page.reload({ waitUntil: 'networkidle2' });
      await this.sleep(2000);
      const currentUrl = this.page.url();
      if (currentUrl.includes('/login')) {
        throw new Error('Session not persisted after page reload');
      }
      logger.info(`[${this.name}] Session persisted after reload`);
    });
  }

  async testPasswordReset() {
    await this.runTest('Password reset flow', async () => {
      await this.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await this.navigateTo('/reset-password');
      await this.page.waitForSelector('#resetEmail', { timeout: 10000 });
      await this.page.type('#resetEmail', config.testUsers.user1.email);
      await this.takeScreenshot('password-reset-form');
      await this.page.click('button[type="submit"]');
      await this.sleep(2000);
      await this.takeScreenshot('password-reset-submitted');
      logger.info(`[${this.name}] Password reset flow completed`);
    });
  }

  async testTokenValidation() {
    await this.runTest('Token validation', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(1000);
      const token = await this.page.evaluate(() => {
        for (const key of Object.keys(localStorage)) {
          const val = localStorage.getItem(key);
          if (val && val.startsWith('eyJ')) return val;
        }
        return null;
      });
      if (!token) {
        throw new Error('No JWT token found in localStorage after login');
      }
      logger.info(`[${this.name}] Token found: ${token.substring(0, 20)}...`);
      await this.navigateTo('/profile');
      await this.sleep(2000);
      const currentUrl = this.page.url();
      if (currentUrl.includes('/login')) {
        throw new Error('Redirected to login despite having valid token');
      }
      logger.info(`[${this.name}] Token validation successful`);
    });
  }
}

module.exports = AuthAgent;
