/**
 * Location Permission Test
 * Tests that location permission is granted and geolocation works
 * This is a prerequisite for all other map tests
 */

const puppeteer = require('puppeteer');
const { setupLocationComplete, waitForMapReady } = require('../helpers/location-helper');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.TEST_ACCOUNT_EMAIL || 'bekajames@gmail.com';
const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD || 'Apply@2021';

async function runTest() {
  console.log('\n🧪 Starting Location Permission Test');
  console.log('This test verifies that location permission is properly granted in Puppeteer\n');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process',
      '--enable-features=NetworkService',
      '--disable-blink-features=AutomationControlled'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  // Track console messages
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Geolocation') || text.includes('location') || text.includes('permission')) {
      console.log(`[Browser Console] ${text}`);
    }
  });

  try {
    // Step 1: Setup location BEFORE login
    console.log('1️⃣  Setting up location permission...');
    const testCoords = { latitude: 37.7749, longitude: -122.4194 }; // San Francisco
    await setupLocationComplete(browser, page, BASE_URL, testCoords);
    console.log('✅ Location permission configured');

    // Step 2: Login
    console.log('\n2️⃣  Logging in...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2', timeout: 30000 });
    
    await page.waitForSelector('input[type="email"]', { timeout: 10000 });
    await page.type('input[type="email"]', EMAIL);
    await page.type('input[type="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
    console.log('✅ Logged in');

    // Step 3: Navigate to map
    console.log('\n3️⃣  Navigating to map page...');
    await page.goto(`${BASE_URL}/location`, { waitUntil: 'networkidle2', timeout: 30000 });
    console.log('✅ Map page loaded');

    // Step 4: Check if location permission dialog appears
    console.log('\n4️⃣  Checking for location permission dialog...');
    await page.waitForTimeout(2000);
    
    // Check if there's a permission dialog
    const hasDialog = await page.evaluate(() => {
      // Check for common permission dialog elements
      const dialogTexts = ['Allow', 'Block', 'location', 'access your location'];
      const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
      return buttons.some(btn => 
        dialogTexts.some(text => btn.textContent.toLowerCase().includes(text.toLowerCase()))
      );
    });
    
    if (hasDialog) {
      console.log('⚠️  Location permission dialog detected!');
      console.log('   Attempting to click Allow...');
      
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
        const allowButton = buttons.find(btn => 
          btn.textContent.toLowerCase().includes('allow')
        );
        if (allowButton) {
          allowButton.click();
        }
      });
      
      await page.waitForTimeout(1000);
      console.log('✅ Clicked Allow button');
    } else {
      console.log('✅ No permission dialog (permission already granted)');
    }

    // Step 5: Wait for map to load
    console.log('\n5️⃣  Waiting for map to initialize...');
    await waitForMapReady(page);

    // Step 6: Verify geolocation is working
    console.log('\n6️⃣  Verifying geolocation is working...');
    
    const locationData = await page.evaluate(() => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve({ error: 'Geolocation not supported' });
          return;
        }
        
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              success: true,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy
            });
          },
          (error) => {
            resolve({
              error: error.message,
              code: error.code
            });
          },
          { timeout: 5000 }
        );
      });
    });
    
    console.log('📍 Geolocation result:', locationData);
    
    if (locationData.error) {
      throw new Error(`Geolocation failed: ${locationData.error}`);
    }
    
    if (!locationData.success) {
      throw new Error('Geolocation did not return success');
    }
    
    // Verify coordinates match what we set
    const latMatch = Math.abs(locationData.latitude - testCoords.latitude) < 0.01;
    const lngMatch = Math.abs(locationData.longitude - testCoords.longitude) < 0.01;
    
    if (!latMatch || !lngMatch) {
      console.log('⚠️  WARNING: Coordinates do not match expected values');
      console.log(`   Expected: ${testCoords.latitude}, ${testCoords.longitude}`);
      console.log(`   Got: ${locationData.latitude}, ${locationData.longitude}`);
    } else {
      console.log('✅ Coordinates match expected values');
    }

    // Step 7: Check if user location marker appears on map
    console.log('\n7️⃣  Checking for user location marker...');
    
    const hasUserMarker = await page.evaluate(() => {
      // Look for user location marker (usually has specific class or text)
      const markers = document.querySelectorAll('.leaflet-marker-icon');
      const tooltips = document.querySelectorAll('.leaflet-tooltip');
      
      // Check for "You are here" or similar text
      const hasYouAreHere = Array.from(tooltips).some(tooltip => 
        tooltip.textContent.includes('You are here') || 
        tooltip.textContent.includes('Your location')
      );
      
      return {
        markerCount: markers.length,
        hasYouAreHere
      };
    });
    
    console.log(`📍 Markers on map: ${hasUserMarker.markerCount}`);
    console.log(`📍 "You are here" marker: ${hasUserMarker.hasYouAreHere ? 'YES' : 'NO'}`);
    
    if (!hasUserMarker.hasYouAreHere) {
      console.log('⚠️  WARNING: User location marker not found');
      console.log('   This might indicate location is not being used by the app');
    } else {
      console.log('✅ User location marker is visible');
    }

    // Step 8: Take screenshot for verification
    console.log('\n8️⃣  Taking screenshot...');
    await page.screenshot({ 
      path: 'tests/browser/map/results/location-permission-test.png',
      fullPage: false
    });
    console.log('✅ Screenshot saved to: tests/browser/map/results/location-permission-test.png');

    // Final verdict
    console.log('\n' + '='.repeat(80));
    console.log('✅ LOCATION PERMISSION TEST PASSED');
    console.log('='.repeat(80));
    console.log('\nSummary:');
    console.log('  ✅ Location permission granted');
    console.log('  ✅ Geolocation API working');
    console.log(`  ✅ Coordinates: ${locationData.latitude}, ${locationData.longitude}`);
    console.log(`  ✅ Map loaded with ${hasUserMarker.markerCount} markers`);
    console.log('  ✅ Ready for other map tests');
    console.log('='.repeat(80) + '\n');
    
    await browser.close();
    process.exit(0);
    
  } catch (error) {
    console.error('\n' + '='.repeat(80));
    console.error('❌ LOCATION PERMISSION TEST FAILED');
    console.error('='.repeat(80));
    console.error('\nError:', error.message);
    console.error('\nThis means:');
    console.error('  - Location permission was not granted');
    console.error('  - OR geolocation API is not working');
    console.error('  - OR map failed to load');
    console.error('\nAll other map tests will fail without location access!');
    console.error('='.repeat(80) + '\n');
    console.error(error.stack);
    
    // Take error screenshot
    try {
      await page.screenshot({ 
        path: 'tests/browser/map/results/location-permission-test-ERROR.png',
        fullPage: true
      });
      console.error('\n📸 Error screenshot saved to: tests/browser/map/results/location-permission-test-ERROR.png\n');
    } catch (e) {
      // Ignore screenshot errors
    }
    
    await browser.close();
    process.exit(1);
  }
}

// Run test
runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
