/**
 * Manual Test Script for Friend Request System
 * 
 * This script tests the friend request functionality
 * Run with: node src/tests/manual/test-friend-request.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

// Test users (you'll need to use actual users from your database)
const USER1 = {
  handle: 'testuser1',
  password: 'password123'
};

const USER2 = {
  handle: 'testuser2', 
  password: 'password123'
};

let user1Token = '';
let user2Token = '';

async function login(handle, password) {
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      identifier: handle,
      password: password
    });
    
    if (response.data.success) {
      console.log(`✅ Logged in as ${handle}`);
      return response.data.token;
    }
  } catch (error) {
    console.error(`❌ Login failed for ${handle}:`, error.response?.data?.message || error.message);
    return null;
  }
}

async function sendFriendRequest(token, toHandle) {
  try {
    const response = await axios.post(
      `${API_URL}/friends/request`,
      { to: toHandle },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (response.data.success) {
      console.log(`✅ Friend request sent to ${toHandle}`);
      return true;
    }
  } catch (error) {
    console.error(`❌ Failed to send friend request:`, error.response?.data?.message || error.message);
    return false;
  }
}

async function getFriendRequests(token) {
  try {
    const response = await axios.get(
      `${API_URL}/friends/requests`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (response.data.success) {
      const requests = response.data.data?.requests || response.data.requests || [];
      console.log(`✅ Found ${requests.length} friend request(s)`);
      return requests;
    }
  } catch (error) {
    console.error(`❌ Failed to get friend requests:`, error.response?.data?.message || error.message);
    return [];
  }
}

async function acceptFriendRequest(token, fromHandle) {
  try {
    const response = await axios.post(
      `${API_URL}/friends/accept`,
      { from: fromHandle },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (response.data.success) {
      console.log(`✅ Accepted friend request from ${fromHandle}`);
      return true;
    }
  } catch (error) {
    console.error(`❌ Failed to accept friend request:`, error.response?.data?.message || error.message);
    return false;
  }
}

async function getFriends(token) {
  try {
    const response = await axios.get(
      `${API_URL}/friends`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (response.data.success) {
      const friends = response.data.data?.friends || response.data.friends || [];
      console.log(`✅ Found ${friends.length} friend(s)`);
      return friends;
    }
  } catch (error) {
    console.error(`❌ Failed to get friends:`, error.response?.data?.message || error.message);
    return [];
  }
}

async function runTests() {
  console.log('\n🧪 Starting Friend Request System Tests\n');
  console.log('=' .repeat(50));
  
  // Step 1: Login as both users
  console.log('\n📝 Step 1: Login as test users');
  user1Token = await login(USER1.handle, USER1.password);
  user2Token = await login(USER2.handle, USER2.password);
  
  if (!user1Token || !user2Token) {
    console.error('\n❌ Test failed: Could not login. Please ensure test users exist.');
    console.log('\nTo create test users, use the registration endpoint or create them manually in the database.');
    return;
  }
  
  // Step 2: Send friend request from user1 to user2
  console.log('\n📝 Step 2: Send friend request');
  const sent = await sendFriendRequest(user1Token, USER2.handle);
  
  if (!sent) {
    console.error('\n❌ Test failed: Could not send friend request');
    return;
  }
  
  // Step 3: Check if user2 received the request
  console.log('\n📝 Step 3: Check received requests');
  const requests = await getFriendRequests(user2Token);
  
  if (requests.length === 0) {
    console.error('\n❌ Test failed: Friend request not received');
    return;
  }
  
  // Step 4: Accept the friend request
  console.log('\n📝 Step 4: Accept friend request');
  const accepted = await acceptFriendRequest(user2Token, USER1.handle);
  
  if (!accepted) {
    console.error('\n❌ Test failed: Could not accept friend request');
    return;
  }
  
  // Step 5: Verify friendship
  console.log('\n📝 Step 5: Verify friendship');
  const user1Friends = await getFriends(user1Token);
  const user2Friends = await getFriends(user2Token);
  
  if (user1Friends.length > 0 && user2Friends.length > 0) {
    console.log('\n✅ All tests passed! Friend request system is working correctly.');
  } else {
    console.error('\n❌ Test failed: Friendship not established');
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('\n✨ Test completed\n');
}

// Run the tests
runTests().catch(error => {
  console.error('\n❌ Test suite failed:', error.message);
  process.exit(1);
});
