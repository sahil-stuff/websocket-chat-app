/**
 * Automated Browser Tests for Location Service Features
 * Using Puppeteer
 */

const puppeteer = require('puppeteer');

// Test configuration
const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:4000';

// Test accounts
const TEST_ACCOUNTS = {
  user1: {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka'
  },
  user2: {
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021',
    handle: 'yo_aevin'
  }
};

let browser;
let page;
let authToken;

/**
 * Setup: Launch browser and login
 */
async function setup() {
  console.log('🚀 Launching browser...');
  browser = await puppeteer.launch({
    headless: false, // Set to true for CI/CD
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1920, height: 1080 }
  });

  page = await browser.newPage();
  
  // Enable console logging from browser
  page.on('console', msg => {
    const type = msg.type();
    if (type === 'error') {
      console.log('❌ Browser Error:', msg.text());
    } else if (type === 'warning') {
      console.log('⚠️  Browser Warning:', msg.text());
    }
  });

  // Enable request/response logging
  page.on('response', response => {
    const status = response.status();
    const url = response.url();
    if (status >= 400) {
      console.log(`❌ HTTP ${status}: ${url}`);
    }
  });

  console.log('✅ Browser launched');
}

/**
 * Login to application
 */
async function login(account = TEST_ACCOUNTS.user1) {
  console.log(`\n🔐 Logging in as ${account.handle}...`);
  
  try {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    
    // Fill login form
    await page.waitForSelector('input[type="email"]', { timeout: 5000 });
    await page.type('input[type="email"]', account.email);
    await page.type('input[type="password"]', account.password);
    
    // Click login button
    await page.click('button[type="submit"]');
    
    // Wait for navigation
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
    
    // Get auth token from localStorage
    authToken = await page.evaluate(() => {
      return localStorage.getItem('token');
    });
    
    if (authToken) {
      console.log('✅ Login successful');
      return true;
    } else {
      console.log('❌ Login failed - no token');
      return false;
    }
  } catch (error) {
    console.log('❌ Login error:', error.message);
    return false;
  }
}

/**
 * Test 1: Event Creation
 */
async function testEventCreation() {
  console.log('\n📝 TEST 1: Event Creation');
  console.log('=' .repeat(50));
  
  try {
    // Navigate to create event page
    console.log('Navigating to /events/create...');
    await page.goto(`${BASE_URL}/events/create`, { waitUntil: 'networkidle2' });
    
    // Check if form exists
    const formExists = await page.$('form');
    if (!formExists) {
      console.log('❌ Event creation form not found');
      return false;
    }
    console.log('✅ Event creation form found');
    
    // Fill form
    console.log('Filling event form...');
    await page.type('input[name="title"]', 'Test Event - Automated');
    await page.type('textarea[name="description"]', 'This is an automated test event created by Puppeteer');
    
    // Set dates
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    
    await page.type('input[name="startDate"]', dateStr);
    await page.type('input[name="startTime"]', '14:00');
    await page.type('input[name="endDate"]', dateStr);
    await page.type('input[name="endTime"]', '16:00');
    
    // Set location (New York coordinates)
    await page.type('input[name="latitude"]', '40.7128');
    await page.type('input[name="longitude"]', '-74.0060');
    await page.type('input[name="locationAddress"]', '123 Test St, New York, NY');
    
    console.log('✅ Form filled');
    
    // Submit form
    console.log('Submitting form...');
    await page.click('button[type="submit"]');
    
    // Wait for navigation or success message
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Check for success (either navigation or toast)
    const currentUrl = page.url();
    const hasNavigated = currentUrl.includes('/events/') && !currentUrl.includes('/create');
    
    if (hasNavigated) {
      console.log('✅ Event created successfully (navigated to event page)');
      return true;
    } else {
      // Check for error messages
      const errorText = await page.evaluate(() => {
        const errors = document.querySelectorAll('[role="alert"], .error, .text-red-500');
        return Array.from(errors).map(el => el.textContent).join(', ');
      });
      
      if (errorText) {
        console.log('❌ Event creation failed:', errorText);
      } else {
        console.log('⚠️  Event creation status unclear');
      }
      return false;
    }
  } catch (error) {
    console.log('❌ Event creation test error:', error.message);
    return false;
  }
}

/**
 * Test 2: Event Discovery on Map
 */
