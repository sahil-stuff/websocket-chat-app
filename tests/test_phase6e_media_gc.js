/**
 * Phase 6E Automated Test Suite: Server Media Garbage Collection
 * 
 * Verifies all 18 Phase 6E safety invariants, persistent claim state machine,
 * race condition protections, owner-scoped deduplication, provider abstraction,
 * untracked disk file preservation, and regression capabilities.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

// Service & Model imports
const Media = require('../src/models/Media');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const MessageDeliveryQueue = require('../src/models/MessageDeliveryQueue');
const Story = require('../src/models/Story');
const mediaStorageService = require('../src/services/mediaStorageService');
const mediaGarbageCollectionService = require('../src/services/mediaGarbageCollectionService');
const messageService = require('../src/services/messageService');
const chatService = require('../src/services/chatService');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_test_phase6e';

let testUserA, testUserB, testChat;

async function setupDatabase() {
    if (mongoose.connection.readyState === 0) {
        await mongoose.connect(MONGO_URI);
    }
    
    // Clear test collections
    await Media.deleteMany({});
    await Message.deleteMany({});
    await Chat.deleteMany({});
    await User.deleteMany({});
    await MessageDeliveryQueue.deleteMany({});
    await Story.deleteMany({});

    // Create test users
    testUserA = await User.create({
        handle: 'user_a_6e',
        name: 'User A 6E',
        email: 'usera6e@example.com',
        password: 'Password123!'
    });

    testUserB = await User.create({
        handle: 'user_b_6e',
        name: 'User B 6E',
        email: 'userb6e@example.com',
        password: 'Password123!'
    });

    testChat = await Chat.create({
        type: 'individual',
        participants: [testUserA._id, testUserB._id],
        creator: testUserA._id
    });
}

function createDummyFile(storageKey, content = 'dummy-media-content-6e') {
    const destPath = path.join(mediaStorageService.STORAGE_ROOT, storageKey);
    fs.writeFileSync(destPath, content);
    return destPath;
}

function removeDummyFile(storageKey) {
    const destPath = path.join(mediaStorageService.STORAGE_ROOT, storageKey);
    if (fs.existsSync(destPath)) {
        try { fs.unlinkSync(destPath); } catch (e) { /* ignore */ }
    }
}

