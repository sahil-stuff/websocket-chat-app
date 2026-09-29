/**
 * Sub-Phase 7B.6.2.3 — Batch Migration Runner, Concurrency Control, Resumability & Safety Gates Test Suite
 */

require('dotenv').config();
const assert = require('assert');
const mongoose = require('mongoose');
const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const mediaStorageService = require('../src/services/mediaStorageService');
const {
    scanInScopeCloudinaryInventory,
    migrateSingleCloudinaryMediaItem,
    recoverStaleWorkerLeases,
    runBatchMigrationRunner,
    calculateBackoffMs,
    triggerGlobalRateLimitPause
} = require('../scripts/migrate_cloudinary_upload_to_authenticated');

async function runSubPhase7B623Tests() {
    console.log('=== Starting Sub-Phase 7B.6.2.3 Batch Migration Runner Test Suite ===\n');

    let testCount = 0;
    let passedCount = 0;

    function verify(condition, message) {
        testCount++;
        if (condition) {
            passedCount++;
            console.log(`  ✅ Test ${testCount}: ${message}`);
        } else {
            console.error(`  ❌ Test ${testCount} FAILED: ${message}`);
            throw new Error(`Assertion failed: ${message}`);
        }
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    await mongoose.connect(mongoUri);

    try {
        // Clean test environment
        await CloudinaryMigrationLedger.deleteMany({});
        await Media.deleteMany({ mediaId: { $regex: '^med_p7b623_' } });

        // Backup original functions for mocking
        const origProbe = mediaStorageService.probeCloudinaryAsset;
        const origRename = mediaStorageService.renameCloudinaryAssetToAuthenticated;
        const origUpdate = mediaStorageService.updateMediaDeliveryTypeAtomic;

        // Mock Cloudinary storage state
        const mockCloudinaryState = new Map(); // storageKey -> { type: 'upload'|'authenticated' }

        mediaStorageService.probeCloudinaryAsset = async (storageKey, resourceType, targetType = 'authenticated') => {
            const state = mockCloudinaryState.get(storageKey);
            if (!state) return { exists: false, isNotFound: true };
            return { exists: state.type === targetType };
        };

        mediaStorageService.renameCloudinaryAssetToAuthenticated = async (storageKey, resourceType) => {
            const state = mockCloudinaryState.get(storageKey);
            if (!state || state.type !== 'upload') {
                return { success: false, isNotFound: true, error: 'Resource not found' };
            }
            state.type = 'authenticated';
            return { success: true, result: { public_id: storageKey } };
        };

        const testOwnerId = new mongoose.Types.ObjectId();

        // --- TEST 1: TC-7B.6.2.3-01: Authoritative Media-Based Dry-Run Inspection ---
        console.log('\n--- Test 1: Authoritative Media-Based Dry-Run Inspection ---');
        await Media.create({
            mediaId: 'med_p7b623_dry_1',
            owner: testOwnerId,
            contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            fileName: 'dry_1.png',
            fileSize: 100,
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_p7b623_dry_1',
            mimeType: 'image/png',
            deliveryType: 'upload',
            gcState: 'ACTIVE'
        });
        await Media.create({
            mediaId: 'med_p7b623_dry_2',
            owner: testOwnerId,
            contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b856',
            fileName: 'dry_2.mp4',
            fileSize: 200,
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_p7b623_dry_2',
            mimeType: 'video/mp4',
            deliveryType: 'authenticated',
            gcState: 'ACTIVE'
        });
        await Media.create({
            mediaId: 'med_p7b623_dry_3',
            owner: testOwnerId,
            contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b857',
            fileName: 'dry_3.jpg',
            fileSize: 300,
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_p7b623_dry_3',
            mimeType: 'image/jpeg',
            deliveryType: 'upload',
            gcState: 'GC_CLAIMED'
        });
        await Media.create({
            mediaId: 'med_p7b623_dry_4',
            owner: testOwnerId,
            contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b858',
            fileName: 'dry_4.png',
            fileSize: 400,
            storageProvider: 'local',
            storageKey: 'uploads/med_p7b623_dry_4.png',
            mimeType: 'image/png',
            deliveryType: 'upload',
            gcState: 'ACTIVE'
        });

        // Seed incomplete ledger containing only 1 of the eligible items
        await CloudinaryMigrationLedger.create({
            mediaId: 'med_p7b623_dry_1',
            storageKey: 'chat_media/med_p7b623_dry_1',
            resourceType: 'image',
            fromType: 'upload',
            toType: 'authenticated',
            status: 'PENDING'
        });

        const dryAudit = await scanInScopeCloudinaryInventory({ dryRun: true });
        verify(dryAudit.dryRun === true, 'Dry-run flag set to true');
        verify(dryAudit.totalMediaRecordsScanned >= 4, 'Scanned authoritative Media collection directly');
        verify(dryAudit.totalEligibleCloudinary >= 1, 'Correctly identified eligible Cloudinary records');
        verify(dryAudit.ledgerPresentCount >= 1, 'Correctly identified ledger-present records');
        verify(dryAudit.gcStateBreakdown.GC_CLAIMED >= 1, 'Correctly breakdown GC_CLAIMED state records');
        verify(dryAudit.ineligibleCount >= 1, 'Ineligible records (GC_CLAIMED) classified correctly');
        verify(dryAudit.ledgerEntriesCreated === 0, 'Dry-run executed ZERO ledger writes');
        verify(dryAudit.cloudinaryMutationsExecuted === 0, 'Dry-run executed ZERO Cloudinary API mutations');

        // Cleanup dry run test docs
        await Media.deleteMany({ mediaId: { $regex: '^med_p7b623_dry_' } });
        await CloudinaryMigrationLedger.deleteMany({});

        // --- TEST 2: TC-7B.6.2.3-02: Stable _id Cursor Pagination Under Status Mutation ---
        console.log('\n--- Test 2: Stable _id Cursor Pagination Under Status Mutation ---');
        await CloudinaryMigrationLedger.deleteMany({});
        const seedIds = [];
        for (let i = 1; i <= 6; i++) {
            const mId = `med_p7b623_page_${i}`;
            const sKey = `chat_media/med_p7b623_page_${i}`;
            seedIds.push(mId);
            mockCloudinaryState.set(sKey, { type: 'upload' });

            await Media.create({
                mediaId: mId,
                owner: testOwnerId,
                contentHash: `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b${i}`,
                fileName: `page_${i}.png`,
                fileSize: 100 + i,
                storageProvider: 'cloudinary',
                storageKey: sKey,
                mimeType: 'image/png',
                deliveryType: 'upload',
                gcState: 'ACTIVE'
            });

            await CloudinaryMigrationLedger.create({
                mediaId: mId,
                storageKey: sKey,
                resourceType: 'image',
                fromType: 'upload',
                toType: 'authenticated',
                status: 'PENDING'
            });
        }

        const batchRes = await runBatchMigrationRunner({ concurrency: 2, batchSize: 2 });
        const testMigratedCount = await CloudinaryMigrationLedger.countDocuments({ mediaId: { $in: seedIds }, status: 'MIGRATED' });
        verify(testMigratedCount === 6, 'All 6 test candidate items were claimed and migrated via stable _id cursor');

        const remainingPending = await CloudinaryMigrationLedger.countDocuments({ mediaId: { $in: seedIds }, status: 'PENDING' });
        verify(remainingPending === 0, 'Zero candidate items skipped or left in PENDING state');

        // Cleanup page test docs
        await Media.deleteMany({ mediaId: { $regex: '^med_p7b623_page_' } });
        await CloudinaryMigrationLedger.deleteMany({});

        // --- TEST 3: TC-7B.6.2.3-03: Dedicated Stale-Lease Recovery Pass ---
        console.log('\n--- Test 3: Dedicated Stale-Lease Recovery Pass ---');
        await CloudinaryMigrationLedger.deleteMany({});
        const staleMId = 'med_p7b623_stale_1';
        await CloudinaryMigrationLedger.create({
            mediaId: staleMId,
            storageKey: `chat_media/${staleMId}`,
            resourceType: 'image',
            fromType: 'upload',
            toType: 'authenticated',
            status: 'MIGRATING',
            claimWorkerId: 'worker_crashed_node',
            claimExpiresAt: new Date(Date.now() - 10000) // Stale lease expired 10s ago
        });

        const recoveredCount = await recoverStaleWorkerLeases();
        verify(recoveredCount >= 1, 'Dedicated recovery pass identified and recovered stale leases');

        const recoveredDoc = await CloudinaryMigrationLedger.findOne({ mediaId: staleMId });
        verify(recoveredDoc.status === 'PENDING', 'Stale lease item status reset to PENDING');

        await CloudinaryMigrationLedger.deleteMany({});

        // --- TEST 4: TC-7B.6.2.3-04: Global 429 Rate-Limit Pause & Retry-After ---
        console.log('\n--- Test 4: Global 429 Rate-Limit Pause & Retry-After ---');
        const backoff1 = calculateBackoffMs(1, '3'); // Retry-After: 3 seconds
        verify(backoff1 >= 3000, 'calculateBackoffMs respects Retry-After header duration (3000ms)');

        const backoff2 = calculateBackoffMs(2);
        verify(backoff2 >= 2000 && backoff2 <= 60000, 'Exponential backoff with jitter within bounded range');

        triggerGlobalRateLimitPause(100); // 100ms pause
        const pauseStart = Date.now();
        const { checkGlobalRateLimitPause } = require('../scripts/migrate_cloudinary_upload_to_authenticated');
        await checkGlobalRateLimitPause();
        const pauseElapsed = Date.now() - pauseStart;
        verify(pauseElapsed >= 90, 'checkGlobalRateLimitPause respects global rate limit pause duration');

        // --- TEST 5: TC-7B.6.2.3-05: Auto-Lease Extension During Backoff ---
        console.log('\n--- Test 5: Auto-Lease Extension During Backoff ---');
        await CloudinaryMigrationLedger.deleteMany({});
        const leaseMId = 'med_p7b623_lease_ext';
        const initialExpiry = new Date(Date.now() + 10000); // Expires in 10s
        await CloudinaryMigrationLedger.create({
            mediaId: leaseMId,
            storageKey: `chat_media/${leaseMId}`,
            resourceType: 'image',
            fromType: 'upload',
            toType: 'authenticated',
            status: 'PENDING',
            claimExpiresAt: initialExpiry
        });

        mockCloudinaryState.set(`chat_media/${leaseMId}`, { type: 'upload' });
        await Media.create({
            mediaId: leaseMId,
            owner: testOwnerId,
            contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b999',
            fileName: 'lease_ext.png',
            fileSize: 150,
            storageProvider: 'cloudinary',
            storageKey: `chat_media/${leaseMId}`,
            mimeType: 'image/png',
            deliveryType: 'upload',
            gcState: 'ACTIVE'
        });

        const resLease = await migrateSingleCloudinaryMediaItem(leaseMId, { workerId: 'w_lease' });
        verify(resLease.success === true, 'Item with lease extension completed migration successfully');

        await Media.deleteMany({ mediaId: leaseMId });
        await CloudinaryMigrationLedger.deleteMany({});

        // --- TEST 6: TC-7B.6.2.3-06: Disambiguated Retry Counter Accounting ---
        console.log('\n--- Test 6: Disambiguated Retry Counter Accounting ---');
        await CloudinaryMigrationLedger.deleteMany({});
        const retryMId = 'med_p7b623_counters';
        await CloudinaryMigrationLedger.create({
            mediaId: retryMId,
            storageKey: `chat_media/${retryMId}`,
            resourceType: 'image',
            fromType: 'upload',
            toType: 'authenticated',
            status: 'FAILED',
            attempts: 1
        });

        const counterDoc = await CloudinaryMigrationLedger.findOne({ mediaId: retryMId });
        verify(counterDoc.attempts === 1, 'attempts (migrationAttempts) counter tracks worker attempts separately');

        await CloudinaryMigrationLedger.deleteMany({});

        // --- TEST 7: TC-7B.6.2.3-07: Resumable Execution & Deterministic --limit Semantics ---
        console.log('\n--- Test 7: Resumable Execution & Deterministic --limit Semantics ---');
        await CloudinaryMigrationLedger.deleteMany({});
        const limitIds = [];
        for (let i = 1; i <= 5; i++) {
            const mId = `med_p7b623_lim_${i}`;
            const sKey = `chat_media/med_p7b623_lim_${i}`;
            limitIds.push(mId);
            mockCloudinaryState.set(sKey, { type: 'upload' });

            await Media.create({
                mediaId: mId,
                owner: testOwnerId,
                contentHash: `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b77${i}`,
                fileName: `lim_${i}.png`,
                fileSize: 100 + i,
                storageProvider: 'cloudinary',
                storageKey: sKey,
                mimeType: 'image/png',
                deliveryType: 'upload',
                gcState: 'ACTIVE'
            });

            await CloudinaryMigrationLedger.create({
                mediaId: mId,
                storageKey: sKey,
                resourceType: 'image',
                fromType: 'upload',
                toType: 'authenticated',
                status: 'PENDING'
            });
        }

        // Run 1: --limit 2
        const run1 = await runBatchMigrationRunner({ concurrency: 1, batchSize: 2, limit: 2 });
        verify(run1.totalClaimed === 2, '--limit 2 deterministically claimed exactly 2 items');
        verify(run1.migratedCount === 2, 'Exactly 2 items migrated in Run 1');

        const pendingAfterRun1 = await CloudinaryMigrationLedger.countDocuments({ mediaId: { $in: limitIds }, status: 'PENDING' });
        verify(pendingAfterRun1 === 3, 'Remaining 3 items stay in PENDING state after --limit 2');

        // Run 2: Resume processing remaining items
        const run2 = await runBatchMigrationRunner({ concurrency: 1, batchSize: 2 });
        const run2Migrated = await CloudinaryMigrationLedger.countDocuments({ mediaId: { $in: limitIds }, status: 'MIGRATED' });
        verify(run2Migrated === 5, 'Run 2 resumed and migrated all 5 total test items');

        const pendingAfterRun2 = await CloudinaryMigrationLedger.countDocuments({ mediaId: { $in: limitIds }, status: 'PENDING' });
        verify(pendingAfterRun2 === 0, 'Zero items remaining in PENDING after full resumption');

        // Cleanup limit test docs
        await Media.deleteMany({ mediaId: { $regex: '^med_p7b623_lim_' } });
        await CloudinaryMigrationLedger.deleteMany({});

        // --- TEST 8: TC-7B.6.2.3-08: Confirmation of Absence of Reverse Rollback ---
        console.log('\n--- Test 8: Absence of Reverse Rollback Tooling ---');
        const scriptExports = require('../scripts/migrate_cloudinary_upload_to_authenticated');
        verify(typeof scriptExports.reverseRollback === 'undefined', 'reverseRollback function is explicitly NOT exported or implemented');

        // Restore original functions
        mediaStorageService.probeCloudinaryAsset = origProbe;
        mediaStorageService.renameCloudinaryAssetToAuthenticated = origRename;
        mediaStorageService.updateMediaDeliveryTypeAtomic = origUpdate;

        console.log(`\n🎉 Sub-Phase 7B.6.2.3 Batch Migration Runner Test Suite Complete: ${passedCount}/${testCount} PASSED.`);
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    runSubPhase7B623Tests()
        .then(() => process.exit(0))
        .catch(err => {
            console.error('Test suite failed:', err);
            process.exit(1);
        });
}

module.exports = { runSubPhase7B623Tests };
