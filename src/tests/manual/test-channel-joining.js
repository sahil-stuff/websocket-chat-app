/**
 * Manual Test Script for Voice Channel Joining Methods
 * Run with: node src/tests/manual/test-channel-joining.js
 */

const axios = require('axios');
const logger = require('../../utils/logger');

const API_URL = 'http://localhost:4000/api';

// Test users (use existing test users from previous test)
const testUsers = {
  user1: {
    email: 'jointest1@test.com',
    password: 'Test123!@#',
    token: null
  },
  user2: {
    email: 'jointest2@test.com',
    password: 'Test123!@#',
    token: null
  },
  user3: {
    email: 'testuser@example.com', // Use existing test user
    password: 'Test123!@#',
    token: null
  }
};

let testChannel = null;
let testInvitation = null;

// Helper function to login
async function login(email, password) {
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password
    });
    return response.data.data.token;
  } catch (error) {
    logger.error('Login failed', { 
      email, 
      status: error.response?.status,
      error: error.response?.data || error.message 
    });
    throw error;
  }
}

// Helper function to make authenticated requests
async function apiRequest(method, endpoint, token, data = null) {
  try {
    const config = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return response.data;
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message
    };
  }
}

// Test 1: Join by clicking channel card (POST /api/voice-channels/:id/join)
async function testJoinByChannelCard() {
  logger.info('=== Test 1: Join by Clicking Channel Card ===');
  
  try {
    // User2 joins the channel created by User1
    const result = await apiRequest(
      'POST',
      `/voice-channels/${testChannel._id}/join`,
      testUsers.user2.token
    );
    
    if (result.success) {
      logger.info('✅ PASS: User2 joined channel successfully', {
        channelId: testChannel._id,
        participants: result.data.channel.participants.length,
        memberCount: result.data.channel.memberCount
      });
      
      // Verify participant count
      if (result.data.channel.memberCount === 2) {
        logger.info('✅ PASS: Participant count updated correctly');
      } else {
        logger.error('❌ FAIL: Participant count incorrect', {
          expected: 2,
          actual: result.data.channel.memberCount
        });
      }
      
      return true;
    } else {
      logger.error('❌ FAIL: Failed to join channel', result.error);
      return false;
    }
  } catch (error) {
    logger.error('❌ FAIL: Test threw error', { error: error.message });
    return false;
  }
}

// Test 2: Join by entering code (POST /api/voice-channels/join-by-code)
async function testJoinByCode() {
  logger.info('=== Test 2: Join by Entering Code ===');
  
  try {
    // User3 joins using the channel code
    const result = await apiRequest(
      'POST',
      '/voice-channels/join-by-code',
      testUsers.user3.token,
      { code: testChannel.uniqueCode }
    );
    
    if (result.success) {
      logger.info('✅ PASS: User3 joined channel by code successfully', {
        code: testChannel.uniqueCode,
        channelId: result.data.channel._id,
        participants: result.data.channel.participants.length
      });
      
      // Verify it's the same channel
      if (result.data.channel._id === testChannel._id) {
        logger.info('✅ PASS: Joined correct channel');
      } else {
        logger.error('❌ FAIL: Joined wrong channel');
      }
      
      return true;
    } else {
      logger.error('❌ FAIL: Failed to join by code', result.error);
      return false;
    }
  } catch (error) {
    logger.error('❌ FAIL: Test threw error', { error: error.message });
    return false;
  }
}