async function runAllTests() {
    console.log('\n=============================================================');
    console.log('       RUNNING PHASE 6E MEDIA GARBAGE COLLECTION TESTS        ');
    console.log('=============================================================\n');

    await setupDatabase();

    let passed = 0;
    let failed = 0;

    async function test(name, fn) {
        try {
            await fn();
            console.log(`[PASS] ${name}`);
            passed++;
        } catch (err) {
            console.error(`[FAIL] ${name}`);
            console.error(`       Error: ${err.message}`);
            if (err.stack) console.error(`       ${err.stack.split('\n')[1]}`);
            failed++;
        }
    }

    // -------------------------------------------------------------
    // Test 1: Genuine Orphan
    // -------------------------------------------------------------
    await test('TC-6E-01: Genuine Orphan is deleted (file & Mongo doc removed)', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        // Create Media doc older than 48h
        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000); // 50 hours ago
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_orphan_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'orphan.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted < 1) throw new Error('Expected orphan to be deleted');
        if (fs.existsSync(filePath)) throw new Error('Expected physical file to be unlinked');
        
        const dbDoc = await Media.findOne({ mediaId });
        if (dbDoc) throw new Error('Expected Media document to be deleted from MongoDB');
    });

    // -------------------------------------------------------------
    // Test 2: Referenced Media
    // -------------------------------------------------------------
    await test('TC-6E-02: Referenced Media is PRESERVED (0 deletions)', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_ref_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'ref.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        // Create Message referencing mediaId
        await Message.create({
            chat: testChat._id,
            sender: testUserA._id,
            type: 'image',
            content: 'Here is an image',
            mediaId,
            status: 'sent'
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted !== 0) throw new Error('Referenced media should NOT be deleted');
        if (!fs.existsSync(filePath)) throw new Error('Physical file should remain intact');

        const dbDoc = await Media.findOne({ mediaId });
        if (!dbDoc) throw new Error('Media MongoDB document should remain intact');

        removeDummyFile(storageKey);
    });

    // -------------------------------------------------------------
    // Test 3: 48-Hour Retention Grace Policy
    // -------------------------------------------------------------
    await test('TC-6E-03: Newly Uploaded Media (< 48h) is PRESERVED despite zero references', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        // Created 1 hour ago
        const recentDate = new Date(Date.now() - 1 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_grace_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'recent.png',
            storageKey,
            storageProvider: 'local',
            createdAt: recentDate
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted !== 0) throw new Error('Grace period media should NOT be deleted');
        if (!fs.existsSync(filePath)) throw new Error('Physical file should be preserved');

        removeDummyFile(storageKey);
    });

    // -------------------------------------------------------------
    // Test 4: Transient Delivery Queue Reference
    // -------------------------------------------------------------
    await test('TC-6E-04: Media in MessageDeliveryQueue is PRESERVED', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_transient_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'transient.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        // Enqueue in MessageDeliveryQueue
        await MessageDeliveryQueue.create({
            messageId: 'msg_temp_123',
            chatId: testChat._id,
            senderId: testUserA._id,
            recipientId: testUserB._id,
            payload: { mediaId, content: 'offline photo' }
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted !== 0) throw new Error('Media in delivery queue should NOT be deleted');
        if (!fs.existsSync(filePath)) throw new Error('File should remain intact');

        removeDummyFile(storageKey);
    });

    // -------------------------------------------------------------
    // Test 5: Critical Race — GC Claim vs Concurrent sendMessage
    // -------------------------------------------------------------
    await test('TC-6E-05: sendMessage referencing GC_CLAIMED media fails with HTTP 410 Gone', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_race_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'race.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate,
            gcState: 'GC_CLAIMED',
            gcClaimId: 'claim_active_race',
            gcClaimExpiresAt: new Date(Date.now() + 5 * 60 * 1000)
        });

        // Attempt sendMessage with claimed mediaId
        let thrownErr;
        try {
            await messageService.sendMessage(
                testChat._id.toString(),
                testUserA._id.toString(),
                {
                    content: 'Message trying to steal claimed media',
                    mediaId
                }
            );
        } catch (err) {
            thrownErr = err;
        }

        if (!thrownErr) throw new Error('sendMessage should have thrown an error');
        if (thrownErr.statusCode !== 410) throw new Error(`Expected HTTP 410 Gone error, got ${thrownErr.statusCode}`);

        removeDummyFile(storageKey);
    });

    // -------------------------------------------------------------
    // Test 6: Claim Expiration & Stale Recovery
    // -------------------------------------------------------------
    await test('TC-6E-06: Expired GC claim is recovered and processed by subsequent GC run', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        // Created with an EXPIRED claim (lease expired 10 mins ago)
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_stale_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'stale.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate,
            gcState: 'GC_CLAIMED',
            gcClaimId: 'claim_expired_999',
            gcClaimExpiresAt: new Date(Date.now() - 10 * 60 * 1000)
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted < 1) throw new Error('Stale claim should be recovered and candidate deleted');
        if (fs.existsSync(filePath)) throw new Error('Physical file should be unlinked');
    });

    // -------------------------------------------------------------
    // Test 7: Concurrent GC Instances Protection
    // -------------------------------------------------------------
    await test('TC-6E-07: Atomic claim prevents dual GC instances from double-processing candidate', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_concurrent_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'concurrent.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        // Run 2 GC executions concurrently
        const [res1, res2] = await Promise.all([
            mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 }),
            mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 })
        ]);

        const totalDeleted = res1.orphansDeleted + res2.orphansDeleted;
        if (totalDeleted !== 1) throw new Error(`Expected exactly 1 deletion across concurrent runs, got ${totalDeleted}`);
        if (fs.existsSync(filePath)) throw new Error('Physical file should be unlinked');
    });

    // -------------------------------------------------------------
    // Test 8 & 9: Provider Deletion Failure & Retry
    // -------------------------------------------------------------
    await test('TC-6E-08 & 09: Provider failure retains DB document, allows retry on next run', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        const mediaDoc = await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_fail_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'fail.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        // Mock deleteMediaObject to simulate provider failure
        const originalDelete = mediaStorageService.deleteMediaObject;
        mediaStorageService.deleteMediaObject = async () => ({ success: false, provider: 'local', error: 'Disk write-protected' });

        const stats1 = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats1.providerFailures < 1) throw new Error('Expected provider failure to be recorded');
        
        // Verify DB doc retained with reset state
        const dbDocAfterFail = await Media.findOne({ mediaId });
        if (!dbDocAfterFail) throw new Error('Media document must NOT be deleted if provider fails');
        if (dbDocAfterFail.gcState !== 'ACTIVE') throw new Error('State must reset to ACTIVE after provider failure');
        if (dbDocAfterFail.gcRetryCount !== 1) throw new Error('gcRetryCount must increment');

        // Restore original deleteMediaObject
        mediaStorageService.deleteMediaObject = originalDelete;

        // Re-run GC -> should succeed now
        const stats2 = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats2.orphansDeleted < 1) throw new Error('Expected retry run to succeed');
        if (fs.existsSync(filePath)) throw new Error('File should be unlinked after retry success');
        
        const dbDocFinal = await Media.findOne({ mediaId });
        if (dbDocFinal) throw new Error('Media DB doc should be deleted after retry success');
    });

    // -------------------------------------------------------------
    // Test 10: Untracked med_* File Preservation
    // -------------------------------------------------------------
    await test('TC-6E-10: Untracked med_* disk file (no DB doc) is PRESERVED in Phase 6E v1', async () => {
        const untrackedKey = `med_untracked_${crypto.randomUUID()}.png`;
        const filePath = createDummyFile(untrackedKey);

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.untrackedFilesFound < 1) throw new Error('Expected untracked file to be detected');
        if (!fs.existsSync(filePath)) throw new Error('Untracked disk file MUST be preserved in Phase 6E v1');

        removeDummyFile(untrackedKey);
    });

    // -------------------------------------------------------------
    // Test 11: Owner-Scoped Deduplication
    // -------------------------------------------------------------
    await test('TC-6E-11: Owner-scoped deduplication isolates User A media from User B media', async () => {
        const sharedHash = 'shared_sha256_content_hash_123';
        
        const mediaIdA = `med_${crypto.randomUUID()}`;
        const storageKeyA = `${mediaIdA}.png`;
        const filePathA = createDummyFile(storageKeyA);

        const mediaIdB = `med_${crypto.randomUUID()}`;
        const storageKeyB = `${mediaIdB}.png`;
        const filePathB = createDummyFile(storageKeyB);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);

        // User A Media
        await Media.create({
            mediaId: mediaIdA,
            owner: testUserA._id,
            contentHash: sharedHash,
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'photo_a.png',
            storageKey: storageKeyA,
            storageProvider: 'local',
            createdAt: oldDate
        });

        // User B Media
        await Media.create({
            mediaId: mediaIdB,
            owner: testUserB._id,
            contentHash: sharedHash,
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'photo_b.png',
            storageKey: storageKeyB,
            storageProvider: 'local',
            createdAt: oldDate
        });

        // Message referencing ONLY User B's media
        await Message.create({
            chat: testChat._id,
            sender: testUserB._id,
            type: 'image',
            content: 'User B photo',
            mediaId: mediaIdB,
            status: 'sent'
        });

        // Run GC -> User A's media is orphan & deleted. User B's media is referenced & preserved.
        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted !== 1) throw new Error(`Expected exactly 1 deletion (User A), got ${stats.orphansDeleted}`);
        if (fs.existsSync(filePathA)) throw new Error('User A file should be unlinked');
        if (!fs.existsSync(filePathB)) throw new Error('User B file MUST be preserved');

        const dbDocA = await Media.findOne({ mediaId: mediaIdA });
        const dbDocB = await Media.findOne({ mediaId: mediaIdB });

        if (dbDocA) throw new Error('User A Media DB doc should be deleted');
        if (!dbDocB) throw new Error('User B Media DB doc MUST be preserved');

        removeDummyFile(storageKeyB);
    });

    // -------------------------------------------------------------
    // Test 12 & 13: Local & Cloudinary Provider Abstraction
    // -------------------------------------------------------------
    await test('TC-6E-12 & 13: Storage provider abstraction handles local and Cloudinary providers safely', async () => {
        const localMedia = { storageProvider: 'local', storageKey: `test_local_${crypto.randomUUID()}.png` };
        const localPath = createDummyFile(localMedia.storageKey);

        const resLocal = await mediaStorageService.deleteMediaObject(localMedia);
        if (!resLocal.success) throw new Error('Local provider deletion failed');
        if (fs.existsSync(localPath)) throw new Error('Local file should be unlinked');

        const cloudMedia = { storageProvider: 'cloudinary', storageKey: 'cloud_public_id_123' };
        const resCloud = await mediaStorageService.deleteMediaObject(cloudMedia);
        if (!resCloud.success) throw new Error('Cloudinary provider abstraction failed');
        if (resCloud.provider !== 'cloudinary') throw new Error('Provider should be cloudinary');
    });

    // -------------------------------------------------------------
    // Test 14: Deleted-for-Everyone Message
    // -------------------------------------------------------------
    await test('TC-6E-14: Message deleted-for-everyone retains mediaId, media is PRESERVED', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_dfe_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'dfe.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        const msg = await Message.create({
            chat: testChat._id,
            sender: testUserA._id,
            type: 'image',
            content: 'Sensitive photo',
            mediaId,
            status: 'sent'
        });

        // Soft delete for everyone
        await msg.deleteForEveryone();

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted !== 0) throw new Error('Media for soft-deleted message should NOT be deleted');
        if (!fs.existsSync(filePath)) throw new Error('File should remain intact');

        removeDummyFile(storageKey);
    });

    // -------------------------------------------------------------
    // Test 15: Hard-Purged Message
    // -------------------------------------------------------------
    await test('TC-6E-15: Hard-purged message removes Message document, media is deleted by GC', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_purge_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'purge.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        const msg = await Message.create({
            chat: testChat._id,
            sender: testUserA._id,
            type: 'image',
            content: 'Old deleted message',
            mediaId,
            status: 'sent',
            deletedForEveryone: true,
            deletedAt: new Date(Date.now() - 40 * 24 * 3600 * 1000) // 40 days ago
        });

        // Hard purge old deleted messages
        await Message.deleteOldMessages(30);

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted < 1) throw new Error('Media from hard-purged message should be deleted');
        if (fs.existsSync(filePath)) throw new Error('File should be unlinked');
    });

    // -------------------------------------------------------------
    // Test 16: Chat Deletion
    // -------------------------------------------------------------
    await test('TC-6E-16: Chat deletion removes Messages, media is collected by GC', async () => {
        const tempChat = await Chat.create({
            type: 'individual',
            participants: [testUserA._id, testUserB._id],
            creator: testUserA._id
        });

        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_chatdel_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'chatdel.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        await Message.create({
            chat: tempChat._id,
            sender: testUserA._id,
            type: 'image',
            content: 'Chat media',
            mediaId,
            status: 'sent'
        });

        // Execute chat deletion
        await chatService.deleteChat(tempChat._id.toString(), testUserA._id.toString());

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted < 1) throw new Error('Media from deleted chat should be collected as orphan');
        if (fs.existsSync(filePath)) throw new Error('File should be unlinked');
    });

    // -------------------------------------------------------------
    // Test 17: Missing Physical File
    // -------------------------------------------------------------
    await test('TC-6E-17: Missing physical file deletes orphaned Media DB doc safely without crashing', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        // Intentionally do NOT create physical file on disk

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_missingfile_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'missing.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 3600 * 1000 });

        if (stats.orphansDeleted < 1) throw new Error('Orphan DB doc with missing file should be deleted');
        
        const dbDoc = await Media.findOne({ mediaId });
        if (dbDoc) throw new Error('Media DB doc should be deleted');
    });

    // -------------------------------------------------------------
    // Test 18: Dry-Run Mode
    // -------------------------------------------------------------
    await test('TC-6E-18: Dry-Run mode reports candidates without deleting physical files or DB docs', async () => {
        const mediaId = `med_${crypto.randomUUID()}`;
        const storageKey = `${mediaId}.png`;
        const filePath = createDummyFile(storageKey);

        const oldDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
        await Media.create({
            mediaId,
            owner: testUserA._id,
            contentHash: 'hash_dryrun_1',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'dryrun.png',
            storageKey,
            storageProvider: 'local',
            createdAt: oldDate
        });

        const stats = await mediaGarbageCollectionService.runGarbageCollection({
            gracePeriodMs: 48 * 3600 * 1000,
            dryRun: true
        });

        if (!stats.dryRun) throw new Error('Dry run flag must be true');
        if (stats.orphansDeleted < 1) throw new Error('Dry run should report would-be deleted orphans');
        if (!fs.existsSync(filePath)) throw new Error('Dry run MUST NOT delete physical files');

        const dbDoc = await Media.findOne({ mediaId });
        if (!dbDoc) throw new Error('Dry run MUST NOT delete MongoDB documents');

        removeDummyFile(storageKey);
    });

    console.log('\n=============================================================');
    console.log(`Phase 6E Test Results: ${passed} PASS, ${failed} FAIL out of ${passed + failed} tests`);
    console.log('=============================================================\n');

    await mongoose.disconnect();
    if (failed > 0) process.exit(1);
}

if (require.main === module) {
    runAllTests().catch(err => {
        console.error('Test Suite Fatal Error:', err);
        process.exit(1);
    });
}
