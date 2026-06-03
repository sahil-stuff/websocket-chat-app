#!/usr/bin/env node

/**
 * Master Test Orchestrator
 * Coordinates all testing agents and generates comprehensive reports
 */

const fs = require('fs');
const path = require('path');
const logger = require('./utils/logger');
const browserManager = require('./utils/browser-manager');
const config = require('./config/test-config');

// Import all agents
const AuthAgent = require('./agents/auth-agent');
const ChatAgent = require('./agents/chat-agent');
const SocialAgent = require('./agents/social-agent');
const VoiceVideoAgent = require('./agents/voice-video-agent');
const MeetingsAgent = require('./agents/meetings-agent');
const DatingAgent = require('./agents/dating-agent');
const BusinessEventsAgent = require('./agents/business-events-agent');
const MapsLocationAgent = require('./agents/maps-location-agent');
const CommunitiesGroupsAgent = require('./agents/communities-groups-agent');
const RealtimeAgent = require('./agents/realtime-agent');

class MasterOrchestrator {
  constructor() {
    this.agents = [];
    this.results = [];
    this.startTime = null;
    this.endTime = null;
    this.reportPath = config.reporting.path;
  }

  /**
   * Initialize orchestrator
   */
  async initialize() {
    logger.section('MASTER ORCHESTRATOR - INITIALIZATION');
    logger.info('Initializing comprehensive testing system...');
    
    this.startTime = Date.now();
    
    // Ensure directories exist
    this.ensureDirectories();
    
    // Register agents
    this.registerAgents();
    
    logger.info(`Registered ${this.agents.length} testing agents`);
    logger.info(`Parallel execution: ${config.parallel.enabled ? 'ENABLED' : 'DISABLED'}`);
    logger.info(`Max parallel agents: ${config.parallel.maxAgents}`);
  }

