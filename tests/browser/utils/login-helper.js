/**
 * Shared login helper for multi-user tests
 * Uses correct selectors from the actual login page
 */

const config = require('../config/test-config');

async function loginPage(page, email, password) {
  await page.goto(`${config.baseURL}/login`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#loginEmail', { timeout: 15000 });
  await page.type('#loginEmail', email);
  await page.type('#loginPassword', password);
  await page.click('button[type="submit"]');
  await page.waitForNavigation({ timeout: 15000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 2000));
  return !page.url().includes('/login');
}

module.exports = { loginPage };
