/**
 * Cleanup Script: Remove all friendships and friend requests
 * 
 * Usage: node src/tests/manual/cleanup-friendships.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

const FriendRequest = require('../../models/FriendRequest');
const Friendship = require('../../models/Friendship');

async function cleanup() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
        console.log('✅ Connected to MongoDB\n');
        
        console.log('Deleting all friend requests...');
        const requestsResult = await FriendRequest.deleteMany({});
        console.log(`✅ Deleted ${requestsResult.deletedCount} friend requests\n`);
        
        console.log('Deleting all friendships...');
        const friendshipsResult = await Friendship.deleteMany({});
        console.log(`✅ Deleted ${friendshipsResult.deletedCount} friendships\n`);
        
        console.log('✅ Cleanup complete!');
        
        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Cleanup failed:', error.message);
        process.exit(1);
    }
}

cleanup();
