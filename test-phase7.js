const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: Client } = require('socket.io-client');
const jwt = require('jsonwebtoken');

// Load environment variables for JWT_SECRET
require('dotenv').config();
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret123';
process.env.PORT = 0; // Use random port

const { app, server, io } = require('./index');
const User = require('./src/models/User');

let mongoServer;
let user1, user2, user3;
let token1, token2, token3;
let clientSocket1, clientSocket2;

const EVENTS = {
    received: [],
    accepted: [],
    removed: [],
    followed: [],
    unfollowed: []
};

function generateToken(user) {
    return jwt.sign({ id: user._id, handle: user.handle }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function connectClient(token) {
    return new Promise((resolve) => {
        const socket = Client(`http://localhost:${server.address().port}`, {
            auth: { token }
        });
        socket.on('connect', () => resolve(socket));
    });
}

function clearEvents() {
    EVENTS.received = [];
    EVENTS.accepted = [];
    EVENTS.removed = [];
    EVENTS.followed = [];
    EVENTS.unfollowed = [];
}

async function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runLevel2Tests() {
    console.log('--- STARTING LEVEL 2 TESTS ---');

    // 1. Setup MongoMemoryServer
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    
    // index.js connects using MONGODB_URI. We override it.
    await mongoose.disconnect(); // disconnect from default
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });

    // 2. Create users
    user1 = await User.create({ name: 'User1', email: 'u1@t.com', handle: 'user1', password: 'password123' });
    user2 = await User.create({ name: 'User2', email: 'u2@t.com', handle: 'user2', password: 'password123' });
    user3 = await User.create({ name: 'User3', email: 'u3@t.com', handle: 'user3', password: 'password123' });

    token1 = generateToken(user1);
    token2 = generateToken(user2);
    token3 = generateToken(user3);

    // 3. Connect Sockets
    clientSocket1 = await connectClient(token1);
    clientSocket2 = await connectClient(token2);

    clientSocket2.on('friend:request-received', (data) => EVENTS.received.push(data));
    clientSocket1.on('friend:request-accepted', (data) => EVENTS.accepted.push(data));
    clientSocket2.on('friend:removed', (data) => EVENTS.removed.push(data));
    clientSocket2.on('user:followed', (data) => EVENTS.followed.push(data));
    clientSocket2.on('user:unfollowed', (data) => EVENTS.unfollowed.push(data));

    try {
        // --- TEST 1: Send Friend Request ---
        let res = await request(app)
            .post('/api/friends/request')
            .set('Authorization', `Bearer ${token1}`)
            .send({ to: user2.handle });
        
        console.log('[TEST 1] POST /api/friends/request:', res.status, res.body);
        if (res.status !== 200) throw new Error('Failed to send friend request');
        
        await delay(500); // Wait for WS event
        console.log('[TEST 1 EVENT]', 'friend:request-received', JSON.stringify(EVENTS.received));
        if (EVENTS.received.length === 0) throw new Error('Event friend:request-received not emitted');

        // Check Relationship
        res = await request(app)
            .get(`/api/users/${user2._id}/relationship`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 1 REL] GET /api/users/:id/relationship:', res.body.data.relationship);
        if (res.body.data.relationship.hasSentFriendRequest !== true) throw new Error('hasSentFriendRequest should be true');

        // --- TEST 2: Accept Friend Request ---
        res = await request(app)
            .post('/api/friends/accept')
            .set('Authorization', `Bearer ${token2}`)
            .send({ from: user1.handle });
        
        console.log('[TEST 2] POST /api/friends/accept:', res.status, res.body);
        if (res.status !== 200) throw new Error('Failed to accept friend request');

        await delay(500); // Wait for WS event
        console.log('[TEST 2 EVENT]', 'friend:request-accepted', JSON.stringify(EVENTS.accepted));
        if (EVENTS.accepted.length === 0) throw new Error('Event friend:request-accepted not emitted');

        // Check Relationship (should be friends)
        res = await request(app)
            .get(`/api/users/${user2._id}/relationship`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 2 REL] GET /api/users/:id/relationship:', res.body.data.relationship);
        if (res.body.data.relationship.isFriend !== true) throw new Error('isFriend should be true');

        // --- TEST 3: Remove Friend ---
        res = await request(app)
            .post('/api/friends/remove')
            .set('Authorization', `Bearer ${token1}`)
            .send({ to: user2.handle });
        
        console.log('[TEST 3] POST /api/friends/remove:', res.status, res.body);
        if (res.status !== 200) throw new Error('Failed to remove friend');

        await delay(500);
        console.log('[TEST 3 EVENT]', 'friend:removed', JSON.stringify(EVENTS.removed));
        if (EVENTS.removed.length === 0) throw new Error('Event friend:removed not emitted');

        res = await request(app)
            .get(`/api/users/${user2._id}/relationship`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 3 REL] GET /api/users/:id/relationship:', res.body.data.relationship);
        if (res.body.data.relationship.isFriend !== false) throw new Error('isFriend should be false');

        // --- TEST 4: Follow / Unfollow ---
        res = await request(app)
            .post(`/api/users/${user2._id}/follow`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 4] POST /api/users/:id/follow:', res.status, res.body);
        if (res.status !== 200) throw new Error('Failed to follow');

        await delay(500);
        console.log('[TEST 4 EVENT]', 'user:followed', JSON.stringify(EVENTS.followed));
        if (EVENTS.followed.length === 0) throw new Error('Event user:followed not emitted');

        res = await request(app)
            .get(`/api/users/${user2._id}/relationship`)
            .set('Authorization', `Bearer ${token1}`);
        if (res.body.data.relationship.isFollowing !== true) throw new Error('isFollowing should be true');

        // Unfollow
        res = await request(app)
            .delete(`/api/users/${user2._id}/follow`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 5] DELETE /api/users/:id/follow:', res.status, res.body);
        if (res.status !== 200) throw new Error('Failed to unfollow');

        await delay(500);
        console.log('[TEST 5 EVENT]', 'user:unfollowed', JSON.stringify(EVENTS.unfollowed));
        if (EVENTS.unfollowed.length === 0) throw new Error('Event user:unfollowed not emitted');

        // --- TEST 6: Block overrides relationship ---
        // Let's make them friends first
        await request(app).post('/api/friends/request').set('Authorization', `Bearer ${token1}`).send({ to: user2.handle });
        await request(app).post('/api/friends/accept').set('Authorization', `Bearer ${token2}`).send({ from: user1.handle });
        
        res = await request(app)
            .post(`/api/users/${user2._id}/block`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 6] POST /api/users/:id/block:', res.status, res.body);
        if (res.status !== 200) throw new Error('Failed to block');

        res = await request(app)
            .get(`/api/users/${user2._id}/relationship`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 6 REL] GET /api/users/:id/relationship (Blocked):', res.body.data.relationship);
        if (res.body.data.relationship.status !== 'none' || res.body.data.relationship.isFriend !== false) {
            throw new Error('Block did not override relationship');
        }

        // --- TEST 7: Unblock does not resurrect ---
        res = await request(app)
            .delete(`/api/users/${user2._id}/block`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 7] DELETE /api/users/:id/block:', res.status, res.body);
        
        res = await request(app)
            .get(`/api/users/${user2._id}/relationship`)
            .set('Authorization', `Bearer ${token1}`);
        console.log('[TEST 7 REL] GET /api/users/:id/relationship (Unblocked):', res.body.data.relationship);
        if (res.body.data.relationship.isFriend !== false) {
            throw new Error('Unblock incorrectly resurrected friendship');
        }

        console.log('--- ALL LEVEL 2 TESTS PASSED ---');
    } catch (err) {
        console.error('--- LEVEL 2 TEST FAILED ---');
        console.error(err);
        process.exit(1);
    }

    clientSocket1.disconnect();
    clientSocket2.disconnect();
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    process.exit(0);
}

runLevel2Tests();
