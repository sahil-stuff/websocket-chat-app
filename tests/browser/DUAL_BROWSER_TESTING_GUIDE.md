# Dual-Browser Testing System

## Overview

This testing system supports **simultaneous testing with 2 different users in 2 different browsers**:
- **User 1** (`bekajames@gmail.com`) → **Chrome**
- **User 2** (`blackaevin@gmail.com`) → **Firefox**

## Architecture

### Browser Manager
- **File**: `tests/browser/utils/browser-manager.js`
- **Features**:
  - Launches both Chrome and Firefox browsers
  - Manages multiple browser instances simultaneously
  - Creates isolated incognito contexts for each user
  - Tracks browser type for each page

### Base Agents

#### Single-User Agent
- **File**: `tests/browser/agents/base-agent.js`
- **Use**: Tests that don't require multi-user interaction
- **Browser**: Chrome (default)

#### Multi-User Agent
- **File**: `tests/browser/agents/multi-user-base-agent.js`
- **Use**: Tests that require real-time interaction between users
- **Browsers**: Chrome (user1) + Firefox (user2)
- **Features**:
  - Simultaneous login for both users
  - Parallel test execution
  - Per-user screenshots
  - Real-time interaction testing

## Test Configuration

### Test Users
```javascript
testUsers: {
  user1: {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka',
    browser: 'chrome',
  },
  user2: {
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021',
    handle: 'yo_aevin',
    browser: 'firefox',
  },
}
```

## Running Tests

### All Tests (Dual-Browser)
```bash
npm run test:browser
```

### Headed Mode (See Browsers)
```bash
npm run test:browser:headed
```

### Verbose Logging
```bash
npm run test:browser:verbose
```

### Specific Agent
```bash
node tests/browser/agents/realtime-agent.js
```

## Test Agents

### Single-User Agents (Chrome Only)
1. **AuthAgent** - Authentication flows
2. **SocialAgent** - Social features (friends, posts)
3. **DatingAgent** - Dating profile features
4. **BusinessEventsAgent** - Business events
5. **MapsLocationAgent** - Map and location features
6. **CommunitiesGroupsAgent** - Communities and groups

### Multi-User Agents (Chrome + Firefox)
1. **ChatAgent** - Real-time messaging
2. **VoiceVideoAgent** - Voice/video calls
3. **MeetingsAgent** - Meeting rooms
4. **RealtimeAgent** - Real-time updates and notifications

## Multi-User Test Example

```javascript
const MultiUserBaseAgent = require('./multi-user-base-agent');

class ChatAgent extends MultiUserBaseAgent {
  constructor() {
    super('ChatAgent');
  }

  async run() {
    // Login both users
    await this.runTest('Login both users', async () => {
      const success = await this.loginBothUsers();
      if (!success) throw new Error('Login failed');
    });

    // User1 sends message (Chrome)
    await this.runTest('User1 sends message', async () => {
      await this.navigateTo('user1', '/chat');
      await this.typeText('user1', '#message-input', 'Hello from Chrome!');
      await this.clickElement('user1', '#send-button');
    });

    // User2 receives message (Firefox)
    await this.runTest('User2 receives message', async () => {
      await this.navigateTo('user2', '/chat');
      const messageExists = await this.waitForText('user2', 'Hello from Chrome!');
      if (!messageExists) throw new Error('Message not received');
    });

    return this.getSummary();
  }
}
```

## Browser-Specific Features

### Chrome
- Full WebRTC support
- DevTools protocol
- Performance metrics
- Network throttling

### Firefox
- WebRTC support
- Gecko rendering engine
- Different JavaScript engine
- Cross-browser compatibility testing

## Debugging

### View Browser Windows
```bash
TEST_HEADLESS=false npm run test:browser
```

### Enable Debug Logging
```bash
TEST_LOG_LEVEL=debug npm run test:browser
```

### Screenshots
- Automatically captured on test failure
- Saved to: `tests/browser/reports/screenshots/`
- Includes browser type in filename

## Reports

### HTML Report
- **Location**: `tests/browser/reports/summary.html`
- **Features**:
  - Visual test results
  - Pass/fail statistics
  - Agent-by-agent breakdown
  - Screenshots embedded

### JSON Report
- **Location**: `tests/browser/reports/detailed-report.json`
- **Features**:
  - Machine-readable results
  - Full test details
  - Timestamps and durations
  - Error messages

### Console Report
- Real-time test execution
- Color-coded results
- Progress indicators
- Summary statistics

## Best Practices

### 1. Use Multi-User Agent for Real-Time Features
```javascript
// ✅ GOOD - Real-time chat testing
class ChatAgent extends MultiUserBaseAgent {
  // Tests with both Chrome and Firefox
}
```

### 2. Use Single-User Agent for Non-Interactive Features
```javascript
// ✅ GOOD - Profile editing
class ProfileAgent extends BaseAgent {
  // Tests with Chrome only
}
```

### 3. Always Login Both Users for Multi-User Tests
```javascript
await this.loginBothUsers(); // Logs in both simultaneously
```

### 4. Use Descriptive Test Names
```javascript
await this.runTest('User1 sends message and User2 receives in real-time', async () => {
  // Test logic
});
```

### 5. Take Screenshots on Important Steps
```javascript
await this.takeScreenshot('user1', 'message-sent');
await this.takeScreenshot('user2', 'message-received');
```

## Troubleshooting

### Firefox Not Launching
```bash
# Install Firefox support
npm install puppeteer --save-dev
```

### Connection Refused Errors
- Ensure backend server is running: `node index.js`
- Check `TEST_BASE_URL` in config

### Tests Timing Out
- Increase timeouts in `test-config.js`
- Check network conditions
- Verify selectors are correct

### Screenshots Not Saving
- Check `screenshots.enabled` in config
- Verify directory permissions
- Ensure disk space available

## Performance

### Parallel Execution
- Agents run in parallel (configurable)
- Max parallel agents: 5 (default)
- Reduces total test time

### Resource Usage
- Chrome: ~200MB RAM per instance
- Firefox: ~250MB RAM per instance
- Total: ~1GB RAM for full suite

## Future Enhancements

1. **Safari Support** - Add WebKit browser testing
2. **Mobile Browsers** - Test mobile Chrome/Firefox
3. **Video Recording** - Record test execution
4. **CI/CD Integration** - GitHub Actions workflow
5. **Performance Metrics** - Track page load times
6. **Accessibility Testing** - WCAG compliance checks

## Summary

This dual-browser testing system ensures:
- ✅ Real-time features work across browsers
- ✅ WebSocket events broadcast correctly
- ✅ UI renders consistently
- ✅ Cross-browser compatibility
- ✅ Multi-user interactions function properly

**Total Test Coverage**: 146 tests across 10 agents
**Browsers**: Chrome + Firefox
**Users**: 2 simultaneous users
**Execution**: Parallel with detailed reporting
