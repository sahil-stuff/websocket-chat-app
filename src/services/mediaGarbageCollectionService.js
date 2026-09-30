/**
 * Media Garbage Collection Service (Phase 6E)
 * 
 * Provides production-grade, safe, idempotent, and restart-safe garbage collection
 * for server-side media objects.
 * 
 * Implements a persistent MongoDB claim/lease state machine:
 * ACTIVE -> GC_CLAIMED -> (Reference Re-check) -> DELETING -> DELETED
 * 
 * @module services/mediaGarbageCollectionService
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Media = require('../models/Media');
const Message = require('../models/Message');
const MessageDeliveryQueue = require('../models/MessageDeliveryQueue');
const Story = require('../models/Story');
const Post = require('../models/Post');
const Vlog = require('../models/Vlog');
const User = require('../models/User');
const Chat = require('../models/Chat');
const Group = require('../models/Group');
const Community = require('../models/Community');
const CallLog = require('../models/CallLog');
const MeetingRecording = require('../models/MeetingRecording');
const mediaStorageService = require('./mediaStorageService');
const logger = require('../utils/logger');

// Default constants
const DEFAULT_GRACE_PERIOD_MS = 48 * 60 * 60 * 1000; // 48 Hours
const CLAIM_LEASE_DURATION_MS = 5 * 60 * 1000; // 5 Minutes lease

/**
 * Check if a Media object is referenced by any database entity across all 11 model schemas
 * @param {Object} media - Media document
 * @returns {Promise<boolean>} True if referenced, false if unreferenced
 */
async function hasAnyReference(media) {
    const mediaId = media.mediaId;
    const storageKey = media.storageKey;
    
    // Regex escape for storageKey / mediaId in URLs/paths
    const escapedMediaId = mediaId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedStorageKey = storageKey ? storageKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : escapedMediaId;

    // 1. Message Model References
    const messageRef = await Message.exists({
        $or: [
            { mediaId: mediaId },
            { mediaUrl: { $regex: escapedMediaId } },
            { mediaUrl: { $regex: escapedStorageKey } },
            { 'attachments.url': { $regex: escapedMediaId } },
            { 'attachments.url': { $regex: escapedStorageKey } },
            { 'attachments.path': { $regex: escapedMediaId } },
            { 'attachments.path': { $regex: escapedStorageKey } }
        ]
    });
    if (messageRef) return true;

    // 2. MessageDeliveryQueue Model References (Transient delivery payloads)
    const queueRef = await MessageDeliveryQueue.exists({
        $or: [
            { 'payload.mediaId': mediaId },
            { 'payload.mediaUrl': { $regex: escapedMediaId } },
            { 'payload.mediaUrl': { $regex: escapedStorageKey } }
        ]
    });
    if (queueRef) return true;

    // 3. Story Model References
    const storyRef = await Story.exists({
        $or: [
            { mediaUrl: { $regex: escapedMediaId } },
            { mediaUrl: { $regex: escapedStorageKey } },
            { thumbnailUrl: { $regex: escapedMediaId } },
            { thumbnailUrl: { $regex: escapedStorageKey } }
        ]
    });
    if (storyRef) return true;

    // 4. Post Model References
    const postRef = await Post.exists({
        $or: [
            { 'media.url': { $regex: escapedMediaId } },
            { 'media.url': { $regex: escapedStorageKey } },
            { 'media.thumbnailUrl': { $regex: escapedMediaId } },
            { 'media.thumbnailUrl': { $regex: escapedStorageKey } }
        ]
    });
    if (postRef) return true;

    // 5. Vlog Model References
    const vlogRef = await Vlog.exists({
        $or: [
            { videoUrl: { $regex: escapedMediaId } },
            { videoUrl: { $regex: escapedStorageKey } },
            { thumbnailUrl: { $regex: escapedMediaId } },
            { thumbnailUrl: { $regex: escapedStorageKey } }
        ]
    });
    if (vlogRef) return true;

    // 6. User Model References (Avatar)
    const userRef = await User.exists({
        $or: [
            { avatar: { $regex: escapedMediaId } },
            { avatar: { $regex: escapedStorageKey } }
        ]
    });
    if (userRef) return true;

    // 7. Chat Model References (Avatar)
    const chatRef = await Chat.exists({
        $or: [
            { avatar: { $regex: escapedMediaId } },
            { avatar: { $regex: escapedStorageKey } }
        ]
    });
    if (chatRef) return true;

    // 8. Group Model References (Avatar)
    const groupRef = await Group.exists({
        $or: [
            { avatar: { $regex: escapedMediaId } },
            { avatar: { $regex: escapedStorageKey } }
        ]
    });
    if (groupRef) return true;

    // 9. Community Model References (Avatar)
    const communityRef = await Community.exists({
        $or: [
            { avatar: { $regex: escapedMediaId } },
            { avatar: { $regex: escapedStorageKey } }
        ]
    });
    if (communityRef) return true;

    // 10. CallLog Model References (Recording URL)
    const callLogRef = await CallLog.exists({
        $or: [
            { 'mediaStats.recordingUrl': { $regex: escapedMediaId } },
            { 'mediaStats.recordingUrl': { $regex: escapedStorageKey } }
        ]
    });
    if (callLogRef) return true;

    // 11. MeetingRecording Model References
    const recordingRef = await MeetingRecording.exists({
        $or: [
            { downloadUrl: { $regex: escapedMediaId } },
            { downloadUrl: { $regex: escapedStorageKey } }
        ]
    });
    if (recordingRef) return true;

    return false;
}

