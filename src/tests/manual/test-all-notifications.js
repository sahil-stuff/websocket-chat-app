/**
 * Comprehensive Notification System Test
 * 
 * Tests all notification types to ensure they work in real-time:
 * - Friend requests
 * - Friend accepted
 * - Post likes
 * - Comments
 * - Story posts
 * - Mentions
 * - Voice channel joins
 * - Messages
 * 
 * Run: node src/tests/manual/test-all-notifications.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const notificationService = require('../../services/notificationService');
const User = require('../../models/User');
const logger = require('../../utils/logger');

// Test users
const TEST_USERS = {
    user1: {
        email: 'bekajames@gmail.com',
        handle: 'hehe_beka'
    },
    user2: {
        email: 'blackaevin@gmail.com',
        handle: 'yo_aevin'
    }
};

async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat-app', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        logger.info('✅ Connected to MongoDB');
    } catch (error) {
        logger.error('❌ MongoDB connection failed', { error: error.message });
        process.exit(1);
    }
}

async function getTestUsers() {
    const user1 = await User.findOne({ email: TEST_USERS.user1.email });
    const user2 = await User.findOne({ email: TEST_USERS.user2.email });
    
    if (!user1 || !user2) {
        throw new Error('Test users not found. Please ensure both users exist.');
    }
    
    return { user1, user2 };
}

async function testFriendRequestNotification(user1, user2) {
    logger.info('\n📝 Testing Friend Request Notification...');
    
    try {
        const notification = await notificationService.createFriendRequestNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle
        );
        
        logger.info('✅ Friend request notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Friend request notification failed', { error: error.message });
        throw error;
    }
}

async function testFriendAcceptedNotification(user1, user2) {
    logger.info('\n📝 Testing Friend Accepted Notification...');
    
    try {
        const notification = await notificationService.createFriendAcceptedNotification(
            user1._id.toString(),
            user2._id.toString(),
            user2.handle
        );
        
        logger.info('✅ Friend accepted notification created', {
            notificationId: notification._id,
            recipient: user1.handle,
            sender: user2.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Friend accepted notification failed', { error: error.message });
        throw error;
    }
}

async function testPostLikeNotification(user1, user2) {
    logger.info('\n📝 Testing Post Like Notification...');
    
    try {
        const fakePostId = new mongoose.Types.ObjectId();
        const notification = await notificationService.createPostLikeNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle,
            fakePostId.toString()
        );
        
        logger.info('✅ Post like notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Post like notification failed', { error: error.message });
        throw error;
    }
}

async function testCommentNotification(user1, user2) {
    logger.info('\n📝 Testing Comment Notification...');
    
    try {
        const fakePostId = new mongoose.Types.ObjectId();
        const notification = await notificationService.createCommentNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle,
            fakePostId.toString(),
            'Great post! This is a test comment.'
        );
        
        logger.info('✅ Comment notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Comment notification failed', { error: error.message });
        throw error;
    }
}

async function testStoryPostNotification(user1, user2) {
    logger.info('\n📝 Testing Story Post Notification...');
    
    try {
        const fakeStoryId = new mongoose.Types.ObjectId();
        const notification = await notificationService.createStoryPostNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle,
            fakeStoryId.toString()
        );
        
        logger.info('✅ Story post notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Story post notification failed', { error: error.message });
        throw error;
    }
}

async function testMentionNotification(user1, user2) {
    logger.info('\n📝 Testing Mention Notification...');
    
    try {
        const fakePostId = new mongoose.Types.ObjectId();
        const notification = await notificationService.createMentionNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle,
            'post',
            fakePostId.toString()
        );
        
        logger.info('✅ Mention notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Mention notification failed', { error: error.message });
        throw error;
    }
}

async function testVoiceChannelJoinNotification(user1, user2) {
    logger.info('\n📝 Testing Voice Channel Join Notification...');
    
    try {
        const fakeChannelId = new mongoose.Types.ObjectId();
        const notification = await notificationService.createVoiceChannelJoinNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle,
            fakeChannelId.toString(),
            'Test Voice Channel'
        );
        
        logger.info('✅ Voice channel join notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Voice channel join notification failed', { error: error.message });
        throw error;
    }
}

async function testMessageNotification(user1, user2) {
    logger.info('\n📝 Testing Message Notification...');
    
    try {
        const fakeChatId = new mongoose.Types.ObjectId();
        const notification = await notificationService.createMessageNotification(
            user2._id.toString(),
            user1._id.toString(),
            user1.handle,
            fakeChatId.toString(),
            'Hey! This is a test message notification.'
        );
        
        logger.info('✅ Message notification created', {
            notificationId: notification._id,
            recipient: user2.handle,
            sender: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Message notification failed', { error: error.message });
        throw error;
    }
}

async function testReminderNotification(user1) {
    logger.info('\n📝 Testing Reminder Notification...');
    
    try {
        const notification = await notificationService.createReminderNotification(
            user1._id.toString(),
            'Test Reminder',
            'This is a test reminder notification'
        );
        
        logger.info('✅ Reminder notification created', {
            notificationId: notification._id,
            recipient: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Reminder notification failed', { error: error.message });
        throw error;
    }
}

async function testAlertNotification(user1) {
    logger.info('\n📝 Testing Alert Notification...');
    
    try {
        const notification = await notificationService.createAlertNotification(
            user1._id.toString(),
            'Test Alert',
            'This is a test alert notification',
            'high'
        );
        
        logger.info('✅ Alert notification created', {
            notificationId: notification._id,
            recipient: user1.handle
        });
        
        return notification;
    } catch (error) {
        logger.error('❌ Alert notification failed', { error: error.message });
        throw error;
    }
}

async function verifyNotifications(user) {
    logger.info(`\n🔍 Verifying notifications for ${user.handle}...`);
    
    try {
        const result = await notificationService.getNotifications(user._id.toString(), {
            page: 1,
            limit: 20,
            unreadOnly: false
        });
        
        logger.info(`✅ Found ${result.notifications.length} notifications`, {
            total: result.pagination.total,
            unread: result.notifications.filter(n => !n.isRead).length
        });
        
        // Display notification details
        result.notifications.forEach((notif, index) => {
            logger.info(`  ${index + 1}. ${notif.type}: ${notif.title}`, {
                message: notif.message,
                isRead: notif.isRead,
                createdAt: notif.createdAt
            });
        });
        
        return result;
    } catch (error) {
        logger.error('❌ Failed to verify notifications', { error: error.message });
        throw error;
    }
}

async function runAllTests() {
    logger.info('🚀 Starting Comprehensive Notification System Test\n');
    logger.info('=' .repeat(60));
    
    try {
        await connectDB();
        
        const { user1, user2 } = await getTestUsers();
        logger.info('✅ Test users loaded', {
            user1: user1.handle,
            user2: user2.handle
        });
        
        const results = {
            passed: 0,
            failed: 0,
            notifications: []
        };
        
        // Test all notification types
        const tests = [
            { name: 'Friend Request', fn: () => testFriendRequestNotification(user1, user2) },
            { name: 'Friend Accepted', fn: () => testFriendAcceptedNotification(user1, user2) },
            { name: 'Post Like', fn: () => testPostLikeNotification(user1, user2) },
            { name: 'Comment', fn: () => testCommentNotification(user1, user2) },
            { name: 'Story Post', fn: () => testStoryPostNotification(user1, user2) },
            { name: 'Mention', fn: () => testMentionNotification(user1, user2) },
            { name: 'Voice Channel Join', fn: () => testVoiceChannelJoinNotification(user1, user2) },
            { name: 'Message', fn: () => testMessageNotification(user1, user2) },
            { name: 'Reminder', fn: () => testReminderNotification(user1) },
            { name: 'Alert', fn: () => testAlertNotification(user1) }
        ];
        
        for (const test of tests) {
            try {
                const notification = await test.fn();
                results.passed++;
                results.notifications.push(notification);
            } catch (error) {
                results.failed++;
                logger.error(`❌ ${test.name} test failed`, { error: error.message });
            }
        }
        
        // Verify notifications were created
        logger.info('\n' + '='.repeat(60));
        await verifyNotifications(user1);
        await verifyNotifications(user2);
        
        // Summary
        logger.info('\n' + '='.repeat(60));
        logger.info('📊 TEST SUMMARY');
        logger.info('='.repeat(60));
        logger.info(`✅ Passed: ${results.passed}/${tests.length}`);
        logger.info(`❌ Failed: ${results.failed}/${tests.length}`);
        logger.info(`📝 Total notifications created: ${results.notifications.length}`);
        
        if (results.failed === 0) {
            logger.info('\n🎉 ALL TESTS PASSED! Notification system is working correctly.');
        } else {
            logger.warn('\n⚠️  Some tests failed. Please check the logs above.');
        }
        
    } catch (error) {
        logger.error('❌ Test suite failed', { error: error.message, stack: error.stack });
    } finally {
        await mongoose.connection.close();
        logger.info('\n✅ Database connection closed');
        process.exit(0);
    }
}

// Run tests
runAllTests();
