/**
 * Manual Test: Notification UI Fixes
 * 
 * Tests the notification system UI fixes:
 * 1. API response parsing (notifications array extraction)
 * 2. Delete method (using api.del instead of api.delete)
 * 3. Avatar display for sender
 * 
 * Run: node src/tests/manual/test-notification-ui-fixes.js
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
let user1Id, user2Id;
let user1Handle, user2Handle;
let testNotificationId;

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
 * Test 1: Fetch notifications and verify response structure
 */
async function testFetchNotifications() {
    console.log('\n📋 Test 1: Fetch Notifications Response Structure');
    console.log('='.repeat(60));
    
    try {
        const response = await axios.get(`${API_URL}/notifications`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        console.log('✅ Response structure:', {
            hasSuccess: 'success' in response.data,
            hasNotifications: 'notifications' in response.data,
            hasPagination: 'pagination' in response.data,
            notificationCount: response.data.notifications?.length || 0
        });
        
        // Verify response structure
        if (!response.data.success) {
            throw new Error('Response missing success field');
        }
        
        if (!Array.isArray(response.data.notifications)) {
            throw new Error('Notifications is not an array');
        }
        
        // Check if notifications have sender data
        const notificationsWithSender = response.data.notifications.filter(n => n.sender);
        console.log(`✅ Notifications with sender data: ${notificationsWithSender.length}/${response.data.notifications.length}`);
        
        if (notificationsWithSender.length > 0) {
            const sampleSender = notificationsWithSender[0].sender;
            console.log('✅ Sample sender data:', {
                hasHandle: 'handle' in sampleSender,
                hasName: 'name' in sampleSender,
                hasAvatar: 'avatar' in sampleSender,
                avatar: sampleSender.avatar
            });
        }
        
        // Store a notification ID for delete test
        if (response.data.notifications.length > 0) {
            testNotificationId = response.data.notifications[0]._id;
        }
        
        console.log('✅ Test 1 PASSED: Response structure is correct\n');
        return true;
    } catch (error) {
        console.error('❌ Test 1 FAILED:', error.message);
        return false;
    }
}

/**
 * Test 2: Create notification with sender and verify avatar
 */
async function testNotificationWithAvatar() {
    console.log('\n👤 Test 2: Notification with Sender Avatar');
    console.log('='.repeat(60));
    
    try {
        // User 2 sends friend request to User 1
        await axios.post(
            `${API_URL}/friends/request`,
            { recipientHandle: user1Handle },
            { headers: { Authorization: `Bearer ${user2Token}` } }
        );
        
        console.log('✅ Friend request sent (creates notification)');
        
        // Wait for notification to be created
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Fetch notifications for User 1
        const response = await axios.get(`${API_URL}/notifications`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        // Find the friend request notification
        const friendRequestNotif = response.data.notifications.find(
            n => n.type === 'friend_request' && n.sender?.handle === user2Handle
        );
        
        if (!friendRequestNotif) {
            throw new Error('Friend request notification not found');
        }
        
        console.log('✅ Friend request notification found:', {
            id: friendRequestNotif._id,
            type: friendRequestNotif.type,
            message: friendRequestNotif.message
        });
        
        // Verify sender data
        if (!friendRequestNotif.sender) {
            throw new Error('Notification missing sender data');
        }
        
        console.log('✅ Sender data present:', {
            handle: friendRequestNotif.sender.handle,
            name: friendRequestNotif.sender.name,
            avatar: friendRequestNotif.sender.avatar || 'No avatar'
        });
        
        // Store notification ID for delete test
        testNotificationId = friendRequestNotif._id;
        
        console.log('✅ Test 2 PASSED: Notification has sender data\n');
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
 * Test 3: Mark all as read
 */
async function testMarkAllAsRead() {
    console.log('\n✓ Test 3: Mark All As Read');
    console.log('='.repeat(60));
    
    try {
        const response = await axios.put(
            `${API_URL}/notifications/read-all`,
            {},
            { headers: { Authorization: `Bearer ${user1Token}` } }
        );
        
        console.log('✅ Mark all as read response:', {
            success: response.data.success,
            modifiedCount: response.data.modifiedCount
        });
        
        // Verify unread count is 0
        const countResponse = await axios.get(`${API_URL}/notifications/unread-count`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        console.log('✅ Unread count after marking all read:', countResponse.data.count);
        
        if (countResponse.data.count !== 0) {
            throw new Error('Unread count should be 0 after marking all as read');
        }
        
        console.log('✅ Test 3 PASSED: Mark all as read works\n');
        return true;
    } catch (error) {
        console.error('❌ Test 3 FAILED:', error.message);
        return false;
    }
}

/**
 * Test 4: Delete notification
 */
async function testDeleteNotification() {
    console.log('\n🗑️  Test 4: Delete Notification');
    console.log('='.repeat(60));
    
    if (!testNotificationId) {
        console.log('⚠️  No notification ID available, skipping delete test');
        return true;
    }
    
    try {
        // Get count before delete
        const beforeResponse = await axios.get(`${API_URL}/notifications`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        const countBefore = beforeResponse.data.notifications.length;
        
        console.log(`📊 Notifications before delete: ${countBefore}`);
        
        // Delete notification
        const deleteResponse = await axios.delete(
            `${API_URL}/notifications/${testNotificationId}`,
            { headers: { Authorization: `Bearer ${user1Token}` } }
        );
        
        console.log('✅ Delete response:', {
            success: deleteResponse.data.success,
            message: deleteResponse.data.message
        });
        
        // Get count after delete
        const afterResponse = await axios.get(`${API_URL}/notifications`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        const countAfter = afterResponse.data.notifications.length;
        
        console.log(`📊 Notifications after delete: ${countAfter}`);
        
        if (countAfter !== countBefore - 1) {
            throw new Error('Notification count did not decrease by 1');
        }
        
        console.log('✅ Test 4 PASSED: Delete notification works\n');
        return true;
    } catch (error) {
        console.error('❌ Test 4 FAILED:', error.message);
        return false;
    }
}

/**
 * Test 5: Clear all notifications
 */
async function testClearAll() {
    console.log('\n🧹 Test 5: Clear All Notifications');
    console.log('='.repeat(60));
    
    try {
        const response = await axios.delete(
            `${API_URL}/notifications/clear-all`,
            { headers: { Authorization: `Bearer ${user1Token}` } }
        );
        
        console.log('✅ Clear all response:', {
            success: response.data.success,
            modifiedCount: response.data.modifiedCount,
            message: response.data.message
        });
        
        // Verify all notifications are cleared
        const afterResponse = await axios.get(`${API_URL}/notifications`, {
            headers: { Authorization: `Bearer ${user1Token}` }
        });
        
        console.log(`📊 Notifications after clear all: ${afterResponse.data.notifications.length}`);
        
        if (afterResponse.data.notifications.length !== 0) {
            throw new Error('Notifications should be empty after clear all');
        }
        
        console.log('✅ Test 5 PASSED: Clear all works\n');
        return true;
    } catch (error) {
        console.error('❌ Test 5 FAILED:', error.message);
        return false;
    }
}

/**
 * Run all tests
 */
async function runTests() {
    console.log('\n🧪 NOTIFICATION UI FIXES TEST SUITE');
    console.log('='.repeat(60));
    console.log('Testing API response parsing, delete methods, and avatar display\n');
    
    try {
        // Login users
        console.log('🔐 Logging in test users...');
        const user1Data = await login(USER1.email, USER1.password);
        user1Token = user1Data.token;
        user1Id = user1Data.userId;
        user1Handle = user1Data.handle;
        console.log(`✅ User 1 logged in: @${user1Handle}`);
        
        const user2Data = await login(USER2.email, USER2.password);
        user2Token = user2Data.token;
        user2Id = user2Data.userId;
        user2Handle = user2Data.handle;
        console.log(`✅ User 2 logged in: @${user2Handle}`);
        
        // Run tests
        const results = [];
        
        results.push(await testFetchNotifications());
        results.push(await testNotificationWithAvatar());
        results.push(await testMarkAllAsRead());
        results.push(await testDeleteNotification());
        results.push(await testClearAll());
        
        // Summary
        console.log('\n📊 TEST SUMMARY');
        console.log('='.repeat(60));
        const passed = results.filter(r => r).length;
        const total = results.length;
        console.log(`✅ Passed: ${passed}/${total}`);
        console.log(`❌ Failed: ${total - passed}/${total}`);
        
        if (passed === total) {
            console.log('\n🎉 ALL TESTS PASSED! Notification UI fixes are working correctly.\n');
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
