const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('Console error:', msg.text());
  });
  
  await page.goto('http://localhost:5173/register', { waitUntil: 'networkidle2' });
  await page.waitForSelector('input[name="email"]');
  
  const ts = Date.now();
  await page.type('input[name="name"]', 'Test User');
  await page.type('input[name="email"]', `test_${ts}@example.com`);
  await page.type('input[name="handle"]', `tester_${ts}`);
  await page.type('input[name="dateOfBirth"]', '2000-01-01');
  await page.type('input[name="password"]', 'TestPassword123!');
  await page.type('input[name="confirmPassword"]', 'TestPassword123!');
  
  const secAnswers = await page.$$('input[name^="securityAnswer"]');
  console.log('Security answer fields:', secAnswers.length);
  for (const ans of secAnswers) await ans.type('TestAnswer');
  
  // Check for security question selects
  const selects = await page.$$('select');
  console.log('Select elements:', selects.length);
  
  await page.click('button[type="submit"]');
  await new Promise(r => setTimeout(r, 5000));
  
  const url = page.url();
  console.log('URL after register:', url);
  
  const bodyText = await page.evaluate(() => document.body.innerText.substring(0, 500));
  console.log('Body:', bodyText);
  
  // Check for error messages
  const errors = await page.evaluate(() => {
    const errorEls = document.querySelectorAll('[class*="error"], [class*="Error"], .text-red-500, .text-red-400');
    return Array.from(errorEls).map(e => e.textContent.trim()).filter(t => t.length > 0);
  });
  console.log('Errors:', errors);
  
  await browser.close();
})().catch(e => console.error('Error:', e.message));
