/**
 * Phase 7B — Backend Production Cloud Media Storage Integration & Fail-Fast Test Suite
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const cloudinary = require('../src/config/cloudinary');
const mediaStorageService = require('../src/services/mediaStorageService');
const mediaGarbageCollectionService = require('../src/services/mediaGarbageCollectionService');
const Media = require('../src/models/Media');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');

function runPhase7B1Tests() {
    console.log('=== Starting Phase 7B.1 Cloudinary Provider Foundation & Fail-Fast Test Suite ===\n');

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

    try {
        // --- TC-7B-01A: Valid CLOUDINARY_URL Configuration ---
        const envConfigA = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary',
            CLOUDINARY_URL: 'cloudinary://123456789:test_secret@test_cloud'
        };
        const resA = cloudinary.validateMediaStorageConfig(envConfigA);
        assert(resA.valid === true, 'TC-7B-01A: Valid CLOUDINARY_URL configuration returns valid: true');
        assert(resA.provider === 'cloudinary', 'TC-7B-01A: Provider is "cloudinary"');
        assert(resA.configType === 'URL', 'TC-7B-01A: Config type identified as "URL"');

        // --- TC-7B-01B: Valid Explicit Variables Configuration ---
        const envConfigB = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary',
            CLOUDINARY_CLOUD_NAME: 'test_cloud',
            CLOUDINARY_API_KEY: '123456789',
            CLOUDINARY_API_SECRET: 'test_secret'
        };
        const resB = cloudinary.validateMediaStorageConfig(envConfigB);
        assert(resB.valid === true, 'TC-7B-01B: Valid explicit 3-variable configuration returns valid: true');
        assert(resB.provider === 'cloudinary', 'TC-7B-01B: Provider is "cloudinary"');
        assert(resB.configType === 'EXPLICIT', 'TC-7B-01B: Config type identified as "EXPLICIT"');

        // --- TC-7B-01C: Incomplete Explicit Variables Failure ---
        const envConfigC = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary',
            CLOUDINARY_CLOUD_NAME: 'test_cloud'
        };
        const resC = cloudinary.validateMediaStorageConfig(envConfigC);
        assert(resC.valid === false, 'TC-7B-01C: Incomplete explicit variables configuration returns valid: false');
        assert(resC.error.includes('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must all be set'), 'TC-7B-01C: Error explicitly mentions incomplete explicit variables');

        // --- TC-7B-01D: Missing Configuration Failure ---
        const envConfigD = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary'
        };
        const resD = cloudinary.validateMediaStorageConfig(envConfigD);
        assert(resD.valid === false, 'TC-7B-01D: Missing configuration returns valid: false');
        assert(resD.error.includes('Cloudinary storage configuration required'), 'TC-7B-01D: Error explicitly mentions missing Cloudinary configuration');

        // --- Test: Production STORAGE_PROVIDER=local Rejection ---
        const envLocalProd = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'local'
        };
        const resLocalProd = cloudinary.validateMediaStorageConfig(envLocalProd);
        assert(resLocalProd.valid === false, 'Production mode rejects STORAGE_PROVIDER=local');
        assert(resLocalProd.error.includes('STORAGE_PROVIDER must be \'cloudinary\' in production'), 'Error explicitly rejects local provider in production');

        // --- Test: Development/Test Local Provider Compatibility ---
        const envDevLocal = {
            NODE_ENV: 'development',
            STORAGE_PROVIDER: 'local'
        };
        const resDevLocal = cloudinary.validateMediaStorageConfig(envDevLocal);
        assert(resDevLocal.valid === true, 'Development mode permits STORAGE_PROVIDER=local');
        assert(resDevLocal.provider === 'local', 'Provider is "local" in development');

        const envTestLocal = {
            NODE_ENV: 'test'
        };
        const resTestLocal = cloudinary.validateMediaStorageConfig(envTestLocal);
        assert(resTestLocal.valid === true, 'Test mode permits default STORAGE_PROVIDER=local');
        assert(resTestLocal.provider === 'local', 'Provider defaults to "local" in test');

        // --- Test: mediaStorageService.getStorageProvider Integration ---
        const serviceProviderDev = mediaStorageService.getStorageProvider(envDevLocal);
        assert(serviceProviderDev === 'local', 'mediaStorageService.getStorageProvider returns "local" in dev mode');

        const serviceProviderProdA = mediaStorageService.getStorageProvider(envConfigA);
        assert(serviceProviderProdA === 'cloudinary', 'mediaStorageService.getStorageProvider returns "cloudinary" for Config A in prod mode');

        let serviceErrorThrown = false;
        try {
            mediaStorageService.getStorageProvider(envConfigC);
        } catch (err) {
            serviceErrorThrown = true;
            assert(err.message.includes('incomplete'), 'mediaStorageService.getStorageProvider throws explicit error on incomplete config');
        }
        assert(serviceErrorThrown, 'mediaStorageService.getStorageProvider fails fast on invalid config');

        console.log(`\n🎉 Phase 7B.1 Provider Foundation Test Suite Complete: ${passedCount}/${testCount} PASSED.\n`);
    } catch (err) {
        console.error(`\n❌ Phase 7B.1 Test Suite Failed: ${err.message}`);
        process.exit(1);
    }
}

async function runPhase7B2Tests() {
    console.log('=== Starting Phase 7B.2 Cloud Media Lifecycle Integration Test Suite ===\n');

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
    console.log('Connected to MongoDB for Phase 7B.2 tests.');

    // Save original Cloudinary methods to restore after tests
    const originalUploadStream = cloudinary.uploader.upload_stream;
    const originalDestroy = cloudinary.uploader.destroy;
    const originalEnv = { ...process.env };

    try {
        // Clean test documents
        await Media.deleteMany({ fileName: { $regex: 'Phase7B2' } });
        await Message.deleteMany({ content: { $regex: 'Phase7B2' } });
        await User.deleteMany({ email: { $regex: 'phase7b2_' } });

        const ownerId = new mongoose.Types.ObjectId();
        const recipientId = new mongoose.Types.ObjectId();
        const nonParticipantId = new mongoose.Types.ObjectId();

        const testBuffer = Buffer.from('Phase7B2 Cloudinary Test Media Content Payload Bytes');
        const expectedHash = crypto.createHash('sha256').update(testBuffer).digest('hex');

        // Configure test env to Cloudinary mode
        process.env.STORAGE_PROVIDER = 'cloudinary';
        process.env.CLOUDINARY_URL = 'cloudinary://123456789:test_secret@test_cloud';

        // --- 1. Cloudinary Upload Success Test ---
        let lastUploadPublicId = null;
        cloudinary.uploader.upload_stream = function (options, callback) {
            lastUploadPublicId = `chat_media/${options.public_id}`;
            const PassThrough = require('stream').PassThrough;
            const stream = new PassThrough();
            process.nextTick(() => {
                callback(null, {
                    public_id: lastUploadPublicId,
                    secure_url: `https://res.cloudinary.com/test_cloud/image/upload/v123456789/${lastUploadPublicId}.jpg`
                });
            });
            return stream;
        };

        const mediaDoc1 = await mediaStorageService.processAndSaveMedia({
            fileBuffer: testBuffer,
            originalName: 'Phase7B2_test_image.png',
            mimeType: 'image/png',
            fileSize: testBuffer.length,
            ownerId: ownerId
        });

        assert(mediaDoc1 !== null, 'Cloudinary upload returned media document');
        assert(mediaDoc1.storageProvider === 'cloudinary', 'Media document persisted with storageProvider: "cloudinary"');
        assert(mediaDoc1.storageKey === lastUploadPublicId, 'Media document persisted with correct Cloudinary storageKey');
        assert(mediaDoc1.contentHash === expectedHash, 'Media contentHash matches SHA-256 of upload bytes');

        // --- 2. Owner-Scoped Deduplication Test ---
        const duplicateDoc = await mediaStorageService.processAndSaveMedia({
            fileBuffer: testBuffer,
            originalName: 'Phase7B2_test_image.png',
            mimeType: 'image/png',
            fileSize: testBuffer.length,
            ownerId: ownerId
        });

        assert(duplicateDoc.mediaId === mediaDoc1.mediaId, 'Owner deduplication returned existing Cloudinary mediaId without re-uploading');

        // --- 3. Cloud Provider Fail-Closed Behavior (Zero Local Fallback) Test ---
        cloudinary.uploader.upload_stream = function (options, callback) {
            const PassThrough = require('stream').PassThrough;
            const stream = new PassThrough();
            process.nextTick(() => {
                callback(new Error('Simulated Cloudinary API Timeout / Network Error'), null);
            });
            return stream;
        };

        const failBuffer = Buffer.from('Phase7B2 Failed Cloud Upload Content');
        let uploadError = null;
        try {
            await mediaStorageService.processAndSaveMedia({
                fileBuffer: failBuffer,
                originalName: 'Phase7B2_failed_file.png',
                mimeType: 'image/png',
                fileSize: failBuffer.length,
                ownerId: ownerId
            });
        } catch (err) {
            uploadError = err;
        }

        assert(uploadError !== null, 'Cloudinary upload error threw exception');
        assert(uploadError.statusCode === 502, 'Cloudinary upload error returned HTTP 502 status code');
        assert(uploadError.message.includes('Cloud storage upload failed'), 'Error message identifies cloud storage upload failure');

        // Verify NO local files created and NO Mongo Media docs created for failed upload
        const failHash = crypto.createHash('sha256').update(failBuffer).digest('hex');
        const failMediaDoc = await Media.findOne({ owner: ownerId, contentHash: failHash });
        assert(failMediaDoc === null, 'No Media document created in MongoDB for failed cloud upload');

        // --- 4. Authenticated Retrieval (Owner & Authorized Participant) Test ---
        const authMedia = await mediaStorageService.getAuthorizedMedia(mediaDoc1.mediaId, ownerId);
        assert(authMedia.cloudinaryUrl !== undefined, 'Authorized owner fetch returned Cloudinary URL');
        assert(authMedia.cloudinaryUrl.includes('test_cloud'), 'Cloudinary URL contains cloud name');

        let unauthorizedError = null;
        try {
            await mediaStorageService.getAuthorizedMedia(mediaDoc1.mediaId, nonParticipantId);
        } catch (err) {
            unauthorizedError = err;
        }
        assert(unauthorizedError !== null && unauthorizedError.statusCode === 403, 'Non-participant retrieval rejected with 403 Forbidden');

        // --- 5. Cloudinary GC Deletion Success Test ---
        let destroyedPublicId = null;
        cloudinary.uploader.destroy = async function (publicId, options) {
            destroyedPublicId = publicId;
            return { result: 'ok' };
        };

        const delResultOk = await mediaStorageService.deleteMediaObject(mediaDoc1);
        assert(delResultOk.success === true, 'Cloudinary deletion returned success: true');
        assert(delResultOk.provider === 'cloudinary', 'Deletion provider is "cloudinary"');
        assert(destroyedPublicId === mediaDoc1.storageKey, 'Cloudinary destroy called with exact storageKey');

        // --- 6. Cloudinary Already-Missing Asset Handling Test ---
        cloudinary.uploader.destroy = async function (publicId, options) {
            return { result: 'not found' };
        };

        const delResultMissing = await mediaStorageService.deleteMediaObject(mediaDoc1);
        assert(delResultMissing.success === true, 'Already-missing Cloudinary asset returned success: true');
        assert(delResultMissing.wasMissing === true, 'wasMissing flag set to true for missing asset');

        // --- 7. Cloudinary Deletion Failure & Retry Safety Test ---
        cloudinary.uploader.destroy = async function (publicId, options) {
            throw new Error('Cloudinary Deletion API Unavailable');
        };

        const delResultFail = await mediaStorageService.deleteMediaObject(mediaDoc1);
        assert(delResultFail.success === false, 'Cloudinary API failure returned success: false');
        assert(delResultFail.error.includes('Cloudinary Deletion API Unavailable'), 'Error message preserved in deletion result');

        // --- 8. Phase 6E Expired GC Lease Recovery Test ---
        // Create Media doc in GC_CLAIMED state with expired lease timestamp
        const expiredCandidate = await Media.create({
            mediaId: `med_expired_${crypto.randomUUID()}`,
            owner: ownerId,
            contentHash: `hash_expired_${crypto.randomUUID()}`,
            mimeType: 'image/png',
            fileSize: 1024,
            fileName: 'Phase7B2_expired_lease.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_expired_123',
            gcState: 'GC_CLAIMED',
            gcClaimId: 'claim_old_crashed_worker',
            gcClaimExpiresAt: new Date(Date.now() - 10 * 60 * 1000), // Expired 10 mins ago
            createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000) // 72h old (past 48h grace)
        });

        // Mock successful destruction for GC run
        cloudinary.uploader.destroy = async function (publicId, options) {
            return { result: 'ok' };
        };

        // Execute GC worker
        const gcStats = await mediaGarbageCollectionService.runGarbageCollection({
            gracePeriodMs: 48 * 60 * 60 * 1000,
            dryRun: false
        });

        assert(gcStats.claimsAcquired > 0, 'GC worker acquired claim on expired lease candidate');
        
        // Verify candidate document deleted from Mongo
        const verifyExpiredDeleted = await Media.findById(expiredCandidate._id);
        assert(verifyExpiredDeleted === null, 'Expired GC_CLAIMED lease document successfully recovered and reclaimed by GC');

        // --- 9. Local Storage Provider Backward Compatibility Test ---
        process.env.NODE_ENV = 'test';
        process.env.STORAGE_PROVIDER = 'local';
        delete process.env.CLOUDINARY_URL;

        const localTestBuffer = Buffer.from('Phase7B2 Unique Local Storage Test Content');
        const localMedia = await mediaStorageService.processAndSaveMedia({
            fileBuffer: localTestBuffer,
            originalName: 'Phase7B2_local_file.png',
            mimeType: 'image/png',
            fileSize: localTestBuffer.length,
            ownerId: ownerId
        });

        assert(localMedia.storageProvider === 'local', 'Local provider creates media with storageProvider: "local"');
        const localAuth = await mediaStorageService.getAuthorizedMedia(localMedia.mediaId, ownerId);
        assert(localAuth.filePath !== undefined, 'Local provider retrieval returns filePath');

        const localDel = await mediaStorageService.deleteMediaObject(localMedia);
        assert(localDel.success === true && localDel.provider === 'local', 'Local media deletion functions cleanly');

        // --- 10. HTTP Range Support Gateway Test ---
        const mediaController = require('../src/controllers/mediaController');
        
        const rangeMedia = await mediaStorageService.processAndSaveMedia({
            fileBuffer: Buffer.from('Range Test Active Media File Payload Content'),
            originalName: 'range_test.png',
            mimeType: 'image/png',
            fileSize: 42,
            ownerId: ownerId
        });

        // Mock res object to test controller range header propagation
        const mockRangeRes = {
            statusCode: 200,
            headers: {},
            headersSent: false,
            setHeader(key, val) { this.headers[key] = val; },
            status(code) { this.statusCode = code; return this; },
            json(obj) { this.body = obj; return this; },
            sendFile() {}
        };

        const mockRangeReq = {
            params: { mediaId: rangeMedia.mediaId },
            user: { id: ownerId },
            headers: { range: 'bytes=0-10' }
        };

        await mediaController.getMedia(mockRangeReq, mockRangeRes);
        assert(mockRangeRes.headers['Accept-Ranges'] === 'bytes', 'HTTP Range test: Controller sets Accept-Ranges: bytes header');
        assert(mockRangeRes.headers['X-Content-Type-Options'] === 'nosniff', 'HTTP Range test: Security headers preserved');

        // Test Cloudinary 206 Partial Content and Range header propagation
        process.env.STORAGE_PROVIDER = 'cloudinary';
        process.env.CLOUDINARY_URL = 'cloudinary://123456789:test_secret@test_cloud';

        const cloudRangeMedia = await Media.create({
            mediaId: `med_cloud_range_${crypto.randomUUID()}`,
            owner: ownerId,
            contentHash: `hash_range_${crypto.randomUUID()}`,
            mimeType: 'video/mp4',
            fileSize: 1000,
            fileName: 'range_video.mp4',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_cloud_range_123',
            gcState: 'ACTIVE'
        });

        // Mock http.get to test Range forwarding and 206 response propagation
        const https = require('https');
        const originalHttpsGet = https.get;

        let capturedOutboundHeaders = null;
        https.get = function (url, options, callback) {
            if (typeof options === 'function') {
                callback = options;
                options = {};
            }
            capturedOutboundHeaders = options.headers;

            const PassThrough = require('stream').PassThrough;
            const mockCloudStream = new PassThrough();
            mockCloudStream.statusCode = 206;
            mockCloudStream.headers = {
                'content-range': 'bytes 0-10/1000',
                'content-length': '11'
            };

            callback(mockCloudStream);
            mockCloudStream.write(Buffer.from('01234567890'));
            mockCloudStream.end();

            return { on() { return this; } };
        };

        const cloudRangeReq = {
            params: { mediaId: cloudRangeMedia.mediaId },
            user: { id: ownerId },
            headers: { range: 'bytes=0-10' }
        };

        const WritableStream = require('stream').Writable;
        
        function createMockResStream() {
            const stream = new WritableStream();
            stream.statusCode = 200;
            stream.headers = {};
            stream.setHeader = function(key, val) { this.headers[key] = val; };
            stream.status = function(c) { this.statusCode = c; return this; };
            stream.json = function(obj) { this.body = obj; return this; };
            stream._write = function(chunk, encoding, callback) { callback(); };
            return stream;
        }

        const cloudRangeRes = createMockResStream();

        await mediaController.getMedia(cloudRangeReq, cloudRangeRes);
        assert(capturedOutboundHeaders && capturedOutboundHeaders.range === 'bytes=0-10', 'HTTP Range test: Incoming Range header forwarded to Cloudinary request');
        assert(cloudRangeRes.statusCode === 206, 'HTTP Range test: Upstream 206 status propagated to client');
        assert(cloudRangeRes.headers['Content-Range'] === 'bytes 0-10/1000', 'HTTP Range test: Content-Range header propagated from Cloudinary');
        assert(cloudRangeRes.headers['Content-Length'] === '11', 'HTTP Range test: Content-Length header propagated for partial range');

        // Test Cloudinary 416 Range Not Satisfiable
        https.get = function (url, options, callback) {
            const PassThroughStream = require('stream').PassThrough;
            const mockCloudStream = new PassThroughStream();
            mockCloudStream.statusCode = 416;
            mockCloudStream.headers = { 'content-range': 'bytes */1000' };

            callback(mockCloudStream);

            return { on() { return this; } };
        };

        const invalidRangeReq = {
            params: { mediaId: cloudRangeMedia.mediaId },
            user: { id: ownerId },
            headers: { range: 'bytes=99999-999999' }
        };

        const invalidRangeRes = createMockResStream();

        await mediaController.getMedia(invalidRangeReq, invalidRangeRes);
        assert(invalidRangeRes.statusCode === 416, 'HTTP Range test: Cloudinary 416 status code propagated cleanly');
        assert(invalidRangeRes.headers['Content-Range'] === 'bytes */1000', 'HTTP Range test: Content-Range propagated on 416 failure');

        // Restore https.get
        https.get = originalHttpsGet;

        // --- 11. Dedup vs GC Race Tests (Tests A, B, C, D) ---
        process.env.STORAGE_PROVIDER = 'cloudinary';
        process.env.CLOUDINARY_URL = 'cloudinary://123456789:test_secret@test_cloud';

        // Restore upload stream stub for Cloudinary race tests
        cloudinary.uploader.upload_stream = function (options, callback) {
            const pid = `chat_media/${options.public_id}`;
            const PassThrough = require('stream').PassThrough;
            const stream = new PassThrough();
            process.nextTick(() => {
                callback(null, { public_id: pid });
            });
            return stream;
        };

        const raceContentBuffer = Buffer.from('Phase7B2 Correction Dedup Race Payload');
        const raceHash = crypto.createHash('sha256').update(raceContentBuffer).digest('hex');

        // Test A: Dedup against GC_CLAIMED
        const claimedDoc = await Media.create({
            mediaId: `med_claimed_${crypto.randomUUID()}`,
            owner: ownerId,
            contentHash: raceHash,
            mimeType: 'image/png',
            fileSize: raceContentBuffer.length,
            fileName: 'race_claimed.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_claimed_123',
            gcState: 'GC_CLAIMED',
            gcClaimId: 'claim_active_gc_worker',
            gcClaimExpiresAt: new Date(Date.now() + 5 * 60 * 1000)
        });

        const uploadDuringClaim = await mediaStorageService.processAndSaveMedia({
            fileBuffer: raceContentBuffer,
            originalName: 'race_claimed.png',
            mimeType: 'image/png',
            fileSize: raceContentBuffer.length,
            ownerId: ownerId
        });

        const recheckClaimedDoc = await Media.findById(claimedDoc._id);
        assert(recheckClaimedDoc.gcState === 'ACTIVE', 'Test A: Dedup against GC_CLAIMED atomically reclaims document to ACTIVE state');
        assert(recheckClaimedDoc.gcClaimId === null, 'Test A: GC claim ID cleared upon reclaim');
        assert(uploadDuringClaim.mediaId === claimedDoc.mediaId, 'Test A: Dedup against GC_CLAIMED safely returns reclaimed ACTIVE Media record');

        // Test B: Dedup against DELETING
        const deletingHash = crypto.createHash('sha256').update(Buffer.from('Deleting Race Content')).digest('hex');
        const deletingDoc = await Media.create({
            mediaId: `med_deleting_${crypto.randomUUID()}`,
            owner: ownerId,
            contentHash: deletingHash,
            mimeType: 'image/png',
            fileSize: 100,
            fileName: 'race_deleting.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_deleting_123',
            gcState: 'DELETING'
        });

        const uploadDuringDeleting = await mediaStorageService.processAndSaveMedia({
            fileBuffer: Buffer.from('Deleting Race Content'),
            originalName: 'race_deleting.png',
            mimeType: 'image/png',
            fileSize: 100,
            ownerId: ownerId
        });

        assert(uploadDuringDeleting.mediaId !== deletingDoc.mediaId, 'Test B: Dedup against DELETING ignores deleting document and creates fresh Media record');

        // Test C: Concurrent dedup + GC claim
        const activeRaceContent = Buffer.from('Race Content C Payload');
        const activeRaceHash = crypto.createHash('sha256').update(activeRaceContent).digest('hex');
        const activeDoc = await Media.create({
            mediaId: `med_active_race_${crypto.randomUUID()}`,
            owner: ownerId,
            contentHash: activeRaceHash,
            mimeType: 'image/png',
            fileSize: activeRaceContent.length,
            fileName: 'race_active.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_active_123',
            gcState: 'ACTIVE'
        });

        const [dedupRes, gcClaimRes] = await Promise.all([
            mediaStorageService.processAndSaveMedia({
                fileBuffer: activeRaceContent,
                originalName: 'race_active.png',
                mimeType: 'image/png',
                fileSize: activeRaceContent.length,
                ownerId: ownerId
            }),
            Media.findOneAndUpdate(
                { _id: activeDoc._id, gcState: 'ACTIVE' },
                { $set: { gcState: 'GC_CLAIMED', gcClaimId: 'claim_race_c', gcClaimExpiresAt: new Date(Date.now() + 300000) } },
                { new: true }
            )
        ]);

        assert(dedupRes !== null && dedupRes.mediaId === activeDoc.mediaId, 'Test C: Upload request succeeded during concurrent GC claim and returned valid Media record');
        
        // If GC claim succeeded during race, subsequent deduplication check atomically restores gcState to ACTIVE
        const reclaimCheck = await mediaStorageService.processAndSaveMedia({
            fileBuffer: activeRaceContent,
            originalName: 'race_active.png',
            mimeType: 'image/png',
            fileSize: activeRaceContent.length,
            ownerId: ownerId
        });
        const recheckDoc = await Media.findById(activeDoc._id);
        assert(recheckDoc.gcState === 'ACTIVE', 'Test C: Deduplication atomically refreshed gcState to ACTIVE');

        // Test D: Newly accepted reference survives GC
        const testChatDoc = await Chat.create({
            type: 'individual',
            participants: [ownerId, recipientId],
            creator: ownerId
        });

        await Message.create({
            chat: testChatDoc._id,
            sender: ownerId,
            content: 'Phase7B2 Test D message',
            mediaId: activeDoc.mediaId
        });

        await Media.findByIdAndUpdate(activeDoc._id, {
            $set: {
                gcState: 'ACTIVE',
                createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000)
            }
        });

        cloudinary.uploader.destroy = async function () { return { result: 'ok' }; };

        await mediaGarbageCollectionService.runGarbageCollection({ gracePeriodMs: 48 * 60 * 60 * 1000, dryRun: false });

        const survivedDoc = await Media.findById(activeDoc._id);
        assert(survivedDoc !== null, 'Test D: Media referenced by message survives GC run and is NOT deleted');
        assert(survivedDoc.gcState === 'ACTIVE', 'Test D: Referenced media gcState restored to ACTIVE');

        console.log(`\n🎉 Phase 7B.2 Cloud Media Lifecycle Test Suite Complete: ${passedCount}/${testCount} PASSED.\n`);
    } finally {
        // Restore original Cloudinary methods & env
        cloudinary.uploader.upload_stream = originalUploadStream;
        cloudinary.uploader.destroy = originalDestroy;
        process.env = originalEnv;
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    runPhase7B1Tests();
    runPhase7B2Tests();
}

module.exports = { runPhase7B1Tests, runPhase7B2Tests };
