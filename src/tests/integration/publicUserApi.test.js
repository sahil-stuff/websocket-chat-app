/**
 * Integration Tests for Phase 1 Public User Data & Backend Safety
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const User = require('../../models/User');

let mongoServer;
let testUser1, testUser2;
let authToken1;

describe('Phase 1 Public User API & Safety Integration Tests', () => {
    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        const res1 = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Alice Springs',
                email: 'alice@test.com',
                password: 'Password123!',
                handle: 'alice_s',
                dateOfBirth: '1995-05-05'
            });
        
        testUser1 = await User.findOne({ email: 'alice@test.com' });
        authToken1 = res1.body.data.token;

        const res2 = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Bob Marley',
                email: 'bob@test.com',
                password: 'Password123!',
                handle: 'bob_m',
                dateOfBirth: '1992-02-02'
            });
        
        testUser2 = await User.findOne({ email: 'bob@test.com' });

        // Set Bob as online
        testUser2.isOnline = true;
        await testUser2.save();
    });

    afterEach(async () => {
        await User.deleteMany({});
    });

    it('GET /api/users/:identifier should fetch user profile without throwing Friend.js crash', async () => {
        const res = await request(app)
            .get(`/api/users/${testUser2.handle}`)
            .set('Authorization', `Bearer ${authToken1}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.user).toBeDefined();

        const user = res.body.data.user;
        expect(user.handle).toBe('bob_m');
        expect(user.name).toBe('Bob Marley');

        // Verify sensitive fields are NOT exposed
        expect(user.email).toBeUndefined();
        expect(user.password).toBeUndefined();
        expect(user.phoneNumber).toBeUndefined();
        expect(user.securityQuestions).toBeUndefined();
    });

    it('GET /api/dashboard/online-users should return online users sanitized through PublicUserDTO without leaking email', async () => {
        const res = await request(app)
            .get('/api/dashboard/online-users');

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(Array.isArray(res.body.users)).toBe(true);

        const onlineBob = res.body.users.find(u => u.handle === 'bob_m');
        expect(onlineBob).toBeDefined();
        expect(onlineBob.name).toBe('Bob Marley');

        // Critical Security Verification: email MUST NOT be exposed
        expect(onlineBob.email).toBeUndefined();
        expect(onlineBob.password).toBeUndefined();
        expect(onlineBob.phoneNumber).toBeUndefined();
    });
});
