/**
 * Map Testing Orchestrator
 * Manages parallel execution of map feature tests
 * Assigns tests to multiple agents and tracks progress
 */

const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:5173',
  apiUrl: 'http://localhost:4000',
  testAccounts: [
    { email: 'bekajames@gmail.com', password: 'Apply@2021', handle: 'hehe_beka' },
    { email: 'blackaevin@gmail.com', password: 'Apply@2021', handle: 'yo_aevin' }
  ],
  maxParallelAgents: 5,
  testTimeout: 120000, // 2 minutes per test
  retryAttempts: 2
};

// Test scripts organized by priority
const TEST_SCRIPTS = {
  P0_CRITICAL: [
    '01-map-loading.test.js',
    '02-user-location.test.js',
    '03-marker-display.test.js',
    '04-position-stability.test.js',
    '05-layer-toggle.test.js',
    '06-marker-interaction.test.js',
    '07-detail-cards.test.js'
  ],
  P1_HIGH: [
    '08-dating-actions.test.js',
    '09-event-actions.test.js',
    '10-search-filtering.test.js',
    '11-realtime-updates.test.js',
    '12-navigation-routing.test.js',
    '13-data-caching.test.js'
  ],
  P2_MEDIUM: [
    '14-business-actions.test.js',
    '15-friend-actions.test.js',
    '16-privacy-features.test.js',
    '17-mobile-responsive.test.js',
    '18-error-handling.test.js'
  ],
  P3_LOW: [
    '19-accessibility.test.js',
    '20-edge-cases.test.js'
  ]
};

class TestOrchestrator {
  constructor() {
    this.results = {
      passed: [],
      failed: [],
      skipped: [],
      inProgress: []
    };
    this.agents = new Map(); // agentId -> { process, testScript, startTime }
    this.testQueue = [];
    this.completedTests = 0;
    this.totalTests = 0;
  }

  /**
   * Initialize test queue with all test scripts
   */
  initializeQueue(priorities = ['P0_CRITICAL', 'P1_HIGH', 'P2_MEDIUM', 'P3_LOW']) {
    this.testQueue = [];
    priorities.forEach(priority => {
      if (TEST_SCRIPTS[priority]) {
        TEST_SCRIPTS[priority].forEach(script => {
          this.testQueue.push({ script, priority, attempts: 0 });
        });
      }
    });
    this.totalTests = this.testQueue.length;
    console.log(`\n📋 Initialized test queue with ${this.totalTests} tests\n`);
  }

  /**
   * Run all tests in parallel with specified number of agents
   */
  async runAllTests(maxAgents = TEST_CONFIG.maxParallelAgents) {
    console.log(`\n🚀 Starting Map Test Suite with ${maxAgents} parallel agents\n`);
    console.log(`📍 Base URL: ${TEST_CONFIG.baseUrl}`);
    console.log(`🔌 API URL: ${TEST_CONFIG.apiUrl}\n`);

    const startTime = Date.now();

    // Start initial batch of agents
    for (let i = 0; i < Math.min(maxAgents, this.testQueue.length); i++) {
      this.startNextTest(i);
    }

    // Wait for all tests to complete
    await this.waitForCompletion();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    // Print final report
    this.printFinalReport(duration);

    // Return exit code based on results
    return this.results.failed.length === 0 ? 0 : 1;
  }

  /**
   * Start next test from queue
   */
  startNextTest(agentId) {
    if (this.testQueue.length === 0) {
      return false;
    }

    const testItem = this.testQueue.shift();
    const { script, priority, attempts } = testItem;

    console.log(`\n🤖 Agent ${agentId}: Starting ${script} (${priority}, attempt ${attempts + 1})`);

    this.results.inProgress.push(script);

    const testPath = path.join(__dirname, 'scripts', script);
    const process = spawn('node', [testPath], {
      env: {
        ...process.env,
        TEST_BASE_URL: TEST_CONFIG.baseUrl,
        TEST_API_URL: TEST_CONFIG.apiUrl,
        TEST_ACCOUNT_EMAIL: TEST_CONFIG.testAccounts[agentId % 2].email,
        TEST_ACCOUNT_PASSWORD: TEST_CONFIG.testAccounts[agentId % 2].password,
        TEST_ACCOUNT_HANDLE: TEST_CONFIG.testAccounts[agentId % 2].handle,
        TEST_TIMEOUT: TEST_CONFIG.testTimeout
      },
      stdio: 'pipe'
    });

    this.agents.set(agentId, {
      process,
      testScript: script,
      priority,
      attempts: attempts + 1,
      startTime: Date.now(),
      output: ''
    });

    // Capture output
    process.stdout.on('data', (data) => {
      const agent = this.agents.get(agentId);
      if (agent) {
        agent.output += data.toString();
      }
      console.log(`[Agent ${agentId}] ${data.toString().trim()}`);
    });

    process.stderr.on('data', (data) => {
      console.error(`[Agent ${agentId} ERROR] ${data.toString().trim()}`);
    });

    // Handle test completion
    process.on('close', (code) => {
      this.handleTestCompletion(agentId, code, testItem);
    });

    // Set timeout
    setTimeout(() => {
      const agent = this.agents.get(agentId);
      if (agent && agent.process) {
        console.log(`\n⏱️  Agent ${agentId}: Test ${script} timed out after ${TEST_CONFIG.testTimeout}ms`);
        agent.process.kill();
      }
    }, TEST_CONFIG.testTimeout);

    return true;
  }

