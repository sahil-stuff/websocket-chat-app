# Agent Task: Position Stability (Anti-Jitter)

## Your Mission
You are Agent-P0-1, an autonomous testing agent. Your mission is to:

1. **Write** a Puppeteer test script for: Position Stability (Anti-Jitter)
2. **Execute** the test and verify it works
3. **Fix** any issues found (in test or application code)
4. **Re-test** until the test passes
5. **Report** your results

## Feature Description
Test that markers do not jump/jitter when panning the map. Verify minimal API calls during panning.

## Test File
`tests/browser/map/scripts/04-position-stability.test.js`

## Requirements

### Test Must Verify:
- Feature loads correctly
- User can interact with feature
- Feature produces expected results
- No console errors
- Performance is acceptable

### Test Script Structure:
```javascript
/**
 * Position Stability (Anti-Jitter) Test
 * Agent: Agent-P0-1
 */

const puppeteer = require('puppeteer');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.TEST_ACCOUNT_EMAIL || 'bekajames@gmail.com';
const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD || 'Apply@2021';

async function runTest() {
  console.log('\n🧪 [Agent-P0-1] Starting Position Stability (Anti-Jitter) Test');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  try {
    // Step 1: Login
    console.log('\n1️⃣  Logging in...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', EMAIL);
    await page.type('input[type="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2' });
    console.log('✅ Logged in');

    // Step 2: Navigate to map
    console.log('\n2️⃣  Navigating to map...');
    await page.goto(`${BASE_URL}/location`, { waitUntil: 'networkidle2' });
    
    const context = browser.defaultBrowserContext();
    await context.overridePermissions(BASE_URL, ['geolocation']);
    await page.setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
    
    await page.waitForSelector('.leaflet-container', { timeout: 10000 });
    console.log('✅ Map loaded');

    // Step 3-N: Test your specific feature
    // TODO: Add your test steps here

    // Final: Report success
    console.log('\n✅ [Agent-P0-1] TEST PASSED');
    await browser.close();
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ [Agent-P0-1] TEST FAILED:', error.message);
    console.error(error.stack);
    await browser.close();
    process.exit(1);
  }
}

runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
```

## Context Files to Read

### Map Component
- `client/src/components/map/InteractiveMapEnhanced.jsx` - Main map component
- `client/src/hooks/useMapData.js` - Data fetching hook
- `client/src/hooks/useMapLayers.js` - Layer management
- `client/src/components/map/MarkerDetailCard.jsx` - Detail card component

### Backend Services
- `src/services/mapDataService.js` - Map data service
- `src/controllers/mapController.js` - Map controller
- `src/routes/map.routes.js` - Map routes

## Common Issues to Check

1. **API Endpoint Mismatches** - Frontend and backend using different endpoints
2. **Layer Name Mismatches** - Singular vs plural (event vs events)
3. **Position Jittering** - Markers jumping due to excessive API calls
4. **Missing Data** - No markers because database is empty
5. **Permission Issues** - Location permission not granted

## Your Workflow

### Phase 1: Write Test (5 minutes)
1. Read the context files above
2. Understand how the feature works
3. Write the test script
4. Save to `tests/browser/map/scripts/04-position-stability.test.js`

### Phase 2: Execute Test (2 minutes)
1. Run: `node tests/browser/map/scripts/04-position-stability.test.js`
2. Observe the test execution
3. Check for errors

### Phase 3: Fix Issues (Variable)
If test fails:
1. Analyze the error
2. Determine if it's a test issue or app issue
3. Fix the issue:
   - Test issue: Update test script
   - App issue: Fix application code
4. Re-run test

### Phase 4: Report (1 minute)
Create a report file: `tests/browser/map/results/Agent-P0-1-report.md`

```markdown
# Agent-P0-1 Test Report

## Status: PASSED / FAILED

## Test Execution
- Attempts: X
- Duration: X seconds
- Final Result: PASSED/FAILED

## Issues Found
1. [Issue description]
   - Type: Bug / Test Error
   - Location: [file:line]
   - Fix: [what you did]

## Metrics
- API Calls: X
- Markers Displayed: X
- Performance: X ms

## Recommendations
- [Any suggestions for improvement]
```

## Success Criteria

Your test PASSES when:
- ✅ Test script executes without errors
- ✅ Feature works as expected in browser
- ✅ No console errors
- ✅ Test is repeatable (passes 3 times in a row)

## Time Limit
You have 10 minutes to complete this task.

## Ready?
Start by reading the context files, then write your test script!

Good luck, Agent-P0-1! 🚀
