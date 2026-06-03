const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  // Login
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  await page.waitForSelector('#loginEmail');
  await page.type('#loginEmail', 'bekajames@gmail.com');
  await page.type('#loginPassword', 'Apply@2021');
  await page.click('button[type="submit"]');
  await page.waitForNavigation({ timeout: 15000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 3000));
  
  console.log('=== HOME PAGE ===');
  console.log('URL:', page.url());
  
  // Check for user-related elements
  const homeSelectors = [
    '[data-testid="user-menu"]',
    '.user-profile',
    'img[alt*="avatar"]',
    'img[alt*="Avatar"]',
    '[class*="sidebar"]',
    'nav',
    '[class*="nav"]',
  ];
  for (const sel of homeSelectors) {
    const el = await page.$(sel);
    console.log(sel + ':', el ? 'FOUND' : 'not found');
  }
  
  // Get body text snippet
  const bodyText = await page.evaluate(() => document.body.innerText.substring(0, 200));
  console.log('Body text:', bodyText);
  
  // Navigate to chat
  console.log('\n=== CHAT PAGE ===');
  await page.goto('http://localhost:5173/chat', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));
  console.log('URL:', page.url());
  
  const chatSelectors = [
    '[data-testid="chat-list"]',
    '.chat-list',
    '[class*="conversation"]',
    '[class*="chat-item"]',
    '[class*="ChatList"]',
    'aside',
    '[class*="sidebar"]',
  ];
  for (const sel of chatSelectors) {
    const el = await page.$(sel);
    console.log(sel + ':', el ? 'FOUND' : 'not found');
  }
  
  // Get all divs with meaningful classes
  const divClasses = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('div[class]'))
      .map(e => e.className)
      .filter(c => c.length > 5 && c.length < 100)
      .slice(0, 15);
  });
  console.log('Div classes:', divClasses);
  
  // Check friends page
  console.log('\n=== FRIENDS PAGE ===');
  await page.goto('http://localhost:5173/friends', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));
  const friendsText = await page.evaluate(() => document.body.innerText.substring(0, 300));
  console.log('Friends page text:', friendsText);
  
  const friendButtons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()).filter(t => t.length > 0);
  });
  console.log('Friend buttons:', friendButtons.slice(0, 15));
  
  await browser.close();
})().catch(e => console.error('Error:', e.message));
