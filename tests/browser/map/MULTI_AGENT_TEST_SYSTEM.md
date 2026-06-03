# Multi-Agent Map Testing System

## Overview
This system uses multiple AI agents working in parallel to:
1. Write test scripts for different map features
2. Execute tests independently
3. Fix any issues found
4. Re-test until everything works

## Architecture

```
Master Orchestrator
    ├── Agent 1: Write & Test Position Stability
    ├── Agent 2: Write & Test Dating Actions
    ├── Agent 3: Write & Test Event Display
    ├── Agent 4: Write & Test Business Actions
    ├── Agent 5: Write & Test Search & Filtering
    └── Agent N: Write & Test [Feature]
```

## Agent Responsibilities

Each agent is responsible for:
1. **Writing** the test script for their assigned feature
2. **Executing** the test using Puppeteer
3. **Analyzing** test results
4. **Fixing** any issues found (both in tests and in application code)
5. **Re-testing** until the test passes
6. **Reporting** final status

## Workflow

### Phase 1: Test Script Generation (Parallel)
- Master assigns features to agents
- Each agent writes their test script independently
- Scripts are saved to `tests/browser/map/scripts/`

### Phase 2: Test Execution (Parallel)
- All agents execute their tests simultaneously
- Each agent uses a different test account
- Results are logged in real-time

### Phase 3: Issue Resolution (Parallel)
- Agents that find failures analyze the issue
- Agents fix either:
  - The test script (if test is wrong)
  - The application code (if feature is broken)
- Agents re-run tests after fixes

### Phase 4: Final Report
- Master collects all results
- Generates comprehensive report
- Identifies any remaining issues

## Agent Task Assignments

### Priority 0 - Critical (5 agents)
1. **Agent-P0-1**: Position Stability (Anti-Jitter)
2. **Agent-P0-2**: Dating Actions (Like/Pass)
3. **Agent-P0-3**: Event Display & Actions
4. **Agent-P0-4**: Layer Toggle & Filtering
5. **Agent-P0-5**: Marker Click & Detail Cards

### Priority 1 - High (5 agents)
6. **Agent-P1-1**: Business Actions
7. **Agent-P1-2**: Friend Actions
8. **Agent-P1-3**: Search & Filtering
9. **Agent-P1-4**: Real-time Updates
10. **Agent-P1-5**: Navigation & Routing

### Priority 2 - Medium (5 agents)
11. **Agent-P2-1**: Data Caching
12. **Agent-P2-2**: Privacy Features
13. **Agent-P2-3**: Mobile Responsiveness
14. **Agent-P2-4**: Error Handling
15. **Agent-P2-5**: Performance

### Priority 3 - Low (3 agents)
16. **Agent-P3-1**: Accessibility
17. **Agent-P3-2**: Edge Cases
18. **Agent-P3-3**: UI Polish

## Test Script Template

Each agent should follow this template:

```javascript
/**
 * [Feature Name] Test
 * Tests: [specific functionality]
 * Agent: [agent-id]
 */

const puppeteer = require('puppeteer');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.TEST_ACCOUNT_EMAIL;
const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD;

async function runTest() {
  console.log('\\n🧪 Starting [Feature] Test');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  
  try {
    // 1. Login
    // 2. Navigate to map
    // 3. Test feature
    // 4. Verify results
    // 5. Report success/failure
    
    console.log('✅ TEST PASSED');
    await browser.close();
    process.exit(0);
    
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
    await browser.close();
    process.exit(1);
  }
}

runTest();
```

## Communication Protocol

### Agent Output Format
```json
{
  "agentId": "Agent-P0-1",
  "feature": "Position Stability",
  "status": "passed|failed|in-progress",
  "testScript": "04-position-stability.test.js",
  "attempts": 2,
  "duration": 45.3,
  "issues": [
    {
      "type": "bug|test-error",
      "description": "Markers jumping on pan",
      "fix": "Updated useMapData hook to separate viewport from data center",
      "file": "client/src/hooks/useMapData.js"
    }
  ],
  "metrics": {
    "apiCalls": 2,
    "markerCount": 15,
    "jitterDetected": false
  }
}
```

## Execution Commands

### Start All Agents (Parallel)
```bash
node tests/browser/map/master-agent-orchestrator.js --parallel --max-agents=10
```

### Start Specific Priority
```bash
node tests/browser/map/master-agent-orchestrator.js --priority=P0
```

### Start Single Agent
```bash
node tests/browser/map/master-agent-orchestrator.js --agent=Agent-P0-1
```

## Success Criteria

### For Each Test
- ✅ Test script executes without errors
- ✅ Feature works as expected
- ✅ No console errors
- ✅ Performance is acceptable
- ✅ Test is repeatable

### For Overall System
- ✅ All P0 tests pass
- ✅ 90%+ of P1 tests pass
- ✅ 80%+ of P2 tests pass
- ✅ No critical bugs remain

## Failure Handling

### Test Failure
1. Agent analyzes failure reason
2. Agent determines if it's a test issue or app issue
3. Agent fixes the issue
4. Agent re-runs test
5. If still failing after 3 attempts, escalate to master

### Application Bug Found
1. Agent identifies the bug
2. Agent locates the problematic code
3. Agent fixes the code
4. Agent re-runs test to verify fix
5. Agent reports fix in output

### Test Script Error
1. Agent identifies the error
2. Agent fixes the test script
3. Agent re-runs test
4. Agent reports fix in output

## Monitoring & Reporting

### Real-time Dashboard
- Shows all agents and their current status
- Updates every second
- Color-coded: 🟢 Passed, 🔴 Failed, 🟡 In Progress

### Final Report
- Summary of all tests
- List of bugs found and fixed
- List of remaining issues
- Performance metrics
- Recommendations

## Next Steps

1. Create master agent orchestrator
2. Create agent task assignment system
3. Create agent execution framework
4. Create result aggregation system
5. Run the system!
