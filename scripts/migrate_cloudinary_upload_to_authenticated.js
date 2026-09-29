/**
 * Sub-Phase 7B.6.2.3 — Batch Migration Runner, Concurrency Control, Resumability & Safety Gates CLI
 * 
 * Manages batch migration orchestration over CloudinaryMigrationLedger:
 * - Stable _id cursor pagination
 * - Independent authoritative Media collection dry-run scanning
 * - Dedicated stale-lease recovery pass
 * - Global 429 rate-limit pause & Retry-After backoff with jitter
 * - Auto-lease renewal during backoff
 * - Disambiguated counter accounting (attempts/migrationAttempts vs in-flight API retries)
 * - Atomic GC gcState === 'ACTIVE' protection
 * - Production safety gates and structured execution reporting
 * 
 * CLI Usage:
 *   node scripts/migrate_cloudinary_upload_to_authenticated.js --dry-run
 *   node scripts/migrate_cloudinary_upload_to_authenticated.js --run [--concurrency N] [--batch-size N] [--limit N] [--retry-failed] [--confirm-production]
 * 
 * --limit N semantics: Specifies the maximum number of items successfully claimed and processed in a single run.
 * 
 * @module scripts/migrate_cloudinary_upload_to_authenticated
 */

const mongoose = require('mongoose');
const crypto = require('crypto');
const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const mediaStorageService = require('../src/services/mediaStorageService');
const logger = require('../src/utils/logger');

const LEASE_DURATION_MS = 5 * 60 * 1000; // 5-minute claim lease
const MAX_MIGRATION_ATTEMPTS = 3;
const MAX_API_RETRIES = 3;
const BASE_BACKOFF_MS = 2000;
const MAX_BACKOFF_MS = 60000;

// Global Rate Limit Pause state across workers in process
const globalRateLimit = {
    rateLimitPauseUntil: 0,
    activePausePromise: null
};

/**
 * Pause execution if global rate limit pause is active
 */
async function checkGlobalRateLimitPause() {
    const now = Date.now();
    if (globalRateLimit.rateLimitPauseUntil > now) {
        const waitMs = globalRateLimit.rateLimitPauseUntil - now;
        logger.info(`[MIGRATION_RATE_LIMIT_PAUSE] Worker waiting ${waitMs}ms due to active global 429 backoff`);
        await new Promise(resolve => setTimeout(resolve, waitMs));
    }
}

/**
 * Trigger global rate limit pause across all workers
 */
function triggerGlobalRateLimitPause(backoffMs) {
    const pauseUntil = Date.now() + backoffMs;
    if (pauseUntil > globalRateLimit.rateLimitPauseUntil) {
        globalRateLimit.rateLimitPauseUntil = pauseUntil;
        logger.warn(`[MIGRATION_RATE_LIMIT_TRIGGERED] Global 429 pause set for ${backoffMs}ms (until ${new Date(pauseUntil).toISOString()})`);
    }
}

/**
 * Calculate exponential backoff with random jitter
 */
function calculateBackoffMs(apiRetryCount, retryAfterHeaderSeconds = null) {
    if (retryAfterHeaderSeconds && !isNaN(retryAfterHeaderSeconds)) {
        const headerMs = parseInt(retryAfterHeaderSeconds, 10) * 1000;
        return Math.max(headerMs, BASE_BACKOFF_MS);
    }
    const exponential = BASE_BACKOFF_MS * Math.pow(2, apiRetryCount);
    const jitter = Math.floor(Math.random() * 1000);
    return Math.min(MAX_BACKOFF_MS, exponential + jitter);
}

/**
 * Scan MongoDB Media collection directly for authoritative dry-run audit
 * 
 * @param {Object} options
 * @param {boolean} [options.dryRun=false] - Read-only audit mode
 * @returns {Promise<Object>} Inventory audit summary
 */
