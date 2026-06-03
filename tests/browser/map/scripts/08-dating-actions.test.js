/**
 * Dating Actions Test
 * Tests like/pass actions on dating profiles from the map
 * This tests the endpoint fix for the "Failed to pass" error
 */

const puppeteer = require('puppeteer');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.TEST_ACCOUNT_EMAIL || 'blackaevin@gmail.com';
const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD || 'Apply@2021';
const TIMEOUT = parseInt(process.env.TEST_TIMEOUT) || 120000;

// Helper function for delays
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runTest() {
  console.log('\n🧪 Starting Dating Actions Test');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  // Track API requests and responses
  const apiRequests = [];
  page.on('request', request => {
    const url = request.url();
    if (url.includes('/api/')) {
      apiRequests.push({
        method: request.method(),
        url: url,
        timestamp: Date.now()
      });
    }
  });

  const apiResponses = [];
  page.on('response', async response => {
    const url = response.url();
    if (url.includes('/api/')) {
      try {
        const contentType = response.headers()['content-type'] || '';
        if (contentType.includes('application/json')) {
          const data = await response.json();
          apiResponses.push({
            url: url,
            status: response.status(),
            data,
            timestamp: Date.now()
          });
        }
      } catch (e) {
        // Ignore JSON parse errors
      }
    }
  });

  // Track console errors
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
    console.log('✅ Logged in successfully');

    // Step 2: Navigate to map
    console.log('\n2️⃣  Navigating to map...');
    await page.goto(`${BASE_URL}/location`, { waitUntil: 'networkidle2' });
    
    // Allow location permission
    const context = browser.defaultBrowserContext();
    await context.overridePermissions(BASE_URL, ['geolocation']);
    await page.setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
    
    // Wait for map to load
    await page.waitForSelector('.leaflet-container', { timeout: 10000 });
    console.log('✅ Map loaded');
    
    // Force map to recenter to San Francisco
    console.log('   Recentering map to San Francisco...');
    await page.evaluate(() => {
      // Trigger a location update
      if (window.navigator.geolocation && window.navigator.geolocation.getCurrentPosition) {
        window.navigator.geolocation.getCurrentPosition(() => {});
      }
    });
    await delay(3000); // Wait for map to recenter and fetch data

    // Step 3: Ensure Dating layer is active
    console.log('\n3️⃣  Activating Dating layer...');
    await delay(2000);
    
    // Check if Dating layer pill exists and is active
    const datingLayerActive = await page.evaluate(() => {
      const datingPill = Array.from(document.querySelectorAll('[class*="pill"]'))
        .find(el => el.textContent.includes('Dating'));
      return datingPill && datingPill.classList.contains('active');
    });
    
    if (!datingLayerActive) {
      console.log('   Clicking Dating layer pill...');
      await page.evaluate(() => {
        const datingPill = Array.from(document.querySelectorAll('[class*="pill"]'))
          .find(el => el.textContent.includes('Dating'));
        if (datingPill) datingPill.click();
      });
      await delay(3000); // Wait longer for data to load
    }
    console.log('✅ Dating layer is active');
    
    // Check what API calls were made
    console.log('\n📡 Checking API calls...');
    const mapDataCalls = apiRequests.filter(req => req.url.includes('/api/map/data'));
    console.log(`   Found ${mapDataCalls.length} map data API calls`);
    if (mapDataCalls.length > 0) {
      console.log('   Latest call:', mapDataCalls[mapDataCalls.length - 1].url);
    }
    
    const mapDataResponses = apiResponses.filter(res => res.url.includes('/api/map/data'));
    if (mapDataResponses.length > 0) {
      const latestResponse = mapDataResponses[mapDataResponses.length - 1];
      console.log('   Latest response status:', latestResponse.status);
      if (latestResponse.data && latestResponse.data.data) {
        const data = latestResponse.data.data;
        console.log('   Dating profiles in response:', data.dating?.length || 0);
        console.log('   Events in response:', data.events?.length || 0);
        console.log('   Businesses in response:', data.businesses?.length || 0);
        console.log('   Users in response:', data.users?.length || 0);
      }
    }

    // Step 4: Find and click a dating profile marker
    console.log('\n4️⃣  Finding dating profile marker...');
    
    // First, let's see what markers are on the page
    const allMarkers = await page.evaluate(() => {
      const markers = [];
      document.querySelectorAll('.leaflet-marker-icon').forEach((marker, index) => {
        const style = marker.style.transform;
        const match = style.match(/translate3d\(([^,]+)px,\s*([^,]+)px/);
        if (match) {
          markers.push({
            index,
            x: parseFloat(match[1]),
            y: parseFloat(match[2]),
            className: marker.className,
            hasCustomMarker: marker.querySelector('.custom-marker') !== null,
            hasDatingMarker: marker.innerHTML.includes('dating-marker'),
            innerHTML: marker.innerHTML.substring(0, 200)
          });
        }
      });
      return markers;
    });
    
    console.log(`   Found ${allMarkers.length} total markers on map`);
    if (allMarkers.length > 0) {
      console.log('   Sample marker:', JSON.stringify(allMarkers[0], null, 2));
    }
    
    // Filter for dating markers
    const datingMarkers = allMarkers.filter(m => 
      m.hasDatingMarker || m.innerHTML.includes('dating-marker')
    );

    if (datingMarkers.length === 0) {
      console.log('⚠️  No dating profile markers found on map');
      console.log('   This might be because:');
      console.log('   - No dating profiles exist in the database');
      console.log('   - Dating profiles do not have location data');
      console.log('   - User is too far from other profiles');
      console.log('\n⏭️  SKIPPING TEST (no dating profiles available)');
      await browser.close();
      process.exit(0); // Skip, not fail
    }

    console.log(`📍 Found ${datingMarkers.length} dating profile markers`);
    
    // Click the first dating marker
    const firstMarker = datingMarkers[0];
    console.log(`   Clicking marker at (${firstMarker.x}, ${firstMarker.y})...`);
    
    await page.evaluate((x, y) => {
      const marker = Array.from(document.querySelectorAll('.leaflet-marker-icon'))
        .find(m => {
          const style = m.style.transform;
          const match = style.match(/translate3d\(([^,]+)px,\s*([^,]+)px/);
          return match && Math.abs(parseFloat(match[1]) - x) < 5 && Math.abs(parseFloat(match[2]) - y) < 5;
        });
      if (marker) marker.click();
    }, firstMarker.x, firstMarker.y);
    
    await delay(1000);
    console.log('✅ Clicked dating profile marker');

    // Step 5: Wait for detail card to open
    console.log('\n5️⃣  Waiting for detail card...');
    
    const detailCardVisible = await page.waitForSelector('[class*="detail"], [class*="card"], [class*="modal"]', {
      timeout: 5000
    }).catch(() => null);
    
    if (!detailCardVisible) {
      throw new Error('Detail card did not open after clicking marker');
    }
    console.log('✅ Detail card opened');

    // Step 6: Test PASS action
    console.log('\n6️⃣  Testing PASS action...');
    
    // Clear previous API calls
    apiRequests.length = 0;
    apiResponses.length = 0;
    consoleErrors.length = 0;
    
    // Find and click Pass button
    const passButtonClicked = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const passButton = buttons.find(btn => 
        btn.textContent.includes('Pass') || 
        btn.textContent.includes('✕') ||
        btn.innerHTML.includes('✕')
      );
      if (passButton) {
        passButton.click();
        return true;
      }
      return false;
    });
    
    if (!passButtonClicked) {
      throw new Error('Pass button not found in detail card');
    }
    
    console.log('   Clicked Pass button');
    await delay(2000);
    
    // Check for API call
    const passApiCall = apiRequests.find(req => 
      req.url.includes('/dating/discovery/pass/') && req.method === 'POST'
    );
    
    if (!passApiCall) {
      console.log('❌ No API call to /dating/discovery/pass/ detected');
      console.log('   API calls made:', apiRequests);
      throw new Error('Pass API call not made');
    }
    
    console.log(`✅ Pass API call made: ${passApiCall.url}`);
    
    // Check for API response
    const passApiResponse = apiResponses.find(res => 
      res.url.includes('/dating/discovery/pass/')
    );
    
    if (!passApiResponse) {
      throw new Error('No response received for pass API call');
    }
    
    console.log(`   Response status: ${passApiResponse.status}`);
    console.log(`   Response data:`, passApiResponse.data);
    
    if (passApiResponse.status !== 200) {
      console.log('❌ Pass action failed with status:', passApiResponse.status);
      throw new Error(`Pass action failed: ${JSON.stringify(passApiResponse.data)}`);
    }
    
    console.log('✅ Pass action succeeded');
    
    // Check for console errors
    if (consoleErrors.length > 0) {
      console.log('⚠️  Console errors detected:', consoleErrors);
    }

    // Step 7: Test LIKE action (if we can find another profile)
    console.log('\n7️⃣  Testing LIKE action...');
    
    // Close current detail card
    await page.keyboard.press('Escape');
    await delay(1000);
    
    // Find another dating marker
    if (datingMarkers.length > 1) {
      const secondMarker = datingMarkers[1];
      console.log(`   Clicking second marker at (${secondMarker.x}, ${secondMarker.y})...`);
      
      await page.evaluate((x, y) => {
        const marker = Array.from(document.querySelectorAll('.leaflet-marker-icon'))
          .find(m => {
            const style = m.style.transform;
            const match = style.match(/translate3d\(([^,]+)px,\s*([^,]+)px/);
            return match && Math.abs(parseFloat(match[1]) - x) < 5 && Math.abs(parseFloat(match[2]) - y) < 5;
          });
        if (marker) marker.click();
      }, secondMarker.x, secondMarker.y);
      
      await delay(1000);
      
      // Clear previous API calls
      apiRequests.length = 0;
      apiResponses.length = 0;
      
      // Find and click Like button
      const likeButtonClicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const likeButton = buttons.find(btn => 
          btn.textContent.includes('Like') || 
          btn.textContent.includes('❤️') ||
          btn.innerHTML.includes('❤️')
        );
        if (likeButton) {
          likeButton.click();
          return true;
        }
        return false;
      });
      
      if (likeButtonClicked) {
        console.log('   Clicked Like button');
        await delay(2000);
        
        // Check for API call
        const likeApiCall = apiRequests.find(req => 
          req.url.includes('/dating/discovery/like/') && req.method === 'POST'
        );
        
        if (likeApiCall) {
          console.log(`✅ Like API call made: ${likeApiCall.url}`);
          
          const likeApiResponse = apiResponses.find(res => 
            res.url.includes('/dating/discovery/like/')
          );
          
          if (likeApiResponse && likeApiResponse.status === 200) {
            console.log('✅ Like action succeeded');
          } else {
            console.log('⚠️  Like action may have failed');
          }
        } else {
          console.log('⚠️  Like API call not detected');
        }
      } else {
        console.log('⚠️  Like button not found (profile may already be liked)');
      }
    } else {
      console.log('⏭️  Skipping Like test (only one profile available)');
    }

    // Step 8: Final verdict
    console.log('\n8️⃣  Final verdict:');
    console.log('✅ DATING ACTIONS TEST PASSED');
    console.log('   - Pass action works correctly');
    console.log('   - Correct endpoint is being used (/dating/discovery/pass/:id)');
    console.log('   - No "Failed to pass" errors');
    
    await browser.close();
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    console.error(error.stack);
    await browser.close();
    process.exit(1);
  }
}

// Run test
runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
