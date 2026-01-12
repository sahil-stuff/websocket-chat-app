/**
 * Message Controller Tests
 * 
 * Tests for message creation, retrieval, editing, deletion, and reactions
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const User = require('../../models/User');
const Chat = require('../../models/Chat');
const Message = require('../../models/Message');

let mongoServer;
let testUser;
let otherUser;
let token;
let otherToken;
let chatId;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await User.deleteMany({});
    await Chat.deleteMany({});
    await Message.deleteMany({});

    // Create test users
    testUser = await User.create({
        handle: 'testuser',
        name: 'Test User',
        email: 'test@example.com',
        password: 'Password123!',
        dateOfBirth: new Date('2000-01-01')
    });

    otherUser = await User.create({
        handle: 'otheruser',
        name: 'Other User',
        email: 'other@example.com',
        password: 'Password123!',
        dateOfBirth: new Date('2000-01-01')
    });

    // Generate tokens
    token = jwt.sign({ id: testUser._id }, process.env.JWT_SECRET || 'test-secret');
    otherToken = jwt.sign({ id: otherUser._id }, process.env.JWT_SECRET || 'test-secret');

    // Create a chat
    const chat = await Chat.create({
        type: 'individual',
        participants: [testUser._id, otherUser._id],
        creator: testUser._id
    });
    chatId = chat._id.toString();
});

describe('Message Controller', () => {
    describe('POST /api/messages', () => {
        it('should create a text message', async () => {
            const response = await request(app)
                .post('/api/messages')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    chatId: chatId,
                    content: 'Hello, world!',
                    type: 'text'
                })
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.message).toHaveProperty('_id');
            expect(response.body.data.message.content).toBe('Hello, world!');
            expect(response.body.data.message.type).toBe('text');
            expect(response.body.data.message.sender._id).toBe(testUser._id.toString());
        });

        it('should create a media message', async () => {
            const response = await request(app)
                .post('/api/messages')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    chatId: chatId,
                    type: 'image',
                    mediaUrl: 'https://example.com/image.jpg',
                    mediaType: 'image',
                    fileSize: 102400
                })
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.message.type).toBe('image');
            expect(response.body.data.message.mediaUrl).toBe('https://example.com/image.jpg');
        });

        it('should fail without authentication', async () => {
            await request(app)
                .post('/api/messages')
                .send({
                    chatId: chatId,
                    content: 'Hello',
                    type: 'text'
                })
                .expect(401);
        });

        it('should fail with invalid chat ID', async () => {
            const response = await request(app)
                .post('/api/messages')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    chatId: new mongoose.Types.ObjectId(),
                    content: 'Hello',
                    type: 'text'
                })
                .expect(404);

            expect(response.body.success).toBe(false);
        });
    });

    describe('GET /api/messages/:chatId', () => {
        let messageId;

        beforeEach(async () => {
            const message = await Message.create({
                chat: chatId,
                sender: testUser._id,
                content: 'Test message',
                type: 'text'
            });
            messageId = message._id.toString();
        });

        it('should get messages for a chat', async () => {
            const response = await request(app)
                .get(`/api/messages/${chatId}`)
                .set('Authorization', `Bearer ${token}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.messages).toHaveLength(1);
            expect(response.body.data.messages[0].content).toBe('Test message');
        });

        it('should support pagination', async () => {
            // Create multiple messages
            for (let i = 0; i < 25; i++) {
                await Message.create({
                    chat: chatId,
                    sender: testUser._id,
                    content: `Message ${i}`,
                    type: 'text'
                });
            }

            const response = await request(app)
                .get(`/api/messages/${chatId}?limit=10`)
                .set('Authorization', `Bearer ${token}`)
                .expect(200);

            expect(response.body.data.messages.length).toBeLessThanOrEqual(10);
            expect(response.body.data).toHaveProperty('count');
        });

        it('should fail without authentication', async () => {
            await request(app)
                .get(`/api/messages/${chatId}`)
                .expect(401);
        });
    });

    describe('PATCH /api/messages/:messageId', () => {
        let messageId;

        beforeEach(async () => {
            const message = await Message.create({
                chat: chatId,
                sender: testUser._id,
                content: 'Original content',
                type: 'text'
            });
            messageId = message._id.toString();
        });

        it('should edit own message', async () => {
            const response = await request(app)
                .patch(`/api/messages/${messageId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ content: 'Updated content' })
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.message.content).toBe('Updated content');
            expect(response.body.data.message.isEdited).toBe(true);
        });

        it('should fail to edit other user\'s message', async () => {
            await request(app)
                .patch(`/api/messages/${messageId}`)
                .set('Authorization', `Bearer ${otherToken}`)
                .send({ content: 'Hacked content' })
                .expect(403);
        });

        it('should fail with invalid message ID', async () => {
            await request(app)
                .patch(`/api/messages/${new mongoose.Types.ObjectId()}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ content: 'Updated' })
                .expect(404);
        });
    });

    describe('DELETE /api/messages/:messageId', () => {
        let messageId;

        beforeEach(async () => {
            const message = await Message.create({
                chat: chatId,
                sender: testUser._id,
                content: 'To be deleted',
                type: 'text'
            });
            messageId = message._id.toString();
        });

        it('should delete own message for self', async () => {
            const response = await request(app)
                .delete(`/api/messages/${messageId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ forEveryone: false })
                .expect(200);

            expect(response.body.success).toBe(true);

            const message = await Message.findById(messageId);
            expect(message.deletedFor).toContainEqual(testUser._id);
        });

        it('should delete message for everyone', async () => {
            const response = await request(app)
                .delete(`/api/messages/${messageId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ forEveryone: true })
                .expect(200);

            expect(response.body.success).toBe(true);

            const message = await Message.findById(messageId);
            expect(message.deletedAt).toBeInstanceOf(Date);
        });

        it('should fail to delete other user\'s message', async () => {
            await request(app)
                .delete(`/api/messages/${messageId}`)
                .set('Authorization', `Bearer ${otherToken}`)
                .send({ forEveryone: true })
                .expect(403);
        });
    });

    describe('POST /api/messages/:messageId/react', () => {
        let messageId;

        beforeEach(async () => {
            const message = await Message.create({
                chat: chatId,
                sender: testUser._id,
                content: 'React to this',
                type: 'text'
            });
            messageId = message._id.toString();
        });

        it('should add reaction to message', async () => {
            const response = await request(app)
                .post(`/api/messages/${messageId}/react`)
                .set('Authorization', `Bearer ${token}`)
                .send({ emoji: '👍' })
                .expect(200);

            expect(response.body.success).toBe(true);
            
            const message = await Message.findById(messageId);
            expect(message.reactions).toHaveLength(1);
            expect(message.reactions[0].emoji).toBe('👍');
        });

        it('should replace reaction with new one from same user', async () => {
            // Add reaction first
            await request(app)
                .post(`/api/messages/${messageId}/react`)
                .set('Authorization', `Bearer ${token}`)
                .send({ emoji: '👍' })
                .expect(200);

            // Verify it was added
            let message = await Message.findById(messageId);
            expect(message.reactions).toHaveLength(1);
            expect(message.reactions[0].emoji).toBe('👍');

            // Change reaction to different emoji
            await request(app)
                .post(`/api/messages/${messageId}/react`)
                .set('Authorization', `Bearer ${token}`)
                .send({ emoji: '❤️' })
                .expect(200);

            message = await Message.findById(messageId);
            expect(message.reactions).toHaveLength(1);
            expect(message.reactions[0].emoji).toBe('❤️');
        });
    });

    describe('POST /api/messages/:messageId/read', () => {
        let messageId;

        beforeEach(async () => {
            const message = await Message.create({
                chat: chatId,
                sender: testUser._id,
                content: 'Mark as read',
                type: 'text'
            });
            messageId = message._id.toString();
        });

        it('should mark message as read', async () => {
            const response = await request(app)
                .post(`/api/messages/${messageId}/read`)
                .set('Authorization', `Bearer ${otherToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);

            const message = await Message.findById(messageId);
            expect(message.readBy).toHaveLength(1);
            expect(message.readBy[0].user.toString()).toBe(otherUser._id.toString());
        });
    });

});
