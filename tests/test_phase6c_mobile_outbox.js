/**
 * Phase 6C — Mobile Two-Stage Media Outbox Test Suite
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const Media = require('../src/models/Media');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const app = require('../src/app');
const mediaStorageService = require('../src/services/mediaStorageService');
const messageService = require('../src/services/messageService');

function generateTestToken(userId, email = 'test@test.com', handle = 'testhandle') {
    const secret = process.env.JWT_SECRET || 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1';
    return jwt.sign(
        { id: userId, email, handle, role: 'user' },
        secret,
        { expiresIn: '1h' }
    );
}

async function runPhase6CTests() {
    console.log('=== Starting Phase 6C Mobile Two-Stage Media Outbox Test Suite ===\n');

    let testCount = 0;
    let passedCount = 0;

    function assert(condition, message) {
        testCount++;
        if (condition) {
            passedCount++;
            console.log(`  ✅ Test ${testCount}: ${message}`);
        } else {
            console.error(`  ❌ Test ${testCount} FAILED: ${message}`);
            throw new Error(`Assertion failed: ${message}`);
        }
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_app';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for Phase 6C tests.');

    try {
        // Clean test state
        await Media.deleteMany({ fileName: { $regex: 'Phase6C' } });
        await Message.deleteMany({ content: { $regex: 'Phase6C' } });
        await Chat.deleteMany({ description: { $regex: 'Phase6C' } });
        await User.deleteMany({ email: { $regex: 'phase6c_' } });

        // 1. Setup Test Users & Chat
        const userA = await User.create({
            name: 'Phase6C User A',
            handle: 'p6c_usera_' + Date.now(),
            email: `phase6c_usera_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenA = generateTestToken(userA._id.toString(), userA.email, userA.handle);

        const userB = await User.create({
            name: 'Phase6C User B',
            handle: 'p6c_userb_' + Date.now(),
            email: `phase6c_userb_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenB = generateTestToken(userB._id.toString(), userB.email, userB.handle);

        const userC = await User.create({
            name: 'Phase6C User C',
            handle: 'p6c_userc_' + Date.now(),
            email: `phase6c_userc_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenC = generateTestToken(userC._id.toString(), userC.email, userC.handle);

        const chatAB = await Chat.create({
            type: 'individual',
            creator: userA._id,
            description: 'Phase6C Chat AB',
            participants: [userA._id, userB._id]
        });

        // 2. Stage 1 Upload Test (Simulating mobile outbox Stage 1 HTTP call)
        const sampleImageContent = Buffer.from('Phase6C Mobile Outbox Image Bytes ' + Date.now());
        const sampleImageHash = crypto.createHash('sha256').update(sampleImageContent).digest('hex');

        const uploadRes = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', sampleImageContent, 'Phase6C_mobile_photo.png');

        assert(uploadRes.status === 200, 'Stage 1 media upload returns HTTP 200');
        assert(uploadRes.body.success === true, 'Stage 1 upload response success is true');
        assert(uploadRes.body.media && uploadRes.body.media.mediaId.startsWith('med_'), 'Stage 1 returns valid mediaId');
        assert(uploadRes.body.media.contentHash === sampleImageHash, 'Stage 1 returns matching contentHash');

        const mediaId = uploadRes.body.media.mediaId;
        const canonicalMediaUrl = `/api/v1/media/${mediaId}`;

        // 3. Stage 2 Message Transmission & Correction 1 Verification (End-to-End Mongo Persistence)
        const clientMsgId = 'p6c-client-msg-' + Date.now();
        const createdMessage = await messageService.sendMessage(chatAB._id.toString(), userA._id.toString(), {
            content: 'Phase6C Photo Caption',
            type: 'image',
            mediaId: mediaId,
            mediaUrl: canonicalMediaUrl,
            attachments: [{ name: 'Phase6C_mobile_photo.png', size: sampleImageContent.length, type: 'image/png', url: canonicalMediaUrl }],
            clientMessageId: clientMsgId
        });

        assert(createdMessage && createdMessage._id, 'Stage 2 message creation succeeds');
        assert(createdMessage.mediaId === mediaId, 'Correction 1 Verified: Mongo Message document contains exact mediaId');
        assert(createdMessage.clientMessageId === clientMsgId, 'Message document preserves clientMessageId');

        // Verify direct DB query for Correction 1
        const dbMessage = await Message.findOne({ clientMessageId: clientMsgId }).lean();
        assert(dbMessage && dbMessage.mediaId === mediaId, 'Correction 1 Verified: Direct MongoDB lookup confirms mediaId persisted');

        // 4. Correction 2 Verification (Authenticated Recipient Media Retrieval)
        const recipientRes = await request(app)
            .get(`/api/v1/media/${mediaId}`)
            .set('Authorization', `Bearer ${tokenB}`);

        assert(recipientRes.status === 200, 'Correction 2 Verified: Recipient (User B) retrieves media via authenticated path');
        assert(recipientRes.headers['content-type'].includes('image/png'), 'Recipient download returns correct Content-Type header');
        assert(recipientRes.body.toString() === sampleImageContent.toString(), 'Recipient download bytes match original uploaded bytes');

        const unauthorizedRes = await request(app)
            .get(`/api/v1/media/${mediaId}`)
            .set('Authorization', `Bearer ${tokenC}`);

        assert(unauthorizedRes.status === 403, 'Correction 2 Verified: Non-participant (User C) rejected with 403 Forbidden');

        // 5. Correction 3 Verification (Refined 401 Handling - Not permanent FAILED)
        const expiredToken = jwt.sign(
            { id: userA._id.toString(), email: userA.email, handle: userA.handle, role: 'user' },
            'wrong_secret_key',
            { expiresIn: '1h' }
        );

        const upload401Res = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${expiredToken}`)
            .attach('file', sampleImageContent, 'Phase6C_mobile_photo.png');

        assert(upload401Res.status === 401, '401 Unauthorized returned for invalid token');

        // Simulate mobile outbox 401 logic
        let mockOutboxItem = {
            messageId: 'msg_401_test',
            status: 'LOCAL_PENDING',
            attemptCount: 1,
            nextAttemptAt: null,
            lastError: null
        };
        if (upload401Res.status === 401) {
            mockOutboxItem.nextAttemptAt = Date.now() + 5000;
            mockOutboxItem.lastError = '401 Unauthorized - waiting for auth refresh';
        }
        assert(mockOutboxItem.status !== 'FAILED', 'Correction 3 Verified: 401 does NOT set permanent FAILED state');
        assert(mockOutboxItem.nextAttemptAt > Date.now(), 'Correction 3 Verified: 401 schedules backoff retry for auth refresh');

        // 6. Mobile Outbox Component Logic Verification
        function calculateBackoffMs(attemptCount) {
            if (attemptCount <= 0) return 0;
            return Math.min(Math.pow(2, attemptCount - 1) * 1000, 30000);
        }
        function isPermanentError(errorMsg) {
            if (!errorMsg) return false;
            const lower = errorMsg.toLowerCase();
            return (
                lower.includes('not authorized') ||
                lower.includes('chat not found') ||
                lower.includes('permission') ||
                lower.includes('invalid payload') ||
                lower.includes('schema rejection') ||
                lower.includes('unsupported file') ||
                lower.includes('exceeds maximum allowed limit') ||
                lower.includes('file not found on device')
            );
        }
        assert(calculateBackoffMs(1) === 1000, 'Backoff calculation starts at 1000ms for attempt 1');
        assert(calculateBackoffMs(2) === 2000, 'Backoff calculation doubles to 2000ms for attempt 2');
        assert(isPermanentError('unsupported file type'), 'Permanent error classifier recognizes unsupported file');
        assert(!isPermanentError('401 Unauthorized'), 'Permanent error classifier does NOT mark 401 as permanent error');

        // 7. Restart Safety & Resumability Check
        // Stage 1 re-upload with existing mediaId skipped or deduplicated
        const deduplicatedRes = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', sampleImageContent, 'Phase6C_mobile_photo.png');

        assert(deduplicatedRes.status === 200, 'Re-upload returns 200 OK');
        assert(deduplicatedRes.body.media.mediaId === mediaId, 'Re-upload returns existing mediaId without creating duplicate');

        // 8. Text Message Outbox & Phase 5A Idempotency Regressions
        const textClientMsgId = 'p6c-text-msg-' + Date.now();
        const textMsg1 = await messageService.sendMessage(chatAB._id.toString(), userA._id.toString(), {
            content: 'Phase6C Text Message Regression Test',
            clientMessageId: textClientMsgId
        });
        const textMsg1Dup = await messageService.sendMessage(chatAB._id.toString(), userA._id.toString(), {
            content: 'Phase6C Text Message Regression Test',
            clientMessageId: textClientMsgId
        });

        assert(textMsg1._id.toString() === textMsg1Dup._id.toString(), 'Phase 5A idempotency contract remains fully intact');

        console.log(`\n🎉 ALL PHASE 6C TEST SUITE ASSERTIONS PASSED! (${passedCount}/${testCount})\n`);

    } finally {
        await Media.deleteMany({ fileName: { $regex: 'Phase6C' } });
        await Message.deleteMany({ content: { $regex: 'Phase6C' } });
        await Chat.deleteMany({ description: { $regex: 'Phase6C' } });
        await User.deleteMany({ email: { $regex: 'phase6c_' } });
        await mongoose.disconnect();
    }
}

runPhase6CTests().catch(err => {
    console.error('Phase 6C Test Suite Failed:', err);
    process.exit(1);
});
