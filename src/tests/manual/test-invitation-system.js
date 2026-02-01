/**
 * Manual Test Script for Voice Channel Invitation System
 * 
 * Tests all invitation flows:
 * - Sending invitations
 * - Receiving invitations
 * - Accepting invitations
 * - Declining invitations
 * - Duplicate prevention
 * - Real-time notifications
 */

const axios = require('axios');
const colors = require('colors');

const API_URL = process.env.API_URL || 'http://localhost:4000';

// Test users
let testUser1 = null; // Creator
let testUser2 = null; // Invitee
let testChannel = null;
let testInvitation = null;

/**
 * Helper function to make authenticated API calls
 */
async function apiCall(method, endpoint, data = null, token = null) {
  try {
    const config = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message,
      status: error.response?.status
    };
  }
}

/**
 * Test 1: Setup - Create test users and channel
 */
async function test1_Setup() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 1: Setup - Create Test Users and Channel'.cyan.bold);
  console.log('='.repeat(60).cyan);

  // Create test user 1 (creator)
  console.log('\n📝 Creating test user 1 (creator)...'.yellow);
  const user1Response = await apiCall('POST', '/api/auth/register', {
    handle: `inviter_${Date.now()}`,
    name: 'Invitation Creator',
    email: `inviter_${Date.now()}@test.com`,
    password: 'Test123!@#'
  });

  if (!user1Response.success) {
    console.log('❌ Failed to create user 1:'.red, user1Response.error);
    return false;
  }

  testUser1 = user1Response.data.data;
  console.log('✅ User 1 created:'.green, testUser1.user.handle);

  // Create test user 2 (invitee)
  console.log('\n📝 Creating test user 2 (invitee)...'.yellow);
  const user2Response = await apiCall('POST', '/api/auth/register', {
    handle: `invitee_${Date.now()}`,
    name: 'Invitation Receiver',
    email: `invitee_${Date.now()}@test.com`,
    password: 'Test123!@#'
  });

  if (!user2Response.success) {
    console.log('❌ Failed to create user 2:'.red, user2Response.error);
    return false;
  }

  testUser2 = user2Response.data.data;
  console.log('✅ User 2 created:'.green, testUser2.user.handle);

  // Create a private voice channel
  console.log('\n📝 Creating private voice channel...'.yellow);
  const channelResponse = await apiCall('POST', '/api/voice-channels', {
    name: 'Private Test Channel',
    description: 'Testing invitation system',
    category: 'Social',
    isPublic: false,
    maxParticipants: 5
  }, testUser1.token);

  if (!channelResponse.success) {
    console.log('❌ Failed to create channel:'.red, channelResponse.error);
    return false;
  }

  testChannel = channelResponse.data.data.channel;
  console.log('✅ Channel created:'.green, testChannel.name);
  console.log('   Channel ID:'.gray, testChannel._id);
  console.log('   Is Public:'.gray, testChannel.isPublic);

  return true;
}

/**
 * Test 2: Send invitation
 */
async function test2_SendInvitation() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 2: Send Invitation'.cyan.bold);
  console.log('='.repeat(60).cyan);

  console.log('\n📤 Sending invitation from user 1 to user 2...'.yellow);
  const response = await apiCall('POST', `/api/voice-channels/${testChannel._id}/invite`, {
    userId: testUser2.user._id
  }, testUser1.token);

  if (!response.success) {
    console.log('❌ Failed to send invitation:'.red, response.error);
    return false;
  }

  testInvitation = response.data.data.invitation;
  console.log('✅ Invitation sent successfully!'.green);
  console.log('   Invitation ID:'.gray, testInvitation._id);
  console.log('   Channel:'.gray, testInvitation.channel.name);
  console.log('   Inviter:'.gray, testInvitation.inviter.handle);
  console.log('   Invitee:'.gray, testInvitation.invitee.handle);
  console.log('   Status:'.gray, testInvitation.status);

  return true;
}

/**
 * Test 3: Verify invitation delivery
 */
async function test3_VerifyInvitationDelivery() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 3: Verify Invitation Delivery'.cyan.bold);
  console.log('='.repeat(60).cyan);

  console.log('\n📬 Fetching invitations for user 2...'.yellow);
  const response = await apiCall('GET', '/api/voice-channels/invitations', null, testUser2.token);

  if (!response.success) {
    console.log('❌ Failed to fetch invitations:'.red, response.error);
    return false;
  }

  const invitations = response.data.data.invitations;
  console.log(`✅ Found ${invitations.length} invitation(s)`.green);

  if (invitations.length === 0) {
    console.log('❌ No invitations found!'.red);
    return false;
  }

  const invitation = invitations[0];
  console.log('\n📋 Invitation details:'.cyan);
  console.log('   Channel:'.gray, invitation.channel.name);
  console.log('   Category:'.gray, invitation.channel.category);
  console.log('   Inviter:'.gray, invitation.inviter.handle);
  console.log('   Status:'.gray, invitation.status);
  console.log('   Created:'.gray, new Date(invitation.createdAt).toLocaleString());

  return true;
}

