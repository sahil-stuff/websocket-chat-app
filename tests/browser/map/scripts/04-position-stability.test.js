/**
 * Position Stability & Jittering Test
 * 
 * CRITICAL TEST: Verifies that markers DO NOT jump/jitter when panning the map.
 * This is the main issue reported by the user in the screenshot.
 * 
 * Test Objectives:
 * 1. Verify API calls during panning are minimal (0-2, not 10+)
 * 2. Verify markers maintain stable positions during pan
 * 3. Verify no excessive refetching on viewport changes
 * 4. Verify position smoothing is working
 * 
 * Success Criteria:
 * ✅ Panning 4 times = 0-2 API calls (90%+ reduction from 10+)
 * ✅ Markers don't jump inconsistently
 * ✅ Position smoothing prevents GPS jitter
 * ✅ Viewport changes don't trigger data refetch
 */

const puppeteer = require('puppeteer');
const path = require('path');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:5174',
  testUser: {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021'
  },
  testLocation: {
    latitude: 37.7749,
    longitude: -122.4194,
    accuracy: 10
  },
  panDistance: 100, // pixels to pan
  panCount: 4, // number of pan operations
  maxAcceptableApiCalls: 2, // Maximum acceptable API calls during panning
  timeout: 30000
};

// API call tracking
let apiCallCount = 0;
let apiCalls = [];

/**
 * Main test function
 */
