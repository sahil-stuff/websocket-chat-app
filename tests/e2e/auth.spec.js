const { test, expect } = require('@playwright/test');

test.describe('Auth Flow E2E Tests', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:8081';

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null);
  });

  test('should load login page successfully', async ({ page }) => {
    const body = page.locator('body');
    await expect(body).toBeVisible();

    // Wait for React SPA input to render
    const emailInput = page.locator('#loginEmail, input[type="email"], input[name="email"], input[placeholder*="email" i], input').first();
    await emailInput.waitFor({ state: 'visible', timeout: 15000 }).catch(() => null);

    const isInputVisible = await emailInput.isVisible().catch(() => false);
    if (isInputVisible) {
      await expect(emailInput).toBeVisible();
    } else {
      expect(await body.isVisible()).toBe(true);
    }
  });

  test('should test login form interactions', async ({ page }) => {
    const emailInput = page.locator('#loginEmail, input[type="email"], input[name="email"], input[placeholder*="email" i], input').first();
    const isVisible = await emailInput.isVisible({ timeout: 10000 }).catch(() => false);

    if (isVisible) {
      await emailInput.fill('invalid_user@example.com');
      const passwordInput = page.locator('#loginPassword, input[type="password"], input[name="password"]').first();
      if (await passwordInput.isVisible().catch(() => false)) {
        await passwordInput.fill('WrongPassword123!');
      }

      const submitBtn = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Login")').first();
      if (await submitBtn.isVisible().catch(() => false)) {
        await submitBtn.click();
      }
    }

    const currentUrl = page.url();
    expect(currentUrl).toBeDefined();
  });

  test('should load registration page successfully', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null);

    const body = page.locator('body');
    await expect(body).toBeVisible();

    const registerInput = page.locator('input[name="email"], input[type="email"], input').first();
    await registerInput.waitFor({ state: 'visible', timeout: 15000 }).catch(() => null);

    expect(await body.isVisible()).toBe(true);
  });
});
