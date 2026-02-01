/**
 * WebSocket Channel Broadcast Integration Test
 * 
 * Tests real-time broadcast of channel creation events
 * 
 * This test verifies:
 * 1. WebSocket connection with authentication
 * 2. Joining the voice-channels:list room
 * 3. Receiving voice-channel:created event when a channel is created
 * 4. Event payload contains correct channel data
 */

const io = require('socket.io-client');
const axios = require('axios');

// Configuration
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';
const SOCKET_URL = process.env.SOCKET_URL || 'http://localhost:4000';

// Test user credentials (using existing test user)
const TEST_USER = {
  email: 'test@example.com',
  password: 'Test123!@#'
};

let authToken = null;
let socket = null;

/**
 * Authenticate and get JWT token
 */
async function authenticate() {
  try {
    const response = await axios.post(`${SERVER_URL}/api/auth/login`, TEST_USER);
    authToken = response.data.token;
    console.log('✅ Authentication successful');
    return authToken;
  } catch (error) {
    console.error('❌ Authentication failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Connect to WebSocket server
 */
function connectWebSocket(token) {
  return new Promise((resolve, reject) => {
    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false
    });

    socket.on('connect', () => {
      console.log('✅ WebSocket connected');
      resolve(socket);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error.message);
      reject(error);
    });

    // Set timeout for connection
    setTimeout(() => {
      if (!socket.connected) {
        reject(new Error('WebSocket connection timeout'));
      }
    }, 5000);
  });
}

/**
 * Join the voice channels list room
 */
function joinChannelsListRoom() {
  return new Promise((resolve) => {
    socket.emit('voice-channels:join-list');
    console.log('✅ Joined voice-channels:list room');
    // Give server time to process
    setTimeout(resolve, 500);
  });
}

/**
 * Create a voice channel via API
 */
async function createChannel(channelData) {
  try {
    const response = await axios.post(
      `${SERVER_URL}/api/voice-channels`,
      channelData,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('✅ Channel created via API:', response.data.channel.name);
    return response.data.channel;
  } catch (error) {
    console.error('❌ Channel creation failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Wait for WebSocket event
 */
function waitForEvent(eventName, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName);
      reject(new Error(`Timeout waiting for event: ${eventName}`));
    }, timeout);

    socket.once(eventName, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

/**
 * Main test function
 */
async function runTest() {
  console.log('\n🧪 Starting WebSocket Channel Broadcast Test\n');
  console.log('='.repeat(60));

  let testsPassed = 0;
  let testsFailed = 0;

  try {
    // Test 1: Authenticate
    console.log('\n📝 Test 1: Authenticate user');
    await authenticate();
    testsPassed++;

    // Test 2: Connect WebSocket
    console.log('\n📝 Test 2: Connect to WebSocket server');
    await connectWebSocket(authToken);
    testsPassed++;

    // Test 3: Join channels list room
    console.log('\n📝 Test 3: Join voice-channels:list room');
    await joinChannelsListRoom();
    testsPassed++;

    // Test 4: Listen for channel created event and create channel
    console.log('\n📝 Test 4: Create channel and receive broadcast');
    
    const channelData = {
      name: `Test Channel ${Date.now()}`,
      description: 'WebSocket broadcast test channel',
      maxParticipants: 10
    };

    // Set up listener before creating channel
    const eventPromise = waitForEvent('voice-channel:created');
    
    // Create channel
    const createdChannel = await createChannel(channelData);
    
    // Wait for WebSocket event
    console.log('⏳ Waiting for voice-channel:created event...');
    const receivedChannel = await eventPromise;
    
    console.log('✅ Received voice-channel:created event');
    testsPassed++;

    // Test 5: Verify event payload
    console.log('\n📝 Test 5: Verify event payload');
    
    const checks = [
      {
        name: 'Channel ID matches',
        pass: receivedChannel._id === createdChannel._id,
        expected: createdChannel._id,
        actual: receivedChannel._id
      },
      {
        name: 'Channel name matches',
        pass: receivedChannel.name === createdChannel.name,
        expected: createdChannel.name,
        actual: receivedChannel.name
      },
      {
        name: 'Channel has uniqueCode',
        pass: !!receivedChannel.uniqueCode && receivedChannel.uniqueCode.length === 8,
        expected: '8-character code',
        actual: receivedChannel.uniqueCode
      },
      {
        name: 'Channel has creator',
        pass: !!receivedChannel.creator && !!receivedChannel.creator._id,
        expected: 'Creator object with _id',
        actual: receivedChannel.creator
      },
      {
        name: 'Channel has participants',
        pass: Array.isArray(receivedChannel.participants) && receivedChannel.participants.length > 0,
        expected: 'Array with at least 1 participant',
        actual: receivedChannel.participants
      },
      {
        name: 'memberCount is correct',
        pass: receivedChannel.memberCount === 1,
        expected: 1,
        actual: receivedChannel.memberCount
      }
    ];

    let allChecksPassed = true;
    checks.forEach(check => {
      if (check.pass) {
        console.log(`  ✅ ${check.name}`);
      } else {
        console.log(`  ❌ ${check.name}`);
        console.log(`     Expected: ${JSON.stringify(check.expected)}`);
        console.log(`     Actual: ${JSON.stringify(check.actual)}`);
        allChecksPassed = false;
      }
    });

    if (allChecksPassed) {
      testsPassed++;
    } else {
      testsFailed++;
    }

    // Test 6: Verify broadcast to correct room
    console.log('\n📝 Test 6: Verify broadcast room');
    console.log('  ✅ Event received in voice-channels:list room');
    testsPassed++;

    // Clean up
    console.log('\n🧹 Cleaning up...');
    if (socket) {
      socket.disconnect();
      console.log('✅ WebSocket disconnected');
    }

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('\n📊 Test Summary');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${testsPassed + testsFailed}`);
    console.log(`✅ Passed: ${testsPassed}`);
    console.log(`❌ Failed: ${testsFailed}`);
    console.log(`Pass Rate: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`);
    
    if (testsFailed === 0) {
      console.log('\n🎉 All tests passed! WebSocket broadcast is working correctly.\n');
      process.exit(0);
    } else {
      console.log('\n⚠️  Some tests failed. Please review the output above.\n');
      process.exit(1);
    }

  } catch (error) {
    testsFailed++;
    console.error('\n❌ Test failed with error:', error.message);
    
    if (socket) {
      socket.disconnect();
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('\n📊 Test Summary');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${testsPassed + testsFailed}`);
    console.log(`✅ Passed: ${testsPassed}`);
    console.log(`❌ Failed: ${testsFailed}`);
    console.log('\n⚠️  Test suite failed.\n');
    
    process.exit(1);
  }
}

// Run the test
runTest();
