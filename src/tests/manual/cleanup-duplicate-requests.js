/**
 * Cleanup Duplicate Friend Requests
 * 
 * Removes pending friend requests when users are already friends
 * 
 * Run: node src/tests/manual/cleanup-duplicate-requests.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../../models/User');
const Friendship = require('../../models/Friendship');
const FriendRequest = require('../../models/FriendRequest');

const USER1_EMAIL = 'bekajames@gmail.com';
const USER2_EMAIL = 'blackaevin@gmail.com';

async function cleanup() {
    try {
        // Connect to database
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to database\n');

        // Find users
        const user1 = await User.findOne({ email: USER1_EMAIL });
        const user2 = await User.findOne({ email: USER2_EMAIL });

        if (!user1 || !user2) {
            console.error('❌ Users not found');
            process.exit(1);
        }

        console.log('👥 Users:');
        console.log(`   User 1: ${user1.name} (@${user1.handle})`);
        console.log(`   User 2: ${user2.name} (@${user2.handle})\n`);

        // Check for friendship
        const friendship = await Friendship.findOne({
            $or: [
                { user1: user1._id, user2: user2._id },
                { user1: user2._id, user2: user1._id }
            ]
        });

        if (!friendship) {
            console.log('❌ Users are not friends. No cleanup needed.');
            process.exit(0);
        }

        console.log('✅ Users are friends\n');

        // Find all pending requests between these users
        const pendingRequests = await FriendRequest.find({
            $or: [
                { sender: user1._id, receiver: user2._id, status: 'pending' },
                { sender: user2._id, receiver: user1._id, status: 'pending' }
            ]
        });

        if (pendingRequests.length === 0) {
            console.log('✅ No pending requests found. Database is clean!');
            process.exit(0);
        }

        console.log(`🧹 Found ${pendingRequests.length} pending request(s) to clean up:\n`);

        for (const request of pendingRequests) {
            const senderUser = request.sender.equals(user1._id) ? user1 : user2;
            const receiverUser = request.receiver.equals(user1._id) ? user1 : user2;
            
            console.log(`   Deleting: ${senderUser.handle} → ${receiverUser.handle}`);
            console.log(`      Request ID: ${request._id}`);
            console.log(`      Created: ${request.createdAt}`);
            
            await FriendRequest.deleteOne({ _id: request._id });
            console.log(`      ✅ Deleted\n`);
        }

        console.log('✅ Cleanup complete!');
        console.log('\n📋 Next Steps:');
        console.log('   1. Refresh the browser (Ctrl+R or Cmd+R)');
        console.log('   2. Visit the profile page');
        console.log('   3. Should now show "Unfriend" button');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('\n✅ Disconnected from database');
    }
}

cleanup();
