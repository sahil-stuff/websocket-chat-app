/**
 * Sub-Phase 7B.6.2.2 — Cloudinary Rename Engine, Probe Verification & Recovery CLI
 * 
 * Manages atomic asset rename from `type: upload` to `type: authenticated`, probe verification,
 * lease recovery, and atomic MongoDB deliveryType updates guarded by `gcState === 'ACTIVE'`.
 * 
 * @module scripts/migrate_cloudinary_upload_to_authenticated
 */

const mongoose = require('mongoose');
const crypto = require('crypto');
const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const mediaStorageService = require('../src/services/mediaStorageService');
const logger = require('../src/utils/logger');

const LEASE_DURATION_MS = 5 * 60 * 1000; // 5-minute worker claim lease

/**
 * Scan MongoDB for in-scope Cloudinary Media documents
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
        totalInScopeDiscovered: 0,
        alreadyAuthenticatedCount: 0,
        excludedLocalCount: 0,
        resourceTypeBreakdown: {
            image: 0,
            video: 0,
            raw: 0
        },
        ledgerEntriesCreated: 0,
        ledgerEntriesExisting: 0,
        cloudinaryMutationsExecuted: 0,
        mediaDocumentsMutated: 0,
        auditDetails: []
    };

    const allMediaDocs = await Media.find({}).lean();
    stats.totalMediaRecordsScanned = allMediaDocs.length;

    for (const doc of allMediaDocs) {
        if (doc.storageProvider !== 'cloudinary') {
            stats.excludedLocalCount++;
            continue;
        }

        if (doc.deliveryType === 'authenticated') {
            stats.alreadyAuthenticatedCount++;
            continue;
        }

        stats.totalInScopeDiscovered++;
        const resourceType = mediaStorageService.getCloudinaryResourceType(doc.mimeType);
        stats.resourceTypeBreakdown[resourceType] = (stats.resourceTypeBreakdown[resourceType] || 0) + 1;

        const auditItem = {
            mediaId: doc.mediaId,
            storageKey: doc.storageKey,
            mimeType: doc.mimeType,
            resourceType,
            deliveryType: doc.deliveryType || 'upload',
            gcState: doc.gcState || 'ACTIVE'
        };
        stats.auditDetails.push(auditItem);

        if (!dryRun) {
            const existingEntry = await CloudinaryMigrationLedger.findOne({ mediaId: doc.mediaId });
            if (existingEntry) {
                stats.ledgerEntriesExisting++;
            } else {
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
    }

    logger.info(`Phase 7B.6.2.1 Inventory Scan Complete. DryRun: ${dryRun}, Scanned: ${stats.totalMediaRecordsScanned}, In-Scope: ${stats.totalInScopeDiscovered}, AlreadyAuth: ${stats.alreadyAuthenticatedCount}, ExcludedLocal: ${stats.excludedLocalCount}`);

    return stats;
}

/**
 * Execute Cloudinary rename, probe verification, and atomic DB update for a single in-scope Media item
 * 
 * @param {string} mediaId - Target Media ID
 * @param {Object} [options={}]
 * @param {string} [options.workerId] - Worker identifier
 * @returns {Promise<{ success: boolean, status: string, error?: string }>}
 */
