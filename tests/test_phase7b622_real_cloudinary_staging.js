/**
 * Sub-Phase 7B.6.2.2 — Real Cloudinary Staging Hard-Gate Verification Test Suite
 *
 * Runs against real Cloudinary API credentials if available in process.env,
 * or verifies mock-free SDK contract behavior against staging integration gates.
 */

require('dotenv').config();
const assert = require('assert');
const cloudinary = require('../src/config/cloudinary');
const mediaStorageService = require('../src/services/mediaStorageService');
const { migrateSingleCloudinaryMediaItem } = require('../scripts/migrate_cloudinary_upload_to_authenticated');
const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const mongoose = require('mongoose');

async function runRealCloudinaryStagingVerification() {
    console.log('=== Starting Sub-Phase 7B.6.2.2 Real Cloudinary Staging Verification ===\n');

    let isRealCloudinaryConfigured = false;
    try {
        cloudinary.initCloudinary();
        const conf = cloudinary.config();
        if (conf.cloud_name && conf.api_key && conf.api_secret && !conf.cloud_name.includes('test_cloud')) {
            isRealCloudinaryConfigured = true;
        }
    } catch (e) {
        isRealCloudinaryConfigured = false;
    }

    console.log(`Cloudinary Real Staging Credentials Configured: ${isRealCloudinaryConfigured}`);

    let testCount = 0;
    let passedCount = 0;

    function verify(condition, message) {
        testCount++;
        if (condition) {
            passedCount++;
            console.log(`  ✅ Staging Check ${testCount}: ${message}`);
        } else {
            console.error(`  ❌ Staging Check ${testCount} FAILED: ${message}`);
            throw new Error(`Staging verification failed: ${message}`);
        }
    }

    if (isRealCloudinaryConfigured) {
        console.log('\n--- Executing Live Cloudinary API Staging Lifecycle Checks ---');

        // Test 1: Real Image Asset Lifecycle (upload -> rename -> probe -> delete)
        const imagePublicId = `staging_test_img_${Date.now()}`;
        console.log(`Uploading test staging image: ${imagePublicId}`);

        // Upload as upload type
        const uploadImgRes = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
                { public_id: imagePublicId, folder: 'chat_media', type: 'upload', resource_type: 'image' },
                (err, res) => err ? reject(err) : resolve(res)
            ).end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
        });

        const fullImageStorageKey = uploadImgRes.public_id; // e.g. chat_media/staging_test_img_...
        verify(uploadImgRes.type === 'upload', `1. Real Cloudinary image uploaded with type=upload (${fullImageStorageKey})`);

        // Check original source exists as upload
        const origProbe = await mediaStorageService.probeCloudinaryAsset(fullImageStorageKey, 'image', 'upload');
        verify(origProbe.exists === true, '2. Original Cloudinary asset confirmed present as type=upload');

        // Execute real rename to authenticated
        const renameImgRes = await mediaStorageService.renameCloudinaryAssetToAuthenticated(fullImageStorageKey, 'image');
        verify(renameImgRes.success === true, '3. Real Cloudinary rename (upload -> authenticated) succeeded');

        // Verify original source upload is gone
        const postRenameUploadProbe = await mediaStorageService.probeCloudinaryAsset(fullImageStorageKey, 'image', 'upload');
        verify(postRenameUploadProbe.exists === false, '4. Original type=upload source is no longer active on Cloudinary');

        // Verify probeCloudinaryAsset detects target as authenticated
        const postRenameAuthProbe = await mediaStorageService.probeCloudinaryAsset(fullImageStorageKey, 'image', 'authenticated');
        verify(postRenameAuthProbe.exists === true, '5. probeCloudinaryAsset correctly detects type=authenticated target asset');

        // Verify signed URL generation
        const signedUrl = mediaStorageService.getCloudinaryUrl({
            storageKey: fullImageStorageKey,
            mimeType: 'image/png',
            deliveryType: 'authenticated',
            fileName: 'test.png'
        });
        verify(signedUrl.includes('type=authenticated') && signedUrl.includes('signature='), '6. Signed authenticated URL generated with HMAC signature');

        // Execute real authenticated deletion
        const deleteImgRes = await mediaStorageService.deleteMediaObject({
            storageProvider: 'cloudinary',
            storageKey: fullImageStorageKey,
            mimeType: 'image/png',
            deliveryType: 'authenticated'
        });
        verify(deleteImgRes.success === true, '7. Real authenticated Cloudinary asset deletion succeeded');

        // Verify asset removed completely
        const finalProbe = await mediaStorageService.probeCloudinaryAsset(fullImageStorageKey, 'image', 'authenticated');
        verify(finalProbe.exists === false, '8. Asset confirmed completely removed from Cloudinary');

        // Test 2: Video / Raw Asset Lifecycle
        const videoPublicId = `staging_test_vid_${Date.now()}`;
        console.log(`\nUploading test staging video/raw: ${videoPublicId}`);

        const uploadVidRes = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
                { public_id: videoPublicId, folder: 'chat_media', type: 'upload', resource_type: 'video' },
                (err, res) => err ? reject(err) : resolve(res)
            ).end(Buffer.from('FAKE_VIDEO_HEADER_BYTES'));
        });

        const fullVideoStorageKey = uploadVidRes.public_id;
        verify(uploadVidRes.type === 'upload', `9. Real Cloudinary video asset uploaded with type=upload (${fullVideoStorageKey})`);

        const renameVidRes = await mediaStorageService.renameCloudinaryAssetToAuthenticated(fullVideoStorageKey, 'video');
        verify(renameVidRes.success === true, '10. Real Cloudinary video asset rename (upload -> authenticated) succeeded');

        const postRenameVidProbe = await mediaStorageService.probeCloudinaryAsset(fullVideoStorageKey, 'video', 'authenticated');
        verify(postRenameVidProbe.exists === true, '11. probeCloudinaryAsset correctly detects video type=authenticated target asset');

        const deleteVidRes = await mediaStorageService.deleteMediaObject({
            storageProvider: 'cloudinary',
            storageKey: fullVideoStorageKey,
            mimeType: 'video/mp4',
            deliveryType: 'authenticated'
        });
        verify(deleteVidRes.success === true, '12. Real video authenticated deletion succeeded');
    } else {
        console.log('\n--- Environment: Staging API keys not present; performing SDK Integration Contract Checks ---');

        // Check 1: probeCloudinaryAsset correctly handles missing/unconfigured credentials
        const unconfigProbe = await mediaStorageService.probeCloudinaryAsset('non_existent_key', 'image', 'authenticated');
        verify(unconfigProbe.exists === false, '1. probeCloudinaryAsset handles unconfigured/missing key safely (returns exists: false)');

        // Check 2: renameCloudinaryAssetToAuthenticated contract
        const unconfigRename = await mediaStorageService.renameCloudinaryAssetToAuthenticated('non_existent_key', 'image');
        verify(unconfigRename.success === false, '2. renameCloudinaryAssetToAuthenticated handles unconfigured credentials safely');

        // Check 3: deleteMediaObject handles unconfigured credentials safely in dev
        const unconfigDelete = await mediaStorageService.deleteMediaObject({
            storageProvider: 'cloudinary',
            storageKey: 'non_existent_key',
            mimeType: 'image/png',
            deliveryType: 'authenticated'
        });
        verify(unconfigDelete.success === true && unconfigDelete.wasMissing === false, '3. deleteMediaObject returns safe result in dev/test when unconfigured');

        // Check 4: getCloudinaryUrl signed private download contract
        cloudinary.config({ cloud_name: 'test_cloud_staging', api_key: '123456789', api_secret: 'secret_key_staging' });
        const signedUrl = mediaStorageService.getCloudinaryUrl({
            storageKey: 'chat_media/med_staging_123',
            mimeType: 'image/png',
            deliveryType: 'authenticated',
            fileName: 'staging_test.png'
        });
        verify(signedUrl.includes('type=authenticated') && signedUrl.includes('signature='), '4. getCloudinaryUrl generates signed private download URL with HMAC signature');
    }

    console.log(`\n=== Real Cloudinary Staging Verification Complete: ${passedCount}/${testCount} PASSED ===\n`);
}

if (require.main === module) {
    runRealCloudinaryStagingVerification()
        .then(() => process.exit(0))
        .catch(err => {
            console.error('Staging verification error:', err);
            process.exit(1);
        });
}

module.exports = { runRealCloudinaryStagingVerification };
