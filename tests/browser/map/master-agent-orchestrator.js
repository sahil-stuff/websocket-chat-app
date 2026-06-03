#!/usr/bin/env node

/**
 * Master Agent Orchestrator
 * Spawns multiple AI sub-agents to write and execute map tests in parallel
 * Each agent is responsible for writing, testing, fixing, and verifying their assigned feature
 */

const fs = require('fs').promises;
const path = require('path');

// Agent task assignments
const AGENT_TASKS = {
  'P0_CRITICAL': [
    {
      id: 'Agent-P0-1',
      feature: 'Position Stability (Anti-Jitter)',
      description: 'Test that markers do not jump/jitter when panning the map. Verify minimal API calls during panning.',
      testFile: '04-position-stability.test.js',
      priority: 'P0',
      estimatedTime: '10 minutes'
    },
    {
      id: 'Agent-P0-2',
      feature: 'Dating Actions (Like/Pass)',
      description: 'Test like and pass actions on dating profiles from map. Verify correct endpoints are used.',
      testFile: '08-dating-actions.test.js',
      priority: 'P0',
      estimatedTime: '8 minutes'
    },
    {
      id: 'Agent-P0-3',
      feature: 'Event Display & Layer',
      description: 'Test that events layer shows event markers correctly. Verify layer name mismatch is fixed.',
      testFile: '03-marker-display.test.js',
      priority: 'P0',
      estimatedTime: '7 minutes'
    },
    {
      id: 'Agent-P0-4',
      feature: 'Layer Toggle & Persistence',
      description: 'Test toggling layers on/off. Verify layer preferences persist to localStorage.',
      testFile: '05-layer-toggle.test.js',
      priority: 'P0',
      estimatedTime: '6 minutes'
    },
    {
      id: 'Agent-P0-5',
      feature: 'Marker Click & Detail Cards',
      description: 'Test clicking markers opens detail cards. Verify cards display correct information.',
      testFile: '06-marker-interaction.test.js',
      priority: 'P0',
      estimatedTime: '8 minutes'
    }
  ],
  'P1_HIGH': [
    {
      id: 'Agent-P1-1',
      feature: 'Business Actions',
      description: 'Test navigate, call, and website actions for businesses.',
      testFile: '14-business-actions.test.js',
      priority: 'P1',
      estimatedTime: '7 minutes'
    },
    {
      id: 'Agent-P1-2',
      feature: 'Friend Actions',
      description: 'Test message, navigate, and profile view actions for friends.',
      testFile: '15-friend-actions.test.js',
      priority: 'P1',
      estimatedTime: '7 minutes'
    },
    {
      id: 'Agent-P1-3',
      feature: 'Search & Filtering',
      description: 'Test search functionality and filtering by distance, category, age.',
      testFile: '10-search-filtering.test.js',
      priority: 'P1',
      estimatedTime: '8 minutes'
    },
    {
      id: 'Agent-P1-4',
      feature: 'Real-time Updates',
      description: 'Test WebSocket connection and real-time location/status updates.',
      testFile: '11-realtime-updates.test.js',
      priority: 'P1',
      estimatedTime: '10 minutes'
    },
    {
      id: 'Agent-P1-5',
      feature: 'Navigation & Routing',
      description: 'Test route display, ETA calculation, and navigation to markers.',
      testFile: '12-navigation-routing.test.js',
      priority: 'P1',
      estimatedTime: '8 minutes'
    }
  ],
  'P2_MEDIUM': [
    {
      id: 'Agent-P2-1',
      feature: 'Data Caching',
      description: 'Test that map data is cached and cache expires correctly.',
      testFile: '13-data-caching.test.js',
      priority: 'P2',
      estimatedTime: '7 minutes'
    },
    {
      id: 'Agent-P2-2',
      feature: 'Privacy Features',
      description: 'Test ghost mode and location sharing toggle.',
      testFile: '16-privacy-features.test.js',
      priority: 'P2',
      estimatedTime: '6 minutes'
    },
    {
      id: 'Agent-P2-3',
      feature: 'Mobile Responsiveness',
      description: 'Test mobile layout, touch gestures, and bottom sheet.',
      testFile: '17-mobile-responsive.test.js',
      priority: 'P2',
      estimatedTime: '8 minutes'
    },
    {
      id: 'Agent-P2-4',
      feature: 'Error Handling',
      description: 'Test network errors, timeouts, and retry logic.',
      testFile: '18-error-handling.test.js',
      priority: 'P2',
      estimatedTime: '7 minutes'
    },
    {
      id: 'Agent-P2-5',
      feature: 'Event RSVP Actions',
      description: 'Test RSVP going/interested actions for events.',
      testFile: '09-event-actions.test.js',
      priority: 'P2',
      estimatedTime: '7 minutes'
    }
  ]
};