  /**
   * Ensure required directories exist
   */
  ensureDirectories() {
    const dirs = [
      config.screenshots.path,
      config.reporting.path,
      path.dirname(config.logging.file),
      'tests/browser/reports/screenshots',
      'tests/browser/logs',
    ];
    
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        logger.debug(`Created directory: ${dir}`);
      }
    });
  }

  /**
   * Register all testing agents
   */
  registerAgents() {
    // Register agents based on feature flags
    if (config.features.testAuthentication) {
      this.agents.push(new AuthAgent());
    }
    
    if (config.features.testChat) {
      this.agents.push(new ChatAgent());
    }
    
    if (config.features.testSocial) {
      this.agents.push(new SocialAgent());
    }
    
    if (config.features.testVoiceVideo) {
      this.agents.push(new VoiceVideoAgent());
    }
    
    if (config.features.testMeetings) {
      this.agents.push(new MeetingsAgent());
    }
    
    if (config.features.testDating) {
      this.agents.push(new DatingAgent());
    }
    
    if (config.features.testBusiness) {
      this.agents.push(new BusinessEventsAgent());
    }
    
    if (config.features.testMaps) {
      this.agents.push(new MapsLocationAgent());
    }
    
    if (config.features.testCommunities) {
      this.agents.push(new CommunitiesGroupsAgent());
    }
    
    if (config.features.testRealTime) {
      this.agents.push(new RealtimeAgent());
    }
  }

  /**
   * Run all tests
   */
  async runTests() {
    logger.section('MASTER ORCHESTRATOR - TEST EXECUTION');
    logger.info('Starting test execution...');
    
    if (config.parallel.enabled) {
      await this.runParallel();
    } else {
      await this.runSequential();
    }
    
    this.endTime = Date.now();
    logger.section('MASTER ORCHESTRATOR - TEST EXECUTION COMPLETE');
  }

  /**
   * Run agents in parallel
   */
  async runParallel() {
    logger.info('Running agents in parallel...');
    
    const maxParallel = config.parallel.maxAgents;
    const batches = [];
    
    // Split agents into batches
    for (let i = 0; i < this.agents.length; i += maxParallel) {
      batches.push(this.agents.slice(i, i + maxParallel));
    }
    
    // Run each batch
    for (let i = 0; i < batches.length; i++) {
      logger.info(`Running batch ${i + 1}/${batches.length} (${batches[i].length} agents)`);
      
      const promises = batches[i].map(agent => this.runAgent(agent));
      const results = await Promise.allSettled(promises);
      
      // Collect results
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          this.results.push(result.value);
        } else {
          logger.error(`Agent ${batches[i][index].name} failed:`, result.reason);
          this.results.push({
            agent: batches[i][index].name,
            error: result.reason.message,
            total: 0,
            passed: 0,
            failed: 0,
          });
        }
      });
    }
  }

  /**
   * Run agents sequentially
   */
  async runSequential() {
    logger.info('Running agents sequentially...');
    
    for (const agent of this.agents) {
      const result = await this.runAgent(agent);
      this.results.push(result);
    }
  }

  /**
   * Run a single agent
   */
  async runAgent(agent) {
    try {
      logger.section(`RUNNING AGENT: ${agent.name}`);
      
      // Initialize agent
      await agent.initialize();
      
      // Run agent tests
      const result = await agent.run();
      
      // Cleanup agent
      await agent.cleanup();
      
      logger.info(`[${agent.name}] Completed: ${result.passed}/${result.total} passed`);
      
      return result;
    } catch (error) {
      logger.error(`[${agent.name}] Fatal error:`, error);
      
      // Attempt cleanup
      try {
        await agent.cleanup();
      } catch (cleanupError) {
        logger.error(`[${agent.name}] Cleanup error:`, cleanupError);
      }
      
      throw error;
    }
  }

  /**
   * Generate reports
   */
  async generateReports() {
    logger.section('MASTER ORCHESTRATOR - REPORT GENERATION');
    logger.info('Generating test reports...');
    
    const summary = this.generateSummary();
    
    // Generate JSON report
    if (config.reporting.formats.includes('json')) {
      await this.generateJSONReport(summary);
    }
    
    // Generate HTML report
    if (config.reporting.formats.includes('html')) {
      await this.generateHTMLReport(summary);
    }
    
    // Generate console report
    if (config.reporting.formats.includes('console')) {
      this.generateConsoleReport(summary);
    }
    
    logger.info('Report generation complete');
  }

  /**
   * Generate summary statistics
   */
  generateSummary() {
    const totalTests = this.results.reduce((sum, r) => sum + r.total, 0);
    const totalPassed = this.results.reduce((sum, r) => sum + r.passed, 0);
    const totalFailed = this.results.reduce((sum, r) => sum + r.failed, 0);
    const duration = this.endTime - this.startTime;
    
    return {
      timestamp: new Date().toISOString(),
      duration,
      durationFormatted: this.formatDuration(duration),
      agents: this.results.length,
      totalTests,
      totalPassed,
      totalFailed,
      passRate: totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(2) : 0,
      agentResults: this.results,
    };
  }

  /**
   * Generate JSON report
   */
  async generateJSONReport(summary) {
    const reportPath = path.join(this.reportPath, 'detailed-report.json');
    
    try {
      fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));
      logger.info(`JSON report saved: ${reportPath}`);
    } catch (error) {
      logger.error('Failed to generate JSON report:', error);
    }
  }

  /**
   * Generate HTML report
   */
  async generateHTMLReport(summary) {
    const reportPath = path.join(this.reportPath, 'summary.html');
    
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Test Report - ${summary.timestamp}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: rgba(255, 255, 255, 0.95);
      border-radius: 20px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }
    h1 {
      color: #667eea;
      margin-bottom: 10px;
      font-size: 2.5em;
    }
    .timestamp {
      color: #666;
      margin-bottom: 30px;
      font-size: 0.9em;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }
    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 15px;
      text-align: center;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
    }
    .stat-value {
      font-size: 2.5em;
      font-weight: bold;
      margin-bottom: 5px;
    }
    .stat-label {
      font-size: 0.9em;
      opacity: 0.9;
    }
    .agent-results {
      margin-top: 40px;
    }
    .agent-card {
      background: white;
      border: 2px solid #e0e0e0;
      border-radius: 15px;
      padding: 20px;
      margin-bottom: 20px;
      transition: all 0.3s;
    }
    .agent-card:hover {
      border-color: #667eea;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.2);
    }
    .agent-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    .agent-name {
      font-size: 1.5em;
      font-weight: bold;
      color: #333;
    }
    .agent-stats {
      display: flex;
      gap: 20px;
    }
    .agent-stat {
      text-align: center;
    }
    .agent-stat-value {
      font-size: 1.5em;
      font-weight: bold;
    }
    .agent-stat-label {
      font-size: 0.8em;
      color: #666;
    }
    .pass { color: #10b981; }
    .fail { color: #ef4444; }
    .test-list {
      margin-top: 15px;
      border-top: 1px solid #e0e0e0;
      padding-top: 15px;
    }
    .test-item {
      padding: 10px;
      margin-bottom: 5px;
      border-radius: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .test-item.passed {
      background: #f0fdf4;
      border-left: 4px solid #10b981;
    }
    .test-item.failed {
      background: #fef2f2;
      border-left: 4px solid #ef4444;
    }
    .test-name {
      font-weight: 500;
    }
    .test-duration {
      color: #666;
      font-size: 0.9em;
    }
    .progress-bar {
      width: 100%;
      height: 30px;
      background: #e0e0e0;
      border-radius: 15px;
      overflow: hidden;
      margin: 20px 0;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #10b981 0%, #059669 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      transition: width 0.3s;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🧪 Comprehensive Test Report</h1>
    <div class="timestamp">Generated: ${summary.timestamp}</div>
    
    <div class="summary">
      <div class="stat-card">
        <div class="stat-value">${summary.totalTests}</div>
        <div class="stat-label">Total Tests</div>
      </div>
      <div class="stat-card">
        <div class="stat-value pass">${summary.totalPassed}</div>
        <div class="stat-label">Passed</div>
      </div>
      <div class="stat-card">
        <div class="stat-value fail">${summary.totalFailed}</div>
        <div class="stat-label">Failed</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${summary.passRate}%</div>
        <div class="stat-label">Pass Rate</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${summary.agents}</div>
        <div class="stat-label">Agents</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${summary.durationFormatted}</div>
        <div class="stat-label">Duration</div>
      </div>
    </div>
    
    <div class="progress-bar">
      <div class="progress-fill" style="width: ${summary.passRate}%">
        ${summary.passRate}% Pass Rate
      </div>
    </div>
    
    <div class="agent-results">
      <h2>Agent Results</h2>
      ${summary.agentResults.map(agent => `
        <div class="agent-card">
          <div class="agent-header">
            <div class="agent-name">${agent.agent}</div>
            <div class="agent-stats">
              <div class="agent-stat">
                <div class="agent-stat-value pass">${agent.passed}</div>
                <div class="agent-stat-label">Passed</div>
              </div>
              <div class="agent-stat">
                <div class="agent-stat-value fail">${agent.failed}</div>
                <div class="agent-stat-label">Failed</div>
              </div>
              <div class="agent-stat">
                <div class="agent-stat-value">${agent.passRate}%</div>
                <div class="agent-stat-label">Pass Rate</div>
              </div>
            </div>
          </div>
          <div class="test-list">
            ${agent.results.map(test => `
              <div class="test-item ${test.passed ? 'passed' : 'failed'}">
                <span class="test-name">${test.passed ? '✅' : '❌'} ${test.test}</span>
                <span class="test-duration">${test.duration}ms</span>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  </div>
</body>
</html>
    `;
    
    try {
      fs.writeFileSync(reportPath, html);
      logger.info(`HTML report saved: ${reportPath}`);
    } catch (error) {
      logger.error('Failed to generate HTML report:', error);
    }
  }

  /**
   * Generate console report
   */
  generateConsoleReport(summary) {
    logger.section('TEST EXECUTION SUMMARY');
    logger.info(`Total Tests: ${summary.totalTests}`);
    logger.info(`Passed: ${summary.totalPassed} (${summary.passRate}%)`);
    logger.info(`Failed: ${summary.totalFailed}`);
    logger.info(`Duration: ${summary.durationFormatted}`);
    logger.info(`Agents: ${summary.agents}`);
    
    logger.subsection('Agent Results');
    summary.agentResults.forEach(agent => {
      const status = agent.passRate === '100.00' ? '✅' : '⚠️';
      logger.info(`${status} ${agent.agent}: ${agent.passed}/${agent.total} (${agent.passRate}%)`);
    });
  }

  /**
   * Cleanup
   */
  async cleanup() {
    logger.section('MASTER ORCHESTRATOR - CLEANUP');
    logger.info('Cleaning up resources...');
    
    await browserManager.closeAll();
    
    logger.info('Cleanup complete');
  }

  /**
   * Format duration
   */
  formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }
}

/**
 * Main execution
 */
async function main() {
  const orchestrator = new MasterOrchestrator();
  
  try {
    // Initialize
    await orchestrator.initialize();
    
    // Run tests
    await orchestrator.runTests();
    
    // Generate reports
    await orchestrator.generateReports();
    
    // Cleanup
    await orchestrator.cleanup();
    
    logger.section('ALL TESTS COMPLETE');
    logger.info('Check reports in: tests/browser/reports/');
    
    process.exit(0);
  } catch (error) {
    logger.error('Fatal error in master orchestrator:', error);
    
    // Attempt cleanup
    try {
      await orchestrator.cleanup();
    } catch (cleanupError) {
      logger.error('Cleanup error:', cleanupError);
    }
    
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = MasterOrchestrator;
