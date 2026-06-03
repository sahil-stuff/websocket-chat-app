/**
 * Layer Toggle & Persistence Test
 * Agent: Agent-P0-4
 * Tests: Layer toggle functionality and localStorage persistence
 */

const puppeteer = require('puppeteer');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.TEST_ACCOUNT_EMAIL || 'bekajames@gmail.com';
const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD || 'Apply@2021';

async function runTest() {
  console.log('\n🧪 [Agent-P0-4] Starting Layer Toggle & Persistence Test');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  // Collect console errors
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    // Step 1: Login
    console.log('\n1️⃣  Logging in...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', EMAIL);
    await page.type('input[type="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2' });
    console.log('✅ Logged in');

    // Step 2: Navigate to map and grant location permission
    console.log('\n2️⃣  Navigating to map...');
    const context = browser.defaultBrowserContext();
    await context.overridePermissions(BASE_URL, ['geolocation']);
    await page.setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
    
    await page.goto(`${BASE_URL}/location`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.leaflet-container', { timeout: 10000 });
    console.log('✅ Map loaded');

    // Wait for layer pills to appear
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Step 3: Check initial localStorage state
    console.log('\n3️⃣  Checking initial localStorage...');
    const initialLayers = await page.evaluate(() => {
      const saved = localStorage.getItem('mapActiveLayers');
      return saved ? JSON.parse(saved) : null;
    });
    console.log('Initial layers in localStorage:', initialLayers);

    // Step 4: Find and count layer toggle buttons
    console.log('\n4️⃣  Finding layer toggle buttons...');
    const layerButtons = await page.$$('[class*="layer"][class*="pill"], [data-layer], button[aria-label*="layer"]');
    console.log(`Found ${layerButtons.length} potential layer buttons`);

    // Get all button text to identify layers
    const buttonInfo = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons
        .filter(btn => {
          const text = btn.textContent.toLowerCase();
          return text.includes('dating') || text.includes('event') || 
                 text.includes('business') || text.includes('friend') || 
                 text.includes('group');
        })
        .map(btn => ({
          text: btn.textContent,
          classes: btn.className,
          visible: btn.offsetParent !== null
        }));
    });
    console.log('Layer buttons found:', buttonInfo);

    // Step 5: Toggle a layer (Events)
    console.log('\n5️⃣  Toggling Events layer...');
    const eventsButtonClicked = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const eventsBtn = buttons.find(btn => 
        btn.textContent.toLowerCase().includes('event')
      );
      if (eventsBtn) {
        eventsBtn.click();
        return true;
      }
      return false;
    });

    if (!eventsButtonClicked) {
      throw new Error('Could not find Events layer button');
    }

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Step 6: Check localStorage after toggle
    console.log('\n6️⃣  Checking localStorage after toggle...');
    const layersAfterToggle = await page.evaluate(() => {
      const saved = localStorage.getItem('mapActiveLayers');
      return saved ? JSON.parse(saved) : null;
    });
    console.log('Layers after toggle:', layersAfterToggle);

    // Verify localStorage changed
    if (JSON.stringify(initialLayers) === JSON.stringify(layersAfterToggle)) {
      throw new Error('localStorage did not update after layer toggle');
    }
    console.log('✅ localStorage updated correctly');

    // Step 7: Toggle the layer back
    console.log('\n7️⃣  Toggling Events layer back...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const eventsBtn = buttons.find(btn => 
        btn.textContent.toLowerCase().includes('event')
      );
      if (eventsBtn) {
        eventsBtn.click();
      }
    });

    await new Promise(resolve => setTimeout(resolve, 1000));

    const layersAfterSecondToggle = await page.evaluate(() => {
      const saved = localStorage.getItem('mapActiveLayers');
      return saved ? JSON.parse(saved) : null;
    });
    console.log('Layers after second toggle:', layersAfterSecondToggle);

    // Step 8: Test persistence by reloading page
    console.log('\n8️⃣  Testing persistence - reloading page...');
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('.leaflet-container', { timeout: 10000 });
    await new Promise(resolve => setTimeout(resolve, 2000));

    const layersAfterReload = await page.evaluate(() => {
      const saved = localStorage.getItem('mapActiveLayers');
      return saved ? JSON.parse(saved) : null;
    });
    console.log('Layers after reload:', layersAfterReload);

    // Verify persistence
    if (JSON.stringify(layersAfterSecondToggle) !== JSON.stringify(layersAfterReload)) {
      throw new Error('Layer preferences did not persist after reload');
    }
    console.log('✅ Layer preferences persisted correctly');

    // Step 9: Check for console errors
    console.log('\n9️⃣  Checking for console errors...');
    if (consoleErrors.length > 0) {
      console.warn('⚠️  Console errors detected:', consoleErrors);
    } else {
      console.log('✅ No console errors');
    }

    // Step 10: Take screenshot
    await page.screenshot({ 
      path: 'tests/browser/map/results/05-layer-toggle-success.png',
      fullPage: true 
    });

    // Final: Report success
    console.log('\n✅ [Agent-P0-4] TEST PASSED');
    console.log('\n📊 Test Summary:');
    console.log(`   - Initial layers: ${JSON.stringify(initialLayers)}`);
    console.log(`   - After toggle: ${JSON.stringify(layersAfterToggle)}`);
    console.log(`   - After reload: ${JSON.stringify(layersAfterReload)}`);
    console.log(`   - Persistence: ✅ Working`);
    console.log(`   - Console errors: ${consoleErrors.length}`);
    
    await browser.close();
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ [Agent-P0-4] TEST FAILED:', error.message);
    console.error(error.stack);
    
    // Take failure screenshot
    try {
      await page.screenshot({ 
        path: 'tests/browser/map/results/05-layer-toggle-failure.png',
        fullPage: true 
      });
    } catch (e) {
      console.error('Could not take failure screenshot:', e.message);
    }
    
    await browser.close();
    process.exit(1);
  }
}

runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