class MasterOrchestrator {
  constructor() {
    this.agents = new Map();
    this.results = [];
    this.startTime = Date.now();
  }

  /**
   * Main execution method
   */
  async run(options = {}) {
    const {
      priorities = ['P0_CRITICAL', 'P1_HIGH', 'P2_MEDIUM'],
      maxParallelAgents = 5,
      agentId = null
    } = options;

    console.log('\n' + '='.repeat(80));
    console.log('🤖 MASTER AGENT ORCHESTRATOR - MAP TESTING SYSTEM');
    console.log('='.repeat(80));
    console.log('\n📋 Configuration:');
    console.log(`   Priorities: ${priorities.join(', ')}`);
    console.log(`   Max Parallel Agents: ${maxParallelAgents}`);
    console.log(`   Mode: ${agentId ? 'Single Agent' : 'Multi-Agent'}`);
    console.log('\n' + '='.repeat(80) + '\n');

    // Collect tasks
    const tasks = [];
    priorities.forEach(priority => {
      if (AGENT_TASKS[priority]) {
        AGENT_TASKS[priority].forEach(task => {
          if (!agentId || task.id === agentId) {
            tasks.push(task);
          }
        });
      }
    });

    console.log(`📊 Total tasks: ${tasks.length}\n`);

    // Create agent prompts
    const agentPrompts = tasks.map(task => this.createAgentPrompt(task));

    // Save agent prompts to files
    await this.saveAgentPrompts(agentPrompts);

    // Print instructions for user
    this.printInstructions(tasks, maxParallelAgents);

    return 0;
  }

  /**
   * Create prompt for a sub-agent
   */
  createAgentPrompt(task) {
    return {
      agentId: task.id,
      feature: task.feature,
      promptFile: `agent-prompts/${task.id}.md`,
      prompt: `# Agent Task: ${task.feature}

## Your Mission
You are ${task.id}, an autonomous testing agent. Your mission is to:

1. **Write** a Puppeteer test script for: ${task.feature}
2. **Execute** the test and verify it works
3. **Fix** any issues found (in test or application code)
4. **Re-test** until the test passes
5. **Report** your results

## Feature Description
${task.description}

## Test File
\`tests/browser/map/scripts/${task.testFile}\`

## Requirements

### Test Must Verify:
- Feature loads correctly
- User can interact with feature
- Feature produces expected results
- No console errors
- Performance is acceptable

### Test Script Structure:
\`\`\`javascript
/**
 * ${task.feature} Test
 * Agent: ${task.id}
 */

const puppeteer = require('puppeteer');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.TEST_ACCOUNT_EMAIL || 'bekajames@gmail.com';
const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD || 'Apply@2021';

async function runTest() {
  console.log('\\n🧪 [${task.id}] Starting ${task.feature} Test');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  try {
    // Step 1: Login
    console.log('\\n1️⃣  Logging in...');
    await page.goto(\`\${BASE_URL}/login\`, { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', EMAIL);
    await page.type('input[type="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2' });
    console.log('✅ Logged in');

    // Step 2: Navigate to map
    console.log('\\n2️⃣  Navigating to map...');
    await page.goto(\`\${BASE_URL}/location\`, { waitUntil: 'networkidle2' });
    
    const context = browser.defaultBrowserContext();
    await context.overridePermissions(BASE_URL, ['geolocation']);
    await page.setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
    
    await page.waitForSelector('.leaflet-container', { timeout: 10000 });
    console.log('✅ Map loaded');

    // Step 3-N: Test your specific feature
    // TODO: Add your test steps here

    // Final: Report success
    console.log('\\n✅ [${task.id}] TEST PASSED');
    await browser.close();
    process.exit(0);
    
  } catch (error) {
    console.error('\\n❌ [${task.id}] TEST FAILED:', error.message);
    console.error(error.stack);
    await browser.close();
    process.exit(1);
  }
}

runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
\`\`\`

## Context Files to Read

### Map Component
- \`client/src/components/map/InteractiveMapEnhanced.jsx\` - Main map component
- \`client/src/hooks/useMapData.js\` - Data fetching hook
- \`client/src/hooks/useMapLayers.js\` - Layer management
- \`client/src/components/map/MarkerDetailCard.jsx\` - Detail card component

### Backend Services
- \`src/services/mapDataService.js\` - Map data service
- \`src/controllers/mapController.js\` - Map controller
- \`src/routes/map.routes.js\` - Map routes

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
4. Save to \`tests/browser/map/scripts/${task.testFile}\`

### Phase 2: Execute Test (2 minutes)
1. Run: \`node tests/browser/map/scripts/${task.testFile}\`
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
Create a report file: \`tests/browser/map/results/${task.id}-report.md\`

\`\`\`markdown
# ${task.id} Test Report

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
\`\`\`

## Success Criteria

Your test PASSES when:
- ✅ Test script executes without errors
- ✅ Feature works as expected in browser
- ✅ No console errors
- ✅ Test is repeatable (passes 3 times in a row)

## Time Limit
You have ${task.estimatedTime} to complete this task.

## Ready?
Start by reading the context files, then write your test script!

Good luck, ${task.id}! 🚀
`
    };
  }

