/**
 * Manual Test Script: Friend Requests
 * 
 * Tests friend request functionality end-to-end with real user accounts
 * 
 * Usage: node src/tests/manual/test-friend-requests.js
 */

const axios = require('axios');
const logger = require('../../utils/logger');

const API_URL = 'http://localhost:4000/api';

// Test user credentials
const USER1 = {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021',
    name: 'Beka James'
};

const USER2 = {
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021',
    name: 'Aevin Black'
};

let user1Token = null;
let user1Handle = null;
let user2Token = null;
let user2Handle = null;

/**
 * Login user and get token
 */
async function login(email, password, userName) {
    try {
        logger.info(`Logging in ${userName}...`);
        const response = await axios.post(`${API_URL}/auth/login`, {
            email,
            password
        });
        
        if (response.data.success) {
            logger.info(`✅ ${userName} logged in successfully`);
            return {
                token: response.data.data.token,
                handle: response.data.data.user.handle,
                userId: response.data.data.user._id
            };
        } else {
            throw new Error('Login failed');
        }
    } catch (error) {
        logger.error(`❌ Login failed for ${userName}:`, {
            error: error.response?.data || error.message
        });
        throw error;
    }
}

/**
 * Send friend request
 */
async function sendFriendRequest(fromToken, toHandle, fromName, toName) {
    try {
        logger.info(`${fromName} sending friend request to ${toName} (${toHandle})...`);
        const response = await axios.post(
            `${API_URL}/friends/request`,
            { toHandle },
            { headers: { Authorization: `Bearer ${fromToken}` } }
        );
        
        if (response.data.success) {
            logger.info(`✅ Friend request sent successfully`);
            return true;
        } else {
            throw new Error('Failed to send friend request');
        }
    } catch (error) {
        logger.error(`❌ Failed to send friend request:`, {
            error: error.response?.data || error.message,
            status: error.response?.status
        });
        throw error;
    }
}

/**
 * Get friend requests
 */
async function getFriendRequests(token, userName, type = 'received') {
    try {
        logger.info(`Getting ${type} friend requests for ${userName}...`);
        const response = await axios.get(
            `${API_URL}/friends/requests?type=${type}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.success) {
            const requests = response.data.data;
            logger.info(`✅ Found ${requests.length} ${type} friend request(s)`);
            return requests;
        } else {
            throw new Error('Failed to get friend requests');
        }
    } catch (error) {
        logger.error(`❌ Failed to get friend requests:`, {
            error: error.response?.data || error.message
        });
        throw error;
    }
}

/**
 * Accept friend request
 */
async function acceptFriendRequest(token, fromHandle, userName) {
    try {
        logger.info(`${userName} accepting friend request from ${fromHandle}...`);
        const response = await axios.post(
            `${API_URL}/friends/accept`,
            { from: fromHandle },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.success) {
            logger.info(`✅ Friend request accepted successfully`);
            return true;
        } else {
            throw new Error('Failed to accept friend request');
        }
    } catch (error) {
        logger.error(`❌ Failed to accept friend request:`, {
            error: error.response?.data || error.message
        });
        throw error;
    }
}

/**
 * Get friends list
 */
async function getFriends(token, userName) {
    try {
        logger.info(`Getting friends list for ${userName}...`);
        const response = await axios.get(
            `${API_URL}/friends`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.success) {
            const friends = response.data.data;
            logger.info(`✅ ${userName} has ${friends.length} friend(s)`);
            return friends;
        } else {
            throw new Error('Failed to get friends');
        }
    } catch (error) {
        logger.error(`❌ Failed to get friends:`, {
            error: error.response?.data || error.message
        });
        throw error;
    }
}

/**
 * Remove friend (for cleanup)
 */
async function removeFriend(token, friendHandle, userName) {
    try {
        logger.info(`${userName} removing friend ${friendHandle}...`);
        const response = await axios.delete(
            `${API_URL}/friends/${friendHandle}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.success) {
            logger.info(`✅ Friend removed successfully`);
            return true;
        }
    } catch (error) {
        // Ignore errors during cleanup
        logger.info(`Note: Could not remove friend (may not exist)`);
        return false;
    }
}