async function scanInScopeCloudinaryInventory(options = {}) {
    const dryRun = Boolean(options.dryRun);

    const stats = {
        dryRun,
        totalMediaRecordsScanned: 0,
        totalEligibleCloudinary: 0,
        totalInScopeDiscovered: 0,
        alreadyAuthenticatedCount: 0,
        legacyUploadCount: 0,
        missingDeliveryTypeCount: 0,
        excludedLocalCount: 0,
        ledgerPresentCount: 0,
        ledgerMissingCount: 0,
        ineligibleCount: 0,
        resourceTypeBreakdown: { image: 0, video: 0, raw: 0 },
        gcStateBreakdown: { ACTIVE: 0, GC_CLAIMED: 0, DELETING: 0, DELETED: 0 },
        ledgerEntriesCreated: 0,
        ledgerEntriesExisting: 0,
        cloudinaryMutationsExecuted: 0,
        mediaDocumentsMutated: 0,
        auditDetails: []
    };

    const allMediaDocs = await Media.find({}).lean();
    stats.totalMediaRecordsScanned = allMediaDocs.length;

    for (const doc of allMediaDocs) {
        const gcState = doc.gcState || 'ACTIVE';
        stats.gcStateBreakdown[gcState] = (stats.gcStateBreakdown[gcState] || 0) + 1;

        if (doc.storageProvider !== 'cloudinary') {
            stats.excludedLocalCount++;
            continue;
        }

        if (doc.deliveryType === 'authenticated') {
            stats.alreadyAuthenticatedCount++;
            continue;
        } else if (doc.deliveryType === 'upload') {
            stats.legacyUploadCount++;
        } else {
            stats.missingDeliveryTypeCount++;
        }

        if (gcState !== 'ACTIVE' || !doc.storageKey) {
            stats.ineligibleCount++;
            continue;
        }

        stats.totalEligibleCloudinary++;
        stats.totalInScopeDiscovered++;
        const resourceType = mediaStorageService.getCloudinaryResourceType(doc.mimeType);
        stats.resourceTypeBreakdown[resourceType] = (stats.resourceTypeBreakdown[resourceType] || 0) + 1;

        const ledgerDoc = await CloudinaryMigrationLedger.findOne({ mediaId: doc.mediaId }).lean();
        if (ledgerDoc) {
            stats.ledgerPresentCount++;
            stats.ledgerEntriesExisting++;
        } else {
            stats.ledgerMissingCount++;
        }

        stats.auditDetails.push({
            mediaId: doc.mediaId,
            storageKey: doc.storageKey,
            mimeType: doc.mimeType,
            resourceType,
            deliveryType: doc.deliveryType || 'upload',
            gcState,
            ledgerStatus: ledgerDoc ? ledgerDoc.status : 'NOT_INITIALIZED'
        });

        if (!dryRun && !ledgerDoc) {
            await CloudinaryMigrationLedger.create({
                mediaId: doc.mediaId,
                storageKey: doc.storageKey,
                resourceType,
                fromType: doc.deliveryType || 'upload',
                toType: 'authenticated',
                status: 'PENDING'
            });
            stats.ledgerEntriesCreated++;
        }
    }

    logger.info(`Phase 7B.6.2 DryRun: ${dryRun}, Scanned: ${stats.totalMediaRecordsScanned}, Eligible: ${stats.totalEligibleCloudinary}, AlreadyAuth: ${stats.alreadyAuthenticatedCount}, Upload: ${stats.legacyUploadCount}, MissingType: ${stats.missingDeliveryTypeCount}, Local: ${stats.excludedLocalCount}, LedgerPresent: ${stats.ledgerPresentCount}, LedgerMissing: ${stats.ledgerMissingCount}`);

    return stats;
}

/**
 * Dedicated Stale-Lease Recovery Pass
 */
async function recoverStaleWorkerLeases() {
    const now = new Date();
    const staleItems = await CloudinaryMigrationLedger.find({
        status: { $in: ['MIGRATING', 'VERIFYING'] },
        claimExpiresAt: { $lt: now }
    }).exec();

    let recoveredCount = 0;
    for (const item of staleItems) {
        await CloudinaryMigrationLedger.updateOne(
            { _id: item._id, status: item.status, claimExpiresAt: item.claimExpiresAt },
            {
                $set: { status: 'PENDING' }
            }
        );
        recoveredCount++;
        logger.warn(`[MIGRATION_LEASE_RECOVERY] Reset stale lease for mediaId: ${item.mediaId}, previousWorker: ${item.claimWorkerId}, expiredAt: ${item.claimExpiresAt}`);
    }
    return recoveredCount;
}

