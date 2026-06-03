# Map Testing System - README

## Overview
Comprehensive testing system for the interactive map service using Puppeteer and multi-agent architecture.

## Location Permission Handling

### The Challenge
The map requires geolocation access, which normally triggers a browser permission dialog. In automated tests, we need to grant this permission programmatically.

### Our Solution
We use a **three-layer approach** to ensure location permission is granted:

#### Layer 1: Context-Level Permission Override
```javascript
const context = browser.defaultBrowserContext();
await context.overridePermissions(BASE_URL, ['geolocation']);
```
This grants permission at the browser context level BEFORE the page loads.

#### Layer 2: Geolocation Mock
```javascript
await page.setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
```
This sets the mock coordinates that will be returned by the geolocation API.

#### Layer 3: API Override
```javascript
await page.evaluateOnNewDocument((coords) => {
  navigator.geolocation.getCurrentPosition = function(success) {
    success({
      coords: {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: 10
      },
      timestamp: Date.now()
    });
  };
}, coords);
```
This overrides the geolocation API to always return our test coordinates.

### Why Three Layers?
- **Layer 1** prevents the permission dialog from appearing
- **Layer 2** provides coordinates to the browser
- **Layer 3** ensures the JavaScript API always works, even if layers 1-2 fail

### Testing Location Permission
Run this test first to verify location is working:
```bash
node tests/browser/map/scripts/01-location-permission.test.js
```

This test will:
1. Grant location permission
2. Navigate to the map
3. Verify geolocation API works
4. Check if user location marker appears
5. Take a screenshot for visual verification

## Test Structure

### Directory Layout
```
tests/browser/map/
├── README.md                          # This file
├── MAP_FEATURES_INVENTORY.md          # Complete list of features to test
├── MULTI_AGENT_TEST_SYSTEM.md         # Multi-agent architecture docs
├── master-agent-orchestrator.js       # Spawns sub-agents
├── test-orchestrator.js               # Runs tests in parallel
├── helpers/
│   └── location-helper.js             # Location permission helper
├── scripts/
│   ├── 01-location-permission.test.js # Location permission test
│   ├── 03-marker-display.test.js      # Marker display test
│   ├── 04-position-stability.test.js  # Anti-jitter test
│   ├── 08-dating-actions.test.js      # Dating actions test
│   └── [more tests...]
├── agent-prompts/
│   ├── Agent-P0-1.md                  # Agent task prompts
│   └── [more prompts...]
└── results/
    ├── location-permission-test.png   # Test screenshots
    └── [more results...]
```

## Running Tests

### Option 1: Run Single Test
```bash
# Test location permission
node tests/browser/map/scripts/01-location-permission.test.js

# Test position stability
node tests/browser/map/scripts/04-position-stability.test.js

# Test dating actions
node tests/browser/map/scripts/08-dating-actions.test.js
```

### Option 2: Run All Tests (Sequential)
```bash
node tests/browser/map/test-orchestrator.js
```

### Option 3: Run with Multi-Agent System
```bash
# Generate agent prompts
node tests/browser/map/master-agent-orchestrator.js --priority=P0_CRITICAL

# Then use Kiro sub-agents to execute tasks in parallel
```

## Test Accounts

The tests use these accounts:
- **Account 1**: bekajames@gmail.com / Apply@2021 (handle: hehe_beka)
- **Account 2**: blackaevin@gmail.com / Apply@2021 (handle: yo_aevin)

Both accounts should be at the same GPS coordinates for testing.

## Environment Variables

```bash
TEST_BASE_URL=http://localhost:5173
TEST_API_URL=http://localhost:4000
TEST_ACCOUNT_EMAIL=bekajames@gmail.com
TEST_ACCOUNT_PASSWORD=Apply@2021
TEST_TIMEOUT=120000
```

## Common Issues

### Issue 1: Location Permission Dialog Still Appears
**Symptom**: Browser shows "Allow location access?" dialog

**Solution**: 
1. Ensure `overridePermissions` is called BEFORE navigating to the page
2. Use the location helper: `setupLocationComplete(browser, page, BASE_URL, coords)`
3. Add `--disable-features=IsolateOrigins` to browser args

### Issue 2: Geolocation Returns Error
**Symptom**: `navigator.geolocation.getCurrentPosition` calls error callback

**Solution**:
1. Check that `setGeolocation` was called
2. Verify coordinates are valid (lat: -90 to 90, lng: -180 to 180)
3. Use the API override (Layer 3) as fallback

### Issue 3: User Location Marker Not Showing
**Symptom**: Map loads but no "You are here" marker

**Solution**:
1. Check if ghost mode is enabled (disables location sharing)
2. Verify the app is actually requesting location
3. Check browser console for geolocation errors

### Issue 4: Tests Fail with "Permission Denied"
**Symptom**: Tests fail with geolocation permission denied error

**Solution**:
1. Run the location permission test first: `01-location-permission.test.js`
2. Check if browser is in incognito mode (some permissions don't persist)
3. Try adding `--disable-web-security` to browser args (dev only!)

## Debugging

### Enable Verbose Logging
```javascript
page.on('console', msg => console.log('[Browser]', msg.text()));
page.on('request', req => console.log('→', req.method(), req.url()));
page.on('response', res => console.log('←', res.status(), res.url()));
```

### Take Screenshots
```javascript
await page.screenshot({ 
  path: 'debug-screenshot.png',
  fullPage: true 
});
```

### Check Geolocation Status
```javascript
const geoStatus = await page.evaluate(() => {
  return {
    supported: !!navigator.geolocation,
    permissions: navigator.permissions ? 'available' : 'not available'
  };
});
console.log('Geolocation status:', geoStatus);
```

## Success Criteria

A test PASSES when:
- ✅ No errors in test execution
- ✅ Feature works as expected
- ✅ No console errors in browser
- ✅ Screenshots show correct UI
- ✅ Test is repeatable (passes 3 times in a row)

## Next Steps

1. Run location permission test to verify setup
2. Run P0 critical tests (position stability, dating actions, events)
3. Fix any issues found
4. Run P1 and P2 tests
5. Generate final report

## Support

If tests are failing:
1. Check this README for common issues
2. Run `01-location-permission.test.js` to verify location works
3. Check browser console for errors
4. Review screenshots in `results/` directory
5. Check test output for specific error messages

## Contributing

When adding new tests:
1. Use the location helper for permission handling
2. Follow the test template in agent prompts
3. Add test to appropriate priority in `master-agent-orchestrator.js`
4. Document any new features tested in `MAP_FEATURES_INVENTORY.md`
