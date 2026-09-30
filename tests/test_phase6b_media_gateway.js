/**
 * Phase 6B — Authenticated Media Gateway & Content Hashing Test Suite
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const Media = require('../src/models/Media');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const app = require('../src/app');
const mediaStorageService = require('../src/services/mediaStorageService');

function generateTestToken(userId, email = 'test@test.com', handle = 'testhandle') {
    const secret = process.env.JWT_SECRET || 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1';
    return jwt.sign(
        { id: userId, email, handle, role: 'user' },
        secret,
        { expiresIn: '1h' }
    );
}

async function runPhase6BTests() {
    console.log('=== Starting Phase 6B Authenticated Media Gateway Test Suite ===\n');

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
    console.log('Connected to MongoDB for Phase 6B tests.');

    try {
        // Clean test environment
        await Media.deleteMany({ fileName: { $regex: 'Phase6B' } });
        await Message.deleteMany({ content: { $regex: 'Phase6B' } });
        await Chat.deleteMany({ description: { $regex: 'Phase6B' } });
        await User.deleteMany({ email: { $regex: 'phase6b_' } });

        // Setup Test Users
        const userA = await User.create({
            name: 'Phase6B User A',
            handle: 'p6b_usera_' + Date.now(),
            email: `phase6b_usera_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenA = generateTestToken(userA._id.toString(), userA.email, userA.handle);

        const userB = await User.create({
            name: 'Phase6B User B',
            handle: 'p6b_userb_' + Date.now(),
            email: `phase6b_userb_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenB = generateTestToken(userB._id.toString(), userB.email, userB.handle);

        const userC = await User.create({
            name: 'Phase6B User C',
            handle: 'p6b_userc_' + Date.now(),
            email: `phase6b_userc_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenC = generateTestToken(userC._id.toString(), userC.email, userC.handle);

        // Create Chat between User A and User B
        const chatAB = await Chat.create({
            type: 'individual',
            creator: userA._id,
            description: 'Phase6B Chat AB',
            participants: [userA._id, userB._id]
        });

        // Sample file payload
        const sampleContentA = Buffer.from('Phase6B Sample File Bytes Content User A ' + Date.now());
        const trueHashA = crypto.createHash('sha256').update(sampleContentA).digest('hex');

        // 1. Authenticated upload succeeds
        const res1 = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', sampleContentA, 'Phase6B_test_image.png');

        if (res1.status !== 200) {
            console.error('res1 failed:', res1.status, res1.body);
        }
        assert(res1.status === 200, 'Authenticated upload returns 200 status');
        assert(res1.body.success === true, 'Upload response success is true');
        assert(res1.body.media && res1.body.media.mediaId.startsWith('med_'), 'Response contains server-generated mediaId');
        assert(res1.body.media.contentHash === trueHashA, 'Returned contentHash matches SHA-256 of file bytes');
        const mediaIdA = res1.body.media.mediaId;

        // 2. Unauthenticated upload rejected
        const res2 = await request(app)
            .post('/api/v1/media/upload')
            .attach('file', sampleContentA, 'Phase6B_test_image.png');

        assert(res2.status === 401, 'Unauthenticated upload rejected with 401');

        // 3. Invalid MIME rejected
        const res3 = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', Buffer.from('binary data'), { filename: 'test.exe', contentType: 'application/x-msdownload' });

        assert(res3.status === 400, 'Invalid MIME upload rejected with 400');

        // 4. Oversized file rejected (> 50MB check)
        const fakeOversizedFile = {
            buffer: Buffer.alloc(10), // fake buffer
            size: 51 * 1024 * 1024,
            originalname: 'Phase6B_large.zip',
            mimetype: 'application/zip'
        };
        let oversizedErrorCaught = false;
        try {
            await mediaStorageService.processAndSaveMedia({
                fileBuffer: fakeOversizedFile.buffer,
                originalName: fakeOversizedFile.originalname,
                mimeType: fakeOversizedFile.mimetype,
                fileSize: fakeOversizedFile.size,
                ownerId: userA._id
            });
        } catch (e) {
            oversizedErrorCaught = e.statusCode === 400;
        }
        assert(oversizedErrorCaught, 'Oversized file (>50MB) rejected with 400');

        // 5. Safe filename handling (sanitization) & Storage path safety
        const pathTraversalFilename = '../../../../etc/passwd_Phase6B.png';
        const res5 = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', Buffer.from('Phase6B Path Traversal Test ' + Date.now()), pathTraversalFilename);

        assert(res5.status === 200, 'Upload with path traversal filename processed safely');
        assert(res5.body.media.fileName === 'passwd_Phase6B.png', 'Filename sanitized to strip path traversal prefix');

        // 6. SHA-256 calculated correctly over file bytes
        const customBuffer = Buffer.from('Exact Phase6B Byte Content Verification 12345');
        const expectedHash = crypto.createHash('sha256').update(customBuffer).digest('hex');
        const calculatedHash = mediaStorageService.calculateFileHash(customBuffer);
        assert(calculatedHash === expectedHash, 'SHA-256 calculation matches crypto standard');

        // 7. Client-supplied fake hash cannot override server hash
        const res7 = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .field('contentHash', 'fake_client_hash_123456789')
            .attach('file', customBuffer, 'Phase6B_fakehash_test.png');

        assert(res7.status === 200, 'Upload with fake hash hint succeeds');
        assert(res7.body.media.contentHash === expectedHash, 'Server-calculated hash overrides fake client hash hint');

        // 8. Duplicate content handling (same user)
        const res8 = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', sampleContentA, 'Phase6B_test_image.png');

        assert(res8.status === 200, 'Duplicate upload by same user returns 200');
        assert(res8.body.media.mediaId === mediaIdA, 'Duplicate upload resolves to pre-existing mediaId');

        // 9. Cross-user deduplication/privacy boundary
        const res9 = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenB}`)
            .attach('file', sampleContentA, 'Phase6B_test_image.png');

        assert(res9.status === 200, 'User B uploading same content succeeds');
        assert(res9.body.media.mediaId !== mediaIdA, 'User B receives a distinct mediaId (privacy boundary enforced)');
        const mediaIdB = res9.body.media.mediaId;

        // 10. Concurrent upload race condition handling (E11000 protection)
        const raceContent = Buffer.from('Phase6B Race Condition Test Content ' + Date.now());
        const raceHash = crypto.createHash('sha256').update(raceContent).digest('hex');
        const concurrentResults = await Promise.all([
            mediaStorageService.processAndSaveMedia({
                fileBuffer: raceContent,
                originalName: 'Phase6B_race.png',
                mimeType: 'image/png',
                fileSize: raceContent.length,
                ownerId: userA._id
            }),
            mediaStorageService.processAndSaveMedia({
                fileBuffer: raceContent,
                originalName: 'Phase6B_race.png',
                mimeType: 'image/png',
                fileSize: raceContent.length,
                ownerId: userA._id
            }),
            mediaStorageService.processAndSaveMedia({
                fileBuffer: raceContent,
                originalName: 'Phase6B_race.png',
                mimeType: 'image/png',
                fileSize: raceContent.length,
                ownerId: userA._id
            })
        ]);

        assert(concurrentResults.length === 3, 'All 3 concurrent uploads completed without throwing 500');
        const firstRaceMediaId = concurrentResults[0].mediaId;
        assert(concurrentResults.every(m => m.mediaId === firstRaceMediaId), 'All concurrent requests resolved to identical mediaId');
        const raceDocCount = await Media.countDocuments({ owner: userA._id, contentHash: raceHash });
        assert(raceDocCount === 1, 'Exactly 1 Media record exists in DB for race condition content');

        // 11. Authenticated authorized download succeeds (Owner access)
        const res11 = await request(app)
            .get(`/api/v1/media/${mediaIdA}`)
            .set('Authorization', `Bearer ${tokenA}`);

        assert(res11.status === 200, 'Owner download succeeds with 200');
        assert(res11.headers['content-type'].includes('image/png'), 'Response header contains correct Content-Type');

        // 12. Authenticated authorized download succeeds (Chat participant access)
        // Link mediaIdA to a Message in Chat AB
        const msgInChatAB = await Message.create({
            chat: chatAB._id,
            sender: userA._id,
            type: 'image',
            content: 'Phase6B Here is an image',
            mediaId: mediaIdA,
            mediaUrl: `/api/v1/media/${mediaIdA}`
        });

        const res12 = await request(app)
            .get(`/api/v1/media/${mediaIdA}`)
            .set('Authorization', `Bearer ${tokenB}`);

        assert(res12.status === 200, 'Chat participant (User B) download succeeds with 200');

        // 13. Unauthenticated download rejected
        const res13 = await request(app)
            .get(`/api/v1/media/${mediaIdA}`);

        assert(res13.status === 401, 'Unauthenticated download rejected with 401');

        // 14. Unauthorized user download rejected (User C is not owner and not in chatAB)
        const res14 = await request(app)
            .get(`/api/v1/media/${mediaIdA}`)
            .set('Authorization', `Bearer ${tokenC}`);

        assert(res14.status === 403, 'Non-participant (User C) download rejected with 403 Forbidden');

        // 15. Nonexistent media returns 404
        const res15 = await request(app)
            .get('/api/v1/media/med_nonexistent_123456789')
            .set('Authorization', `Bearer ${tokenA}`);

        assert(res15.status === 404, 'Nonexistent media returns 404 Not Found');

        // 16. Correct MIME type on download
        assert(res11.headers['content-type'].includes('image/png'), 'Download header includes correct MIME type');

        // 17. File contents match uploaded bytes
        assert(res11.body.toString() === sampleContentA.toString(), 'Downloaded file bytes match uploaded buffer');

        // 18. Path traversal attempt in mediaId parameter rejected
        const res18 = await request(app)
            .get('/api/v1/media/..%2F..%2Fpublic%2Fuploads%2Ftest')
            .set('Authorization', `Bearer ${tokenA}`);

        assert(res18.status === 400 || res18.status === 404, 'Path traversal in mediaId parameter rejected with 400/404');

        // 19. Legacy /uploads/... static behavior remains functional
        const legacyFilename = 'legacy_Phase6B_' + Date.now() + '.txt';
        const legacyFilePath = path.join(__dirname, '../public/uploads', legacyFilename);
        fs.writeFileSync(legacyFilePath, 'Phase6B Legacy Static File Content');

        const res19 = await request(app).get(`/uploads/${legacyFilename}`);
        assert(res19.status === 200, 'Legacy static file accessible via /uploads/...');
        assert(res19.text === 'Phase6B Legacy Static File Content', 'Legacy static content matches');
        if (fs.existsSync(legacyFilePath)) fs.unlinkSync(legacyFilePath);

        // 20. Existing message APIs continue functioning
        const res20 = await request(app)
            .get(`/api/v1/messages/${chatAB._id}`)
            .set('Authorization', `Bearer ${tokenA}`);

        assert(res20.status === 200 || res20.status === 304, 'Existing message fetch API functions correctly');

        // 21. Existing Socket.IO message behavior / Phase 5A idempotency contract remains intact
        const messageService = require('../src/services/messageService');
        const clientMsgId = 'p6b-client-id-' + Date.now();
        const msgA = await messageService.sendMessage(chatAB._id.toString(), userA._id.toString(), {
            content: 'Phase6B Idempotency Check',
            clientMessageId: clientMsgId
        });
        const msgADup = await messageService.sendMessage(chatAB._id.toString(), userA._id.toString(), {
            content: 'Phase6B Idempotency Check',
            clientMessageId: clientMsgId
        });

        assert(msgA._id.toString() === msgADup._id.toString(), 'Phase 5A idempotency contract remains fully intact');

        // 22. Internal storage path never returned in API responses
        const keysInUploadResponse = Object.keys(res1.body.media);
        assert(!keysInUploadResponse.includes('storageKey') && !keysInUploadResponse.includes('filePath') && !keysInUploadResponse.includes('path'), 'Internal storage paths are stripped from API response');

        console.log(`\n🎉 ALL 22 PHASE 6B TEST SUITE ASSERTIONS PASSED! (${passedCount}/${testCount})\n`);

    } finally {
        // Cleanup test artifacts
        await Media.deleteMany({ fileName: { $regex: 'Phase6B' } });
        await Message.deleteMany({ content: { $regex: 'Phase6B' } });
        await Chat.deleteMany({ description: { $regex: 'Phase6B' } });
        await User.deleteMany({ email: { $regex: 'phase6b_' } });
        await mongoose.disconnect();
    }
}

runPhase6BTests().catch(err => {
    console.error('Phase 6B Test Suite Failed:', err);
    process.exit(1);
});