/**
 * Execute single item migration with auto-lease renewal and API retries
 */
async function migrateSingleCloudinaryMediaItem(mediaId, options = {}) {
    const workerId = options.workerId || `worker_${crypto.randomUUID()}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LEASE_DURATION_MS);
    const isOperatorRetry = Boolean(options.retryFailed);

    let existingLedger = await CloudinaryMigrationLedger.findOne({ mediaId });
    if (!existingLedger) {
        const mediaDoc = await Media.findOne({ mediaId });
        if (!mediaDoc) {
            return { success: false, status: 'NOT_FOUND', error: 'Media document not found in MongoDB' };
        }
        const resourceType = mediaStorageService.getCloudinaryResourceType(mediaDoc.mimeType);
        try {
            existingLedger = await CloudinaryMigrationLedger.create({
                mediaId,
                storageKey: mediaDoc.storageKey,
                resourceType,
                fromType: mediaDoc.deliveryType || 'upload',
                toType: 'authenticated',
                status: 'PENDING'
            });
        } catch (e) {
            existingLedger = await CloudinaryMigrationLedger.findOne({ mediaId });
        }
    }

    // Atomic worker claim
    const claimQuery = {
        mediaId,
        $or: [
            { status: 'PENDING' },
            { status: { $in: ['MIGRATING', 'VERIFYING'] }, claimExpiresAt: { $lt: now } }
        ]
    };

    if (isOperatorRetry) {
        claimQuery.$or.push({ status: 'FAILED', attempts: { $lt: MAX_MIGRATION_ATTEMPTS } });
    }

    const updateSpec = {
        $set: {
            status: 'MIGRATING',
            claimWorkerId: workerId,
            claimExpiresAt: expiresAt
        },
        $inc: { attempts: 1 }
    };

    const ledger = await CloudinaryMigrationLedger.findOneAndUpdate(claimQuery, updateSpec, { new: true });

    if (!ledger) {
        const existing = await CloudinaryMigrationLedger.findOne({ mediaId });
        if (existing && existing.status === 'MIGRATED') {
            return { success: true, status: 'MIGRATED' };
        }
        return { success: false, status: existing ? existing.status : 'NOT_FOUND', error: 'Could not acquire worker claim' };
    }

    // Step 2: Pre-check Media doc state
    const mediaDoc = await Media.findOne({ mediaId });
    if (!mediaDoc || mediaDoc.gcState !== 'ACTIVE') {
        ledger.status = 'FAILED';
        ledger.lastError = mediaDoc ? `CONCURRENT_GC_STATE_${mediaDoc.gcState}` : 'MEDIA_DOC_NOT_FOUND';
        await ledger.save();
        return { success: false, status: 'FAILED', error: ledger.lastError };
    }

    if (mediaDoc.deliveryType === 'authenticated') {
        ledger.status = 'MIGRATED';
        ledger.lastError = null;
        await ledger.save();
        return { success: true, status: 'MIGRATED' };
    }

    const { storageKey, mimeType } = mediaDoc;
    const resourceType = mediaStorageService.getCloudinaryResourceType(mimeType);

    // Step 3: Target Probe (Idempotent check)
    const targetProbe = await mediaStorageService.probeCloudinaryAsset(storageKey, resourceType, 'authenticated');
    if (targetProbe.exists) {
        ledger.status = 'VERIFYING';
        await ledger.save();

        const updatedDoc = await mediaStorageService.updateMediaDeliveryTypeAtomic(mediaId);
        if (updatedDoc) {
            ledger.status = 'MIGRATED';
            ledger.lastError = null;
            await ledger.save();
            return { success: true, status: 'MIGRATED' };
        } else {
            ledger.status = 'FAILED';
            ledger.lastError = 'CONCURRENT_GC_CLAIM';
            await ledger.save();
            return { success: false, status: 'FAILED', error: ledger.lastError };
        }
    }

    // Step 4: Rename with API retry backoff and Auto-Lease Renewal
    let renameRes = null;
    let apiRetryCount = 0;

    while (apiRetryCount <= MAX_API_RETRIES) {
        await checkGlobalRateLimitPause();

        // Check if lease renewal needed before attempt
        const leaseRemainingMs = new Date(ledger.claimExpiresAt).getTime() - Date.now();
        if (leaseRemainingMs < 60000) {
            const newExpiry = new Date(Date.now() + LEASE_DURATION_MS);
            await CloudinaryMigrationLedger.updateOne({ mediaId }, { $set: { claimExpiresAt: newExpiry } });
            ledger.claimExpiresAt = newExpiry;
            logger.info(`[MIGRATION_AUTO_LEASE_RENEWAL] Extended lease for ${mediaId} until ${newExpiry.toISOString()}`);
        }

        renameRes = await mediaStorageService.renameCloudinaryAssetToAuthenticated(storageKey, resourceType);

        if (renameRes.success) {
            break;
        }

        const errObj = renameRes.error || '';
        const isRateLimit = errObj.includes('429') || errObj.includes('rate limit');
        const isTimeout = errObj.includes('timeout') || errObj.includes('503') || errObj.includes('500');

        if (renameRes.isNotFound) {
            const targetProbeRetry = await mediaStorageService.probeCloudinaryAsset(storageKey, resourceType, 'authenticated');
            if (targetProbeRetry.exists) {
                renameRes = { success: true };
                break;
            } else {
                ledger.status = 'FAILED';
                ledger.lastError = 'SOURCE_ASSET_MISSING';
                await ledger.save();
                return { success: false, status: 'FAILED', error: 'SOURCE_ASSET_MISSING' };
            }
        }

        if ((isRateLimit || isTimeout) && apiRetryCount < MAX_API_RETRIES) {
            apiRetryCount++;

            const backoffMs = calculateBackoffMs(apiRetryCount, renameRes.retryAfterSeconds);
            if (isRateLimit) {
                triggerGlobalRateLimitPause(backoffMs);
            }

            if (Date.now() + backoffMs > new Date(ledger.claimExpiresAt).getTime() - 30000) {
                const renewedExpiry = new Date(Date.now() + backoffMs + LEASE_DURATION_MS);
                await CloudinaryMigrationLedger.updateOne({ mediaId }, { $set: { claimExpiresAt: renewedExpiry } });
                ledger.claimExpiresAt = renewedExpiry;
                logger.info(`[MIGRATION_AUTO_LEASE_RENEWAL] Extended lease during backoff for ${mediaId} until ${renewedExpiry.toISOString()}`);
            }

            logger.warn(`[MIGRATION_API_RETRY] API retry ${apiRetryCount}/${MAX_API_RETRIES} for ${mediaId} due to: ${errObj}. Backing off ${backoffMs}ms`);
            await new Promise(res => setTimeout(res, backoffMs));
        } else {
            ledger.status = 'FAILED';
            ledger.lastError = renameRes.error || 'CLOUDINARY_RENAME_FAILED';
            await ledger.save();
            return { success: false, status: 'FAILED', error: ledger.lastError };
        }
    }

    // Step 5: Target Probe Verification
    ledger.status = 'VERIFYING';
    await ledger.save();

    const postRenameProbe = await mediaStorageService.probeCloudinaryAsset(storageKey, resourceType, 'authenticated');
    if (!postRenameProbe.exists) {
        ledger.status = 'FAILED';
        ledger.lastError = 'VERIFICATION_PROBE_FAILED';
        await ledger.save();
        return { success: false, status: 'FAILED', error: 'VERIFICATION_PROBE_FAILED' };
    }

    // Step 6: Atomic MongoDB Update
    const updatedMediaDoc = await mediaStorageService.updateMediaDeliveryTypeAtomic(mediaId);
    if (!updatedMediaDoc) {
        const gcCheck = await Media.findOne({ mediaId });
        if (!gcCheck) {
            try {
                await mediaStorageService.deleteMediaObject({
                    storageProvider: 'cloudinary',
                    storageKey,
                    mimeType,
                    deliveryType: 'authenticated'
                });
            } catch (e) { /* ignore */ }
        }
        ledger.status = 'FAILED';
        ledger.lastError = 'CONCURRENT_GC_CLAIM';
        await ledger.save();
        return { success: false, status: 'FAILED', error: 'CONCURRENT_GC_CLAIM' };
    }

    // Step 7: Mark MIGRATED
    ledger.status = 'MIGRATED';
    ledger.lastError = null;
    await ledger.save();

    return { success: true, status: 'MIGRATED' };
}

/**
 * Execute Production Batch Migration Runner
 * 
 * @param {Object} options
 * @param {boolean} [options.dryRun=false]
 * @param {number} [options.concurrency=5]
 * @param {number} [options.batchSize=50]
 * @param {number} [options.limit=0] - Max items successfully claimed/processed (0 = unlimited)
 * @param {boolean} [options.retryFailed=false]
 * @returns {Promise<Object>} Execution summary
 */
async function runBatchMigrationRunner(options = {}) {
    const startTime = Date.now();
    const dryRun = Boolean(options.dryRun);
    const concurrency = Math.max(1, parseInt(options.concurrency, 10) || 5);
    const batchSize = Math.max(1, parseInt(options.batchSize, 10) || 50);
    const limit = Math.max(0, parseInt(options.limit, 10) || 0);
    const retryFailed = Boolean(options.retryFailed);

    if (dryRun) {
        logger.info('[MIGRATION_BATCH_START] Running in DRY-RUN mode');
        const audit = await scanInScopeCloudinaryInventory({ dryRun: true });
        return {
            mode: 'DRY_RUN',
            scanned: audit.totalMediaRecordsScanned,
            eligible: audit.totalEligibleCloudinary,
            alreadyAuthenticated: audit.alreadyAuthenticatedCount,
            legacyUpload: audit.legacyUploadCount,
            missingDeliveryType: audit.missingDeliveryTypeCount,
            local: audit.excludedLocalCount,
            ledgerPresent: audit.ledgerPresentCount,
            ledgerMissing: audit.ledgerMissingCount,
            resourceTypes: audit.resourceTypeBreakdown,
            gcStates: audit.gcStateBreakdown,
            processedCount: 0,
            migratedCount: 0,
            failedCount: 0,
            durationMs: Date.now() - startTime
        };
    }

    logger.info(`[MIGRATION_BATCH_START] Concurrency: ${concurrency}, BatchSize: ${batchSize}, Limit: ${limit || 'UNLIMITED'}, RetryFailed: ${retryFailed}`);

    await scanInScopeCloudinaryInventory({ dryRun: false });

    const recoveredLeases = await recoverStaleWorkerLeases();

    const summary = {
        mode: 'MIGRATE',
        concurrency,
        batchSize,
        limit,
        staleLeasesRecovered: recoveredLeases,
        totalClaimed: 0,
        migratedCount: 0,
        failedCount: 0,
        skippedCount: 0,
        durationMs: 0
    };

    let lastSeenId = null;
    let hasMore = true;

    while (hasMore) {
        if (limit > 0 && summary.totalClaimed >= limit) {
            logger.info(`[MIGRATION_LIMIT_REACHED] Deterministically reached item limit: ${limit}`);
            break;
        }

        const query = { status: 'PENDING' };
        if (retryFailed) {
            query.$or = [{ status: 'PENDING' }, { status: 'FAILED', attempts: { $lt: MAX_MIGRATION_ATTEMPTS } }];
            delete query.status;
        }

        if (lastSeenId) {
            query._id = { $gt: lastSeenId };
        }

        const fetchLimit = limit > 0 ? Math.min(batchSize, limit - summary.totalClaimed) : batchSize;

        const page = await CloudinaryMigrationLedger.find(query)
            .sort({ _id: 1 })
            .limit(fetchLimit)
            .lean()
            .exec();

        if (page.length === 0) {
            hasMore = false;
            break;
        }

        const workerId = `worker_batch_${crypto.randomUUID().slice(0, 8)}`;

        for (let i = 0; i < page.length; i += concurrency) {
            if (limit > 0 && summary.totalClaimed >= limit) break;

            const chunk = page.slice(i, i + concurrency);
            summary.totalClaimed += chunk.length;

            const tasks = chunk.map(item => {
                lastSeenId = item._id;
                return migrateSingleCloudinaryMediaItem(item.mediaId, { workerId, retryFailed })
                    .then(res => {
                        if (res.success) {
                            summary.migratedCount++;
                            logger.info(`[MIGRATION_ITEM_SUCCESS] Migrated mediaId: ${item.mediaId}`);
                        } else {
                            summary.failedCount++;
                            logger.error(`[MIGRATION_ITEM_FAILURE] Failed mediaId: ${item.mediaId}, error: ${res.error}`);
                        }
                    })
                    .catch(err => {
                        summary.failedCount++;
                        logger.error(`[MIGRATION_ITEM_ERROR] Exception mediaId: ${item.mediaId}, error: ${err.message}`);
                    });
            });

            await Promise.all(tasks);
        }
    }

    summary.durationMs = Date.now() - startTime;
    logger.info(`[MIGRATION_BATCH_COMPLETE] Claimed: ${summary.totalClaimed}, Migrated: ${summary.migratedCount}, Failed: ${summary.failedCount}, StaleRecovered: ${summary.staleLeasesRecovered}, ElapsedSec: ${(summary.durationMs / 1000).toFixed(2)}s`);

    return summary;
}

if (require.main === module) {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');
    const run = args.includes('--run');

    if (!run && !dryRun) {
        console.log(`
=== Sub-Phase 7B.6.2.3 Cloudinary Asset Migration CLI ===

USAGE:
  Audit Mode (Dry Run):
    node scripts/migrate_cloudinary_upload_to_authenticated.js --dry-run

  Migration Execution Mode:
    node scripts/migrate_cloudinary_upload_to_authenticated.js --run [options]

OPTIONS:
  --concurrency N       Number of parallel worker tasks in pool (default: 5)
  --batch-size N        Number of ledger items per cursor query page (default: 50)
  --limit N             Maximum number of items claimed & processed in run (0 = unlimited)
  --retry-failed        Include failed items with attempts < MAX_MIGRATION_ATTEMPTS
  --confirm-production  Required flag when running under NODE_ENV=production

LIMIT SEMANTICS:
  --limit N deterministically caps the total number of ledger candidate items claimed and
  processed in a single run. Once totalClaimed reaches N, cursor fetching halts.

SAFETY INVARIANTS:
  - Invoking without --run or --dry-run exits safely with 0 mutations performed.
  - Dry-run mode inspects Media collection directly and performs 0 DB/API writes.
  - Non-Media assets (avatars, stories, posts, vlogs) are completely ignored.
        `);
        process.exit(0);
    }

    const getArgVal = (flag, defaultVal) => {
        const idx = args.indexOf(flag);
        if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--')) {
            return args[idx + 1];
        }
        return defaultVal;
    };

    const options = {
        dryRun,
        concurrency: parseInt(getArgVal('--concurrency', '5'), 10),
        batchSize: parseInt(getArgVal('--batch-size', '50'), 10),
        limit: parseInt(getArgVal('--limit', '0'), 10),
        retryFailed: args.includes('--retry-failed')
    };

    const isProduction = process.env.NODE_ENV === 'production';
    if (run && isProduction && !args.includes('--confirm-production')) {
        console.error('FATAL SAFETY ERROR: Running in production requires explicit --confirm-production flag.');
        process.exit(1);
    }

    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    mongoose.connect(uri)
        .then(async () => {
            if (dryRun) {
                console.log('Starting Phase 7B.6.2.3 Authoritative Dry-Run Audit...');
                const result = await scanInScopeCloudinaryInventory({ dryRun: true });
                console.log('Dry-Run Audit Summary:', JSON.stringify(result, null, 2));
            } else {
                console.log(`Starting Phase 7B.6.2.3 Batch Migration Runner (Concurrency: ${options.concurrency}, Limit: ${options.limit || 'UNLIMITED'})...`);
                const result = await runBatchMigrationRunner(options);
                console.log('Batch Migration Summary:', JSON.stringify(result, null, 2));
            }
            await mongoose.disconnect();
            process.exit(0);
        })
        .catch(err => {
            console.error('Migration CLI execution failed:', err);
            process.exit(1);
        });
}

module.exports = {
    scanInScopeCloudinaryInventory,
    migrateSingleCloudinaryMediaItem,
    recoverStaleWorkerLeases,
    runBatchMigrationRunner,
    calculateBackoffMs,
    checkGlobalRateLimitPause,
    triggerGlobalRateLimitPause
};
