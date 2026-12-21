# 🚀 Quick Start Guide - Dual-Browser Testing

## ⚡ TL;DR

Test your app with **2 users in 2 browsers** (Chrome + Firefox) simultaneously.

## 🎯 Quick Commands

### Run All Tests
```bash
# Headless mode (faster)
npm run test:browser

# Headed mode (see browsers)
TEST_HEADLESS=false npm run test:browser

# Debug mode (verbose logging)
TEST_LOG_LEVEL=debug npm run test:browser
```

### Before Running Tests
```bash
# 1. Start backend
node index.js

# 2. In another terminal, run tests
npm run test:browser
```

### View Results
```bash
# Open HTML report
open tests/browser/reports/summary.html

# Or on Linux
xdg-open tests/browser/reports/summary.html

# Check screenshots
ls tests/browser/reports/screenshots/

# View logs
tail -f tests/browser/logs/test-execution.log
```

## 📊 Test Users

- **User 1**: bekajames@gmail.com (Chrome)
- **User 2**: blackaevin@gmail.com (Firefox)
- **Password**: Apply@2021

## 📁 Important Files

### Documentation
- `tests/browser/DUAL_BROWSER_TESTING_GUIDE.md` - Full guide
- `DUAL_BROWSER_TESTING_COMPLETE.md` - Implementation details
- `IMPLEMENTATION_COMPLETE_SUMMARY.md` - Complete summary

### Code
- `tests/browser/utils/browser-manager.js` - Browser management
- `tests/browser/agents/multi-user-base-agent.js` - Multi-user testing
- `tests/browser/config/test-config.js` - Configuration

### Reports
- `tests/browser/reports/summary.html` - Visual report
- `tests/browser/reports/detailed-report.json` - JSON data
- `tests/browser/reports/screenshots/` - Test screenshots
- `tests/browser/logs/test-execution.log` - Execution logs

## 🧪 Test Agents

1. **AuthAgent** (7 tests) - Login/logout
2. **ChatAgent** (8 tests) - Messaging
3. **SocialAgent** (18 tests) - Friends, posts
4. **VoiceVideoAgent** (15 tests) - Calls
5. **MeetingsAgent** (20 tests) - Meetings
6. **DatingAgent** (17 tests) - Dating
7. **BusinessEventsAgent** (16 tests) - Events
8. **MapsLocationAgent** (17 tests) - Maps
9. **CommunitiesGroupsAgent** (16 tests) - Communities
10. **RealtimeAgent** (12 tests) - Real-time

**Total**: 146 tests

## 🔧 Configuration

Edit `tests/browser/config/test-config.js`:

```javascript
// Run tests in visible browsers
browser: { headless: false }

// Slow down actions (ms)
browser: { slowMo: 100 }

// Change parallel agents
parallel: { maxAgents: 3 }

// Disable screenshots
screenshots: { enabled: false }
```

## 🐛 Troubleshooting

### Tests Failing?
```bash
# 1. Check backend is running
curl http://localhost:4000/health

# 2. Check frontend is running
curl http://localhost:5173

# 3. Run in headed mode to see what's happening
TEST_HEADLESS=false npm run test:browser
```

### Firefox Not Found?
```bash
# Ubuntu/Debian
sudo apt-get install firefox

# macOS
brew install firefox

# Verify
which firefox
```

### Connection Refused?
```bash
# Check if backend is running
ps aux | grep "node index.js"

# Start backend
node index.js
```

## 📈 Performance Tips

### Faster Execution
```javascript
// In test-config.js
parallel: { maxAgents: 10 }  // More parallel agents
screenshots: { enabled: false }  // Disable screenshots
```

### Lower Resource Usage
```javascript
parallel: { maxAgents: 2 }  // Fewer parallel agents
```

## 🎨 Creating Multi-User Tests

```javascript
const MultiUserBaseAgent = require('./multi-user-base-agent');

class MyAgent extends MultiUserBaseAgent {
  async run() {
    // Login both users
    await this.loginBothUsers();
    
    // User1 action (Chrome)
    await this.navigateTo('user1', '/chat');
    await this.typeText('user1', '#message', 'Hello!');
    await this.clickElement('user1', '#send');
    
    // User2 receives (Firefox)
    await this.navigateTo('user2', '/chat');
    const received = await this.waitForText('user2', 'Hello!');
    
    if (!received) throw new Error('Message not received');
    
    return this.getSummary();
  }
}
```

## ✅ Verification Checklist

Before running tests:
- [ ] Backend running (`node index.js`)
- [ ] Frontend built (`cd client && npm run build`)
- [ ] Firefox installed (`which firefox`)
- [ ] Test users exist in database

## 📞 Quick Help

### View Test Status
```bash
# While tests are running
tail -f tests/browser/logs/test-execution.log
```

### Stop Tests
```bash
# Press Ctrl+C
# Browsers will auto-close
```

### Clean Up
```bash
# Remove old reports
rm -rf tests/browser/reports/*

# Remove old logs
rm -rf tests/browser/logs/*
```

## 🎯 Common Use Cases

### Test Real-Time Chat
```bash
node tests/browser/agents/chat-agent.js
```

### Test Voice/Video
```bash
node tests/browser/agents/voice-video-agent.js
```

### Test Meetings
```bash
node tests/browser/agents/meetings-agent.js
```

### Test All Real-Time Features
```bash
node tests/browser/agents/realtime-agent.js
```

## 📊 Expected Results

### Successful Run
```
✅ Total Tests: 146
✅ Passed: 146
✅ Failed: 0
✅ Pass Rate: 100%
✅ Duration: ~5-10 minutes
```

### Partial Failures
- Check screenshots in `tests/browser/reports/screenshots/`
- Review logs in `tests/browser/logs/test-execution.log`
- Run failed agent individually for debugging

## 🚀 Next Steps

1. **Run Tests**: `npm run test:browser`
2. **View Report**: Open `tests/browser/reports/summary.html`
3. **Fix Failures**: Check screenshots and logs
4. **Iterate**: Re-run specific agents as needed

---

**Ready to test?** Run `npm run test:browser` now! 🎉