/**
 * Scan for untracked med_* files on disk that lack a corresponding Media document in MongoDB
 * Phase 6E v1: Detect, classify as UNTRACKED_DISK_FILE, log, report, and PRESERVE.
 */
async function scanUntrackedDiskFiles() {
    const untrackedFiles = [];
    const uploadDir = mediaStorageService.STORAGE_ROOT;
    
    if (!fs.existsSync(uploadDir)) {
        return untrackedFiles;
    }

    try {
        const files = fs.readdirSync(uploadDir);
        for (const file of files) {
            // Only inspect Phase 6B med_* files (ignore legacy timestamp/audio/file files)
            if (file.startsWith('med_')) {
                const mediaDoc = await Media.exists({ storageKey: file });
                if (!mediaDoc) {
                    const filePath = path.join(uploadDir, file);
                    let fileSize = 0;
                    try {
                        const stats = fs.statSync(filePath);
                        fileSize = stats.size;
                    } catch (e) { /* ignore */ }

                    untrackedFiles.push({
                        fileName: file,
                        filePath,
                        fileSize,
                        classification: 'UNTRACKED_DISK_FILE'
                    });
                    
                    logger.info(`[GC_UNTRACKED] Found untracked med_* disk file (PRESERVED): ${file} (${fileSize} bytes)`);
                }
            }
        }
    } catch (err) {
        logger.error(`Error scanning untracked disk files: ${err.message}`);
    }

    return untrackedFiles;
}

/**
 * Main Garbage Collection Execution Service
 * 
 * @param {Object} options
 * @param {number} [options.gracePeriodMs] - Retention grace period in ms (default 48h)
 * @param {boolean} [options.dryRun=false] - Dry run mode (scan & report without deleting)
 * @param {number} [options.batchSize=1000] - Batch size for candidate processing
 * @returns {Promise<Object>} Summary stats of the GC run
 */