  /**
   * Save agent prompts to files
   */
  async saveAgentPrompts(prompts) {
    const promptsDir = path.join(__dirname, 'agent-prompts');
    await fs.mkdir(promptsDir, { recursive: true });

    for (const { agentId, promptFile, prompt } of prompts) {
      const filePath = path.join(__dirname, promptFile);
      await fs.writeFile(filePath, prompt);
      console.log(`📝 Created prompt for ${agentId}: ${promptFile}`);
    }

    console.log(`\n✅ Created ${prompts.length} agent prompts\n`);
  }

  /**
   * Print instructions for user
   */
  printInstructions(tasks, maxParallelAgents) {
    console.log('\n' + '='.repeat(80));
    console.log('📖 INSTRUCTIONS FOR RUNNING MULTI-AGENT TESTS');
    console.log('='.repeat(80));
    console.log('\n🤖 Agent prompts have been created in: tests/browser/map/agent-prompts/');
    console.log('\n📋 To execute the tests, you have two options:\n');

    console.log('Option 1: Use Kiro Sub-Agents (Recommended)');
    console.log('-'.repeat(80));
    console.log('Open multiple Kiro instances and assign each agent:');
    console.log('');
    tasks.slice(0, maxParallelAgents).forEach((task, index) => {
      console.log(`   Kiro Instance ${index + 1}:`);
      console.log(`   → Open: tests/browser/map/agent-prompts/${task.id}.md`);
      console.log(`   → Tell Kiro: "Execute this agent task"`);
      console.log('');
    });

    console.log('\nOption 2: Use invokeSubAgent Tool');
    console.log('-'.repeat(80));
    console.log('Tell me to invoke sub-agents with these prompts:');
    console.log('');
    console.log('   "Invoke sub-agents to execute all agent tasks in parallel"');
    console.log('');

    console.log('\n📊 Expected Timeline:');
    console.log(`   P0 Tests (Critical): ~10 minutes with ${Math.min(5, maxParallelAgents)} agents`);
    console.log(`   P1 Tests (High): ~10 minutes with ${Math.min(5, maxParallelAgents)} agents`);
    console.log(`   P2 Tests (Medium): ~8 minutes with ${Math.min(5, maxParallelAgents)} agents`);
    console.log(`   Total: ~30 minutes for all tests`);

    console.log('\n' + '='.repeat(80));
    console.log('🚀 Ready to start? Choose an option above!');
    console.log('='.repeat(80) + '\n');
  }
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const options = {};

  // Parse arguments
  args.forEach(arg => {
    if (arg.startsWith('--priority=')) {
      const priority = arg.split('=')[1];
      options.priorities = [priority];
    } else if (arg.startsWith('--max-agents=')) {
      options.maxParallelAgents = parseInt(arg.split('=')[1]);
    } else if (arg.startsWith('--agent=')) {
      options.agentId = arg.split('=')[1];
    } else if (arg === '--parallel') {
      options.maxParallelAgents = 10;
    }
  });

  const orchestrator = new MasterOrchestrator();
  orchestrator.run(options)
    .then(exitCode => process.exit(exitCode))
    .catch(error => {
      console.error('\n💥 Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { MasterOrchestrator, AGENT_TASKS };
