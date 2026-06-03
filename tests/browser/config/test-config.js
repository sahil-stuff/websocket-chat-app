/**
 * Test Configuration
 * Central configuration for all browser tests
 */

module.exports = {
  // Base URLs
  baseURL: process.env.TEST_BASE_URL || 'http://localhost:5173',
  apiURL: process.env.TEST_API_URL || 'http://localhost:4000',

  // Browser Configuration
  browser: {
    headless: process.env.TEST_HEADLESS !== 'false',
    slowMo: parseInt(process.env.TEST_SLOW_MO) || 0,
    devtools: process.env.TEST_DEVTOOLS === 'true',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu',
      '--window-size=1920,1080',
      '--use-fake-ui-for-media-stream', // Auto-grant camera/mic permissions
      '--use-fake-device-for-media-stream',
      '--allow-file-access',
    ],
  },

  // Timeouts (in milliseconds)
  timeouts: {
    navigation: 30000,
    element: 10000,
    action: 5000,
    api: 15000,
    websocket: 10000,
    upload: 30000,
  },

  // Retry Configuration
  retry: {
    maxAttempts: 3,
    delay: 2000,
  },

  // Screenshot Configuration
  screenshots: {
    enabled: true,
    onFailure: true,
    onSuccess: false,
    path: 'tests/browser/reports/screenshots',
    fullPage: true,
  },

  // Video Recording
  video: {
    enabled: false,
    path: 'tests/browser/reports/videos',
  },

  // Parallel Execution
  parallel: {
    enabled: true,
    maxAgents: 5, // Number of agents to run simultaneously
  },

  // Test Data
  testData: {
    uploadPath: 'tests/browser/fixtures',
    tempPath: 'tests/browser/temp',
  },

  // Reporting
  reporting: {
    enabled: true,
    formats: ['html', 'json', 'console'],
    path: 'tests/browser/reports',
    includeScreenshots: true,
    includeLogs: true,
  },

  // Logging
  logging: {
    level: process.env.TEST_LOG_LEVEL || 'info', // debug, info, warn, error
    file: 'tests/browser/logs/test-execution.log',
    console: true,
  },

  // Feature Flags
  features: {
    testAuthentication: true,
    testChat: true,
    testSocial: true,
    testVoiceVideo: true,
    testMeetings: true,
    testDating: true,
    testBusiness: true,
    testMaps: true,
    testCommunities: true,
    testRealTime: true,
  },

  // Performance Thresholds
  performance: {
    pageLoadTime: 5000, // Max acceptable page load time
    apiResponseTime: 2000, // Max acceptable API response time
    websocketLatency: 1000, // Max acceptable WebSocket latency
  },

  // Network Conditions (for testing)
  network: {
    offline: false,
    latency: 0, // Additional latency in ms
    downloadThroughput: -1, // -1 = unlimited
    uploadThroughput: -1,
  },

  // Viewport Sizes for Responsive Testing
  viewports: {
    mobile: { width: 375, height: 667 },
    tablet: { width: 768, height: 1024 },
    desktop: { width: 1920, height: 1080 },
  },

  // Test Users (from testing-requirements.md)
  testUsers: {
    user1: {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021',
      handle: 'hehe_beka',
      browser: 'chrome', // User 1 uses Chrome
    },
    user2: {
      email: 'blackaevin@gmail.com',
      password: 'Apply@2021',
      handle: 'yo_aevin',
      browser: 'firefox', // User 2 uses Firefox
    },
  },

  // WebSocket Configuration
  websocket: {
    reconnectAttempts: 3,
    reconnectDelay: 1000,
    timeout: 10000,
  },

  // API Configuration
  api: {
    timeout: 15000,
    retries: 2,
  },
};
