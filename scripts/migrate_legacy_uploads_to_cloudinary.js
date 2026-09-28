/**
 * Legacy Upload Migration Script (Phase 7B.3)
 * 
 * Reference-driven, idempotent, crash-safe, and non-destructive migration utility
 * to transition legacy non-chat local media assets to Cloudinary.
 * 
 * Preserves legacy static read paths and isolates legacy assets to `legacy/*` namespaces.
 * 
 * @module scripts/migrate_legacy_uploads_to_cloudinary
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const cloudinary = require('../src/config/cloudinary');
const LegacyMigrationLedger = require('../src/models/LegacyMigrationLedger');
const logger = require('../src/utils/logger');

// Import Mongoose Models with legacy media references
const User = require('../src/models/User');
const Chat = require('../src/models/Chat');
const Group = require('../src/models/Group');
const Community = require('../src/models/Community');
const Story = require('../src/models/Story');
const Post = require('../src/models/Post');
const Vlog = require('../src/models/Vlog');
const DatingProfile = require('../src/models/DatingProfile');

/**
 * Calculate SHA-256 hash of file buffer
 */
function calculateFileHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Determine legacy Cloudinary folder namespace from source path
 */
function getLegacyNamespaceFolder(sourceRelativePath) {
    const normalized = sourceRelativePath.replace(/\\/g, '/');
    if (normalized.includes('avatars')) return 'legacy/avatars';
    if (normalized.includes('vlogs')) return 'legacy/vlogs';
    if (normalized.includes('vlog-thumbs')) return 'legacy/vlog-thumbs';
    return 'legacy/uploads';
}

/**
 * Determine Cloudinary resource_type based on file extension / mime hint
 */
function getResourceTypeForFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (['.mp4', '.mov', '.avi', '.webm', '.mkv'].includes(ext)) {
        return 'video';
    }
    if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) {
        return 'video'; // Cloudinary uses video resource_type for audio
    }
    return 'image';
}

/**
 * Resolve local disk filepath from DB reference URL / string
 */
function resolveLocalFilePath(refString) {
    if (!refString || typeof refString !== 'string') return null;

    // Ignore remote URLs
    if (refString.startsWith('http://') || refString.startsWith('https://')) {
        return null;
    }

    // Clean leading slashes
    let cleaned = refString.replace(/^\/+/, '');
    
    // Check possible root locations in precedence
    const possiblePaths = [
        path.join(process.cwd(), 'public', cleaned),
        path.join(process.cwd(), cleaned),
        path.join(process.cwd(), 'public', 'uploads', path.basename(cleaned)),
        path.join(process.cwd(), 'public', 'avatars', path.basename(cleaned)),
        path.join(process.cwd(), 'public', 'vlogs', path.basename(cleaned)),
        path.join(process.cwd(), 'public', 'vlog-thumbs', path.basename(cleaned))
    ];

    for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
            return p;
        }
    }

    return null;
}

/**
 * Main Migration Executor
 * 
 * @param {Object} options
 * @param {boolean} [options.dryRun=false] - Dry run mode (scan & audit without mutating DB or uploading)
 * @param {boolean} [options.forceCloudinaryCheck=false] - Enforce Cloudinary configuration check
 * @returns {Promise<Object>} Migration audit summary stats
 */
