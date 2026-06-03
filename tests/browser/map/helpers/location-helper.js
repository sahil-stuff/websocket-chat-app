/**
 * Location Helper for Puppeteer Tests
 * Handles location permission and geolocation setup
 */

/**
 * Setup location permission and mock geolocation
 * Must be called BEFORE navigating to the page that requests location
 * 
 * @param {Browser} browser - Puppeteer browser instance
 * @param {Page} page - Puppeteer page instance
 * @param {string} baseUrl - Base URL of the application
 * @param {Object} coords - Coordinates {latitude, longitude}
 */
async function setupLocation(browser, page, baseUrl, coords = { latitude: 37.7749, longitude: -122.4194 }) {
  console.log('📍 Setting up location permission...');
  
  // Method 1: Override permissions at context level (BEFORE navigation)
  const context = browser.defaultBrowserContext();
  await context.overridePermissions(baseUrl, ['geolocation']);
  
  // Method 2: Set geolocation
  await page.setGeolocation(coords);
  
  // Method 3: Mock the geolocation API to always return our coordinates
  await page.evaluateOnNewDocument((coords) => {
    // Override navigator.geolocation
    navigator.geolocation.getCurrentPosition = function(success, error, options) {
      success({
        coords: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null
        },
        timestamp: Date.now()
      });
    };
    
    navigator.geolocation.watchPosition = function(success, error, options) {
      const id = Math.random();
      success({
        coords: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null
        },
        timestamp: Date.now()
      });
      return id;
    };
    
    navigator.geolocation.clearWatch = function(id) {
      // No-op
    };
  }, coords);
  
  console.log(`✅ Location set to: ${coords.latitude}, ${coords.longitude}`);
}

/**
 * Handle location permission dialog if it appears
 * This is a fallback in case the permission dialog still shows up
 * 
 * @param {Page} page - Puppeteer page instance
 */
async function handleLocationDialog(page) {
  try {
    // Wait for the "Allow" button in the browser's permission dialog
    // Note: This might not work in all browsers/versions
    await page.waitForSelector('button:has-text("Allow")', { timeout: 2000 });
    await page.click('button:has-text("Allow")');
    console.log('✅ Clicked Allow on location dialog');
  } catch (e) {
    // Dialog didn't appear or already handled
    console.log('ℹ️  No location dialog to handle');
  }
}

/**
 * Wait for map to be ready with location
 * 
 * @param {Page} page - Puppeteer page instance
 * @param {number} timeout - Timeout in milliseconds
 */
async function waitForMapReady(page, timeout = 15000) {
  console.log('⏳ Waiting for map to be ready...');
  
  // Wait for map container
  await page.waitForSelector('.leaflet-container', { timeout });
  
  // Wait for map to finish loading
  await page.waitForFunction(() => {
    const map = document.querySelector('.leaflet-container');
    return map && map._leaflet_id !== undefined;
  }, { timeout });
  
  // Wait a bit for markers to load
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  console.log('✅ Map is ready');
}

/**
 * Complete location setup workflow
 * Call this before navigating to the map page
 * 
 * @param {Browser} browser - Puppeteer browser instance
 * @param {Page} page - Puppeteer page instance
 * @param {string} baseUrl - Base URL of the application
 * @param {Object} coords - Coordinates {latitude, longitude}
 */
async function setupLocationComplete(browser, page, baseUrl, coords) {
  await setupLocation(browser, page, baseUrl, coords);
  // Location is now set up, navigate to map page after this
}

module.exports = {
  setupLocation,
  handleLocationDialog,
  waitForMapReady,
  setupLocationComplete
};