async function migrateSingleCloudinaryMediaItem(mediaId, options = {}) {
    const workerId = options.workerId || `worker_${crypto.randomUUID()}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LEASE_DURATION_MS);

    // Pre-check / initialize Ledger record if not present yet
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

    // Step 1: Acquire atomic worker claim on Ledger
    const ledger = await CloudinaryMigrationLedger.findOneAndUpdate(
        {
            mediaId,
            $or: [
                { status: 'PENDING' },
                { status: 'FAILED' },
                { status: { $in: ['MIGRATING', 'VERIFYING'] }, claimExpiresAt: { $lt: now } }
            ]
        },
        {
            $set: {
                status: 'MIGRATING',
                claimWorkerId: workerId,
                claimExpiresAt: expiresAt
            },
            $inc: { attempts: 1 }
        },
        { new: true }
    );

    if (!ledger) {
        // Already migrated or currently claimed by another active worker
        const existing = await CloudinaryMigrationLedger.findOne({ mediaId });
        if (existing && existing.status === 'MIGRATED') {
            return { success: true, status: 'MIGRATED' };
        }
        return { success: false, status: existing ? existing.status : 'NOT_FOUND', error: 'Could not acquire worker claim' };
    }

    // Step 2: Pre-Check Media document state in MongoDB (Verify gcState === 'ACTIVE')
    const mediaDoc = await Media.findOne({ mediaId });
    if (!mediaDoc || mediaDoc.gcState !== 'ACTIVE') {
        ledger.status = 'FAILED';
        ledger.lastError = mediaDoc ? `CONCURRENT_GC_STATE_${mediaDoc.gcState}` : 'MEDIA_DOC_NOT_FOUND';
        await ledger.save();
        return { success: false, status: 'FAILED', error: ledger.lastError };
    }

    if (mediaDoc.deliveryType === 'authenticated') {
        // Document is already marked authenticated in MongoDB
        ledger.status = 'MIGRATED';
        ledger.lastError = null;
        await ledger.save();
        return { success: true, status: 'MIGRATED' };
    }

    const { storageKey, mimeType } = mediaDoc;
    const resourceType = mediaStorageService.getCloudinaryResourceType(mimeType);

    // Step 3: Source & Target Cloudinary Probe (Idempotent Recovery Check)
    const targetProbe = await mediaStorageService.probeCloudinaryAsset(storageKey, resourceType, 'authenticated');

    if (targetProbe.exists) {
        // Target asset is ALREADY authenticated on Cloudinary! (e.g. timeout recovery case)
        ledger.status = 'VERIFYING';
        await ledger.save();

        const updatedDoc = await mediaStorageService.updateMediaDeliveryTypeAtomic(mediaId);
        if (updatedDoc) {
            ledger.status = 'MIGRATED';
            ledger.lastError = null;
            await ledger.save();
            return { success: true, status: 'MIGRATED' };
        } else {
            // Concurrent GC claimed document
            ledger.status = 'FAILED';
            ledger.lastError = 'CONCURRENT_GC_CLAIM';
            await ledger.save();
            return { success: false, status: 'FAILED', error: ledger.lastError };
        }
    }

    // Step 4: Execute Cloudinary Rename (upload -> authenticated)
    const renameRes = await mediaStorageService.renameCloudinaryAssetToAuthenticated(storageKey, resourceType);

    if (!renameRes.success) {
        if (renameRes.isNotFound) {
            // Re-probe target under authenticated in case rename occurred concurrently
            const targetProbeRetry = await mediaStorageService.probeCloudinaryAsset(storageKey, resourceType, 'authenticated');
            if (!targetProbeRetry.exists) {
                ledger.status = 'FAILED';
                ledger.lastError = 'SOURCE_ASSET_MISSING';
                await ledger.save();
                return { success: false, status: 'FAILED', error: 'SOURCE_ASSET_MISSING' };
            }
        } else {
            ledger.status = 'FAILED';
            ledger.lastError = renameRes.error || 'CLOUDINARY_RENAME_FAILED';
            await ledger.save();
            return { success: false, status: 'FAILED', error: ledger.lastError };
        }
    }

    // Step 5: Probe Target Verification (Must verify type: authenticated before updating MongoDB)
    ledger.status = 'VERIFYING';
    await ledger.save();

    const postRenameProbe = await mediaStorageService.probeCloudinaryAsset(storageKey, resourceType, 'authenticated');
    if (!postRenameProbe.exists) {
        ledger.status = 'FAILED';
        ledger.lastError = 'VERIFICATION_PROBE_FAILED';
        await ledger.save();
        return { success: false, status: 'FAILED', error: 'VERIFICATION_PROBE_FAILED' };
    }

    // Step 6: Atomic MongoDB Update (Media.deliveryType = 'authenticated' WHERE gcState = 'ACTIVE')
    const updatedMediaDoc = await mediaStorageService.updateMediaDeliveryTypeAtomic(mediaId);

    if (!updatedMediaDoc) {
        // Concurrent GC claimed or deleted Media document during rename
        const gcCheck = await Media.findOne({ mediaId });
        if (!gcCheck) {
            // GC deleted the document -> cleanup Cloudinary authenticated orphan asset to avoid leak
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

    // Step 7: Mark Ledger MIGRATED
    ledger.status = 'MIGRATED';
    ledger.lastError = null;
    await ledger.save();

    return { success: true, status: 'MIGRATED' };
}

if (require.main === module) {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');

    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    mongoose.connect(uri)
        .then(async () => {
            console.log(`Starting Phase 7B.6.2 Inventory Scan. DryRun: ${dryRun}`);
            const result = await scanInScopeCloudinaryInventory({ dryRun });
            console.log('Inventory Scan Summary:', JSON.stringify(result, null, 2));
            await mongoose.disconnect();
            process.exit(0);
        })
        .catch(err => {
            console.error('Inventory scan execution failed:', err);
            process.exit(1);
        });
}

module.exports = {
    scanInScopeCloudinaryInventory,
    migrateSingleCloudinaryMediaItem
};
