/**
 * Notification System Integration Test
 * 
 * Tests the complete notification flow
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../app');
const User = require('../../models/User');
const Notification = require('../../models/Notification');
const notificationService = require('../../services/notificationService');

describe('Notification System Integration', () => {
    let authToken;
    let testUser;

    beforeAll(async () => {
        // Create test user
        testUser = await User.create({
            handle: 'notiftest',
            name: 'Notification Test',
            email: 'notiftest@test.com',
            password: 'password123'
        });

        // Login to get token
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'notiftest@test.com',
                password: 'password123'
            });

        authToken = loginRes.body.token;
    });

    afterAll(async () => {
        await User.deleteMany({ handle: /notiftest/ });
        await Notification.deleteMany({ recipient: testUser._id });
    });

    describe('Notification Creation', () => {
        test('should create a notification', async () => {
            const notification = await notificationService.createNotification({
                recipient: testUser._id,
                type: 'alert',
                title: 'Test Notification',
                message: 'This is a test notification'
            });

            expect(notification).toBeDefined();
            expect(notification.recipient.toString()).toBe(testUser._id.toString());
            expect(notification.type).toBe('alert');
            expect(notification.title).toBe('Test Notification');
        });

        test('should create friend request notification', async () => {
            const notification = await notificationService.createFriendRequestNotification(
                testUser._id,
                testUser._id,
                'testuser'
            );

            expect(notification).toBeDefined();
            expect(notification.type).toBe('friend_request');
        });
    });

    describe('Notification API Endpoints', () => {
        let notificationId;

        beforeAll(async () => {
            // Create test notification
            const notification = await notificationService.createNotification({
                recipient: testUser._id,
                type: 'alert',
                title: 'API Test',
                message: 'Testing API endpoints'
            });
            notificationId = notification._id;
        });

        test('GET /api/notifications - should fetch notifications', async () => {
            const res = await request(app)
                .get('/api/notifications')
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.notifications).toBeDefined();
            expect(Array.isArray(res.body.notifications)).toBe(true);
        });

        test('GET /api/notifications/unread-count - should get unread count', async () => {
            const res = await request(app)
                .get('/api/notifications/unread-count')
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(typeof res.body.count).toBe('number');
        });

        test('PUT /api/notifications/:id/read - should mark as read', async () => {
            const res = await request(app)
                .put(`/api/notifications/${notificationId}/read`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        test('PUT /api/notifications/read-all - should mark all as read', async () => {
            const res = await request(app)
                .put('/api/notifications/read-all')
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        test('DELETE /api/notifications/:id - should delete notification', async () => {
            const res = await request(app)
                .delete(`/api/notifications/${notificationId}`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });
    });

    describe('Notification Service Methods', () => {
        test('should get notifications with pagination', async () => {
            const result = await notificationService.getNotifications(testUser._id, {
                page: 1,
                limit: 10
            });

            expect(result.success).toBe(true);
            expect(result.notifications).toBeDefined();
            expect(result.pagination).toBeDefined();
        });

        test('should get unread count', async () => {
            const count = await notificationService.getUnreadCount(testUser._id);
            expect(typeof count).toBe('number');
        });

        test('should clear all notifications', async () => {
            const result = await notificationService.clearAll(testUser._id);
            expect(result.success).toBe(true);
        });
    });
});
