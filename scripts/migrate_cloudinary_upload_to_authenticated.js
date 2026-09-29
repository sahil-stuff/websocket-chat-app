/**
 * Sub-Phase 7B.6.2.1 — In-Scope Cloudinary Inventory Scanner & Migration Ledger CLI
 * 
 * Scans MongoDB for in-scope Media documents (storageProvider === 'cloudinary', deliveryType !== 'authenticated')
 * and generates audit inventory reports / populates PENDING ledger entries.
 * 
 * STRICT PROHIBITIONS IN SUB-PHASE 7B.6.2.1:
 * - MUST NOT call Cloudinary rename or any mutation API
 * - MUST NOT mutate Media.deliveryType
 * - MUST NOT touch non-Media models
 * - MUST NOT execute migration or recovery (reserved for 7B.6.2.2)
 * 
 * @module scripts/migrate_cloudinary_upload_to_authenticated
 */

const mongoose = require('mongoose');
const Media = require('../src/models/Media');
const CloudinaryMigrationLedger = require('../src/models/CloudinaryMigrationLedger');
const mediaStorageService = require('../src/services/mediaStorageService');
const logger = require('../src/utils/logger');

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

    // 1. Scan all Media documents in MongoDB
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

        // In-Scope Candidate Found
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

        // 2. Ledger Population (ONLY when NOT in dry-run mode)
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

if (require.main === module) {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');

    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    mongoose.connect(uri)
        .then(async () => {
            console.log(`Starting Phase 7B.6.2.1 Inventory Scan. DryRun: ${dryRun}`);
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
    scanInScopeCloudinaryInventory
};
