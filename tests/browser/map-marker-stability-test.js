/**
 * Puppeteer test for map marker stability fix
 * Tests that markers don't jump when panning the map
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

async function testMarkerStability(page) {
  console.log('\n📍 Testing marker stability...');
  
  // Capture JavaScript errors
  const jsErrors = [];
  page.on('pageerror', error => {
    jsErrors.push(error.message);
    console.log('❌ JS Error:', error.message);
  });
  
  // Navigate to map
  await page.goto(`${BASE_URL}/map`, { waitUntil: 'networkidle0' });
  await sleep(5000); // Wait longer for map to load
  
  console.log('✅ Map loaded');
  
  // Check for JS errors
  if (jsErrors.length > 0) {
    console.log('⚠️  JavaScript errors detected:', jsErrors);
  }
  
  // Check if map container exists
  const mapExists = await page.$('.leaflet-container');
  if (!mapExists) {
    throw new Error('Map container not found!');
  }
  console.log('✅ Map container found');
  
  // Check what markers exist in the DOM
  const markerInfo = await page.evaluate(() => {
    const allDivs = document.querySelectorAll('div[class*="marker"]');
    const leafletMarkers = document.querySelectorAll('.leaflet-marker-pane > *');
    const markerIcons = document.querySelectorAll('.leaflet-marker-icon');
    
    return {
      allMarkerDivs: allDivs.length,
      leafletMarkerPaneChildren: leafletMarkers.length,
      markerIcons: markerIcons.length,
      markerPaneHTML: document.querySelector('.leaflet-marker-pane')?.innerHTML.substring(0, 500) || 'Not found'
    };
  });
  
  console.log('📊 Marker DOM info:', markerInfo);
  
  // If no markers with .leaflet-marker-icon, check for custom markers
  if (markerInfo.markerIcons === 0 && markerInfo.leafletMarkerPaneChildren > 0) {
    console.log('⚠️  Found markers in pane but without .leaflet-marker-icon class');
    console.log('   Using .leaflet-marker-pane > * selector instead');
    
    // Use alternative selector
    const markers = await page.$$('.leaflet-marker-pane > *');
    if (markers.length === 0) {
      throw new Error('No markers found in marker pane');
    }
    
    console.log(`✅ Found ${markers.length} markers using alternative selector`);
    return await testWithAlternativeSelector(page, markers);
  }
  
  // Wait for markers to appear (with longer timeout)
  try {
    await page.waitForSelector('.leaflet-marker-icon', { timeout: 15000 });
    console.log('✅ Markers found on map');
  } catch (error) {
    console.log('⚠️  No markers with .leaflet-marker-icon class found');
    throw new Error('Markers did not appear within 15 seconds');
  }
  
  // Get initial marker positions
  const initialPositions = await page.evaluate(() => {
    const markers = document.querySelectorAll('.leaflet-marker-icon');
    const positions = [];
    
    markers.forEach((marker, index) => {
      const rect = marker.getBoundingClientRect();
      positions.push({
        index,
        x: rect.left,
        y: rect.top,
        className: marker.className
      });
    });
    
    return positions;
  });
  
  console.log(`📊 Found ${initialPositions.length} markers`);
  console.log('📍 Initial positions:', initialPositions.slice(0, 3).map(p => `(${Math.round(p.x)}, ${Math.round(p.y)})`));
  
  // Get map container
  const mapContainer = await page.$('.leaflet-container');
  if (!mapContainer) {
    throw new Error('Map container not found');
  }
  
  // Simulate panning by dragging the map
  console.log('\n🖱️  Panning map 100px to the right...');
  
  const mapBox = await mapContainer.boundingBox();
  const startX = mapBox.x + mapBox.width / 2;
  const startY = mapBox.y + mapBox.height / 2;
  
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 100, startY, { steps: 10 });
  await page.mouse.up();
  
  await sleep(1000); // Wait for pan to complete
  
  // Get marker positions after pan
  const afterPanPositions = await page.evaluate(() => {
    const markers = document.querySelectorAll('.leaflet-marker-icon');
    const positions = [];
    
    markers.forEach((marker, index) => {
      const rect = marker.getBoundingClientRect();
      positions.push({
        index,
        x: rect.left,
        y: rect.top,
        className: marker.className
      });
    });
    
    return positions;
  });
  
  console.log('📍 After pan positions:', afterPanPositions.slice(0, 3).map(p => `(${Math.round(p.x)}, ${Math.round(p.y)})`));
  
  // Check console logs for refetch messages
  const consoleLogs = await page.evaluate(() => {
    return window.__testConsoleLogs || [];
  });
  
  // Analyze marker movement
  console.log('\n📊 Analyzing marker movement...');
  
  let stableMarkers = 0;
  let jumpedMarkers = 0;
  const tolerance = 5; // 5px tolerance for rounding errors
  
  for (let i = 0; i < Math.min(initialPositions.length, afterPanPositions.length); i++) {
    const initial = initialPositions[i];
    const afterPan = afterPanPositions[i];
    
    // Calculate movement
    const deltaX = afterPan.x - initial.x;
    const deltaY = afterPan.y - initial.y;
    
    // Expected: markers should move exactly 100px to the right (same as pan)
    const expectedDeltaX = 100;
    const expectedDeltaY = 0;
    
    const xDiff = Math.abs(deltaX - expectedDeltaX);
    const yDiff = Math.abs(deltaY - expectedDeltaY);
    
    if (xDiff <= tolerance && yDiff <= tolerance) {
      stableMarkers++;
    } else {
      jumpedMarkers++;
      console.log(`⚠️  Marker ${i} jumped: expected (${expectedDeltaX}, ${expectedDeltaY}), got (${Math.round(deltaX)}, ${Math.round(deltaY)})`);
    }
  }
  
  console.log(`\n✅ Stable markers: ${stableMarkers}/${initialPositions.length}`);
  console.log(`❌ Jumped markers: ${jumpedMarkers}/${initialPositions.length}`);
  
  // Check for refetch in console
  const pageContent = await page.content();
  
  // Get console logs
  const logs = [];
  page.on('console', msg => logs.push(msg.text()));
  
  // Pan again to trigger console logs
  await page.mouse.move(startX + 100, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 200, startY, { steps: 10 });
  await page.mouse.up();
  await sleep(1000);
  
  console.log('\n📝 Console logs:');
  logs.forEach(log => {
    if (log.includes('[useMapData]')) {
      console.log('  ', log);
    }
  });
  
  // Determine if fix is working
  const successRate = (stableMarkers / initialPositions.length) * 100;
  
  console.log('\n' + '='.repeat(60));
  if (successRate >= 90) {
    console.log('✅ FIX VERIFIED: Markers are stable when panning!');
    console.log(`   Success rate: ${successRate.toFixed(1)}%`);
    return true;
  } else {
    console.log('❌ FIX NOT WORKING: Markers still jumping when panning');
    console.log(`   Success rate: ${successRate.toFixed(1)}%`);
    return false;
  }
}

async function main() {
  console.log('🚀 Starting map marker stability test...\n');
  
  const browser = await puppeteer.launch({
    headless: false, // Set to true for CI/CD
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Capture console logs
    const consoleLogs = [];
    page.on('console', msg => {
      const text = msg.text();
      consoleLogs.push(text);
      if (text.includes('[useMapData]')) {
        console.log('📝', text);
      }
    });
    
    // Inject console log capture
    await page.evaluateOnNewDocument(() => {
      window.__testConsoleLogs = [];
      const originalLog = console.log;
      console.log = function(...args) {
        window.__testConsoleLogs.push(args.join(' '));
        originalLog.apply(console, args);
      };
    });
    
    await login(page);
    const success = await testMarkerStability(page);
    
    console.log('\n' + '='.repeat(60));
    console.log('Test completed!');
    console.log('='.repeat(60) + '\n');
    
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