async function testEventDiscovery() {
  console.log('\n🗺️  TEST 2: Event Discovery on Map');
  console.log('=' .repeat(50));
  
  try {
    // Navigate to map
    console.log('Navigating to map...');
    await page.goto(`${BASE_URL}/location`, { waitUntil: 'networkidle2' });
    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for map to load
    
    // Check if map exists
    const mapExists = await page.$('.leaflet-container, #map, [class*="map"]');
    if (!mapExists) {
      console.log('❌ Map container not found');
      return false;
    }
    console.log('✅ Map container found');
    
    // Check for event markers
    const eventMarkers = await page.evaluate(() => {
      // Look for event markers (various possible selectors)
      const markers = document.querySelectorAll(
        '[class*="event-marker"], [data-type="event"], .marker-event, [title*="Event"]'
      );
      return markers.length;
    });
    
    console.log(`Found ${eventMarkers} event marker(s)`);
    
    if (eventMarkers > 0) {
      console.log('✅ Events are showing on map');
      return true;
    } else {
      console.log('⚠️  No event markers found (may need to zoom/pan)');
      return false;
    }
  } catch (error) {
    console.log('❌ Event discovery test error:', error.message);
    return false;
  }
}

/**
 * Test 3: Dating Profile Cards
 */
async function testDatingProfiles() {
  console.log('\n💕 TEST 3: Dating Profile Cards');
  console.log('=' .repeat(50));
  
  try {
    // Navigate to map
    await page.goto(`${BASE_URL}/location`, { waitUntil: 'networkidle2' });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Look for dating profile markers
    const profileMarkers = await page.evaluate(() => {
      const markers = document.querySelectorAll(
        '[class*="dating-marker"], [data-type="dating"], .marker-dating, [class*="profile-marker"]'
      );
      return markers.length;
    });
    
    console.log(`Found ${profileMarkers} dating profile marker(s)`);
    
    if (profileMarkers > 0) {
      console.log('✅ Dating profiles are showing on map');
      
      // Try to click first marker
      const clicked = await page.evaluate(() => {
        const marker = document.querySelector(
          '[class*="dating-marker"], [data-type="dating"], .marker-dating, [class*="profile-marker"]'
        );
        if (marker) {
          marker.click();
          return true;
        }
        return false;
      });
      
      if (clicked) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Check if detail card appeared
        const cardVisible = await page.evaluate(() => {
          const card = document.querySelector(
            '[class*="detail-card"], [class*="profile-card"], .modal, [role="dialog"]'
          );
          return card !== null;
        });
        
        if (cardVisible) {
          console.log('✅ Profile detail card opened');
          
          // Check for avatar
          const hasAvatar = await page.evaluate(() => {
            const img = document.querySelector('img[alt*="avatar"], img[alt*="profile"], .avatar img');
            return img !== null;
          });
          
          if (hasAvatar) {
            console.log('✅ Avatar is displaying');
          } else {
            console.log('⚠️  Avatar not found in card');
          }
          
          return true;
        } else {
          console.log('⚠️  Detail card did not open');
          return false;
        }
      }
    } else {
      console.log('⚠️  No dating profile markers found');
      return false;
    }
  } catch (error) {
    console.log('❌ Dating profiles test error:', error.message);
    return false;
  }
}

/**
 * Test 4: Location Lock API
 */
