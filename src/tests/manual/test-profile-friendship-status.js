/**
 * Manual Test: Profile Friendship Status
 * 
 * Tests the profile page friendship status display:
 * 1. Check if users are friends
 * 2. Display correct button (Add Friend vs Unfriend)
 * 3. Display friendship duration
 * 
 * Run: node src/tests/manual/test-profile-friendship-status.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

// Test users
const USER1 = {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021'
};

const USER2 = {
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021'
};

let user1Token, user2Token;
let user1Handle, user2Handle;

/**
 * Login user
 */
async function login(email, password) {
    try {
        const response = await axios.post(`${API_URL}/auth/login`, {
            email,
            password
        });
        
        return {
            token: response.data.token,
            userId: response.data.user._id,
            handle: response.data.user.handle
        };
    } catch (error) {
        console.error('Login error:', error.response?.data || error.message);
        throw error;
    }
}

/**
 * Test 1: Get friends list and check structure
 */
async function testGetFriends() {
    console.log('\n👥 Test 1: Get Friends List');
    console.log('='.repeat(60));
    
    try {
        const response = await axios.get(`${API_URL}/friends`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        console.log('✅ Response structure:', {
            hasSuccess: 'success' in response.data,
            hasData: 'data' in response.data,
            friendCount: response.data.data?.length || 0
        });
        
        // Verify response structure
        if (!response.data.success) {
            throw new Error('Response missing success field');
        }
        
        if (!Array.isArray(response.data.data)) {
            throw new Error('Data is not an array');
        }
        
        // Check if friends have required fields
        if (response.data.data.length > 0) {
            const sampleFriend = response.data.data[0];
            console.log('✅ Sample friend data:', {
                hasHandle: 'handle' in sampleFriend,
                hasName: 'name' in sampleFriend,
                hasAvatar: 'avatar' in sampleFriend,
                hasFriendsSince: 'friendsSince' in sampleFriend,
                handle: sampleFriend.handle,
                friendsSince: sampleFriend.friendsSince
            });
            
            // Check if User 2 is in the friends list
            const isUser2Friend = response.data.data.some(
                friend => friend.handle === user2Handle
            );
            
            console.log(`✅ User 2 (@${user2Handle}) is ${isUser2Friend ? 'a friend' : 'NOT a friend'}`);
            
            if (isUser2Friend) {
                const user2Data = response.data.data.find(f => f.handle === user2Handle);
                console.log('✅ User 2 friendship data:', {
                    handle: user2Data.handle,
                    name: user2Data.name,
                    friendsSince: user2Data.friendsSince,
                    formattedDate: new Date(user2Data.friendsSince).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                    })
                });
            }
        } else {
            console.log('⚠️  No friends found');
        }
        
        console.log('✅ Test 1 PASSED\n');
        return true;
    } catch (error) {
        console.error('❌ Test 1 FAILED:', error.message);
        if (error.response?.data) {
            console.error('Error details:', error.response.data);
        }
        return false;
    }
}

/**
 * Test 2: Check friendship status endpoint
 */
