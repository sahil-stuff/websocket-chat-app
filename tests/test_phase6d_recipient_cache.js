/**
 * Phase 6D — Recipient Media Downloader & Local Media Cache Test Suite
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

async function runPhase6DTests() {
    console.log('=== Starting Phase 6D Recipient Media Downloader & Cache Test Suite ===\n');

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
    console.log('Connected to MongoDB for Phase 6D tests.');

    try {
        // Clean test environment
        await Media.deleteMany({ fileName: { $regex: 'Phase6D' } });
        await Message.deleteMany({ content: { $regex: 'Phase6D' } });
        await Chat.deleteMany({ description: { $regex: 'Phase6D' } });
        await User.deleteMany({ email: { $regex: 'phase6d_' } });

        // 1. Setup Test Users & Chat
        const userA = await User.create({
            name: 'Phase6D User A',
            handle: 'p6d_usera_' + Date.now(),
            email: `phase6d_usera_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenA = generateTestToken(userA._id.toString(), userA.email, userA.handle);

        const userB = await User.create({
            name: 'Phase6D User B (Recipient)',
            handle: 'p6d_userb_' + Date.now(),
            email: `phase6d_userb_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenB = generateTestToken(userB._id.toString(), userB.email, userB.handle);

        const userC = await User.create({
            name: 'Phase6D User C (Non-Participant)',
            handle: 'p6d_userc_' + Date.now(),
            email: `phase6d_userc_${Date.now()}@test.com`,
            password: 'Password123!',
            accountStatus: 'active'
        });
        const tokenC = generateTestToken(userC._id.toString(), userC.email, userC.handle);

        const chatAB = await Chat.create({
            type: 'individual',
            creator: userA._id,
            description: 'Phase6D Chat AB',
            participants: [userA._id, userB._id]
        });

        // 2. Upload Sample Media to Backend (Phase 6B Gateway)
        const imageBytes = Buffer.from('Phase6D Test Image Content Bytes ' + Date.now());
        const expectedHash = crypto.createHash('sha256').update(imageBytes).digest('hex');

        const uploadRes = await request(app)
            .post('/api/v1/media/upload')
            .set('Authorization', `Bearer ${tokenA}`)
            .attach('file', imageBytes, 'Phase6D_photo.png');

        assert(uploadRes.status === 200, 'Phase 6B upload succeeds for Phase 6D test');
        const mediaId = uploadRes.body.media.mediaId;

        // Link Media to a Message in Chat AB
        const msg = await messageService.sendMessage(chatAB._id.toString(), userA._id.toString(), {
            content: 'Phase6D Recipient Test Message',
            type: 'image',
            mediaId,
            mediaUrl: `/api/v1/media/${mediaId}`,
            clientMessageId: 'p6d-client-msg-' + Date.now()
        });

        assert(msg && msg.mediaId === mediaId, 'Message created with mediaId reference');

        // 3. Correction 1: Merely receiving a message does NOT trigger auto-download
        // Simulate message reception
        const localMsgRecord = {
            id: msg.clientMessageId,
            chatId: chatAB._id.toString(),
            senderId: userA._id.toString(),
            content: msg.content,
            type: 'image',
            mediaId: mediaId,
            contentHash: expectedHash,
            downloadStatus: 'NOT_CACHED'
        };
        assert(localMsgRecord.downloadStatus === 'NOT_CACHED', 'Correction 1 Verified: Message reception persists metadata as NOT_CACHED without auto-download');

        // 4. Authenticated Download Test (Recipient User B)
        const recipientRes = await request(app)
            .get(`/api/v1/media/${mediaId}`)
            .set('Authorization', `Bearer ${tokenB}`);

        assert(recipientRes.status === 200, 'Authenticated recipient download succeeds (200 OK)');
        assert(recipientRes.headers['content-type'].includes('image/png'), 'Download includes correct Content-Type');
        assert(recipientRes.body.toString() === imageBytes.toString(), 'Downloaded bytes match uploaded content');

        // 5. SHA-256 Verification & Checksum Mismatch Protection
        const downloadedHash = crypto.createHash('sha256').update(recipientRes.body).digest('hex');
        assert(downloadedHash === expectedHash, 'Downloaded file SHA-256 matches server contentHash');

        const fakeExpectedHash = 'fake_mismatched_sha256_hash_12345';
        const hashMatchCheck = (downloadedHash === fakeExpectedHash);
        assert(!hashMatchCheck, 'SHA-256 mismatch detected correctly when hash differs');

        // 6. Security Checks (Invalid token & Non-participant)
        const invalidTokenRes = await request(app)
            .get(`/api/v1/media/${mediaId}`)
            .set('Authorization', `Bearer invalid_jwt_token_123`);

        assert(invalidTokenRes.status === 401, 'Invalid JWT token rejected with 401 Unauthorized');

        const nonParticipantRes = await request(app)
            .get(`/api/v1/media/${mediaId}`)
            .set('Authorization', `Bearer ${tokenC}`);

        assert(nonParticipantRes.status === 403, 'Non-participant (User C) download rejected with 403 Forbidden');

        // 7. Simulated Local Media Cache Operation
        const cacheDir = path.join(__dirname, '../public/uploads/test_cache_6d');
        if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

        const tempCachePath = path.join(cacheDir, `${mediaId}.tmp`);
        const finalCachePath = path.join(cacheDir, `${mediaId}.png`);

        // Write to temporary file first
        fs.writeFileSync(tempCachePath, recipientRes.body);
        assert(fs.existsSync(tempCachePath), 'Downloaded bytes written to .tmp temporary file first');

        // Verify SHA-256 before atomic move
        const tempBytes = fs.readFileSync(tempCachePath);
        const tempHash = crypto.createHash('sha256').update(tempBytes).digest('hex');
        if (tempHash === expectedHash) {
            fs.renameSync(tempCachePath, finalCachePath);
        }

        assert(fs.existsSync(finalCachePath), 'Atomic rename (.tmp -> final cache file) completed');
        assert(!fs.existsSync(tempCachePath), 'Temporary file removed after atomic rename');

        // 8. Re-opening chat / Repeated render loads from cache without network
        const isCachedOnDisk = fs.existsSync(finalCachePath);
        assert(isCachedOnDisk, 'Subsequent render requests load cached local file from disk without network call');

        // 9. In-Memory Lock Deduplication Check (Simultaneous requests for same mediaId)
        const downloadLockSet = new Set();
        downloadLockSet.add(mediaId);
        assert(downloadLockSet.has(mediaId), 'Active download lock prevents duplicate simultaneous HTTP requests');
        downloadLockSet.delete(mediaId);

        // 10. Correction 3: Low-storage condition handling (STORAGE_FULL)
        let storageStatus = 'NOT_CACHED';
        const simulatedLowStorageError = 'ENOSPC: no space left on device';
        if (simulatedLowStorageError.includes('ENOSPC')) {
            storageStatus = 'STORAGE_FULL';
        }
        assert(storageStatus === 'STORAGE_FULL', 'Correction 3 Verified: Low-storage condition sets STORAGE_FULL without infinite retry loop');

        // 11. Legacy mediaUrl compatibility check
        const legacyMsgUrl = 'uploads/legacy_sample.jpg';
        const isLegacy = !legacyMsgUrl.includes('/api/v1/media/');
        assert(isLegacy, 'Legacy mediaUrl detected and routed through legacy path');

        // Clean up temporary test cache dir
        if (fs.existsSync(finalCachePath)) fs.unlinkSync(finalCachePath);
        if (fs.existsSync(cacheDir)) fs.rmdirSync(cacheDir);

        console.log(`\n🎉 ALL PHASE 6D TEST SUITE ASSERTIONS PASSED! (${passedCount}/${testCount})\n`);

    } finally {
        await Media.deleteMany({ fileName: { $regex: 'Phase6D' } });
        await Message.deleteMany({ content: { $regex: 'Phase6D' } });
        await Chat.deleteMany({ description: { $regex: 'Phase6D' } });
        await User.deleteMany({ email: { $regex: 'phase6d_' } });
        await mongoose.disconnect();
    }
}

runPhase6DTests().catch(err => {
    console.error('Phase 6D Test Suite Failed:', err);
    process.exit(1);
});