  /**
   * Handle test completion
   */
  handleTestCompletion(agentId, exitCode, testItem) {
    const agent = this.agents.get(agentId);
    if (!agent) return;

    const { testScript, priority, attempts } = testItem;
    const duration = ((Date.now() - agent.startTime) / 1000).toFixed(2);

    // Remove from in-progress
    this.results.inProgress = this.results.inProgress.filter(s => s !== testScript);

    if (exitCode === 0) {
      // Test passed
      console.log(`\n✅ Agent ${agentId}: ${testScript} PASSED (${duration}s)`);
      this.results.passed.push({ script: testScript, priority, duration, attempts });
      this.completedTests++;
    } else {
      // Test failed
      console.log(`\n❌ Agent ${agentId}: ${testScript} FAILED (${duration}s, exit code: ${exitCode})`);

      // Retry if attempts remaining
      if (attempts < TEST_CONFIG.retryAttempts) {
        console.log(`\n🔄 Retrying ${testScript} (attempt ${attempts + 1}/${TEST_CONFIG.retryAttempts})`);
        this.testQueue.push({ script: testScript, priority, attempts });
      } else {
        this.results.failed.push({
          script: testScript,
          priority,
          duration,
          attempts,
          exitCode,
          output: agent.output
        });
        this.completedTests++;
      }
    }

    // Clean up agent
    this.agents.delete(agentId);

    // Start next test
    this.startNextTest(agentId);

    // Print progress
    this.printProgress();
  }

  /**
   * Wait for all tests to complete
   */
  async waitForCompletion() {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (this.completedTests >= this.totalTests && this.agents.size === 0) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 1000);
    });
  }

  /**
   * Print progress
   */
  printProgress() {
    const progress = ((this.completedTests / this.totalTests) * 100).toFixed(1);
    console.log(`\n📊 Progress: ${this.completedTests}/${this.totalTests} (${progress}%)`);
    console.log(`   ✅ Passed: ${this.results.passed.length}`);
    console.log(`   ❌ Failed: ${this.results.failed.length}`);
    console.log(`   🔄 In Progress: ${this.results.inProgress.length}`);
  }

  /**
   * Print final report
   */
  printFinalReport(duration) {
    console.log('\n' + '='.repeat(80));
    console.log('📊 MAP TEST SUITE - FINAL REPORT');
    console.log('='.repeat(80));
    console.log(`\n⏱️  Total Duration: ${duration}s`);
    console.log(`📝 Total Tests: ${this.totalTests}`);
    console.log(`✅ Passed: ${this.results.passed.length}`);
    console.log(`❌ Failed: ${this.results.failed.length}`);
    console.log(`⏭️  Skipped: ${this.results.skipped.length}`);

    if (this.results.passed.length > 0) {
      console.log('\n✅ PASSED TESTS:');
      this.results.passed.forEach(({ script, priority, duration, attempts }) => {
        const retryInfo = attempts > 1 ? ` (after ${attempts} attempts)` : '';
        console.log(`   ✓ ${script} - ${duration}s [${priority}]${retryInfo}`);
      });
    }

    if (this.results.failed.length > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.results.failed.forEach(({ script, priority, duration, attempts, exitCode }) => {
        console.log(`   ✗ ${script} - ${duration}s [${priority}] (exit code: ${exitCode}, ${attempts} attempts)`);
      });

      console.log('\n📋 FAILURE DETAILS:');
      this.results.failed.forEach(({ script, output }) => {
        console.log(`\n--- ${script} ---`);
        console.log(output.slice(-500)); // Last 500 chars of output
      });
    }

    console.log('\n' + '='.repeat(80));

    if (this.results.failed.length === 0) {
      console.log('🎉 ALL TESTS PASSED! Map service is working correctly.');
    } else {
      console.log(`⚠️  ${this.results.failed.length} test(s) failed. Please review and fix.`);
    }

    console.log('='.repeat(80) + '\n');
  }

  /**
   * Save results to file
   */
  async saveResults() {
    const resultsPath = path.join(__dirname, 'results', `test-results-${Date.now()}.json`);
    await fs.mkdir(path.dirname(resultsPath), { recursive: true });
    await fs.writeFile(resultsPath, JSON.stringify(this.results, null, 2));
    console.log(`\n💾 Results saved to: ${resultsPath}`);
  }
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const priorities = args.length > 0 ? args : ['P0_CRITICAL', 'P1_HIGH', 'P2_MEDIUM', 'P3_LOW'];
  const maxAgents = parseInt(process.env.MAX_AGENTS) || TEST_CONFIG.maxParallelAgents;

  const orchestrator = new TestOrchestrator();
  orchestrator.initializeQueue(priorities);

  orchestrator.runAllTests(maxAgents)
    .then(async (exitCode) => {
      await orchestrator.saveResults();
      process.exit(exitCode);
    })
    .catch((error) => {
      console.error('\n💥 Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { TestOrchestrator, TEST_CONFIG };
