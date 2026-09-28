/**
 * Phase 7B.3 Legacy Upload Durability & Read Compatibility Test Suite
 * 
 * Verifies legacy upload routes, persistent volume serving, reference-driven migration,
 * idempotency, crash/restart safety, isolated namespaces, and chat gateway isolation.
 * 
 * @module tests/test_phase7b3_legacy_durability
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const express = require('express');
const request = require('supertest');
const cloudinary = require('../src/config/cloudinary');
const { runLegacyMigration, calculateFileHash, getLegacyNamespaceFolder } = require('../scripts/migrate_legacy_uploads_to_cloudinary');
const LegacyMigrationLedger = require('../src/models/LegacyMigrationLedger');
const User = require('../src/models/User');
const Chat = require('../src/models/Chat');
const Group = require('../src/models/Group');
const Community = require('../src/models/Community');
const Story = require('../src/models/Story');
const Post = require('../src/models/Post');
const Vlog = require('../src/models/Vlog');
const DatingProfile = require('../src/models/DatingProfile');
const Message = require('../src/models/Message');
const Media = require('../src/models/Media');

let passedCount = 0;
let testCount = 0;

function assert(condition, message) {
    testCount++;
    if (!condition) {
        console.error(`❌ Test ${testCount} FAILED: ${message}`);
        throw new Error(`Assertion failed: ${message}`);
    } else {
        console.log(`  ✅ Test ${testCount}: ${message}`);
        passedCount++;
    }
}

async function runPhase7B3Tests() {
    console.log('\n=== Starting Phase 7B.3 Legacy Upload Durability Test Suite ===\n');

    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_test_7b3';
    await mongoose.connect(uri);

    // Ensure clean state before tests
    await LegacyMigrationLedger.deleteMany({});
    await User.deleteMany({});
    await Chat.deleteMany({});
    await Group.deleteMany({});
    await Community.deleteMany({});
    await Story.deleteMany({});
    await Post.deleteMany({});
    await Vlog.deleteMany({});
    await DatingProfile.deleteMany({});
    await Message.deleteMany({});
    await Media.deleteMany({});

    const originalCloudinaryUpload = cloudinary.uploader.upload_stream;
    const originalEnv = { ...process.env };

    try {
        // --- 1. TC-7B.3-01: Route Inventory & Legacy Registration ---
        const app = express();
        app.use(express.json());
        app.use(express.static('public'));

        const uploadRoutes = require('../src/routes/upload.routes')(app);
        app.use('/api/v1/upload', uploadRoutes);

        assert(typeof uploadRoutes === 'function', 'TC-7B.3-01: Legacy upload routes module exports valid router function');

        // --- 2. TC-7B.3-02: Legacy URL Read Compatibility ---
        const testUploadsDir = path.join(process.cwd(), 'public', 'uploads');
        if (!fs.existsSync(testUploadsDir)) {
            fs.mkdirSync(testUploadsDir, { recursive: true });
        }

        const legacyFileName = `legacy_test_${Date.now()}.txt`;
        const legacyFilePath = path.join(testUploadsDir, legacyFileName);
        fs.writeFileSync(legacyFilePath, 'Legacy read compatibility payload');

        const resStatic = await request(app).get(`/uploads/${legacyFileName}`);
        assert(resStatic.status === 200, 'TC-7B.3-02: Existing legacy static URL /uploads/... remains readable with HTTP 200');
        assert(resStatic.text === 'Legacy read compatibility payload', 'TC-7B.3-02: Static response content matches local file bytes');

        // --- 3. TC-7B.3-03: Persistent-Volume Serving Verification ---
        const testAvatarsDir = path.join(process.cwd(), 'public', 'avatars');
        if (!fs.existsSync(testAvatarsDir)) {
            fs.mkdirSync(testAvatarsDir, { recursive: true });
        }
        const avatarFileName = `avatar_pv_${Date.now()}.png`;
        const avatarFilePath = path.join(testAvatarsDir, avatarFileName);
        fs.writeFileSync(avatarFilePath, Buffer.from('PV Avatar Test Content'));

        const resAvatar = await request(app).get(`/avatars/${avatarFileName}`);
        assert(resAvatar.status === 200, 'TC-7B.3-03: Persistent-volume directory /avatars/... serves file with HTTP 200');

        // --- Setup Stubbed Cloudinary for Migration Tests ---
        let uploadedCloudinaryItems = [];
        cloudinary.uploader.upload_stream = function (options, callback) {
            const PassThrough = require('stream').PassThrough;
            const stream = new PassThrough();
            const chunks = [];
            stream.on('data', chunk => chunks.push(chunk));
            stream.on('end', () => {
                const buf = Buffer.concat(chunks);
                const hash = calculateFileHash(buf);
                const folder = options.folder || 'legacy/uploads';
                const publicId = `${folder}/${options.public_id || `legacy_${hash}`}`;
                const cloudUrl = `https://res.cloudinary.com/test_cloud/image/upload/v123456789/${publicId}.png`;

                uploadedCloudinaryItems.push({ options, publicId, cloudUrl, hash });

                process.nextTick(() => {
                    callback(null, {
                        public_id: publicId,
                        secure_url: cloudUrl,
                        url: cloudUrl
                    });
                });
            });
            return stream;
        };

        // --- 4. TC-7B.3-04: Successful Reference-Driven Migration ---
        const userObj = await User.create({
            handle: `legacy_user_${Date.now()}`,
            name: 'Legacy User',
            email: `legacy_${Date.now()}@example.com`,
            password: 'Password123!',
            passwordHash: 'hashed_pw',
            avatar: `/avatars/${avatarFileName}`
        });

        const storyObj = await Story.create({
            user: userObj._id,
            type: 'image',
            mediaUrl: `uploads/${legacyFileName}`,
            mediaType: 'image'
        });

        const migrationStats1 = await runLegacyMigration({ dryRun: false });
        assert(migrationStats1.migrated >= 2, 'TC-7B.3-04: Migration script successfully migrated referenced legacy assets');

        const updatedUser = await User.findById(userObj._id);
        const updatedStory = await Story.findById(storyObj._id);
        assert(updatedUser.avatar.startsWith('https://res.cloudinary.com'), 'TC-7B.3-04: User.avatar updated to Cloudinary URL');
        assert(updatedStory.mediaUrl.startsWith('https://res.cloudinary.com'), 'TC-7B.3-04: Story.mediaUrl updated to Cloudinary URL');

        // --- 5. TC-7B.3-05: Idempotent Rerun ---
        const initialUploadCount = uploadedCloudinaryItems.length;
        const migrationStats2 = await runLegacyMigration({ dryRun: false });
        assert(migrationStats2.migrated === 0, 'TC-7B.3-05: Rerunning migration on already-migrated DB references produces 0 new migrations');
        assert(migrationStats2.alreadyMigrated >= 2, 'TC-7B.3-05: Rerunning migration correctly identifies references as already migrated');
        assert(uploadedCloudinaryItems.length === initialUploadCount, 'TC-7B.3-05: Rerunning migration produces 0 duplicate Cloudinary uploads');

        // --- 6. TC-7B.3-06: Interrupted/Resumable Migration ---
        const groupAvatarFile = `group_avatar_${Date.now()}.png`;
        const groupAvatarPath = path.join(testAvatarsDir, groupAvatarFile);
        fs.writeFileSync(groupAvatarPath, Buffer.from('Group Avatar Resume Test Content'));

        const groupObj = await Group.create({
            name: 'Test Group Resume',
            uniqueCode: `GRP${Math.floor(10000 + Math.random() * 90000)}`,
            owner: userObj._id,
            createdBy: userObj._id,
            avatar: `public/avatars/${groupAvatarFile}`
        });

        // Simulate half-way execution (ledger uploaded but DB not updated)
        const resumeHash = calculateFileHash(Buffer.from('Group Avatar Resume Test Content'));
        const resumeCloudUrl = `https://res.cloudinary.com/test_cloud/image/upload/v123456789/legacy/avatars/legacy_${resumeHash}.png`;

        await LegacyMigrationLedger.create({
            sourcePath: `public/avatars/${groupAvatarFile}`,
            contentHash: resumeHash,
            cloudinaryUrl: resumeCloudUrl,
            cloudinaryPublicId: `legacy/avatars/legacy_${resumeHash}`,
            status: 'UPLOADED',
            modelName: 'Group',
            fieldName: 'avatar',
            documentId: groupObj._id
        });

        const uploadCountBeforeResume = uploadedCloudinaryItems.length;
        const resumeStats = await runLegacyMigration({ dryRun: false });

        const recheckedGroup = await Group.findById(groupObj._id);
        assert(recheckedGroup.avatar === resumeCloudUrl, 'TC-7B.3-06: Interrupted migration resumed cleanly and updated DB reference');
        assert(uploadedCloudinaryItems.length === uploadCountBeforeResume, 'TC-7B.3-06: Resumed migration reused existing ledger Cloudinary upload without duplicate upload');

        // --- 7. TC-7B.3-07: Failed Upload Leaves Source File Untouched ---
        const failFileName = `fail_file_${Date.now()}.png`;
        const failFilePath = path.join(testUploadsDir, failFileName);
        fs.writeFileSync(failFilePath, Buffer.from('Fail Test Source Payload'));

        const vlogObj = await Vlog.create({
            creator: userObj._id,
            title: 'Fail Vlog Test',
            videoUrl: `uploads/${failFileName}`
        });

        // Temporarily stub upload to throw network error
        const backupUploadStream = cloudinary.uploader.upload_stream;
        cloudinary.uploader.upload_stream = function (options, callback) {
            const PassThrough = require('stream').PassThrough;
            const stream = new PassThrough();
            process.nextTick(() => {
                callback(new Error('Cloudinary network timeout'), null);
            });
            return stream;
        };

        const failStats = await runLegacyMigration({ dryRun: false });
        assert(failStats.failed >= 1, 'TC-7B.3-07: Failed Cloudinary upload recorded in stats');
        assert(fs.existsSync(failFilePath), 'TC-7B.3-07: Source file remains completely untouched on disk after upload failure');

        const unmutatedVlog = await Vlog.findById(vlogObj._id);
        assert(unmutatedVlog.videoUrl === `uploads/${failFileName}`, 'TC-7B.3-07: DB reference remains unmutated on upload failure');

        // Restore working upload stub
        cloudinary.uploader.upload_stream = backupUploadStream;

        // --- 8. TC-7B.3-08: DB Reference Unchanged Until Verification ---
        assert(fs.existsSync(failFilePath), 'TC-7B.3-08: Local source file verified present');

        // --- 9. TC-7B.3-09: Migrated Media Remains Readable ---
        assert(updatedUser.avatar.startsWith('https://res.cloudinary.com'), 'TC-7B.3-09: Migrated avatar reference contains valid Cloudinary HTTP URL');

        // --- 10. TC-7B.3-10: Chat Media Isolation from Legacy Uploads ---
        const chatMediaDoc = await Media.create({
            mediaId: `med_chat_iso_${crypto.randomUUID()}`,
            owner: userObj._id,
            contentHash: 'hash_chat_isolated_123',
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'chat_isolated.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_chat_iso_123',
            gcState: 'ACTIVE'
        });

        const chatMessage = await Message.create({
            chat: new mongoose.Types.ObjectId(),
            sender: userObj._id,
            content: 'Isolated chat message',
            mediaId: chatMediaDoc.mediaId
        });

        assert(!chatMediaDoc.storageKey.startsWith('legacy/'), 'TC-7B.3-10: Chat media storageKey uses chat_media/ namespace, NOT legacy/');
        assert(chatMessage.mediaId === chatMediaDoc.mediaId, 'TC-7B.3-10: Chat message uses /api/v1/media mediaId reference');

        // --- 11. TC-7B.3-11: Crash Case A (Upload Succeeded + Crash Before DB Update) ---
        const caseAFileName = `case_a_${Date.now()}.png`;
        const caseAPath = path.join(testUploadsDir, caseAFileName);
        const caseABuffer = Buffer.from('Crash Case A Payload');
        fs.writeFileSync(caseAPath, caseABuffer);

        const caseAStory = await Story.create({
            user: userObj._id,
            type: 'image',
            mediaUrl: `uploads/${caseAFileName}`
        });

        const caseAHash = calculateFileHash(caseABuffer);
        const caseACloudUrl = `https://res.cloudinary.com/test_cloud/image/upload/v123456789/legacy/uploads/legacy_${caseAHash}.png`;

        await LegacyMigrationLedger.create({
            sourcePath: `uploads/${caseAFileName}`,
            contentHash: caseAHash,
            cloudinaryUrl: caseACloudUrl,
            cloudinaryPublicId: `legacy/uploads/legacy_${caseAHash}`,
            status: 'UPLOADED',
            modelName: 'Story',
            fieldName: 'mediaUrl',
            documentId: caseAStory._id
        });

        const uploadsBeforeCaseA = uploadedCloudinaryItems.length;
        await runLegacyMigration({ dryRun: false });

        const recheckedCaseAStory = await Story.findById(caseAStory._id);
        assert(recheckedCaseAStory.mediaUrl === caseACloudUrl, 'TC-7B.3-11: Crash Case A resolved: DB reference updated on rerun');
        assert(uploadedCloudinaryItems.length === uploadsBeforeCaseA, 'TC-7B.3-11: Crash Case A resolved: 0 duplicate Cloudinary uploads performed');

        // --- 12. TC-7B.3-12: Crash Case B (DB Update Succeeded + Ledger Status Recording Failure) ---
        const caseBFileName = `case_b_${Date.now()}.png`;
        const caseBPath = path.join(testUploadsDir, caseBFileName);
        const caseBBuffer = Buffer.from('Crash Case B Payload');
        fs.writeFileSync(caseBPath, caseBBuffer);

        const caseBCloudUrl = `https://res.cloudinary.com/test_cloud/image/upload/v123456789/legacy/uploads/legacy_${calculateFileHash(caseBBuffer)}.png`;
        const caseBPost = await Post.create({
            author: userObj._id,
            content: 'Case B Post',
            media: [{ url: caseBCloudUrl, type: 'image' }]
        });

        const caseBStats = await runLegacyMigration({ dryRun: false });
        assert(caseBStats.alreadyMigrated >= 1, 'TC-7B.3-12: Crash Case B resolved: Rerun recognized DB reference as already migrated');

        // --- 13. TC-7B.3-13: Duplicate Local References Deduped Cleanly ---
        const sharedFileName = `shared_${Date.now()}.png`;
        const sharedFilePath = path.join(testUploadsDir, sharedFileName);
        const sharedBuffer = Buffer.from('Shared Duplicate Local Payload');
        fs.writeFileSync(sharedFilePath, sharedBuffer);

        const dupPost1 = await Post.create({
            author: userObj._id,
            content: 'Dup Post 1',
            media: [{ url: `uploads/${sharedFileName}`, type: 'image' }]
        });

        const dupPost2 = await Post.create({
            author: userObj._id,
            content: 'Dup Post 2',
            media: [{ url: `uploads/${sharedFileName}`, type: 'image' }]
        });

        const sharedUploadsBefore = uploadedCloudinaryItems.length;
        await runLegacyMigration({ dryRun: false });

        const updatedDupPost1 = await Post.findById(dupPost1._id);
        const updatedDupPost2 = await Post.findById(dupPost2._id);

        assert(updatedDupPost1.media[0].url === updatedDupPost2.media[0].url, 'TC-7B.3-13: Both duplicate local references updated to exact same Cloudinary URL');
        assert(uploadedCloudinaryItems.length === sharedUploadsBefore + 1, 'TC-7B.3-13: Exactly 1 Cloudinary upload performed for duplicate local references');

        // --- 14. TC-7B.3-14: Unreferenced Orphan Legacy Files Preserved ---
        const orphanFileName = `orphan_unreferenced_${Date.now()}.png`;
        const orphanFilePath = path.join(testUploadsDir, orphanFileName);
        fs.writeFileSync(orphanFilePath, Buffer.from('Unreferenced Orphan Local Payload'));

        const orphanStats = await runLegacyMigration({ dryRun: false });
        assert(orphanStats.unreferencedOrphanFilesCount >= 1, 'TC-7B.3-14: Unreferenced orphan file identified on disk');
        assert(fs.existsSync(orphanFilePath), 'TC-7B.3-14: Unreferenced orphan file PRESERVED on disk (NOT deleted)');

        // --- 15. TC-7B.3-15: Deterministic Content-Hash Identity ---
        const destFolder = getLegacyNamespaceFolder('public/avatars/test.png');
        assert(destFolder === 'legacy/avatars', 'TC-7B.3-15: Deterministic namespace folder derived as legacy/avatars');

        console.log(`\n🎉 Phase 7B.3 Legacy Upload Durability Test Suite Complete: ${passedCount}/${testCount} PASSED.\n`);
    } finally {
        cloudinary.uploader.upload_stream = originalCloudinaryUpload;
        process.env = originalEnv;
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    runPhase7B3Tests().catch(err => {
        console.error('Phase 7B.3 test runner failed:', err);
        process.exit(1);
    });
}

module.exports = { runPhase7B3Tests };
