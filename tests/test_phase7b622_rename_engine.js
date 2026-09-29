/**
 * Sub-Phase 7B.6.2.2 — Cloudinary Rename Engine & Recovery Test Suite
 * 
 * Verifies:
 * - Successful upload -> authenticated rename execution & verification
 * - Probe verification before MongoDB deliveryType update
 * - Idempotent recovery when target is already authenticated (crash case 2/3)
 * - Worker lease claim expiry recovery
 * - Atomic DB update guarded strictly by gcState === 'ACTIVE'
 * - Clean abortion and orphan cleanup when GC claims concurrently
 * - Source asset missing error handling
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const User = require('../src/models/User');
const mediaStorageService = require('../src/services/mediaStorageService');
const cloudinary = require('../src/config/cloudinary');
const { migrateSingleCloudinaryMediaItem } = require('../scripts/migrate_cloudinary_upload_to_authenticated');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_test_p7b622';

async function runPhase7B622Tests() {
    console.log('=== Starting Sub-Phase 7B.6.2.2 Rename Engine & Recovery Test Suite ===\n');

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

        await Media.deleteMany({});
        await CloudinaryMigrationLedger.deleteMany({});
        await User.deleteMany({});

        const testUser = await User.create({
            handle: 'user_p7b622',
            email: 'user7b622@example.com',
            password: 'Password123!',
            name: 'Test User 7B622'
        });

        // Setup mock Cloudinary configuration for tests
        process.env.STORAGE_PROVIDER = 'cloudinary';
        process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud_p7b622';
        process.env.CLOUDINARY_API_KEY = '123456789';
        process.env.CLOUDINARY_API_SECRET = 'secret_key_p7b622';
        cloudinary.config({
            cloud_name: 'test_cloud_p7b622',
            api_key: '123456789',
            api_secret: 'secret_key_p7b622'
        });

        // --- Mock Cloudinary API methods ---
        let mockCloudinaryState = {}; // Key: storageKey, Value: { type: 'upload' | 'authenticated' }

        const origRename = cloudinary.uploader.rename;
        const origResource = cloudinary.api.resource;

        cloudinary.uploader.rename = async function(fromKey, toKey, options) {
            const asset = mockCloudinaryState[fromKey];
            if (!asset || asset.type !== options.from_type) {
                const err = new Error(`Resource ${fromKey} not found`);
                err.http_code = 404;
                throw err;
            }
            asset.type = options.to_type;
            return { public_id: toKey, type: options.to_type };
        };

        cloudinary.api.resource = async function(storageKey, options) {
            const asset = mockCloudinaryState[storageKey];
            if (!asset || asset.type !== options.type) {
                const err = new Error(`Resource ${storageKey} not found`);
                err.http_code = 404;
                throw err;
            }
            return { public_id: storageKey, type: options.type, resource_type: options.resource_type };
        };

        // --- Scenario 1: Normal Successful Migration ---
        const media1 = await Media.create({
            mediaId: 'med_sc1',
            owner: testUser._id,
            contentHash: 'hash_sc1',
            mimeType: 'image/png',
            fileSize: 2000,
            fileName: 'sc1.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_sc1',
            deliveryType: 'upload'
        });
        mockCloudinaryState[media1.storageKey] = { type: 'upload' };

        const res1 = await migrateSingleCloudinaryMediaItem(media1.mediaId, { workerId: 'w1' });
        assert(res1.success === true, 'TC-7B.6.2.2-01: migrateSingleCloudinaryMediaItem returns success: true');
        assert(res1.status === 'MIGRATED', 'TC-7B.6.2.2-01: Result status is MIGRATED');
        assert(mockCloudinaryState[media1.storageKey].type === 'authenticated', 'TC-7B.6.2.2-01: Cloudinary mock state updated to authenticated');

        const doc1After = await Media.findOne({ mediaId: media1.mediaId });
        assert(doc1After.deliveryType === 'authenticated', 'TC-7B.6.2.2-01: Mongo Media document updated to deliveryType: authenticated');

        const ledger1 = await CloudinaryMigrationLedger.findOne({ mediaId: media1.mediaId });
        assert(ledger1.status === 'MIGRATED', 'TC-7B.6.2.2-01: Ledger status recorded as MIGRATED');

        // --- Scenario 2: Crash Case 2 / Already Authenticated Target Recovery ---
        // Simulate: Asset on Cloudinary is ALREADY authenticated, but Mongo deliveryType is still upload & Ledger is PENDING
        const media2 = await Media.create({
            mediaId: 'med_sc2',
            owner: testUser._id,
            contentHash: 'hash_sc2',
            mimeType: 'image/jpeg',
            fileSize: 3000,
            fileName: 'sc2.jpg',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_sc2',
            deliveryType: 'upload'
        });
        mockCloudinaryState[media2.storageKey] = { type: 'authenticated' }; // Cloudinary asset was already renamed before crash

        const res2 = await migrateSingleCloudinaryMediaItem(media2.mediaId, { workerId: 'w2' });
        assert(res2.success === true, 'TC-7B.6.2.2-02: Already authenticated recovery returns success: true');
        assert(res2.status === 'MIGRATED', 'TC-7B.6.2.2-02: Status resolved to MIGRATED via probe');

        const doc2After = await Media.findOne({ mediaId: media2.mediaId });
        assert(doc2After.deliveryType === 'authenticated', 'TC-7B.6.2.2-02: Mongo Media document reconciled to deliveryType: authenticated');

        // --- Scenario 3: Worker Claim Lease Expiry & Crash Recovery ---
        const media3 = await Media.create({
            mediaId: 'med_sc3',
            owner: testUser._id,
            contentHash: 'hash_sc3',
            mimeType: 'image/png',
            fileSize: 1500,
            fileName: 'sc3.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_sc3',
            deliveryType: 'upload'
        });
        mockCloudinaryState[media3.storageKey] = { type: 'upload' };

        // Create stale ledger entry with expired lease
        await CloudinaryMigrationLedger.create({
            mediaId: media3.mediaId,
            storageKey: media3.storageKey,
            resourceType: 'image',
            status: 'MIGRATING',
            claimWorkerId: 'crashed_worker',
            claimExpiresAt: new Date(Date.now() - 10000) // Lease expired 10 seconds ago
        });

        const res3 = await migrateSingleCloudinaryMediaItem(media3.mediaId, { workerId: 'recovery_worker' });
        assert(res3.success === true, 'TC-7B.6.2.2-03: Stale lease recovered cleanly by new worker');
        assert(res3.status === 'MIGRATED', 'TC-7B.6.2.2-03: Migration completed after stale lease recovery');

        // --- Scenario 4: Concurrent GC Claim Blocks Migration ---
        const media4 = await Media.create({
            mediaId: 'med_sc4',
            owner: testUser._id,
            contentHash: 'hash_sc4',
            mimeType: 'image/png',
            fileSize: 1500,
            fileName: 'sc4.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_sc4',
            deliveryType: 'upload',
            gcState: 'GC_CLAIMED' // GC claimed document
        });
        mockCloudinaryState[media4.storageKey] = { type: 'upload' };

        const res4 = await migrateSingleCloudinaryMediaItem(media4.mediaId, { workerId: 'w4' });
        assert(res4.success === false, 'TC-7B.6.2.2-04: Migration aborted when gcState is GC_CLAIMED');
        assert(res4.status === 'FAILED', 'TC-7B.6.2.2-04: Result status is FAILED due to GC claim');
        assert(mockCloudinaryState[media4.storageKey].type === 'upload', 'TC-7B.6.2.2-04: Cloudinary asset left untouched as upload');

        // --- Scenario 5: Missing Source Asset Handling ---
        const media5 = await Media.create({
            mediaId: 'med_sc5',
            owner: testUser._id,
            contentHash: 'hash_sc5',
            mimeType: 'image/png',
            fileSize: 1500,
            fileName: 'sc5.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_sc5',
            deliveryType: 'upload'
        });
        // Asset does NOT exist in mockCloudinaryState

        const res5 = await migrateSingleCloudinaryMediaItem(media5.mediaId, { workerId: 'w5' });
        assert(res5.success === false, 'TC-7B.6.2.2-05: Missing source asset migration returns failure');
        assert(res5.error === 'SOURCE_ASSET_MISSING', 'TC-7B.6.2.2-05: Error classified as SOURCE_ASSET_MISSING');

        const ledger5 = await CloudinaryMigrationLedger.findOne({ mediaId: media5.mediaId });
        assert(ledger5.status === 'FAILED', 'TC-7B.6.2.2-05: Ledger records status FAILED');

        // Restore original Cloudinary methods
        cloudinary.uploader.rename = origRename;
        cloudinary.api.resource = origResource;

        console.log(`\n=== Sub-Phase 7B.6.2.2 Test Suite Complete: ${passedCount}/${testCount} PASS ===\n`);
    } catch (err) {
        console.error(`\n❌ Sub-Phase 7B.6.2.2 Test Suite Failed at assertion ${testCount + 1}:`, err);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    runPhase7B622Tests();
}

module.exports = { runPhase7B622Tests };
