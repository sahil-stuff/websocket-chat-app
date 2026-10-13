const mongoose = require('mongoose');
require('dotenv').config();
const { MongoMemoryServer } = require('mongodb-memory-server');
const socialGraphService = require('./src/services/socialGraphService');
const User = require('./src/models/User');
const FriendRequest = require('./src/models/FriendRequest');
const Friendship = require('./src/models/Friendship');

async function runTests() {
    console.log('Starting Level 1 Tests...');
    const mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    try {
        const userA = await User.create({ name: 'User A', email: 'a@test.com', handle: 'usera', password: 'password123' });
        const userB = await User.create({ name: 'User B', email: 'b@test.com', handle: 'userb', password: 'password123' });

        // Test 1: Send Request
        await socialGraphService.sendFriendRequest(userA._id, userB._id);
        const req1 = await FriendRequest.findOne({ sender: userA._id, receiver: userB._id });
        if (!req1 || req1.status !== 'pending') throw new Error('Send request failed');
        console.log('Test 1 Passed: sendFriendRequest');

        // Test 2: Accept Request
        await socialGraphService.acceptFriendRequest(userB._id, userA._id);
        const userA_updated = await User.findById(userA._id);
        const userB_updated = await User.findById(userB._id);
        if (!userA_updated.friends.includes(userB._id) || !userB_updated.friends.includes(userA._id)) throw new Error('Accept request failed');
        console.log('Test 2 Passed: acceptFriendRequest');

        // Test 3: Relationship Status
        const status = await socialGraphService.getRelationshipStatus(userA._id, userB._id);
        if (status.status !== 'friends' || !status.isFriend) throw new Error('Relationship status failed');
        console.log('Test 3 Passed: getRelationshipStatus');

        // Test 4: Block
        await socialGraphService.blockUser(userA._id, userB._id);
        const statusAfterBlock = await socialGraphService.getRelationshipStatus(userA._id, userB._id);
        if (statusAfterBlock.status !== 'none' || statusAfterBlock.isFriend !== false || statusAfterBlock.isBlockedByViewer !== true) {
            console.log(statusAfterBlock);
            throw new Error('Block failed');
        }
        const userA_blocked = await User.findById(userA._id);
        if (userA_blocked.friends.includes(userB._id)) throw new Error('Block did not remove friend');
        console.log('Test 4 Passed: blockUser');

        console.log('ALL LEVEL 1 TESTS PASSED!');
    } catch (e) {
        console.error('TEST FAILED:', e);
    } finally {
        await mongoose.disconnect();
        await mongoServer.stop();
    }
}

runTests();
