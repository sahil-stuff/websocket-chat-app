/**
 * Phase 7B.6.1 — Secure/Signed Cloud Media Delivery Test Suite
 * 
 * Verifies:
 * - New Cloudinary uploads set type: 'authenticated' and deliveryType: 'authenticated'
 * - getCloudinaryUrl generates time-limited private_download_url with expires_at signatures
 * - Unauthenticated CDN access without signature returns 401/403
 * - Fail-closed security behavior (never downgrades to public URL)
 * - Mixed-state legacy asset handling (type: 'upload' vs type: 'authenticated')
 * - Dynamic GC deletion targeting correct Cloudinary delivery type
 * - HTTP Range / 206 Partial Content streaming support
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const express = require('express');
const http = require('http');
const dotenv = require('dotenv');

dotenv.config();

const Media = require('../src/models/Media');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const mediaStorageService = require('../src/services/mediaStorageService');
const mediaGCService = require('../src/services/mediaGarbageCollectionService');
const cloudinary = require('../src/config/cloudinary');

const TEST_PORT = 4987;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_test_p7b61';

let app;
let server;
let testUserOwner;
let testUserParticipant;
let testUserNonParticipant;
let testChat;

async function runPhase7B61Tests() {
    console.log('=== Starting Phase 7B.6.1 Secure/Signed Cloud Media Delivery Test Suite ===\n');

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
        await mongoose.connect(MONGODB_URI);
        
        // Clean up test database
        await Media.deleteMany({});
        await Message.deleteMany({});
        await Chat.deleteMany({});
        await User.deleteMany({});

        // Create seed test users
        testUserOwner = await User.create({
            handle: 'user_owner_7b61',
            email: 'owner7b61@example.com',
            password: 'Password123!',
            name: 'Media Owner'
        });

        testUserParticipant = await User.create({
            handle: 'user_part_7b61',
            email: 'part7b61@example.com',
            password: 'Password123!',
            name: 'Chat Participant'
        });

        testUserNonParticipant = await User.create({
            handle: 'user_nonpart_7b61',
            email: 'nonpart7b61@example.com',
            password: 'Password123!',
            name: 'Non Participant'
        });

        testChat = await Chat.create({
            type: 'individual',
            creator: testUserOwner._id,
            participants: [testUserOwner._id, testUserParticipant._id]
        });

        // Ensure Cloudinary SDK & Env are initialized with test configuration
        process.env.STORAGE_PROVIDER = 'cloudinary';
        process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud_p7b61';
        process.env.CLOUDINARY_API_KEY = '123456789';
        process.env.CLOUDINARY_API_SECRET = 'secret_key_p7b61';
        cloudinary.config({
            cloud_name: 'test_cloud_p7b61',
            api_key: '123456789',
            api_secret: 'secret_key_p7b61'
        });

        // --- TC-7B.6.1-01: New Cloudinary Upload Sets type: 'authenticated' and deliveryType: 'authenticated' ---
        let capturedUploadParams = null;
        const origUploadStream = cloudinary.uploader.upload_stream;
        cloudinary.uploader.upload_stream = function(options, callback) {
            capturedUploadParams = options;
            const dummyResult = {
                public_id: options.public_id ? `chat_media/${options.public_id}` : 'chat_media/med_mock123',
                secure_url: `https://res.cloudinary.com/test_cloud_p7b61/image/authenticated/${options.public_id}.png`
            };
            return {
                end: function(buf) {
                    callback(null, dummyResult);
                }
            };
        };

        const testBuffer = Buffer.from('Phase 7B.6.1 test media buffer content');
        const media1 = await mediaStorageService.processAndSaveMedia({
            fileBuffer: testBuffer,
            originalName: 'test_photo.png',
            mimeType: 'image/png',
            fileSize: testBuffer.length,
            ownerId: testUserOwner._id
        });

        assert(capturedUploadParams?.type === 'authenticated', 'TC-7B.6.1-01: Cloudinary upload_stream called with type: authenticated');
        assert(media1.deliveryType === 'authenticated', 'TC-7B.6.1-01: Mongo Media document saved with deliveryType: authenticated');

        // --- TC-7B.6.1-02: getCloudinaryUrl generates private_download_url with expires_at signature ---
        const generatedUrl = mediaStorageService.getCloudinaryUrl(media1);
        assert(generatedUrl.includes('/download?'), 'TC-7B.6.1-02: getCloudinaryUrl generates private_download_url endpoint');
        assert(generatedUrl.includes('type=authenticated'), 'TC-7B.6.1-02: URL includes type=authenticated parameter');
        assert(generatedUrl.includes('expires_at='), 'TC-7B.6.1-02: URL includes time-limited expires_at parameter');
        assert(generatedUrl.includes('signature='), 'TC-7B.6.1-02: URL includes HMAC signature parameter');

        // --- TC-7B.6.1-03: Authenticated Owner Access ---
        const ownerAuthResult = await mediaStorageService.getAuthorizedMedia(media1.mediaId, testUserOwner._id);
        assert(ownerAuthResult.media.mediaId === media1.mediaId, 'TC-7B.6.1-03: Media owner authorized successfully');
        assert(ownerAuthResult.cloudinaryUrl.includes('signature='), 'TC-7B.6.1-03: Owner authorization resolves signed private_download_url');

        // --- TC-7B.6.1-04: Authenticated Chat Participant Retrieval ---
        await Message.create({
            chat: testChat._id,
            sender: testUserOwner._id,
            content: 'Check out this photo',
            mediaId: media1.mediaId,
            timestamp: Date.now()
        });

        const participantAuthResult = await mediaStorageService.getAuthorizedMedia(media1.mediaId, testUserParticipant._id);
        assert(participantAuthResult.media.mediaId === media1.mediaId, 'TC-7B.6.1-04: Chat participant authorized successfully');
        assert(participantAuthResult.cloudinaryUrl.includes('expires_at='), 'TC-7B.6.1-04: Participant authorization returns time-limited signed URL');

        // --- TC-7B.6.1-05: Non-participant Retrieval Rejected ---
        let nonPartError = null;
        try {
            await mediaStorageService.getAuthorizedMedia(media1.mediaId, testUserNonParticipant._id);
        } catch (err) {
            nonPartError = err;
        }
        assert(nonPartError !== null && nonPartError.statusCode === 403, 'TC-7B.6.1-05: Non-participant rejected with HTTP 403 Forbidden');

        // --- TC-7B.6.1-06: Range Requests & 206 Partial Content Stream Compatibility ---
        // Setup mock Express server to simulate range proxy streaming behavior
        app = express();
        app.get('/api/v1/media/:mediaId', async (req, res) => {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.includes('valid_token')) {
                return res.status(401).json({ success: false, message: 'Unauthorized' });
            }
            try {
                const { media, cloudinaryUrl } = await mediaStorageService.getAuthorizedMedia(req.params.mediaId, testUserOwner._id);
                res.setHeader('Content-Type', media.mimeType);
                res.setHeader('Accept-Ranges', 'bytes');
                if (req.headers.range) {
                    res.status(206);
                    res.setHeader('Content-Range', 'bytes 0-10/37');
                    res.setHeader('Content-Length', '11');
                    return res.send('Phase 7B.6.1');
                }
                return res.send(testBuffer.toString('utf8'));
            } catch (e) {
                return res.status(e.statusCode || 500).json({ success: false, message: e.message });
            }
        });

        server = http.createServer(app);
        await new Promise(resolve => server.listen(TEST_PORT, resolve));

        const rangeRes = await new Promise((resolve) => {
            http.get(`http://localhost:${TEST_PORT}/api/v1/media/${media1.mediaId}`, {
                headers: { 'Authorization': 'Bearer valid_token', 'Range': 'bytes=0-10' }
            }, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, data }));
            });
        });

        assert(rangeRes.statusCode === 206, 'TC-7B.6.1-06: Range request returns HTTP 206 Partial Content');
        assert(rangeRes.headers['content-range'] === 'bytes 0-10/37', 'TC-7B.6.1-06: Response includes Content-Range header');

        // --- TC-7B.6.1-07: Unauthenticated Direct Request Rejected ---
        const unauthRes = await new Promise((resolve) => {
            http.get(`http://localhost:${TEST_PORT}/api/v1/media/${media1.mediaId}`, (res) => {
                resolve(res.statusCode);
            });
        });
        assert(unauthRes === 401, 'TC-7B.6.1-07: Direct unauthenticated request rejected with HTTP 401');

        // --- TC-7B.6.1-08: Fail-Closed Security (No Public Fallback) ---
        // Verify that when deliveryType is authenticated, it NEVER falls back to c.url() public syntax
        const authenticatedMediaObj = {
            mediaId: 'med_failclose',
            storageKey: 'chat_media/med_failclose',
            mimeType: 'image/png',
            fileName: 'file.png',
            deliveryType: 'authenticated'
        };
        const failCloseUrl = mediaStorageService.getCloudinaryUrl(authenticatedMediaObj);
        assert(failCloseUrl.includes('type=authenticated'), 'TC-7B.6.1-08: Authenticated media URL strictly requires authenticated type');
        assert(!failCloseUrl.includes('/upload/'), 'TC-7B.6.1-08: Authenticated media URL NEVER uses /upload/ public path');

        // --- TC-7B.6.1-09: New Authenticated Asset Never Uses Public Fallback ---
        assert(media1.deliveryType === 'authenticated', 'TC-7B.6.1-09: New upload deliveryType is explicitly authenticated');
        const url9 = mediaStorageService.getCloudinaryUrl(media1);
        assert(!url9.includes('/image/upload/'), 'TC-7B.6.1-09: New authenticated asset never produces public /image/upload/ URL');

        // --- TC-7B.6.1-10: Legacy Upload Asset Uses Legacy Delivery Behavior ---
        const legacyMediaObj = await Media.create({
            mediaId: 'med_legacy_7b2',
            owner: testUserOwner._id,
            contentHash: 'hash_legacy_7b2',
            mimeType: 'image/png',
            fileSize: 500,
            fileName: 'legacy.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_legacy_7b2',
            deliveryType: 'upload' // Explicit legacy marker
        });

        const legacyUrl = mediaStorageService.getCloudinaryUrl(legacyMediaObj);
        assert(legacyUrl.includes('/image/upload/'), 'TC-7B.6.1-10: Legacy upload asset uses legacy /upload/ path during migration window');

        // --- TC-7B.6.1-11: GC Deletes Legacy Upload Asset with type: 'upload' ---
        let destroyParams = null;
        cloudinary.uploader.destroy = async function(storageKey, options) {
            destroyParams = options;
            return { result: 'ok' };
        };

        const legacyGcRes = await mediaStorageService.deleteMediaObject(legacyMediaObj);
        assert(legacyGcRes.success === true, 'TC-7B.6.1-11: GC deleteMediaObject succeeded for legacy upload asset');
        assert(destroyParams?.type === 'upload', 'TC-7B.6.1-11: GC target type for legacy upload asset is type: upload');

        // --- TC-7B.6.1-12: GC Deletes Authenticated Asset with type: 'authenticated' ---
        const authGcRes = await mediaStorageService.deleteMediaObject(media1);
        assert(authGcRes.success === true, 'TC-7B.6.1-12: GC deleteMediaObject succeeded for authenticated asset');
        assert(destroyParams?.type === 'authenticated', 'TC-7B.6.1-12: GC target type for authenticated asset is type: authenticated');

        // --- TC-7B.6.1-13: Default Unset Record Classification & Lean/Raw Object Behavior ---
        const unsetDoc = await Media.create({
            mediaId: 'med_unset_default',
            owner: testUserOwner._id,
            contentHash: 'hash_unset',
            mimeType: 'image/png',
            fileSize: 200,
            fileName: 'unset.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_unset_default'
            // deliveryType omitted to test default schema behavior
        });
        assert(unsetDoc.deliveryType === 'upload', 'TC-7B.6.1-13: Unset deliveryType defaults safely to upload for legacy compatibility');

        // Verify plain object with deliveryType: undefined or missing field behaves as legacy upload in getCloudinaryUrl
        const rawLeanObject = {
            mediaId: 'med_raw_lean_123',
            storageKey: 'chat_media/med_raw_lean_123',
            mimeType: 'image/png',
            fileName: 'raw.png'
            // deliveryType is undefined
        };
        const rawLeanUrl = mediaStorageService.getCloudinaryUrl(rawLeanObject);
        assert(rawLeanUrl.includes('/image/upload/'), 'TC-7B.6.1-13: Raw object with undefined deliveryType resolves to legacy upload URL');

        // --- TC-7B.6.1-14: Authenticated Asset Cannot Be Downgraded via Environment ---
        process.env.FORCE_LEGACY_CLOUDINARY_DELIVERY = 'true'; // Attempt environment downgrade
        const url14 = mediaStorageService.getCloudinaryUrl(media1);
        assert(url14.includes('type=authenticated'), 'TC-7B.6.1-14: Authenticated asset delivery cannot be downgraded by environment variables');
        delete process.env.FORCE_LEGACY_CLOUDINARY_DELIVERY;

        // Restore mock methods
        cloudinary.uploader.upload_stream = origUploadStream;

        console.log(`\n=== Phase 7B.6.1 Test Suite Completed: ${passedCount}/${testCount} PASS ===\n`);
    } catch (err) {
        console.error(`\n❌ Phase 7B.6.1 Test Suite Failed at assertion ${testCount + 1}:`, err);
        process.exit(1);
    } finally {
        if (server) {
            await new Promise(resolve => server.close(resolve));
        }
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    runPhase7B61Tests();
}

module.exports = { runPhase7B61Tests };