/**
 * Test 4: Prevent duplicate invitations
 */
async function test4_PreventDuplicateInvitations() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 4: Prevent Duplicate Invitations'.cyan.bold);
  console.log('='.repeat(60).cyan);

  console.log('\n🔄 Attempting to send duplicate invitation...'.yellow);
  const response = await apiCall('POST', `/api/voice-channels/${testChannel._id}/invite`, {
    userId: testUser2.user._id
  }, testUser1.token);

  if (response.success) {
    console.log('❌ Duplicate invitation was allowed (should be prevented)!'.red);
    return false;
  }

  console.log('✅ Duplicate invitation prevented!'.green);
  console.log('   Error message:'.gray, response.error);

  return true;
}

/**
 * Test 5: Decline invitation
 */
async function test5_DeclineInvitation() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 5: Decline Invitation'.cyan.bold);
  console.log('='.repeat(60).cyan);

  // First, send a new invitation
  console.log('\n📤 Creating a new invitation for decline test...'.yellow);
  
  // Create another channel
  const channelResponse = await apiCall('POST', '/api/voice-channels', {
    name: 'Decline Test Channel',
    description: 'Testing decline flow',
    category: 'Gaming',
    isPublic: false,
    maxParticipants: 5
  }, testUser1.token);

  if (!channelResponse.success) {
    console.log('❌ Failed to create test channel:'.red, channelResponse.error);
    return false;
  }

  const declineChannel = channelResponse.data.data.channel;

  // Send invitation
  const inviteResponse = await apiCall('POST', `/api/voice-channels/${declineChannel._id}/invite`, {
    userId: testUser2.user._id
  }, testUser1.token);

  if (!inviteResponse.success) {
    console.log('❌ Failed to send invitation:'.red, inviteResponse.error);
    return false;
  }

  const invitationToDecline = inviteResponse.data.data.invitation;
  console.log('✅ Invitation created:'.green, invitationToDecline._id);

  // Decline the invitation
  console.log('\n❌ Declining invitation...'.yellow);
  const declineResponse = await apiCall('POST', `/api/voice-channels/invitations/${invitationToDecline._id}/decline`, null, testUser2.token);

  if (!declineResponse.success) {
    console.log('❌ Failed to decline invitation:'.red, declineResponse.error);
    return false;
  }

  console.log('✅ Invitation declined successfully!'.green);

  // Verify invitation is no longer in pending list
  console.log('\n🔍 Verifying invitation removed from pending list...'.yellow);
  const listResponse = await apiCall('GET', '/api/voice-channels/invitations', null, testUser2.token);

  if (!listResponse.success) {
    console.log('❌ Failed to fetch invitations:'.red, listResponse.error);
    return false;
  }

  const pendingInvitations = listResponse.data.data.invitations;
  const stillPending = pendingInvitations.find(inv => inv._id === invitationToDecline._id);

  if (stillPending) {
    console.log('❌ Declined invitation still in pending list!'.red);
    return false;
  }

  console.log('✅ Declined invitation removed from pending list!'.green);

  return true;
}

/**
 * Test 6: Accept invitation
 */
async function test6_AcceptInvitation() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 6: Accept Invitation'.cyan.bold);
  console.log('='.repeat(60).cyan);

  console.log('\n✅ Accepting original invitation...'.yellow);
  const response = await apiCall('POST', `/api/voice-channels/invitations/${testInvitation._id}/accept`, null, testUser2.token);

  if (!response.success) {
    console.log('❌ Failed to accept invitation:'.red, response.error);
    return false;
  }

  const channel = response.data.data.channel;
  console.log('✅ Invitation accepted successfully!'.green);
  console.log('   Channel:'.gray, channel.name);
  console.log('   Participants:'.gray, channel.participants.length);

  // Verify user is now in the channel
  console.log('\n🔍 Verifying user added to channel...'.yellow);
  const channelResponse = await apiCall('GET', `/api/voice-channels/${testChannel._id}`, null, testUser2.token);

  if (!channelResponse.success) {
    console.log('❌ Failed to fetch channel:'.red, channelResponse.error);
    return false;
  }

  const updatedChannel = channelResponse.data.data.channel;
  const isParticipant = updatedChannel.participants.some(p => p._id === testUser2.user._id);

  if (!isParticipant) {
    console.log('❌ User not added to channel participants!'.red);
    return false;
  }

  console.log('✅ User successfully added to channel!'.green);
  console.log('   Total participants:'.gray, updatedChannel.participants.length);

  // Verify invitation removed from pending list
  console.log('\n🔍 Verifying invitation removed from pending list...'.yellow);
  const listResponse = await apiCall('GET', '/api/voice-channels/invitations', null, testUser2.token);

  if (!listResponse.success) {
    console.log('❌ Failed to fetch invitations:'.red, listResponse.error);
    return false;
  }

  const pendingInvitations = listResponse.data.data.invitations;
  const stillPending = pendingInvitations.find(inv => inv._id === testInvitation._id);

  if (stillPending) {
    console.log('❌ Accepted invitation still in pending list!'.red);
    return false;
  }

  console.log('✅ Accepted invitation removed from pending list!'.green);

  return true;
}

