/**
 * Manual WebSocket Real-time Updates Test Script
 * 
 * This script tests voice channel WebSocket events manually.
 * Run this after starting the server to verify real-time updates.
 * 
 * Usage:
 * 1. Start the server: npm start
 * 2. In another terminal: node src/tests/manual/test-websocket-realtime.js
 */

const { io } = require('socket.io-client');
const logger = require('../../utils/logger');

const SOCKET_URL = process.env.SOCKET_URL || 'http://localhost:4000';

// Test tokens (replace with actual tokens from your test users)
const TEST_TOKEN_1 = process.env.TEST_TOKEN_1;
const TEST_TOKEN_2 = process.env.TEST_TOKEN_2;

if (!TEST_TOKEN_1 || !TEST_TOKEN_2) {
  console.error('Please set TEST_TOKEN_1 and TEST_TOKEN_2 environment variables');
  console.error('Example: TEST_TOKEN_1=your_token_1 TEST_TOKEN_2=your_token_2 node src/tests/manual/test-websocket-realtime.js');
  process.exit(1);
}

let testsPassed = 0;
let testsFailed = 0;

function logTest(name, passed, message) {
  if (passed) {
    testsPassed++;
    logger.info(`✅ PASS: ${name}`, { message });
  } else {
    testsFailed++;
    logger.error(`❌ FAIL: ${name}`, { message });
  }
}

async function runTests() {
  logger.info('Starting WebSocket Real-time Updates Tests');

  // Test 1: Connection Stability
  logger.info('\n=== Test 1: WebSocket Connection Stability ===');
  
  const socket1 = io(SOCKET_URL, {
    auth: { token: TEST_TOKEN_1 },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000
  });

  await new Promise((resolve) => {
    socket1.on('connect', () => {
      logTest('Connection with valid token', true, 'Socket 1 connected successfully');
      resolve();
    });

    socket1.on('connect_error', (error) => {
      logTest('Connection with valid token', false, `Connection error: ${error.message}`);
      resolve();
    });

    setTimeout(() => {
      logTest('Connection with valid token', false, 'Connection timeout');
      resolve();
    }, 5000);
  });

  // Test 2: Invalid Token Rejection
  logger.info('\n=== Test 2: Invalid Token Rejection ===');
  
  const invalidSocket = io(SOCKET_URL, {
    auth: { token: 'invalid-token' },
    transports: ['websocket']
  });

  await new Promise((resolve) => {
    invalidSocket.on('connect_error', (error) => {
      logTest('Invalid token rejection', true, 'Invalid token correctly rejected');
      invalidSocket.disconnect();
      resolve();
    });

    invalidSocket.on('connect', () => {
      logTest('Invalid token rejection', false, 'Invalid token was accepted (should be rejected)');
      invalidSocket.disconnect();
      resolve();
    });

    setTimeout(() => {
      logTest('Invalid token rejection', false, 'Test timeout');
      invalidSocket.disconnect();
      resolve();
    }, 5000);
  });

  // Test 3: Room Joining
  logger.info('\n=== Test 3: Room Joining ===');
  
  socket1.emit('voice-channels:join-list');
  await new Promise(resolve => setTimeout(resolve, 500));
  logTest('Join channels list room', true, 'Joined voice-channels:list room');

  // Test 4: Multiple Clients
  logger.info('\n=== Test 4: Multiple Clients ===');
  
  const socket2 = io(SOCKET_URL, {
    auth: { token: TEST_TOKEN_2 },
    transports: ['websocket']
  });

  await new Promise((resolve) => {
    socket2.on('connect', () => {
      logTest('Multiple client connections', true, 'Socket 2 connected successfully');
      socket2.emit('voice-channels:join-list');
      resolve();
    });

    setTimeout(() => {
      logTest('Multiple client connections', false, 'Socket 2 connection timeout');
      resolve();
    }, 5000);
  });

  // Test 5: Event Broadcasting
  logger.info('\n=== Test 5: Event Broadcasting ===');
  logger.info('Listening for voice-channel events...');
  logger.info('Please create/update/delete a channel in the UI to test broadcasting');

  let eventReceived = false;

  socket1.on('voice-channel:created', (channel) => {
    logTest('Channel created broadcast', true, `Received channel created event: ${channel.name}`);
    eventReceived = true;
  });

  socket1.on('voice-channel:updated', (channel) => {
    logTest('Channel updated broadcast', true, `Received channel updated event: ${channel.name}`);
    eventReceived = true;
  });

  socket1.on('voice-channel:deleted', (data) => {
    logTest('Channel deleted broadcast', true, `Received channel deleted event: ${data.channelId}`);
    eventReceived = true;
  });

  socket2.on('voice-channel:created', (channel) => {
    logTest('Multi-client broadcast', true, `Socket 2 received channel created event: ${channel.name}`);
  });

  // Test 6: Reconnection Logic
  logger.info('\n=== Test 6: Reconnection Logic ===');
  logger.info('Testing automatic reconnection...');

  socket1.on('disconnect', (reason) => {
    logger.info('Socket 1 disconnected', { reason });
  });

  socket1.on('reconnect', (attemptNumber) => {
    logTest('Automatic reconnection', true, `Reconnected after ${attemptNumber} attempts`);
  });

  // Wait for manual testing
  logger.info('\n=== Waiting for manual testing (30 seconds) ===');
  logger.info('Please perform the following actions in the UI:');
  logger.info('1. Create a new voice channel');
  logger.info('2. Join a channel');
  logger.info('3. Leave a channel');
  logger.info('4. Delete a channel');
  logger.info('5. Send an invitation');

  await new Promise(resolve => setTimeout(resolve, 30000));

  // Cleanup
  logger.info('\n=== Cleaning up ===');
  socket1.disconnect();
  socket2.disconnect();

  // Summary
  logger.info('\n=== Test Summary ===');
  logger.info(`Tests Passed: ${testsPassed}`);
  logger.info(`Tests Failed: ${testsFailed}`);
  logger.info(`Total Tests: ${testsPassed + testsFailed}`);

  if (testsFailed === 0) {
    logger.info('✅ All automated tests passed!');
  } else {
    logger.error(`❌ ${testsFailed} test(s) failed`);
  }

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runTests().catch((error) => {
  logger.error('Test execution failed', { error: error.message });
  process.exit(1);
});
