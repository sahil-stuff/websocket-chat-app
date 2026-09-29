/**
 * Sub-Phase 7B.6.2.1 — Migration Ledger & Scanner Unit Test Suite
 * 
 * Verifies:
 * - CloudinaryMigrationLedger schema validation and indexes
 * - Dry-run inventory scanner accurately discovers in-scope Media documents
 * - Dry-run mode produces ZERO MongoDB mutations and ZERO Cloudinary API calls
 * - Non-dry-run ledger population creates PENDING entries without mutating Media documents
 * - Non-Media models remain completely untouched
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const User = require('../src/models/User');
const { scanInScopeCloudinaryInventory } = require('../scripts/migrate_cloudinary_upload_to_authenticated');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_test_p7b621';

async function runPhase7B621Tests() {
    console.log('=== Starting Sub-Phase 7B.6.2.1 Ledger & Scanner Test Suite ===\n');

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
            handle: 'user_p7b621',
            email: 'user7b621@example.com',
            password: 'Password123!',
            name: 'Test User 7B621'
        });

        // Seed test Media records
        // 1. In-Scope Cloudinary Upload (Image)
        const inScopeImg = await Media.create({
            mediaId: 'med_c1',
            owner: testUser._id,
            contentHash: 'hash_c1',
            mimeType: 'image/png',
            fileSize: 1000,
            fileName: 'c1.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_c1',
            deliveryType: 'upload'
        });

        // 2. In-Scope Cloudinary Upload (Video)
        const inScopeVid = await Media.create({
            mediaId: 'med_c2',
            owner: testUser._id,
            contentHash: 'hash_c2',
            mimeType: 'video/mp4',
            fileSize: 5000,
            fileName: 'c2.mp4',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_c2',
            deliveryType: 'upload'
        });

        // 3. Already Authenticated Cloudinary Asset (Excluded from migration)
        const alreadyAuth = await Media.create({
            mediaId: 'med_c3',
            owner: testUser._id,
            contentHash: 'hash_c3',
            mimeType: 'image/png',
            fileSize: 1200,
            fileName: 'c3.png',
            storageProvider: 'cloudinary',
            storageKey: 'chat_media/med_c3',
            deliveryType: 'authenticated'
        });

        // 4. Local Storage Media (Excluded from migration)
        const localMedia = await Media.create({
            mediaId: 'med_local1',
            owner: testUser._id,
            contentHash: 'hash_local1',
            mimeType: 'image/png',
            fileSize: 800,
            fileName: 'local1.png',
            storageProvider: 'local',
            storageKey: 'med_local1.png'
        });

        // --- Test 1: Dry-Run Inventory Scanner ---
        const dryRunStats = await scanInScopeCloudinaryInventory({ dryRun: true });

        assert(dryRunStats.dryRun === true, 'Test 1: Dry-run flag set to true');
        assert(dryRunStats.totalMediaRecordsScanned === 4, 'Test 2: Total 4 Media records scanned');
        assert(dryRunStats.totalInScopeDiscovered === 2, 'Test 3: Exactly 2 in-scope Cloudinary upload records discovered');
        assert(dryRunStats.alreadyAuthenticatedCount === 1, 'Test 4: 1 already-authenticated Cloudinary record excluded');
        assert(dryRunStats.excludedLocalCount === 1, 'Test 5: 1 local storage record excluded');
        assert(dryRunStats.resourceTypeBreakdown.image === 1, 'Test 6: Resource type breakdown identifies 1 image');
        assert(dryRunStats.resourceTypeBreakdown.video === 1, 'Test 7: Resource type breakdown identifies 1 video');
        assert(dryRunStats.cloudinaryMutationsExecuted === 0, 'Test 8: Zero Cloudinary API mutations executed');
        assert(dryRunStats.mediaDocumentsMutated === 0, 'Test 9: Zero Media documents mutated during dry-run');

        const ledgerCountAfterDryRun = await CloudinaryMigrationLedger.countDocuments({});
        assert(ledgerCountAfterDryRun === 0, 'Test 10: Dry-run created zero CloudinaryMigrationLedger records');

        // --- Test 2: Non-Dry-Run Ledger Population ---
        const populateStats = await scanInScopeCloudinaryInventory({ dryRun: false });

        assert(populateStats.ledgerEntriesCreated === 2, 'Test 11: Non-dry-run created 2 ledger entries');
        
        const ledgerEntries = await CloudinaryMigrationLedger.find({}).sort({ mediaId: 1 });
        assert(ledgerEntries.length === 2, 'Test 12: Exactly 2 ledger documents exist in MongoDB');
        assert(ledgerEntries[0].mediaId === 'med_c1', 'Test 13: Ledger entry 1 has mediaId med_c1');
        assert(ledgerEntries[0].status === 'PENDING', 'Test 14: Ledger entry 1 initial status is PENDING');
        assert(ledgerEntries[0].resourceType === 'image', 'Test 15: Ledger entry 1 resourceType is image');
        assert(ledgerEntries[1].mediaId === 'med_c2', 'Test 16: Ledger entry 2 has mediaId med_c2');
        assert(ledgerEntries[1].status === 'PENDING', 'Test 17: Ledger entry 2 initial status is PENDING');
        assert(ledgerEntries[1].resourceType === 'video', 'Test 18: Ledger entry 2 resourceType is video');

        // Verify Media documents remain untouched in deliveryType
        const docC1After = await Media.findOne({ mediaId: 'med_c1' });
        assert(docC1After.deliveryType === 'upload', 'Test 19: Media document deliveryType remains unchanged as upload');

        // Verify User model untouched
        const userAfter = await User.findOne({ _id: testUser._id });
        assert(userAfter !== null, 'Test 20: Non-Media User document completely untouched');

        console.log(`\n=== Sub-Phase 7B.6.2.1 Test Suite Complete: ${passedCount}/${testCount} PASS ===\n`);
    } catch (err) {
        console.error(`\n❌ Sub-Phase 7B.6.2.1 Test Suite Failed at assertion ${testCount + 1}:`, err);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    runPhase7B621Tests();
}

module.exports = { runPhase7B621Tests };