async function runGarbageCollection(options = {}) {
    const gracePeriodMs = options.gracePeriodMs || DEFAULT_GRACE_PERIOD_MS;
    const dryRun = Boolean(options.dryRun);
    const batchSize = options.batchSize || 1000;
    const startTime = Date.now();

    const cutoffDate = new Date(Date.now() - gracePeriodMs);

    const stats = {
        totalMediaScanned: 0,
        eligibleCandidates: 0,
        claimsAcquired: 0,
        claimsReleased: 0,
        orphansDeleted: 0,
        bytesFreed: 0,
        providerFailures: 0,
        untrackedFilesFound: 0,
        untrackedBytesPreserved: 0,
        dryRun,
        durationMs: 0,
        auditLog: []
    };

    logger.info(`Starting Media GC run. DryRun: ${dryRun}, Grace cutoff: ${cutoffDate.toISOString()}`);

    // 1. Candidate Selection: Find Media documents created before grace cutoff
    // Candidate state: ACTIVE, null, or expired GC_CLAIMED lease
    const candidates = await Media.find({
        createdAt: { $lt: cutoffDate },
        $or: [
            { gcState: 'ACTIVE' },
            { gcState: null },
            { gcState: 'GC_CLAIMED', gcClaimExpiresAt: { $lt: new Date() } }
        ]
    }).limit(batchSize);

    stats.totalMediaScanned = candidates.length;

    for (const candidate of candidates) {
        stats.eligibleCandidates++;

        // Step 1: Atomically obtain persistent GC_CLAIMED lease
        const claimId = `claim_${crypto.randomUUID()}`;
        const leaseExpiry = new Date(Date.now() + CLAIM_LEASE_DURATION_MS);

        const claimed = await Media.findOneAndUpdate(
            {
                _id: candidate._id,
                $or: [
                    { gcState: 'ACTIVE' },
                    { gcState: null },
                    { gcState: 'GC_CLAIMED', gcClaimExpiresAt: { $lt: new Date() } }
                ]
            },
            {
                $set: {
                    gcState: 'GC_CLAIMED',
                    gcClaimId: claimId,
                    gcClaimExpiresAt: leaseExpiry
                }
            },
            { new: true }
        );

        if (!claimed) {
            // Could not claim (another process claimed it or state changed)
            continue;
        }

        stats.claimsAcquired++;

        // Step 2 & 3: Verify claim still belongs to this run and is valid
        if (claimed.gcClaimId !== claimId || claimed.gcClaimExpiresAt < new Date()) {
            continue;
        }

        // Step 4: Re-check ALL database references AFTER obtaining persistent claim
        const isReferenced = await hasAnyReference(claimed);

        // Step 5: If ANY reference exists -> Release claim and return to ACTIVE
        if (isReferenced) {
            await Media.findByIdAndUpdate(claimed._id, {
                $set: {
                    gcState: 'ACTIVE',
                    gcClaimId: null,
                    gcClaimExpiresAt: null
                }
            });
            stats.claimsReleased++;
            continue;
        }

        // Step 6: Zero references found -> Atomically transition GC_CLAIMED -> DELETING
        const deletingMedia = await Media.findOneAndUpdate(
            {
                _id: claimed._id,
                gcState: 'GC_CLAIMED',
                gcClaimId: claimId
            },
            {
                $set: { gcState: 'DELETING' }
            },
            { new: true }
        );

        if (!deletingMedia) {
            continue;
        }

        // If Dry-Run mode: Log and release claim back to ACTIVE
        if (dryRun) {
            stats.auditLog.push({
                action: 'WOULD_DELETE',
                mediaId: deletingMedia.mediaId,
                storageKey: deletingMedia.storageKey,
                fileSize: deletingMedia.fileSize,
                owner: deletingMedia.owner
            });
            stats.orphansDeleted++;
            stats.bytesFreed += (deletingMedia.fileSize || 0);

            // Revert state for dry run
            await Media.findByIdAndUpdate(deletingMedia._id, {
                $set: {
                    gcState: 'ACTIVE',
                    gcClaimId: null,
                    gcClaimExpiresAt: null
                }
            });
            continue;
        }

        // Step 7: Delete physical/provider object through storage abstraction
        const delResult = await mediaStorageService.deleteMediaObject(deletingMedia);

        if (!delResult.success) {
            // Provider deletion failed! Retain Media document and make retryable
            stats.providerFailures++;
            logger.error(`[GC_ERROR] Provider deletion failed for ${deletingMedia.mediaId}: ${delResult.error}`);
            
            await Media.findByIdAndUpdate(deletingMedia._id, {
                $set: {
                    gcState: 'ACTIVE',
                    gcClaimId: null,
                    gcClaimExpiresAt: null
                },
                $inc: { gcRetryCount: 1 }
            });
            continue;
        }

        // Step 8: Only AFTER successful provider deletion, delete Mongo Media document
        await Media.deleteOne({ _id: deletingMedia._id });
        
        stats.orphansDeleted++;
        stats.bytesFreed += (deletingMedia.fileSize || 0);

        stats.auditLog.push({
            action: 'DELETED',
            mediaId: deletingMedia.mediaId,
            storageKey: deletingMedia.storageKey,
            fileSize: deletingMedia.fileSize,
            provider: delResult.provider,
            wasMissing: delResult.wasMissing || false
        });
    }

    // Step 9: Scan untracked med_* disk files (Preserved in Phase 6E v1)
    const untracked = await scanUntrackedDiskFiles();
    stats.untrackedFilesFound = untracked.length;
    stats.untrackedBytesPreserved = untracked.reduce((acc, f) => acc + f.fileSize, 0);

    stats.durationMs = Date.now() - startTime;
    logger.info(`Finished Media GC run. Deleted: ${stats.orphansDeleted}, Bytes Freed: ${stats.bytesFreed}, Untracked Preserved: ${stats.untrackedFilesFound}`);

    return stats;
}

module.exports = {
    hasAnyReference,
    scanUntrackedDiskFiles,
    runGarbageCollection,
    DEFAULT_GRACE_PERIOD_MS,
    CLAIM_LEASE_DURATION_MS
};
