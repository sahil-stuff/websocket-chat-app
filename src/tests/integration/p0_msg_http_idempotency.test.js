/**
 * ASTRA P0-MSG Reliability Follow-up — HTTP Idempotency & MediaId Integration Tests
 *
 * Exercises POST /api/messages end-to-end through Express app, messageController,
 * messageService, Mongoose models (MongoMemoryServer via tests/setup.js), and errorHandler.
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const User = require('../../models/User');
const Chat = require('../../models/Chat');
const Message = require('../../models/Message');
const Media = require('../../models/Media');
const DeletedChat = require('../../models/DeletedChat');
const messageService = require('../../services/messageService');

describe('P0-MSG HTTP Idempotency, MediaId Preservation, and 410 Error Propagation', () => {
    let testUser;
    let otherUser;
    let token;
    let chatId;

    beforeEach(async () => {
        testUser = await User.create({
            handle: 'p0msg_sender',
            name: 'P0 Sender',
            email: 'p0sender@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });

        otherUser = await User.create({
            handle: 'p0msg_recipient',
            name: 'P0 Recipient',
            email: 'p0recipient@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });

        token = jwt.sign(
            { id: testUser._id },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '1h' }
        );

        const chat = await Chat.create({
            type: 'individual',
            participants: [testUser._id, otherUser._id],
            creator: testUser._id
        });
        chatId = chat._id.toString();
    });

    it('1. POST /api/messages preserves mediaId and mediaUrl in HTTP fallback payload', async () => {
        const mediaId = 'media_http_fallback_001';
        const mediaUrl = `/api/v1/media/${mediaId}`;

        await Media.create({
            mediaId,
            owner: testUser._id,
            contentHash: 'sha256_test_hash_001',
            mimeType: 'image/png',
            fileSize: 2048,
            fileName: 'fallback.png',
            storageProvider: 'local',
            storageKey: 'uploads/fallback.png',
            gcState: 'ACTIVE'
        });

        const res = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                type: 'image',
                content: '',
                mediaId,
                mediaUrl,
                clientMessageId: 'client-media-001'
            });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.message.mediaId).toBe(mediaId);
        expect(res.body.data.message.mediaUrl).toBe(mediaUrl);

        const saved = await Message.findById(res.body.data.message._id).lean();
        expect(saved).not.toBeNull();
        expect(saved.mediaId).toBe(mediaId);
        expect(saved.mediaUrl).toBe(mediaUrl);
    });

    it('2. normalizes clientMessageId with surrounding whitespace and deduplicates repeat POST /api/messages', async () => {
        const firstRes = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                content: 'Idempotent hello',
                type: 'text',
                clientMessageId: '  client-123  '
            });

        expect(firstRes.status).toBe(201);
        expect(firstRes.body.data.message.clientMessageId).toBe('client-123');

        const secondRes = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                content: 'Idempotent hello',
                type: 'text',
                clientMessageId: 'client-123'
            });

        expect(secondRes.status).toBe(201);
        expect(secondRes.body.data.message._id).toBe(firstRes.body.data.message._id);
        expect(secondRes.body.data.message.clientMessageId).toBe('client-123');

        const thirdRes = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                content: 'Idempotent hello',
                type: 'text',
                clientMessageId: '  client-123  '
            });

        expect(thirdRes.status).toBe(201);
        expect(thirdRes.body.data.message._id).toBe(firstRes.body.data.message._id);

        const count = await Message.countDocuments({ chat: chatId, sender: testUser._id });
        expect(count).toBe(1);
    });

    it('3. normalizes whitespace-only or non-string clientMessageId to null without crashing E11000 recovery', async () => {
        const whitespaceRes = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                content: 'Whitespace clientMessageId',
                type: 'text',
                clientMessageId: '   '
            });

        expect(whitespaceRes.status).toBe(201);
        expect(whitespaceRes.body.data.message.clientMessageId).toBeNull();

        const nonStringRes = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                content: 'Non-string clientMessageId',
                type: 'text',
                clientMessageId: 12345
            });

        expect(nonStringRes.status).toBe(201);
        expect(nonStringRes.body.data.message.clientMessageId).toBeNull();

        // Simulate E11000 duplicate-key error during Message.create with non-string clientMessageId:
        // E11000 recovery must not throw TypeError: clientMessageId.trim is not a function
        const dupErr = new Error('E11000 duplicate key error');
        dupErr.code = 11000;
        const createSpy = jest.spyOn(Message, 'create').mockRejectedValueOnce(dupErr);

        await expect(
            messageService.sendMessage(chatId, testUser._id.toString(), {
                content: 'Simulated E11000 with non-string id',
                type: 'text',
                clientMessageId: 98765
            })
        ).rejects.toMatchObject({ code: 11000 });

        createSpy.mockRestore();
    });

    it('4a. propagates HTTP 410 through errorHandler when chat is deleted (CHAT_DELETED)', async () => {
        await DeletedChat.create({
            deletionId: 'del_p0_msg_001',
            chatId,
            participants: [testUser._id, otherUser._id],
            deletedBy: testUser._id
        });

        const res = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                content: 'Should fail with 410',
                type: 'text',
                clientMessageId: 'client-deleted-chat'
            });

        expect(res.status).toBe(410);
        expect(res.body.success).toBe(false);
    });

    it('4b. propagates HTTP 410 through errorHandler when mediaId is invalid or expired', async () => {
        const res = await request(app)
            .post('/api/messages')
            .set('Authorization', `Bearer ${token}`)
            .send({
                chatId,
                type: 'image',
                content: '',
                mediaId: 'nonexistent_or_expired_media_999',
                mediaUrl: '/api/v1/media/nonexistent_or_expired_media_999',
                clientMessageId: 'client-expired-media'
            });

        expect(res.status).toBe(410);
        expect(res.body.success).toBe(false);
    });
});

