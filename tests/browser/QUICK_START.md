# Quick Start Guide - Automated Testing System

## Prerequisites

1. **Backend running**: `node index.js` (port 4000)
2. **Frontend running**: `cd client && npm run dev` (port 5173)
3. **Puppeteer installed**: Already in package.json

## Running Tests

### 1. Full Test Suite (Recommended)
```bash
npm run test:browser
```

This will:
- Run all testing agents in parallel
- Test every feature of the app
- Generate comprehensive reports
- Take screenshots of failures
- Create HTML and JSON reports

### 2. Headed Mode (See Browser)
```bash
npm run test:browser:headed
```

Watch the tests run in real browser windows (slower but great for debugging).

### 3. Verbose Mode (Detailed Logs)
```bash
npm run test:browser:verbose
```

See detailed debug logs of every action.

### 4. Specific Agent Only
```bash
npm run test:browser:auth
```

Run only the authentication tests.

## Understanding the Output

### Console Output
```
[2026-05-04T10:30:00.000Z] [INFO ] Starting test execution...
[2026-05-04T10:30:01.000Z] [INFO ] [AuthAgent] ✅ PASS: Login with valid credentials
[2026-05-04T10:30:02.000Z] [INFO ] [AuthAgent] ✅ PASS: Login with invalid credentials
...
```

### Reports Location
- **HTML Report**: `tests/browser/reports/summary.html` (Open in browser)
- **JSON Report**: `tests/browser/reports/detailed-report.json`
- **Screenshots**: `tests/browser/reports/screenshots/`
- **Logs**: `tests/browser/logs/test-execution.log`

## Viewing Reports

### HTML Report (Best for Humans)
```bash
# Open in browser
open tests/browser/reports/summary.html
# or
xdg-open tests/browser/reports/summary.html
```

The HTML report shows:
- ✅ Total tests, pass/fail counts
- 📊 Visual progress bars
- 🎯 Per-agent breakdowns
- 📸 Screenshots (click to view)
- ⏱️ Execution times

### JSON Report (Best for CI/CD)
```bash
cat tests/browser/reports/detailed-report.json
```

## Test Coverage

### Currently Implemented
- ✅ **Authentication Agent** (7 tests)
  - Login with valid credentials
  - Login with invalid credentials
  - User registration
  - Logout
  - Session persistence
  - Password reset
  - Token validation

### Coming Soon (Framework Ready)
- 🔄 **Chat Agent** (15+ tests)
- 🔄 **Social Agent** (20+ tests)
- 🔄 **Voice/Video Agent** (15+ tests)
- 🔄 **Meetings Agent** (20+ tests)
- 🔄 **Dating Agent** (15+ tests)
- 🔄 **Business Agent** (10+ tests)
- 🔄 **Maps Agent** (15+ tests)
- 🔄 **Communities Agent** (15+ tests)
- 🔄 **Real-Time Agent** (10+ tests)

## Configuration

Edit `tests/browser/config/test-config.js` to customize:

```javascript
{
  baseURL: 'http://localhost:5173',  // Frontend URL
  apiURL: 'http://localhost:4000',   // Backend URL
  headless: true,                     // Run without UI
  parallel: {
    enabled: true,
    maxAgents: 5                      // Run 5 agents at once
  },
  screenshots: {
    enabled: true,
    onFailure: true                   // Screenshot on failure
  }
}
```

## Troubleshooting

### Tests Failing?

1. **Check backend is running**
   ```bash
   curl http://localhost:4000/api/health
   ```

2. **Check frontend is running**
   ```bash
   curl http://localhost:5173
   ```

3. **Check test user credentials**
   - User 1: bekajames@gmail.com / Apply@2021
   - User 2: blackaevin@gmail.com / Apply@2021

4. **View detailed logs**
   ```bash
   cat tests/browser/logs/test-execution.log
   ```

5. **Run in headed mode to see what's happening**
   ```bash
   npm run test:browser:headed
   ```

### Slow Execution?

1. **Reduce parallel agents**
   ```javascript
   // In test-config.js
   parallel: {
     maxAgents: 2  // Reduce from 5 to 2
   }
   ```

2. **Disable screenshots**
   ```javascript
   screenshots: {
     enabled: false
   }
   ```

3. **Run specific agent only**
   ```bash
   npm run test:browser:auth
   ```

### Flaky Tests?

1. **Increase timeouts**
   ```javascript
   timeouts: {
     navigation: 60000,  // Increase from 30000
     element: 20000      // Increase from 10000
   }
   ```

2. **Check network conditions**
   - Slow internet can cause timeouts
   - VPN can interfere with WebSocket

3. **Check for console errors**
   - Open HTML report
   - Look for JavaScript errors

## Adding New Tests

### 1. Create New Agent
```javascript
// tests/browser/agents/my-agent.js
const BaseAgent = require('./base-agent');

class MyAgent extends BaseAgent {
  constructor() {
    super('MyAgent');
  }

  async run() {
    await this.runTest('My test', async () => {
      // Test logic here
      await this.navigateTo('/my-page');
      await this.clickElement('#my-button');
      // ... assertions
    });
    
    return this.getSummary();
  }
}

module.exports = MyAgent;
```

### 2. Register Agent
```javascript
// In master-orchestrator.js
const MyAgent = require('./agents/my-agent');

registerAgents() {
  // ... existing agents
  this.agents.push(new MyAgent());
}
```

### 3. Run Tests
```bash
npm run test:browser
```

## CI/CD Integration

### GitHub Actions
```yaml
name: Browser Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm run test:browser
      - uses: actions/upload-artifact@v2
        with:
          name: test-reports
          path: tests/browser/reports/
```

### GitLab CI
```yaml
test:
  script:
    - npm install
    - npm run test:browser
  artifacts:
    paths:
      - tests/browser/reports/
```

## Best Practices

1. ✅ **Always run in incognito mode** (automatic)
2. ✅ **Use parallel execution** for speed
3. ✅ **Review HTML report** after each run
4. ✅ **Check screenshots** for visual issues
5. ✅ **Run full suite** before major releases
6. ✅ **Update tests** when features change
7. ✅ **Monitor execution time** for performance

## Support

- 📖 Full documentation: `tests/browser/TESTING_SYSTEM_OVERVIEW.md`
- 🐛 Issues: Check logs in `tests/browser/logs/`
- 📊 Reports: Check `tests/browser/reports/`
- ⚙️ Config: Edit `tests/browser/config/test-config.js`

## Next Steps

1. ✅ Run your first test: `npm run test:browser`
2. ✅ View the HTML report
3. ✅ Add more agents as needed
4. ✅ Integrate into CI/CD
5. ✅ Celebrate comprehensive test coverage! 🎉