/**
 * Main test function
 */
async function runTests() {
    console.log('\n========================================');
    console.log('🧪 FRIEND REQUEST FUNCTIONALITY TEST');
    console.log('========================================\n');
    
    try {
        // Step 1: Login both users
        console.log('📝 Step 1: Login both users\n');
        const user1Data = await login(USER1.email, USER1.password, USER1.name);
        user1Token = user1Data.token;
        user1Handle = user1Data.handle;
        
        const user2Data = await login(USER2.email, USER2.password, USER2.name);
        user2Token = user2Data.token;
        user2Handle = user2Data.handle;
        
        console.log(`\n✅ Both users logged in successfully`);
        console.log(`   ${USER1.name}: @${user1Handle}`);
        console.log(`   ${USER2.name}: @${user2Handle}\n`);
        
        // Step 1.5: Cleanup - Remove existing friendship if any
        console.log('📝 Step 1.5: Cleanup existing friendship (if any)\n');
        await removeFriend(user1Token, user2Handle, USER1.name);
        await removeFriend(user2Token, user1Handle, USER2.name);
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Step 2: Send friend request from User1 to User2
        console.log('📝 Step 2: Send friend request\n');
        await sendFriendRequest(user1Token, user2Handle, USER1.name, USER2.name);
        
        // Wait a bit for the request to be processed
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Step 3: Check User2's received requests
        console.log('\n📝 Step 3: Check received friend requests\n');
        const receivedRequests = await getFriendRequests(user2Token, USER2.name, 'received');
        
        if (receivedRequests.length === 0) {
            throw new Error('No friend requests found for User2');
        }
        
        const requestFromUser1 = receivedRequests.find(
            req => req.sender.handle === user1Handle
        );
        
        if (!requestFromUser1) {
            throw new Error(`Friend request from ${USER1.name} not found`);
        }
        
        console.log(`✅ Friend request found from ${USER1.name}\n`);
        
        // Step 4: Accept friend request
        console.log('📝 Step 4: Accept friend request\n');
        await acceptFriendRequest(user2Token, user1Handle, USER2.name);
        
        // Wait a bit for the acceptance to be processed
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Step 5: Verify both users are now friends
        console.log('\n📝 Step 5: Verify friendship\n');
        const user1Friends = await getFriends(user1Token, USER1.name);
        const user2Friends = await getFriends(user2Token, USER2.name);
        
        const user1HasUser2 = user1Friends.some(f => f.handle === user2Handle);
        const user2HasUser1 = user2Friends.some(f => f.handle === user1Handle);
        
        if (user1HasUser2 && user2HasUser1) {
            console.log(`\n✅ Friendship verified!`);
            console.log(`   ${USER1.name} has ${USER2.name} in friends list`);
            console.log(`   ${USER2.name} has ${USER1.name} in friends list\n`);
        } else {
            throw new Error('Friendship not properly established');
        }
        
        // Test Summary
        console.log('\n========================================');
        console.log('✅ ALL TESTS PASSED!');
        console.log('========================================\n');
        console.log('Test Results:');
        console.log('  ✅ User login');
        console.log('  ✅ Send friend request');
        console.log('  ✅ Receive friend request');
        console.log('  ✅ Accept friend request');
        console.log('  ✅ Friendship established');
        console.log('  ✅ Friends list updated\n');
        
        process.exit(0);
        
    } catch (error) {
        console.log('\n========================================');
        console.log('❌ TEST FAILED');
        console.log('========================================\n');
        console.error('Error:', error.message);
        console.log('');
        process.exit(1);
    }
}

// Run tests
runTests();
