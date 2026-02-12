/**
 * Check Friendship State
 * 
 * Diagnose the current state of friendships and friend requests
 * between two users
 * 
 * Run: node src/tests/manual/check-friendship-state.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../../models/User');
const Friendship = require('../../models/Friendship');
const FriendRequest = require('../../models/FriendRequest');

const USER1_EMAIL = 'bekajames@gmail.com';
const USER2_EMAIL = 'blackaevin@gmail.com';

async function checkState() {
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
        console.log(`   User 1: ${user1.name} (@${user1.handle}) - ${user1._id}`);
        console.log(`   User 2: ${user2.name} (@${user2.handle}) - ${user2._id}\n`);

        // Check for friendship
        const friendship = await Friendship.findOne({
            $or: [
                { user1: user1._id, user2: user2._id },
                { user1: user2._id, user2: user1._id }
            ]
        });

        console.log('🤝 Friendship Status:');
        if (friendship) {
            console.log('   ✅ FRIENDS');
            console.log(`   Since: ${friendship.createdAt}`);
            console.log(`   Friendship ID: ${friendship._id}`);
        } else {
            console.log('   ❌ NOT FRIENDS');
        }
        console.log('');

        // Check for friend requests (both directions)
        const request1to2 = await FriendRequest.findOne({
            sender: user1._id,
            receiver: user2._id
        }).sort({ createdAt: -1 });

        const request2to1 = await FriendRequest.findOne({
            sender: user2._id,
            receiver: user1._id
        }).sort({ createdAt: -1 });

        console.log('📨 Friend Requests:');
        
        if (request1to2) {
            console.log(`   User 1 → User 2:`);
            console.log(`      Status: ${request1to2.status}`);
            console.log(`      Created: ${request1to2.createdAt}`);
            console.log(`      Request ID: ${request1to2._id}`);
        } else {
            console.log(`   User 1 → User 2: None`);
        }

        if (request2to1) {
            console.log(`   User 2 → User 1:`);
            console.log(`      Status: ${request2to1.status}`);
            console.log(`      Created: ${request2to1.createdAt}`);
            console.log(`      Request ID: ${request2to1._id}`);
        } else {
            console.log(`   User 2 → User 1: None`);
        }
        console.log('');

        // Diagnosis
        console.log('🔍 Diagnosis:');
        if (friendship) {
            console.log('   ✅ Users ARE friends');
            console.log('   Expected UI: "Unfriend" button');
            if (request1to2 && request1to2.status === 'pending') {
                console.log('   ⚠️  WARNING: Pending request exists even though users are friends!');
                console.log('   Action: Delete the pending request');
            }
        } else if (request1to2 && request1to2.status === 'pending') {
            console.log('   ⏳ Friend request pending (User 1 → User 2)');
            console.log('   Expected UI: "Request Sent" button (disabled)');
        } else if (request2to1 && request2to1.status === 'pending') {
            console.log('   ⏳ Friend request pending (User 2 → User 1)');
            console.log('   Expected UI: "Accept Request" button');
        } else {
            console.log('   ❌ No relationship');
            console.log('   Expected UI: "Add Friend" button');
        }
        console.log('');

        // Cleanup suggestions
        if (friendship && (request1to2?.status === 'pending' || request2to1?.status === 'pending')) {
            console.log('🧹 Cleanup Needed:');
            console.log('   Run: node src/tests/manual/cleanup-duplicate-requests.js');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('\n✅ Disconnected from database');
    }
}

checkState();
