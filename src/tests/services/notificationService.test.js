/**
 * Notification Service Tests
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Notification = require('../../models/Notification');
const notificationService = require('../../services/notificationService');

let mongoServer;

describe('Notification Service', () => {
    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    afterEach(async () => {
        await Notification.deleteMany({});
    });

    describe('service exports', () => {
        it('should export createNotification function', () => {
            expect(typeof notificationService.createNotification).toBe('function');
        });

        it('should export sendNotification function', () => {
            expect(typeof notificationService.sendNotification).toBe('function');
        });

        it('should export sendInApp function', () => {
            expect(typeof notificationService.sendInApp).toBe('function');
        });

        it('should export sendPush function', () => {
            expect(typeof notificationService.sendPush).toBe('function');
        });
    });

    describe('Notification model', () => {
        it('should create a notification with required fields', async () => {
            const notification = await Notification.create({
                recipient: new mongoose.Types.ObjectId(),
                type: 'message',
                category: 'message',
                title: 'Test Notification',
                message: 'This is a test message'
            });

            expect(notification).toBeDefined();
            expect(notification.type).toBe('message');
            expect(notification.category).toBe('message');
        });

        it('should have default priority', async () => {
            const notification = await Notification.create({
                recipient: new mongoose.Types.ObjectId(),
                type: 'message',
                category: 'message',
                title: 'Test',
                message: 'Test'
            });

            expect(notification.priority).toBe('normal');
        });

        it('should support different notification types', async () => {
            const types = ['message', 'friend_request', 'story_like'];
            const categories = ['message', 'social', 'activity'];
            
            for (let i = 0; i < types.length; i++) {
                const notification = await Notification.create({
                    recipient: new mongoose.Types.ObjectId(),
                    type: types[i],
                    category: categories[i],
                    title: 'Test',
                    message: 'Test'
                });
                
                expect(notification.type).toBe(types[i]);
            }
        });
    });

    describe('Notification delivery channels', () => {
        it('should have inApp channel enabled by default', async () => {
            const notification = await Notification.create({
                recipient: new mongoose.Types.ObjectId(),
                type: 'message',
                category: 'message',
                title: 'Test',
                message: 'Test'
            });

            expect(notification.channels.inApp).toBe(true);
        });
    });
});
