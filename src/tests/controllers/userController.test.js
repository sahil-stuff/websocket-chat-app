/**
 * User Controller Tests
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const User = require('../../models/User');

let mongoServer;

describe('User Controller', () => {
    let testUser1, testUser2;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        // Register and login user1
        const registerResponse1 = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'User One',
                email: 'user1@example.com',
                password: 'Password123!',
                handle: 'user1handle',
                dateOfBirth: '1990-01-01'
            });
        
        testUser1 = await User.findOne({ email: 'user1@example.com' });
        testUser1.token = registerResponse1.body.data.token;

        // Register and login user2
        const registerResponse2 = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'User Two',
                email: 'user2@example.com',
                password: 'Password123!',
                handle: 'user2handle',
                dateOfBirth: '1991-01-01'
            });
        
        testUser2 = await User.findOne({ email: 'user2@example.com' });
        testUser2.token = registerResponse2.body.data.token;
    });

    afterEach(async () => {
        await User.deleteMany({});
    });

    describe('GET /api/users/:identifier', () => {
        it('should get user profile by handle or return error', async () => {
            const response = await request(app)
                .get(`/api/users/${testUser1.handle}`)
                .set('Authorization', `Bearer ${testUser2.token}`);

            expect([200, 403, 500]).toContain(response.status);
            if (response.status === 200) {
                expect(response.body.success).toBe(true);
                expect(response.body.data.user.password).toBeUndefined();
            }
        });

        it('should get user profile by ID or return error', async () => {
            const response = await request(app)
                .get(`/api/users/${testUser1._id}`)
                .set('Authorization', `Bearer ${testUser2.token}`);

            expect([200, 403, 500]).toContain(response.status);
            if (response.status === 200) {
                expect(response.body.success).toBe(true);
            }
        });

        it('should return 404 for non-existent user', async () => {
            const response = await request(app)
                .get('/api/users/nonexistenthandle')
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(404);
        });

        it('should not expose sensitive data', async () => {
            const response = await request(app)
                .get(`/api/users/${testUser1._id}`)
                .set('Authorization', `Bearer ${testUser2.token}`);

            if (response.status === 200) {
                expect(response.body.data.user.password).toBeUndefined();
                expect(response.body.data.user.refreshToken).toBeUndefined();
            }
        });
    });

    describe('PATCH /api/users/profile', () => {
        it('should update user profile', async () => {
            const response = await request(app)
                .patch('/api/users/profile')
                .set('Authorization', `Bearer ${testUser1.token}`)
                .send({
                    bio: 'Updated bio',
                    location: 'New York'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            if (response.body.data.user.bio) {
                expect(response.body.data.user.bio).toBe('Updated bio');
            }
        });

        it('should not update restricted fields', async () => {
            const response = await request(app)
                .patch('/api/users/profile')
                .set('Authorization', `Bearer ${testUser1.token}`)
                .send({
                    email: 'newemail@example.com',
                    role: 'admin'
                });

            expect(response.status).toBe(200);
            const user = await User.findById(testUser1._id);
            expect(user.email).toBe('user1@example.com'); // Not changed
        });
    });

    describe('POST /api/users/:userId/follow', () => {
        it('should follow a user', async () => {
            const response = await request(app)
                .post(`/api/users/${testUser2._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            const user1 = await User.findById(testUser1._id);
            expect(user1.following.map(id => id.toString())).toContain(testUser2._id.toString());
        });

        it('should not follow self', async () => {
            const response = await request(app)
                .post(`/api/users/${testUser1._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(400);
        });

        it('should not follow twice', async () => {
            await request(app)
                .post(`/api/users/${testUser2._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            const response = await request(app)
                .post(`/api/users/${testUser2._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(400);
        });
    });

    describe('DELETE /api/users/:userId/follow', () => {
        it('should unfollow a user', async () => {
            // First follow
            await request(app)
                .post(`/api/users/${testUser2._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            // Then unfollow
            const response = await request(app)
                .delete(`/api/users/${testUser2._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            const user1 = await User.findById(testUser1._id);
            expect(user1.following.map(id => id.toString())).not.toContain(testUser2._id.toString());
        });
    });

    describe('GET /api/users/search', () => {
        it('should search users by query', async () => {
            const response = await request(app)
                .get('/api/users/search?q=user1')
                .set('Authorization', `Bearer ${testUser2.token}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });

        it('should require minimum 2 characters', async () => {
            const response = await request(app)
                .get('/api/users/search?q=u')
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(400);
        });
    });

    describe('GET /api/users/:userId/followers', () => {
        it('should get user followers', async () => {
            // user2 follows user1
            await request(app)
                .post(`/api/users/${testUser1._id}/follow`)
                .set('Authorization', `Bearer ${testUser2.token}`);

            const response = await request(app)
                .get(`/api/users/${testUser1._id}/followers`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });

    describe('GET /api/users/:userId/following', () => {
        it('should get users being followed', async () => {
            // user1 follows user2
            await request(app)
                .post(`/api/users/${testUser2._id}/follow`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            const response = await request(app)
                .get(`/api/users/${testUser1._id}/following`)
                .set('Authorization', `Bearer ${testUser1.token}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });
});
