/**
 * Simplified test for map marker stability fix
 * Tests that panning doesn't trigger unnecessary refetches
 */

const puppeteer = require('puppeteer');

const BASE_URL = 'http://localhost:5174';
const TEST_USER = {
  email: 'bekajames@gmail.com',
  password: 'Apply@2021'
};

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function login(page) {
  console.log('🔐 Logging in...');
  
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('input[type="email"]', { timeout: 10000 });
  
  await page.type('input[type="email"]', TEST_USER.email);
  await page.type('input[type="password"]', TEST_USER.password);
  
  await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 })
  ]);
  
  console.log('✅ Logged in successfully');
}

async function testRefetchBehavior(page) {
  console.log('\n📍 Testing refetch behavior...');
  
  // Capture console logs
  const consoleLogs = [];
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('[useMapData]')) {
      consoleLogs.push(text);
      console.log('📝', text);
    }
  });
  
  // Navigate to map
  await page.goto(`${BASE_URL}/map`, { waitUntil: 'networkidle0' });
  await sleep(3000); // Wait for initial load
  
  console.log('✅ Map loaded');
  console.log(`📊 Initial console logs: ${consoleLogs.length} messages`);
  
  // Clear logs
  const initialLogCount = consoleLogs.length;
  consoleLogs.length = 0;
  
  // Get map container
  const mapContainer = await page.$('.leaflet-container');
  if (!mapContainer) {
    throw new Error('Map container not found');
  }
  
  console.log('\n🖱️  Test 1: Panning map (should NOT refetch)...');
  
  // Simulate panning by dragging the map
  const mapBox = await mapContainer.boundingBox();
  const startX = mapBox.x + mapBox.width / 2;
  const startY = mapBox.y + mapBox.height / 2;
  
  // Pan 1: Right
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 100, startY, { steps: 10 });
  await page.mouse.up();
  await sleep(1000);
  
  // Pan 2: Left
  await page.mouse.move(startX + 100, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY, { steps: 10 });
  await page.mouse.up();
  await sleep(1000);
  
  // Pan 3: Down
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + 100, { steps: 10 });
  await page.mouse.up();
  await sleep(1000);
  
  // Pan 4: Up
  await page.mouse.move(startX, startY + 100);
  await page.mouse.down();
  await page.mouse.move(startX, startY, { steps: 10 });
  await page.mouse.up();
  await sleep(1000);
  
  console.log(`\n📊 Console logs after panning: ${consoleLogs.length} messages`);
  
  // Count refetch messages
  const refetchLogs = consoleLogs.filter(log => 
    log.includes('Refetching') || log.includes('Fetching map data')
  );
  
  const cachedLogs = consoleLogs.filter(log => 
    log.includes('Using cached data')
  );
  
  console.log(`   - Refetch messages: ${refetchLogs.length}`);
  console.log(`   - Cached data messages: ${cachedLogs.length}`);
  
  // Analyze results
  console.log('\n' + '='.repeat(60));
  
  if (refetchLogs.length === 0 && cachedLogs.length > 0) {
    console.log('✅ FIX VERIFIED: No refetches during panning!');
    console.log('   Map is using cached data as expected.');
    console.log('   This means markers will stay stable.');
    return true;
  } else if (refetchLogs.length > 0) {
    console.log('❌ FIX NOT WORKING: Refetches detected during panning');
    console.log(`   Found ${refetchLogs.length} refetch(es) when there should be 0`);
    console.log('   Refetch logs:');
    refetchLogs.forEach(log => console.log('     ', log));
    return false;
  } else {
    console.log('⚠️  UNCLEAR: No refetch or cached messages detected');
    console.log('   All logs:', consoleLogs);
    return false;
  }
}

async function main() {
  console.log('🚀 Starting map refetch behavior test...\n');
  console.log('This test verifies that panning the map does NOT trigger data refetches.');
  console.log('If the fix is working, we should see "Using cached data" messages.\n');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    await login(page);
    const success = await testRefetchBehavior(page);
    
    console.log('\n' + '='.repeat(60));
    if (success) {
      console.log('✅ TEST PASSED: Fix is working correctly!');
      console.log('   Markers should now stay stable when panning.');
    } else {
      console.log('❌ TEST FAILED: Fix is not working as expected.');
    }
    console.log('='.repeat(60) + '\n');
    
    // Keep browser open for 5 seconds so you can see the result
    await sleep(5000);
    
    if (!success) {
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

// Run the test
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