// Test 3: Join by accepting invitation
async function testJoinByInvitation() {
  logger.info('=== Test 3: Join by Accepting Invitation ===');
  
  try {
    // Create a new private channel
    const channelResult = await apiRequest(
      'POST',
      '/voice-channels',
      testUsers.user1.token,
      {
        name: 'Private Test Channel',
        description: 'Testing invitation join',
        category: 'Social',
        maxParticipants: 5,
        isPublic: false
      }
    );
    
    if (!channelResult.success) {
      logger.error('❌ FAIL: Failed to create private channel', channelResult.error);
      return false;
    }
    
    const privateChannel = channelResult.data.channel;
    logger.info('Created private channel', { channelId: privateChannel._id });
    
    // Get User2's ID
    const user2Info = await apiRequest('GET', '/users/me', testUsers.user2.token);
    const user2Id = user2Info.data.user._id;
    
    // Send invitation to User2
    const inviteResult = await apiRequest(
      'POST',
      `/voice-channels/${privateChannel._id}/invite`,
      testUsers.user1.token,
      { userId: user2Id }
    );
    
    if (!inviteResult.success) {
      logger.error('❌ FAIL: Failed to send invitation', inviteResult.error);
      return false;
    }
    
    testInvitation = inviteResult.data.invitation;
    logger.info('Invitation sent', { invitationId: testInvitation._id });
    
    // User2 accepts invitation
    const acceptResult = await apiRequest(
      'POST',
      `/voice-channels/invitations/${testInvitation._id}/accept`,
      testUsers.user2.token
    );
    
    if (acceptResult.success) {
      logger.info('✅ PASS: User2 accepted invitation and joined channel', {
        channelId: acceptResult.data.channel._id,
        participants: acceptResult.data.channel.participants.length
      });
      return true;
    } else {
      logger.error('❌ FAIL: Failed to accept invitation', acceptResult.error);
      return false;
    }
  } catch (error) {
    logger.error('❌ FAIL: Test threw error', { error: error.message });
    return false;
  }
}

// Test 4: Join from online friends section
async function testJoinFromFriends() {
  logger.info('=== Test 4: Join from Online Friends Section ===');
  
  try {
    // Get online friends in channels
    const friendsResult = await apiRequest(
      'GET',
      '/voice-channels/friends-online',
      testUsers.user2.token
    );
    
    if (friendsResult.success) {
      logger.info('✅ PASS: Retrieved online friends in channels', {
        count: friendsResult.data.friendsInChannels.length
      });
      
      // If there are friends in channels, try to join one
      if (friendsResult.data.friendsInChannels.length > 0) {
        const friendChannel = friendsResult.data.friendsInChannels[0].channel;
        logger.info('Found friend in channel', { channelId: friendChannel._id });
        
        // Try to join friend's channel
        const joinResult = await apiRequest(
          'POST',
          `/voice-channels/${friendChannel._id}/join`,
          testUsers.user2.token
        );
        
        if (joinResult.success || joinResult.error?.message?.includes('Already in')) {
          logger.info('✅ PASS: Can join friend\'s channel');
          return true;
        }
      } else {
        logger.info('ℹ️  INFO: No friends currently in channels (expected)');
        return true;
      }
    } else {
      logger.error('❌ FAIL: Failed to get online friends', friendsResult.error);
      return false;
    }
  } catch (error) {
    logger.error('❌ FAIL: Test threw error', { error: error.message });
    return false;
  }
}

// Test 5: Channel full validation
async function testChannelFullValidation() {
  logger.info('=== Test 5: Channel Full Validation ===');
  
  try {
    // Create a channel with max 2 participants
    const channelResult = await apiRequest(
      'POST',
      '/voice-channels',
      testUsers.user1.token,
      {
        name: 'Small Test Channel',
        description: 'Only 2 participants allowed',
        category: 'Gaming',
        maxParticipants: 2,
        isPublic: true
      }
    );
    
    if (!channelResult.success) {
      logger.error('❌ FAIL: Failed to create small channel', channelResult.error);
      return false;
    }
    
    const smallChannel = channelResult.data.channel;
    logger.info('Created small channel', { 
      channelId: smallChannel._id,
      maxParticipants: smallChannel.maxParticipants
    });
    
    // User2 joins (now 2/2)
    const join1 = await apiRequest(
      'POST',
      `/voice-channels/${smallChannel._id}/join`,
      testUsers.user2.token
    );
    
    if (!join1.success) {
      logger.error('❌ FAIL: User2 failed to join', join1.error);
      return false;
    }
    
    logger.info('User2 joined, channel now full', {
      participants: join1.data.channel.participants.length,
      maxParticipants: join1.data.channel.maxParticipants
    });
    
    // User3 tries to join (should fail)
    const join2 = await apiRequest(
      'POST',
      `/voice-channels/${smallChannel._id}/join`,
      testUsers.user3.token
    );
    
    if (!join2.success && join2.error?.message?.toLowerCase().includes('full')) {
      logger.info('✅ PASS: Correctly prevented joining full channel', {
        error: join2.error.message
      });
      return true;
    } else {
      logger.error('❌ FAIL: Should have prevented joining full channel', join2);
      return false;
    }
  } catch (error) {
    logger.error('❌ FAIL: Test threw error', { error: error.message });
    return false;
  }
}

