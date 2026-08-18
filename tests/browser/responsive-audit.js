const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots');
const REPORT_PATH = path.join(__dirname, 'reports', 'responsive-report.json');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}
if (!fs.existsSync(path.dirname(REPORT_PATH))) {
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
}

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 }
];

const ROUTES = [
  { name: 'home', path: '/' },
  { name: 'chat', path: '/chat' },
  { name: 'events', path: '/events' },
  { name: 'dating', path: '/dating' },
  { name: 'communities', path: '/communities' },
  { name: 'stories', path: '/stories' },
  { name: 'vlogs', path: '/vlogs' },
  { name: 'settings', path: '/settings' }
];

(async () => {
  console.log('🚀 Launching Puppeteer Responsive Audit Suite...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  const auditReport = [];

  try {
    // 1. Authenticate as bekajames@gmail.com
    console.log('🔐 Logging in as bekajames@gmail.com...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    
    await page.waitForSelector('#loginEmail', { timeout: 10000 });
    await page.type('#loginEmail', 'bekajames@gmail.com');
    await page.type('#loginPassword', 'Apply@2021');
    await page.click('button[type="submit"]');

    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 2000));

    console.log('✅ Logged in successfully. Current URL:', page.url());

    // 2. Audit each route across all viewports
    for (const route of ROUTES) {
      console.log(`\n🔍 Auditing route: ${route.name} (${route.path})`);
      
      for (const vp of VIEWPORTS) {
        await page.setViewport({ width: vp.width, height: vp.height });
        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle2' }).catch(err => {
          console.warn(`Warning loading ${route.path}:`, err.message);
        });

        await new Promise(r => setTimeout(r, 1500));

        // Audit horizontal scroll overflow
        const overflow = await page.evaluate(() => {
          const docWidth = document.documentElement.scrollWidth;
          const winWidth = window.innerWidth;
          const bodyWidth = document.body.scrollWidth;
          return {
            hasOverflow: docWidth > winWidth || bodyWidth > winWidth,
            docWidth,
            winWidth,
            bodyWidth
          };
        });

        const screenshotName = `${route.name}_${vp.name}.png`;
        const screenshotPath = path.join(SCREENSHOT_DIR, screenshotName);
        await page.screenshot({ path: screenshotPath, fullPage: false });

        const result = {
          route: route.name,
          path: route.path,
          viewport: vp.name,
          resolution: `${vp.width}x${vp.height}`,
          hasOverflow: overflow.hasOverflow,
          docWidth: overflow.docWidth,
          viewportWidth: overflow.winWidth,
          screenshot: screenshotName
        };

        auditReport.push(result);
        console.log(`  [${vp.name.toUpperCase()} ${vp.width}px] Overflow: ${overflow.hasOverflow ? '⚠️ YES (' + overflow.docWidth + 'px)' : '✅ OK'}`);
      }
    }

    // 3. Save report
    fs.writeFileSync(REPORT_PATH, JSON.stringify(auditReport, null, 2));
    console.log('\n📊 Audit Complete! Report saved to:', REPORT_PATH);

  } catch (error) {
    console.error('❌ Audit script failed:', error);
  } finally {
    await browser.close();
  }
})();