/**
 * Test 7: Non-creator cannot invite
 */
async function test7_NonCreatorCannotInvite() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 7: Non-Creator Cannot Invite'.cyan.bold);
  console.log('='.repeat(60).cyan);

  // Create a third user
  console.log('\n📝 Creating test user 3...'.yellow);
  const user3Response = await apiCall('POST', '/api/auth/register', {
    handle: `user3_${Date.now()}`,
    name: 'Test User 3',
    email: `user3_${Date.now()}@test.com`,
    password: 'Test123!@#'
  });

  if (!user3Response.success) {
    console.log('❌ Failed to create user 3:'.red, user3Response.error);
    return false;
  }

  const testUser3 = user3Response.data.data;
  console.log('✅ User 3 created:'.green, testUser3.user.handle);

  // User 2 (non-creator) tries to invite user 3
  console.log('\n🚫 User 2 (non-creator) attempting to invite user 3...'.yellow);
  const response = await apiCall('POST', `/api/voice-channels/${testChannel._id}/invite`, {
    userId: testUser3.user._id
  }, testUser2.token);

  if (response.success) {
    console.log('❌ Non-creator was allowed to invite (should be prevented)!'.red);
    return false;
  }

  console.log('✅ Non-creator invitation prevented!'.green);
  console.log('   Error message:'.gray, response.error);

  return true;
}

/**
 * Test 8: Cannot invite user already in channel
 */
async function test8_CannotInviteExistingParticipant() {
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST 8: Cannot Invite Existing Participant'.cyan.bold);
  console.log('='.repeat(60).cyan);

  console.log('\n🚫 Attempting to invite user already in channel...'.yellow);
  const response = await apiCall('POST', `/api/voice-channels/${testChannel._id}/invite`, {
    userId: testUser2.user._id
  }, testUser1.token);

  if (response.success) {
    console.log('❌ Invitation to existing participant was allowed (should be prevented)!'.red);
    return false;
  }

  console.log('✅ Invitation to existing participant prevented!'.green);
  console.log('   Error message:'.gray, response.error);

  return true;
}

/**
 * Run all tests
 */
async function runAllTests() {
  console.log('\n' + '╔'.repeat(60).rainbow);
  console.log('  VOICE CHANNEL INVITATION SYSTEM TEST SUITE'.rainbow.bold);
  console.log('╚'.repeat(60).rainbow);

  const tests = [
    { name: 'Setup', fn: test1_Setup },
    { name: 'Send Invitation', fn: test2_SendInvitation },
    { name: 'Verify Invitation Delivery', fn: test3_VerifyInvitationDelivery },
    { name: 'Prevent Duplicate Invitations', fn: test4_PreventDuplicateInvitations },
    { name: 'Decline Invitation', fn: test5_DeclineInvitation },
    { name: 'Accept Invitation', fn: test6_AcceptInvitation },
    { name: 'Non-Creator Cannot Invite', fn: test7_NonCreatorCannotInvite },
    { name: 'Cannot Invite Existing Participant', fn: test8_CannotInviteExistingParticipant }
  ];

  const results = [];

  for (const test of tests) {
    try {
      const result = await test.fn();
      results.push({ name: test.name, passed: result });
      
      if (!result) {
        console.log(`\n⚠️  Test "${test.name}" failed. Continuing with remaining tests...`.yellow);
      }
    } catch (error) {
      console.log(`\n❌ Test "${test.name}" threw an error:`.red, error.message);
      results.push({ name: test.name, passed: false });
    }
  }

  // Print summary
  console.log('\n' + '='.repeat(60).cyan);
  console.log('TEST SUMMARY'.cyan.bold);
  console.log('='.repeat(60).cyan);

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;

  results.forEach(result => {
    const icon = result.passed ? '✅' : '❌';
    const color = result.passed ? 'green' : 'red';
    console.log(`${icon} ${result.name}`[color]);
  });

  console.log('\n' + '-'.repeat(60).gray);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`.bold);
  
  if (failed === 0) {
    console.log('\n🎉 All tests passed!'.green.bold);
  } else {
    console.log(`\n⚠️  ${failed} test(s) failed`.yellow.bold);
  }
  
  console.log('='.repeat(60).cyan + '\n');
}

// Run tests
runAllTests().catch(error => {
  console.error('\n❌ Test suite failed:'.red, error);
  process.exit(1);
});