// Test 6: Redirect to voice room (frontend test - just verify channel data is returned)
async function testRedirectData() {
  logger.info('=== Test 6: Verify Redirect Data ===');
  
  try {
    // When joining, the response should include channel data for redirect
    const result = await apiRequest(
      'GET',
      `/voice-channels/${testChannel._id}`,
      testUsers.user1.token
    );
    
    if (result.success && result.data.channel) {
      logger.info('✅ PASS: Channel data available for redirect', {
        channelId: result.data.channel._id,
        name: result.data.channel.name
      });
      return true;
    } else {
      logger.error('❌ FAIL: Channel data not available', result.error);
      return false;
    }
  } catch (error) {
    logger.error('❌ FAIL: Test threw error', { error: error.message });
    return false;
  }
}

// Main test runner
async function runAllTests() {
  logger.info('🚀 Starting Voice Channel Joining Tests');
  logger.info('==========================================\n');
  
  try {
    // Login all test users
    logger.info('Logging in test users...');
    testUsers.user1.token = await login(testUsers.user1.email, testUsers.user1.password);
    testUsers.user2.token = await login(testUsers.user2.email, testUsers.user2.password);
    testUsers.user3.token = await login(testUsers.user3.email, testUsers.user3.password);
    logger.info('✅ All users logged in\n');
    
    // Create a test channel for User1
    logger.info('Creating test channel...');
    const channelResult = await apiRequest(
      'POST',
      '/voice-channels',
      testUsers.user1.token,
      {
        name: 'Main Test Channel',
        description: 'Testing all join methods',
        category: 'Gaming',
        maxParticipants: 10,
        isPublic: true
      }
    );
    
    if (!channelResult.success) {
      logger.error('❌ Failed to create test channel', channelResult.error);
      process.exit(1);
    }
    
    testChannel = channelResult.data.channel;
    logger.info('✅ Test channel created', {
      channelId: testChannel._id,
      code: testChannel.uniqueCode
    });
    logger.info('==========================================\n');
    
    // Run all tests
    const results = {
      test1: await testJoinByChannelCard(),
      test2: await testJoinByCode(),
      test3: await testJoinByInvitation(),
      test4: await testJoinFromFriends(),
      test5: await testChannelFullValidation(),
      test6: await testRedirectData()
    };
    
    // Summary
    logger.info('\n==========================================');
    logger.info('📊 TEST SUMMARY');
    logger.info('==========================================');
    
    const passed = Object.values(results).filter(r => r === true).length;
    const total = Object.keys(results).length;
    
    Object.entries(results).forEach(([test, passed]) => {
      logger.info(`${test}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
    });
    
    logger.info(`\nTotal: ${passed}/${total} tests passed`);
    
    if (passed === total) {
      logger.info('🎉 All tests passed!');
      process.exit(0);
    } else {
      logger.error('❌ Some tests failed');
      process.exit(1);
    }
    
  } catch (error) {
    logger.error('Fatal error running tests', { error: error.message });
    process.exit(1);
  }
}

// Run tests
runAllTests();