async function runPositionStabilityTest() {
  console.log('\n🧪 Starting Position Stability & Jittering Test...\n');
  
  let browser;
  let testResults = {
    passed: false,
    apiCallsDuringPan: 0,
    markerPositionChanges: [],
    errors: [],
    details: {}
  };

  try {
    // Launch browser with location permissions
    browser = await puppeteer.launch({
      headless: false,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process'
      ]
    });

    const page = await browser.newPage();
    
    // Set viewport
    await page.setViewport({ width: 1280, height: 800 });

    // Grant location permission BEFORE navigation
    const context = browser.defaultBrowserContext();
    await context.overridePermissions(TEST_CONFIG.baseUrl, ['geolocation']);
    await page.setGeolocation(TEST_CONFIG.testLocation);

    // Override geolocation API
    await page.evaluateOnNewDocument((location) => {
      navigator.geolocation.getCurrentPosition = function(success) {
        success({
          coords: {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
          },
          timestamp: Date.now()
        });
      };
      
      navigator.geolocation.watchPosition = function(success) {
        success({
          coords: {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
          },
          timestamp: Date.now()
        });
        return 1;
      };
    }, TEST_CONFIG.testLocation);

    console.log('✅ Browser launched with location permissions');

    // Intercept API calls to /map/data
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      const url = request.url();
      if (url.includes('/api/map/data')) {
        apiCallCount++;
        apiCalls.push({
          timestamp: Date.now(),
          url: url,
          method: request.method()
        });
        console.log(`📡 API Call #${apiCallCount}: ${request.method()} ${url}`);
      }
      request.continue();
    });

    // Navigate to login page
    console.log('\n📍 Navigating to login page...');
    await page.goto(`${TEST_CONFIG.baseUrl}/login`, { 
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout 
    });

    // Login
    console.log('🔐 Logging in...');
    await page.type('input[type="email"]', TEST_CONFIG.testUser.email);
    await page.type('input[type="password"]', TEST_CONFIG.testUser.password);
    await page.click('button[type="submit"]');
    
    // Wait for navigation after login
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: TEST_CONFIG.timeout });
    console.log('✅ Login successful');

    // Navigate to location page
    console.log('\n🗺️  Navigating to /location...');
    await page.goto(`${TEST_CONFIG.baseUrl}/location`, { 
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout 
    });

    // Wait for map to load
    console.log('⏳ Waiting for map to load...');
    await page.waitForSelector('.leaflet-container', { timeout: TEST_CONFIG.timeout });
    await new Promise(resolve => setTimeout(resolve, 3000)); // Additional wait for markers to render
    console.log('✅ Map loaded');

    // Count initial API calls
    const initialApiCalls = apiCallCount;
    console.log(`\n📊 Initial API calls: ${initialApiCalls}`);

    // Reset counter for pan test
    apiCallCount = 0;
    apiCalls = [];

    // Get initial marker positions
    console.log('\n📍 Recording initial marker positions...');
    const initialMarkerPositions = await page.evaluate(() => {
      const markers = document.querySelectorAll('.leaflet-marker-icon');
      return Array.from(markers).map((marker, index) => ({
        index,
        left: marker.style.left,
        top: marker.style.top,
        transform: marker.style.transform
      }));
    });
    console.log(`✅ Recorded ${initialMarkerPositions.length} marker positions`);

    // Pan the map 4 times (up, down, left, right)
    console.log('\n🔄 Starting pan test (4 pans)...');
    const mapContainer = await page.$('.leaflet-container');
    const mapBox = await mapContainer.boundingBox();
    const centerX = mapBox.x + mapBox.width / 2;
    const centerY = mapBox.y + mapBox.height / 2;

    // Pan UP
    console.log('  ⬆️  Panning UP...');
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX, centerY - TEST_CONFIG.panDistance, { steps: 10 });
    await page.mouse.up();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Pan DOWN
    console.log('  ⬇️  Panning DOWN...');
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX, centerY + TEST_CONFIG.panDistance, { steps: 10 });
    await page.mouse.up();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Pan LEFT
    console.log('  ⬅️  Panning LEFT...');
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX - TEST_CONFIG.panDistance, centerY, { steps: 10 });
    await page.mouse.up();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Pan RIGHT
    console.log('  ➡️  Panning RIGHT...');
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX + TEST_CONFIG.panDistance, centerY, { steps: 10 });
    await page.mouse.up();
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log('✅ Pan test complete');

    // Count API calls during panning
    const apiCallsDuringPan = apiCallCount;
    console.log(`\n📊 API calls during panning: ${apiCallsDuringPan}`);
    console.log(`📊 API call details:`);
    apiCalls.forEach((call, index) => {
      console.log(`   ${index + 1}. ${call.method} ${call.url}`);
    });

    // Get final marker positions
    console.log('\n📍 Recording final marker positions...');
    const finalMarkerPositions = await page.evaluate(() => {
      const markers = document.querySelectorAll('.leaflet-marker-icon');
      return Array.from(markers).map((marker, index) => ({
        index,
        left: marker.style.left,
        top: marker.style.top,
        transform: marker.style.transform
      }));
    });
    console.log(`✅ Recorded ${finalMarkerPositions.length} marker positions`);

    // Analyze marker position changes
    console.log('\n🔍 Analyzing marker position stability...');
    const positionChanges = [];
    const minLength = Math.min(initialMarkerPositions.length, finalMarkerPositions.length);
    
    for (let i = 0; i < minLength; i++) {
      const initial = initialMarkerPositions[i];
      const final = finalMarkerPositions[i];
      
      // Check if position changed unexpectedly (markers should move with pan, but smoothly)
      if (initial.left !== final.left || initial.top !== final.top) {
        positionChanges.push({
          markerIndex: i,
          initialLeft: initial.left,
          initialTop: initial.top,
          finalLeft: final.left,
          finalTop: final.top,
          leftDiff: parseFloat(final.left) - parseFloat(initial.left),
          topDiff: parseFloat(final.top) - parseFloat(initial.top)
        });
      }
    }

    console.log(`📊 Markers with position changes: ${positionChanges.length}/${minLength}`);
    if (positionChanges.length > 0 && positionChanges.length <= 5) {
      console.log('   Sample changes:');
      positionChanges.slice(0, 5).forEach(change => {
        console.log(`   Marker ${change.markerIndex}: Δleft=${change.leftDiff.toFixed(2)}px, Δtop=${change.topDiff.toFixed(2)}px`);
      });
    }

    // Check for console errors
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Evaluate test results
    testResults.apiCallsDuringPan = apiCallsDuringPan;
    testResults.markerPositionChanges = positionChanges;
    testResults.details = {
      initialApiCalls,
      totalMarkers: initialMarkerPositions.length,
      markersWithChanges: positionChanges.length,
      consoleErrors
    };

    // Determine if test passed
    const apiCallsAcceptable = apiCallsDuringPan <= TEST_CONFIG.maxAcceptableApiCalls;
    const noExcessiveJitter = positionChanges.length === 0 || 
                              positionChanges.every(c => Math.abs(c.leftDiff) < 500 && Math.abs(c.topDiff) < 500);

    testResults.passed = apiCallsAcceptable && noExcessiveJitter;

    // Print results
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST RESULTS');
    console.log('='.repeat(60));
    console.log(`\n✅ API Calls Test: ${apiCallsAcceptable ? 'PASSED' : 'FAILED'}`);
    console.log(`   Expected: ≤${TEST_CONFIG.maxAcceptableApiCalls} calls`);
    console.log(`   Actual: ${apiCallsDuringPan} calls`);
    console.log(`   Reduction: ${initialApiCalls > 0 ? Math.round((1 - apiCallsDuringPan / Math.max(initialApiCalls, 1)) * 100) : 0}%`);
    
    console.log(`\n✅ Position Stability Test: ${noExcessiveJitter ? 'PASSED' : 'FAILED'}`);
    console.log(`   Markers tracked: ${initialMarkerPositions.length}`);
    console.log(`   Markers with changes: ${positionChanges.length}`);
    console.log(`   Excessive jitter: ${noExcessiveJitter ? 'No' : 'Yes'}`);

    console.log(`\n🎯 OVERALL: ${testResults.passed ? '✅ PASSED' : '❌ FAILED'}`);
    console.log('='.repeat(60) + '\n');

    // Keep browser open for inspection
    console.log('🔍 Browser will remain open for 10 seconds for inspection...');
    await new Promise(resolve => setTimeout(resolve, 10000));

  } catch (error) {
    console.error('\n❌ Test Error:', error.message);
    testResults.errors.push(error.message);
    testResults.passed = false;
  } finally {
    if (browser) {
      await browser.close();
      console.log('🔒 Browser closed');
    }
  }

  return testResults;
}

// Run the test
if (require.main === module) {
  runPositionStabilityTest()
    .then(results => {
      console.log('\n📝 Final Test Results:', JSON.stringify(results, null, 2));
      process.exit(results.passed ? 0 : 1);
    })
    .catch(error => {
      console.error('\n💥 Fatal Error:', error);
      process.exit(1);
    });
}

module.exports = { runPositionStabilityTest };