async function testCheckFriendshipStatus() {
    console.log('\n🔍 Test 2: Check Friendship Status Endpoint');
    console.log('='.repeat(60));
    
    try {
        const response = await axios.get(`${API_URL}/friends/status/${user2Handle}`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        console.log('✅ Response:', {
            success: response.data.success,
            status: response.data.data.status
        });
        
        if (response.data.data.status) {
            console.log('✅ Users ARE friends');
        } else {
            console.log('⚠️  Users are NOT friends');
        }
        
        console.log('✅ Test 2 PASSED\n');
        return true;
    } catch (error) {
        console.error('❌ Test 2 FAILED:', error.message);
        if (error.response?.data) {
            console.error('Error details:', error.response.data);
        }
        return false;
    }
}

/**
 * Test 3: Ensure users are friends (send and accept request if needed)
 */
async function ensureFriendship() {
    console.log('\n🤝 Test 3: Ensure Users Are Friends');
    console.log('='.repeat(60));
    
    try {
        // Check if already friends
        const statusResponse = await axios.get(`${API_URL}/friends/status/${user2Handle}`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        if (statusResponse.data.data.status) {
            console.log('✅ Users are already friends');
            return true;
        }
        
        console.log('⚠️  Users are not friends, sending friend request...');
        
        // Send friend request from User 1 to User 2
        try {
            await axios.post(
                `${API_URL}/friends/request`,
                { to: user2Handle },
                { headers: { Authorization: `Bearer ${user1Token}` } }
            );
            console.log('✅ Friend request sent');
        } catch (error) {
            if (error.response?.data?.message?.includes('already sent')) {
                console.log('⚠️  Friend request already sent');
            } else {
                throw error;
            }
        }
        
        // Accept friend request as User 2
        await axios.post(
            `${API_URL}/friends/accept`,
            { from: user1Handle },
            { headers: { Authorization: `Bearer ${user2Token}` } }
        );
        console.log('✅ Friend request accepted');
        
        // Verify friendship
        const verifyResponse = await axios.get(`${API_URL}/friends/status/${user2Handle}`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        if (verifyResponse.data.data.status) {
            console.log('✅ Friendship verified');
        } else {
            throw new Error('Friendship not established');
        }
        
        console.log('✅ Test 3 PASSED\n');
        return true;
    } catch (error) {
        console.error('❌ Test 3 FAILED:', error.message);
        if (error.response?.data) {
            console.error('Error details:', error.response.data);
        }
        return false;
    }
}

/**
 * Test 4: Verify friendship date format
 */
async function testFriendshipDateFormat() {
    console.log('\n📅 Test 4: Friendship Date Format');
    console.log('='.repeat(60));
    
    try {
        const response = await axios.get(`${API_URL}/friends`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        const user2Friend = response.data.data.find(f => f.handle === user2Handle);
        
        if (!user2Friend) {
            throw new Error('User 2 not found in friends list');
        }
        
        if (!user2Friend.friendsSince) {
            throw new Error('friendsSince field missing');
        }
        
        const friendsSince = new Date(user2Friend.friendsSince);
        const formattedDate = friendsSince.toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric'
        });
        
        console.log('✅ Friendship date:', {
            raw: user2Friend.friendsSince,
            parsed: friendsSince.toISOString(),
            formatted: formattedDate
        });
        
        console.log('✅ Display text: "Friends since ' + formattedDate + '"');
        
        console.log('✅ Test 4 PASSED\n');
        return true;
    } catch (error) {
        console.error('❌ Test 4 FAILED:', error.message);
        return false;
    }
}

/**
 * Run all tests
 */
async function runTests() {
    console.log('\n🧪 PROFILE FRIENDSHIP STATUS TEST SUITE');
    console.log('='.repeat(60));
    console.log('Testing friendship status display on profile page\n');
    
    try {
        // Login users
        console.log('🔐 Logging in test users...');
        const user1Data = await login(USER1.email, USER1.password);
        user1Token = user1Data.token;
        user1Handle = user1Data.handle;
        console.log(`✅ User 1 logged in: @${user1Handle}`);
        
        const user2Data = await login(USER2.email, USER2.password);
        user2Token = user2Data.token;
        user2Handle = user2Data.handle;
        console.log(`✅ User 2 logged in: @${user2Handle}`);
        
        // Run tests
        const results = [];
        
        results.push(await ensureFriendship());
        results.push(await testGetFriends());
        results.push(await testCheckFriendshipStatus());
        results.push(await testFriendshipDateFormat());
        
        // Summary
        console.log('\n📊 TEST SUMMARY');
        console.log('='.repeat(60));
        const passed = results.filter(r => r).length;
        const total = results.length;
        console.log(`✅ Passed: ${passed}/${total}`);
        console.log(`❌ Failed: ${total - passed}/${total}`);
        
        if (passed === total) {
            console.log('\n🎉 ALL TESTS PASSED!');
            console.log('\n📋 Expected Profile Behavior:');
            console.log('   - When viewing a friend\'s profile:');
            console.log('     ✓ Show "Unfriend" button (red)');
            console.log('     ✓ Show "Friends since [Month Year]" text');
            console.log('   - When viewing a non-friend\'s profile:');
            console.log('     ✓ Show "Add Friend" button (blue)');
            console.log('     ✓ No friendship date displayed\n');
        } else {
            console.log('\n⚠️  SOME TESTS FAILED. Please review the errors above.\n');
        }
        
    } catch (error) {
        console.error('\n❌ Test suite failed:', error.message);
        process.exit(1);
    }
}

// Run tests
runTests();