async function testLocationLock() {
  console.log('\n🔒 TEST 4: Location Lock API');
  console.log('=' .repeat(50));
  
  try {
    if (!authToken) {
      console.log('❌ No auth token available');
      return false;
    }
    
    // Test lock endpoint
    console.log('Testing lock endpoint...');
    const lockResponse = await page.evaluate(async (apiUrl, token) => {
      try {
        const response = await fetch(`${apiUrl}/api/location/lock`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ reason: 'Automated test' })
        });
        return {
          status: response.status,
          ok: response.ok,
          data: await response.json()
        };
      } catch (error) {
        return { error: error.message };
      }
    }, API_URL, authToken);
    
    if (lockResponse.ok) {
      console.log('✅ Location locked successfully');
      
      // Test unlock endpoint
      console.log('Testing unlock endpoint...');
      const unlockResponse = await page.evaluate(async (apiUrl, token) => {
        try {
          const response = await fetch(`${apiUrl}/api/location/unlock`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          return {
            status: response.status,
            ok: response.ok,
            data: await response.json()
          };
        } catch (error) {
          return { error: error.message };
        }
      }, API_URL, authToken);
      
      if (unlockResponse.ok) {
        console.log('✅ Location unlocked successfully');
        return true;
      } else {
        console.log('❌ Unlock failed:', unlockResponse.status);
        return false;
      }
    } else {
      console.log('❌ Lock failed:', lockResponse.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Location lock test error:', error.message);
    return false;
  }
}

/**
 * Test 5: Business Promotions API
 */
async function testBusinessPromotions() {
  console.log('\n🏪 TEST 5: Business Promotions API');
  console.log('=' .repeat(50));
  
  try {
    if (!authToken) {
      console.log('❌ No auth token available');
      return false;
    }
    
    // Create test business
    console.log('Creating test business...');
    const createResponse = await page.evaluate(async (apiUrl, token) => {
      try {
        const response = await fetch(`${apiUrl}/api/businesses`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: 'Test Cafe - Automated',
            description: 'Automated test business',
            category: 'cafe',
            location: {
              coordinates: [-74.0060, 40.7128]
            },
            address: {
              formatted: '123 Test St, New York, NY'
            }
          })
        });
        return {
          status: response.status,
          ok: response.ok,
          data: await response.json()
        };
      } catch (error) {
        return { error: error.message };
      }
    }, API_URL, authToken);
    
    if (createResponse.ok && createResponse.data.data) {
      const businessId = createResponse.data.data._id;
      console.log('✅ Business created:', businessId);
      
      // Add promotion
      console.log('Adding promotion...');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      
      const promoResponse = await page.evaluate(async (apiUrl, token, businessId, startDate, endDate) => {
        try {
          const response = await fetch(`${apiUrl}/api/businesses/${businessId}/promotions`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              title: '50% Off - Automated Test',
              description: 'Test promotion',
              discountType: 'percentage',
              discountValue: 50,
              startDate: startDate,
              endDate: endDate
            })
          });
          return {
            status: response.status,
            ok: response.ok,
            data: await response.json()
          };
        } catch (error) {
          return { error: error.message };
        }
      }, API_URL, authToken, businessId, tomorrow.toISOString(), nextWeek.toISOString());
      
      if (promoResponse.ok) {
        console.log('✅ Promotion added successfully');
        return true;
      } else {
        console.log('❌ Promotion creation failed:', promoResponse.status);
        return false;
      }
    } else {
      console.log('❌ Business creation failed:', createResponse.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Business promotions test error:', error.message);
    return false;
  }
}

/**
 * Cleanup: Close browser
 */
async function cleanup() {
  console.log('\n🧹 Cleaning up...');
  if (browser) {
    await browser.close();
    console.log('✅ Browser closed');
  }
}

/**
 * Run all tests
 */
async function runTests() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 LOCATION SERVICE AUTOMATED TESTS');
  console.log('='.repeat(60));
  
  const results = {
    total: 0,
    passed: 0,
    failed: 0,
    tests: []
  };
  
  try {
    // Setup
    await setup();
    
    // Login
    const loginSuccess = await login();
    if (!loginSuccess) {
      console.log('\n❌ Login failed - cannot continue tests');
      await cleanup();
      return;
    }
    
    // Run tests
    const tests = [
      { name: 'Event Creation', fn: testEventCreation },
      { name: 'Event Discovery', fn: testEventDiscovery },
      { name: 'Dating Profiles', fn: testDatingProfiles },
      { name: 'Location Lock', fn: testLocationLock },
      { name: 'Business Promotions', fn: testBusinessPromotions }
    ];
    
    for (const test of tests) {
      results.total++;
      const passed = await test.fn();
      results.tests.push({ name: test.name, passed });
      if (passed) {
        results.passed++;
      } else {
        results.failed++;
      }
    }
    
    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${results.total}`);
    console.log(`✅ Passed: ${results.passed}`);
    console.log(`❌ Failed: ${results.failed}`);
    console.log(`Success Rate: ${((results.passed / results.total) * 100).toFixed(1)}%`);
    console.log('\nDetailed Results:');
    results.tests.forEach(test => {
      const icon = test.passed ? '✅' : '❌';
      console.log(`  ${icon} ${test.name}`);
    });
    console.log('='.repeat(60));
    
  } catch (error) {
    console.log('\n❌ Test suite error:', error.message);
  } finally {
    await cleanup();
  }
}

// Run tests
runTests().catch(console.error);