async function runLegacyMigration(options = {}) {
    const dryRun = Boolean(options.dryRun);
    const isProduction = process.env.NODE_ENV === 'production' || process.env.STORAGE_PROVIDER === 'cloudinary';
    
    // Production Fail-Closed Check
    if (isProduction || options.forceCloudinaryCheck) {
        try { cloudinary.initCloudinary(); } catch (e) {}
        if (!cloudinary.config().cloud_name) {
            const err = new Error('PRODUCTION FAIL-CLOSED: Missing required Cloudinary credentials for legacy migration.');
            err.statusCode = 500;
            throw err;
        }
    }

    const stats = {
        totalDiscoveredReferences: 0,
        migrated: 0,
        alreadyMigrated: 0,
        skipped: 0,
        failed: 0,
        missingSource: 0,
        unreferencedOrphanFilesCount: 0,
        unreferencedOrphanBytesPreserved: 0,
        dryRun,
        auditLog: []
    };

    const referencedLocalPaths = new Set();

    // Helper to process a specific document reference
    const processReference = async (modelName, fieldName, docId, currentVal, updateCallback) => {
        if (!currentVal || typeof currentVal !== 'string') return;
        
        if (currentVal.startsWith('http://') || currentVal.startsWith('https://')) {
            stats.alreadyMigrated++;
            return;
        }

        stats.totalDiscoveredReferences++;

        const localFilePath = resolveLocalFilePath(currentVal);
        if (!localFilePath) {
            stats.missingSource++;
            stats.auditLog.push({
                action: 'MISSING_SOURCE',
                modelName,
                fieldName,
                docId: String(docId),
                reference: currentVal
            });
            return;
        }

        referencedLocalPaths.add(path.resolve(localFilePath));

        if (dryRun) {
            stats.migrated++;
            stats.auditLog.push({
                action: 'WOULD_MIGRATE',
                modelName,
                fieldName,
                docId: String(docId),
                localFilePath
            });
            return;
        }

        let buffer;
        try {
            buffer = fs.readFileSync(localFilePath);
        } catch (readErr) {
            stats.failed++;
            logger.error(`Error reading source file ${localFilePath}: ${readErr.message}`);
            return;
        }

        const contentHash = calculateFileHash(buffer);
        const folder = getLegacyNamespaceFolder(currentVal);
        const resourceType = getResourceTypeForFile(localFilePath);
        const publicId = `${folder}/legacy_${contentHash}`;

        // Step 1: Check Ledger for existing upload (Crash Recovery Case A / Deduplication)
        let ledgerEntry = await LegacyMigrationLedger.findOne({ contentHash });
        let cloudinaryUrl = ledgerEntry ? ledgerEntry.cloudinaryUrl : null;

        if (!cloudinaryUrl) {
            // Upload to Cloudinary legacy namespace
            try {
                const cloudResult = await new Promise((resolve, reject) => {
                    const uploadStream = cloudinary.uploader.upload_stream(
                        {
                            public_id: `legacy_${contentHash}`,
                            folder: folder,
                            resource_type: resourceType,
                            overwrite: false
                        },
                        (error, result) => {
                            if (error) return reject(error);
                            resolve(result);
                        }
                    );
                    uploadStream.end(buffer);
                });

                cloudinaryUrl = cloudResult.secure_url || cloudResult.url;
            } catch (uploadErr) {
                // Case C: Cloudinary upload failed -> Source file and DB reference remain untouched
                stats.failed++;
                logger.error(`Cloudinary upload failed for ${localFilePath}: ${uploadErr.message}`);
                await LegacyMigrationLedger.create({
                    sourcePath: currentVal,
                    contentHash,
                    cloudinaryUrl: 'FAILED',
                    cloudinaryPublicId: publicId,
                    status: 'FAILED',
                    modelName,
                    fieldName,
                    documentId: docId,
                    error: uploadErr.message
                });
                return;
            }

            // Case D: Verification check
            if (!cloudinaryUrl) {
                stats.failed++;
                return;
            }

            // Save UPLOADED status to Ledger before DB reference update
            ledgerEntry = await LegacyMigrationLedger.create({
                sourcePath: currentVal,
                contentHash,
                cloudinaryUrl,
                cloudinaryPublicId: publicId,
                status: 'UPLOADED',
                modelName,
                fieldName,
                documentId: docId
            });
        }

        // Step 2: Update database reference
        try {
            await updateCallback(cloudinaryUrl);
        } catch (dbErr) {
            stats.failed++;
            logger.error(`Database update failed for ${modelName} ${docId}: ${dbErr.message}`);
            return;
        }

        // Step 3: Record MIGRATED status in Ledger
        if (ledgerEntry) {
            ledgerEntry.status = 'MIGRATED';
            await ledgerEntry.save();
        }

        stats.migrated++;
        stats.auditLog.push({
            action: 'MIGRATED',
            modelName,
            fieldName,
            docId: String(docId),
            cloudinaryUrl
        });
    };

    // 1. Process User.avatar
    const users = await User.find({ avatar: { $exists: true, $ne: null } }).select('_id avatar').lean();
    for (const u of users) {
        await processReference('User', 'avatar', u._id, u.avatar, async (newUrl) => {
            await User.updateOne({ _id: u._id }, { $set: { avatar: newUrl } });
        });
    }

    // 2. Process Chat.avatar
    const chats = await Chat.find({ avatar: { $exists: true, $ne: null } }).select('_id avatar').lean();
    for (const c of chats) {
        await processReference('Chat', 'avatar', c._id, c.avatar, async (newUrl) => {
            await Chat.updateOne({ _id: c._id }, { $set: { avatar: newUrl } });
        });
    }

    // 3. Process Group.avatar
    const groups = await Group.find({ avatar: { $exists: true, $ne: null } }).select('_id avatar').lean();
    for (const g of groups) {
        await processReference('Group', 'avatar', g._id, g.avatar, async (newUrl) => {
            await Group.updateOne({ _id: g._id }, { $set: { avatar: newUrl } });
        });
    }

    // 4. Process Community.avatar
    const communities = await Community.find({ avatar: { $exists: true, $ne: null } }).select('_id avatar').lean();
    for (const com of communities) {
        await processReference('Community', 'avatar', com._id, com.avatar, async (newUrl) => {
            await Community.updateOne({ _id: com._id }, { $set: { avatar: newUrl } });
        });
    }

    // 5. Process Story.mediaUrl and Story.thumbnailUrl
    const stories = await Story.find({ $or: [{ mediaUrl: { $exists: true } }, { thumbnailUrl: { $exists: true } }] }).select('_id mediaUrl thumbnailUrl').lean();
    for (const s of stories) {
        if (s.mediaUrl) {
            await processReference('Story', 'mediaUrl', s._id, s.mediaUrl, async (newUrl) => {
                await Story.updateOne({ _id: s._id }, { $set: { mediaUrl: newUrl } });
            });
        }
        if (s.thumbnailUrl) {
            await processReference('Story', 'thumbnailUrl', s._id, s.thumbnailUrl, async (newUrl) => {
                await Story.updateOne({ _id: s._id }, { $set: { thumbnailUrl: newUrl } });
            });
        }
    }

    // 6. Process Post.media.url and Post.media.thumbnailUrl
    const posts = await Post.find({ media: { $exists: true, $not: { $size: 0 } } }).select('_id media').lean();
    for (const p of posts) {
        if (Array.isArray(p.media)) {
            for (let i = 0; i < p.media.length; i++) {
                const item = p.media[i];
                if (item && item.url) {
                    await processReference('Post', `media[${i}].url`, p._id, item.url, async (newUrl) => {
                        await Post.updateOne({ _id: p._id }, { $set: { [`media.${i}.url`]: newUrl } });
                    });
                }
                if (item && item.thumbnailUrl) {
                    await processReference('Post', `media[${i}].thumbnailUrl`, p._id, item.thumbnailUrl, async (newUrl) => {
                        await Post.updateOne({ _id: p._id }, { $set: { [`media.${i}.thumbnailUrl`]: newUrl } });
                    });
                }
            }
        }
    }

    // 7. Process Vlog.videoUrl, Vlog.thumbnailUrl, and Vlog.thumbnail
    const vlogs = await Vlog.find({}).select('_id videoUrl thumbnailUrl thumbnail').lean();
    for (const v of vlogs) {
        if (v.videoUrl) {
            await processReference('Vlog', 'videoUrl', v._id, v.videoUrl, async (newUrl) => {
                await Vlog.updateOne({ _id: v._id }, { $set: { videoUrl: newUrl } });
            });
        }
        if (v.thumbnailUrl) {
            await processReference('Vlog', 'thumbnailUrl', v._id, v.thumbnailUrl, async (newUrl) => {
                await Vlog.updateOne({ _id: v._id }, { $set: { thumbnailUrl: newUrl } });
            });
        }
        if (v.thumbnail) {
            await processReference('Vlog', 'thumbnail', v._id, v.thumbnail, async (newUrl) => {
                await Vlog.updateOne({ _id: v._id }, { $set: { thumbnail: newUrl } });
            });
        }
    }

    // 8. Process DatingProfile.photos
    const datingProfiles = await DatingProfile.find({ photos: { $exists: true, $not: { $size: 0 } } }).select('_id photos').lean();
    for (const dp of datingProfiles) {
        if (Array.isArray(dp.photos)) {
            for (let i = 0; i < dp.photos.length; i++) {
                const photoVal = typeof dp.photos[i] === 'string' ? dp.photos[i] : (dp.photos[i] && dp.photos[i].url ? dp.photos[i].url : null);
                if (photoVal) {
                    await processReference('DatingProfile', `photos[${i}]`, dp._id, photoVal, async (newUrl) => {
                        if (typeof dp.photos[i] === 'string') {
                            await DatingProfile.updateOne({ _id: dp._id }, { $set: { [`photos.${i}`]: newUrl } });
                        } else {
                            await DatingProfile.updateOne({ _id: dp._id }, { $set: { [`photos.${i}.url`]: newUrl } });
                        }
                    });
                }
            }
        }
    }

    // 9. Scan for Unreferenced Orphan Files on disk (Preserved, NOT deleted)
    const scanDirs = [
        path.join(process.cwd(), 'public', 'uploads'),
        path.join(process.cwd(), 'public', 'avatars'),
        path.join(process.cwd(), 'public', 'vlogs'),
        path.join(process.cwd(), 'public', 'vlog-thumbs')
    ];

    for (const dir of scanDirs) {
        if (fs.existsSync(dir)) {
            try {
                const files = fs.readdirSync(dir);
                for (const file of files) {
                    const fullPath = path.resolve(path.join(dir, file));
                    // Skip subdirectories or Phase 6B med_* chat files
                    if (file.startsWith('med_') || fs.statSync(fullPath).isDirectory()) {
                        continue;
                    }

                    if (!referencedLocalPaths.has(fullPath)) {
                        stats.unreferencedOrphanFilesCount++;
                        try {
                            stats.unreferencedOrphanBytesPreserved += fs.statSync(fullPath).size;
                        } catch (e) {}
                    }
                }
            } catch (err) {
                logger.error(`Error scanning orphan directory ${dir}: ${err.message}`);
            }
        }
    }

    logger.info(`Finished Legacy Upload Migration run. Discovered: ${stats.totalDiscoveredReferences}, Migrated: ${stats.migrated}, AlreadyMigrated: ${stats.alreadyMigrated}, Orphans Preserved: ${stats.unreferencedOrphanFilesCount}`);

    return stats;
}

if (require.main === module) {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');

    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    mongoose.connect(uri)
        .then(async () => {
            console.log(`Starting Legacy Upload Migration. DryRun: ${dryRun}`);
            const result = await runLegacyMigration({ dryRun });
            console.log('Migration Result Summary:', JSON.stringify(result, null, 2));
            await mongoose.disconnect();
            process.exit(0);
        })
        .catch(err => {
            console.error('Migration execution failed:', err);
            process.exit(1);
        });
}

module.exports = {
    runLegacyMigration,
    resolveLocalFilePath,
    getLegacyNamespaceFolder,
    calculateFileHash
};
