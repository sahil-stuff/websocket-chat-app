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
  
  // Navigate to chat
  await page.goto('http://localhost:5173/chat', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 3000));
  
  console.log('=== CHAT PAGE STRUCTURE ===');
  
  // Get all clickable elements
  const clickables = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a, button, [role="button"], [onclick]'))
      .map(e => ({ tag: e.tagName, text: e.textContent.trim().substring(0, 40), href: e.href || '', class: e.className.substring(0, 60) }))
      .filter(e => e.text.length > 0)
      .slice(0, 20);
  });
  console.log('Clickable elements:', JSON.stringify(clickables, null, 2));
  
  // Get all elements with data attributes
  const dataElements = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid], [data-id], [data-user]'))
      .map(e => ({ tag: e.tagName, testid: e.dataset.testid, id: e.dataset.id, text: e.textContent.trim().substring(0, 30) }))
      .slice(0, 20);
  });
  console.log('Data elements:', JSON.stringify(dataElements, null, 2));
  
  // Check for message input
  const inputs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('input, textarea'))
      .map(e => ({ tag: e.tagName, type: e.type, placeholder: e.placeholder, name: e.name, class: e.className.substring(0, 60) }));
  });
  console.log('Inputs:', JSON.stringify(inputs, null, 2));
  
  // Get page structure
  const structure = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    return main.innerHTML.substring(0, 2000);
  });
  console.log('Page HTML snippet:', structure.substring(0, 1000));
  
  await browser.close();
})().catch(e => console.error('Error:', e.message));
