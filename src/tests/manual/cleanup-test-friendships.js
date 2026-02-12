/**
 * Cleanup Test Friendships
 * 
 * Removes all friendships and friend requests between test users
 * Run: node src/tests/manual/cleanup-test-friendships.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../../models/User');
const Friendship = require('../../models/Friendship');
const FriendRequest = require('../../models/FriendRequest');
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
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat-app');
        logger.info('✅ Connected to MongoDB');
    } catch (error) {
        logger.error('❌ MongoDB connection failed', { error: error.message });
        process.exit(1);
    }
}

async function cleanup() {
    logger.info('🧹 Starting cleanup of test friendships...\n');
    
    try {
        // Get test users
        const user1 = await User.findOne({ email: TEST_USERS.user1.email });
        const user2 = await User.findOne({ email: TEST_USERS.user2.email });
        
        if (!user1 || !user2) {
            logger.error('❌ Test users not found');
            return;
        }
        
        logger.info('Found test users:', {
            user1: user1.handle,
            user2: user2.handle
        });
        
        // Delete friendships
        const friendshipResult = await Friendship.deleteMany({
            $or: [
                { user1: user1._id, user2: user2._id },
                { user1: user2._id, user2: user1._id }
            ]
        });
        
        logger.info(`✅ Deleted ${friendshipResult.deletedCount} friendships`);
        
        // Delete friend requests
        const requestResult = await FriendRequest.deleteMany({
            $or: [
                { sender: user1._id, receiver: user2._id },
                { sender: user2._id, receiver: user1._id }
            ]
        });
        
        logger.info(`✅ Deleted ${requestResult.deletedCount} friend requests`);
        
        logger.info('\n🎉 Cleanup complete! You can now test friend requests again.');
        
    } catch (error) {
        logger.error('❌ Cleanup failed', { error: error.message, stack: error.stack });
    } finally {
        await mongoose.connection.close();
        logger.info('✅ Database connection closed');
        process.exit(0);
    }
}

// Run cleanup
connectDB().then(cleanup);
