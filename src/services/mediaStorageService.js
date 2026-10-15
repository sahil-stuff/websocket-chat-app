/**
 * Media Storage Service
 * 
 * Manages media file storage, SHA-256 content hashing,
 * user-scoped deduplication, and message/chat-grounded authorization.
 * 
 * @module services/mediaStorageService
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Media = require('../models/Media');
const Message = require('../models/Message');
const Chat = require('../models/Chat');
const logger = require('../utils/logger');
const cloudinary = require('../config/cloudinary');

// Canonical Storage Directory
const STORAGE_ROOT = path.resolve(__dirname, '../../public/uploads');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_ROOT)) {
    fs.mkdirSync(STORAGE_ROOT, { recursive: true });
}

/**
 * Get active storage provider based on environment validation.
 * @param {Object} [env=process.env]
 * @returns {string} 'local' or 'cloudinary'
 */
function getStorageProvider(env = process.env) {
    if (env.STORAGE_PROVIDER === 'local') {
        return 'local';
    }
    const validation = cloudinary.validateMediaStorageConfig(env);
    if (!validation.valid) {
        throw new Error(validation.error);
    }
    return validation.provider;
}

// Allowed MIME types whitelist
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo',
    'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/m4a', 'audio/x-m4a',
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain', 'application/zip', 'application/x-rar-compressed'
]);

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * Calculate SHA-256 hash over raw file content bytes
 * @param {Buffer} buffer - File content buffer
 * @returns {string} SHA-256 hex string
 */
function calculateFileHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Sanitize original filename for metadata display
 * @param {string} filename 
 * @returns {string} Safe filename
 */
function sanitizeFileName(filename) {
    if (!filename) return 'unnamed_file';
    // Remove null bytes, path traversal dots/slashes
    const basename = path.basename(filename).replace(/[\0\x00-\x1f\x7f]/g, '');
    return basename.substring(0, 255);
}

/**
 * Verify storage path safety against path traversal
 * @param {string} storageKey 
 * @returns {string} Resolved absolute file path
 */
function getSafeFilePath(storageKey) {
    const resolvedPath = path.resolve(STORAGE_ROOT, storageKey);
    if (!resolvedPath.startsWith(STORAGE_ROOT)) {
        throw new Error('Path traversal attempt detected');
    }
    return resolvedPath;
}

/**
 * Helper to determine Cloudinary resource_type based on MIME type
 */
function getCloudinaryResourceType(mimeType) {
    if (!mimeType) return 'raw';
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/') || mimeType.startsWith('audio/')) return 'video';
    return 'raw';
}

/**
 * Generate secure Cloudinary URL for media object
 */
function getCloudinaryUrl(media) {
    if (!media || !media.storageKey) return null;
    const resourceType = getCloudinaryResourceType(media.mimeType);
    try {
        cloudinary.initCloudinary();
    } catch (e) {
        // Fallback
    }

    // Legacy public upload assets (Phase 7B.2) and documents without deliveryType use legacy URL syntax until Phase 7B.6.2 migration
    if (media.deliveryType !== 'authenticated') {
        return cloudinary.url(media.storageKey, {
            resource_type: resourceType,
            secure: true
        });
    }

    // Authenticated assets MUST use private_download_url with expires_at signature (Fail-Closed)
    const ext = path.extname(media.fileName || media.storageKey).replace(/^\./, '') || 'bin';
    const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5-minute signature lease

    return cloudinary.utils.private_download_url(media.storageKey, ext, {
        resource_type: resourceType,
        type: 'authenticated',
        expires_at: expiresAt
    });
}

/**
 * Process and save an uploaded media file with deduplication and SHA-256 hashing
 */
async function processAndSaveMedia({ fileBuffer, tempFilePath, originalName, mimeType, fileSize, ownerId, clientHashHint }) {
    // 1. Validation: File size
    if (fileSize > MAX_FILE_SIZE) {
        const err = new Error(`File size exceeds maximum allowed limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
        err.statusCode = 400;
        throw err;
    }

    // 2. Validation: MIME type
    if (!mimeType || (!ALLOWED_MIME_TYPES.has(mimeType) && !mimeType.startsWith('image/') && !mimeType.startsWith('video/') && !mimeType.startsWith('audio/'))) {
        const err = new Error(`Unsupported file MIME type: ${mimeType}`);
        err.statusCode = 400;
        throw err;
    }

    // 3. Read file content if buffer not provided directly
    let buffer = fileBuffer;
    if (!buffer && tempFilePath) {
        buffer = fs.readFileSync(tempFilePath);
    }

    if (!buffer) {
        const err = new Error('No file content provided');
        err.statusCode = 400;
        throw err;
    }

    // 4. Server-side SHA-256 calculation from actual bytes
    const serverHash = calculateFileHash(buffer);

    // Client hash hint logged if present, but serverHash ALWAYS governs
    if (clientHashHint && clientHashHint !== serverHash) {
        logger.warn(`Client hash hint mismatch. Client: ${clientHashHint}, Server: ${serverHash}`);
    }

    // 5. User-scoped Deduplication Check: { owner: ownerId, contentHash: serverHash }
    // Atomically find and refresh active deduplication candidate, excluding DELETING and DELETED states
    // If candidate is in GC_CLAIMED state, atomically reclaim it back to ACTIVE state
    const existingMedia = await Media.findOneAndUpdate(
        {
            owner: ownerId,
            contentHash: serverHash,
            gcState: { $nin: ['DELETING', 'DELETED'] }
        },
        {
            $set: {
                gcState: 'ACTIVE',
                gcClaimId: null,
                gcClaimExpiresAt: null
            }
        },
        { new: true }
    );

    if (existingMedia) {
        // Clean up temporary file if Multer wrote one
        if (tempFilePath && fs.existsSync(tempFilePath)) {
            try { fs.unlinkSync(tempFilePath); } catch (e) { /* ignore */ }
        }
        return existingMedia;
    }

    // Determine active storage provider
    const provider = getStorageProvider();

    // Helper for handling duplicate key race (E11000) during concurrent Media.create
    const handleDuplicateKeyRace = async (storageProvider, storageKey, resourceType, destFilePath, targetDeliveryType = 'authenticated') => {
        logger.info(`Duplicate key race detected for owner ${ownerId} and contentHash ${serverHash}`);
        
        for (let attempt = 0; attempt < 10; attempt++) {
            const racedMedia = await Media.findOne({ owner: ownerId, contentHash: serverHash });
            if (!racedMedia) {
                break;
            }

            if (racedMedia.gcState === 'GC_CLAIMED') {
                const reclaimed = await Media.findOneAndUpdate(
                    { _id: racedMedia._id, gcState: 'GC_CLAIMED' },
                    { $set: { gcState: 'ACTIVE', gcClaimId: null, gcClaimExpiresAt: null } },
                    { new: true }
                );
                if (reclaimed) {
                    if (storageProvider === 'cloudinary') {
                        try { await cloudinary.uploader.destroy(storageKey, { resource_type: resourceType, type: targetDeliveryType }); } catch (e) {}
                    } else if (destFilePath && fs.existsSync(destFilePath)) {
                        try { fs.unlinkSync(destFilePath); } catch (e) {}
                    }
                    return reclaimed;
                }
            } else if (racedMedia.gcState !== 'DELETING' && racedMedia.gcState !== 'DELETED') {
                if (storageProvider === 'cloudinary') {
                    try { await cloudinary.uploader.destroy(storageKey, { resource_type: resourceType, type: targetDeliveryType }); } catch (e) {}
                } else if (destFilePath && fs.existsSync(destFilePath)) {
                    try { fs.unlinkSync(destFilePath); } catch (e) {}
                }
                return racedMedia;
            }

            // Record is DELETING: wait for GC deleteOne to complete
            await new Promise(r => setTimeout(r, 50));
        }

        // Force cleanup of stale DELETING doc if still present after polling
        await Media.deleteMany({ owner: ownerId, contentHash: serverHash, gcState: { $in: ['DELETING', 'DELETED'] } });
    };

    // 6. Cloudinary Provider Upload Path
    if (provider === 'cloudinary') {
        const resourceType = getCloudinaryResourceType(mimeType);
        const uniqueUuid = crypto.randomUUID();
        const mediaId = `med_${uniqueUuid}`;

        let cloudResult;
        try {
            cloudResult = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    {
                        public_id: mediaId,
                        folder: 'chat_media',
                        resource_type: resourceType,
                        type: 'authenticated'
                    },
                    (error, result) => {
                        if (error) return reject(error);
                        resolve(result);
                    }
                );
                uploadStream.end(buffer);
            });
        } catch (uploadErr) {
            if (tempFilePath && fs.existsSync(tempFilePath)) {
                try { fs.unlinkSync(tempFilePath); } catch (e) { /* ignore */ }
            }
            logger.error(`Cloudinary upload error for owner ${ownerId}: ${uploadErr.message}`);
            const cloudErr = new Error(`Cloud storage upload failed: ${uploadErr.message}`);
            cloudErr.statusCode = 502;
            throw cloudErr;
        }

        if (tempFilePath && fs.existsSync(tempFilePath)) {
            try { fs.unlinkSync(tempFilePath); } catch (e) { /* ignore */ }
        }

        const storageKey = (cloudResult && cloudResult.public_id) ? cloudResult.public_id : `chat_media/${mediaId}`;

        try {
            const media = await Media.create({
                mediaId,
                owner: ownerId,
                contentHash: serverHash,
                mimeType,
                fileSize: buffer.length,
                fileName: sanitizeFileName(originalName),
                storageProvider: 'cloudinary',
                storageKey,
                deliveryType: 'authenticated'
            });

            return media;
        } catch (err) {
            if (err.code === 11000) {
                const raceResolved = await handleDuplicateKeyRace('cloudinary', storageKey, resourceType, null, 'authenticated');
                if (raceResolved) return raceResolved;
                
                // Retry creating fresh document after clearing DELETING doc
                return await Media.create({
                    mediaId: `med_${crypto.randomUUID()}`,
                    owner: ownerId,
                    contentHash: serverHash,
                    mimeType,
                    fileSize: buffer.length,
                    fileName: sanitizeFileName(originalName),
                    storageProvider: 'cloudinary',
                    storageKey,
                    deliveryType: 'authenticated'
                });
            }
            throw err;
        }
    }

    // 7. Local Storage Provider Path
    const uniqueUuid = crypto.randomUUID();
    const mediaId = `med_${uniqueUuid}`;
    const safeExt = path.extname(originalName || '').toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
    const storageKey = `${mediaId}${safeExt}`;
    const destFilePath = getSafeFilePath(storageKey);

    if (tempFilePath && fs.existsSync(tempFilePath)) {
        try {
            fs.renameSync(tempFilePath, destFilePath);
        } catch (copyErr) {
            fs.copyFileSync(tempFilePath, destFilePath);
            fs.unlinkSync(tempFilePath);
        }
    } else {
        fs.writeFileSync(destFilePath, buffer);
    }

    try {
        const media = await Media.create({
            mediaId,
            owner: ownerId,
            contentHash: serverHash,
            mimeType,
            fileSize: buffer.length,
            fileName: sanitizeFileName(originalName),
            storageProvider: 'local',
            storageKey
        });

        return media;
    } catch (err) {
        if (err.code === 11000) {
            const raceResolved = await handleDuplicateKeyRace('local', storageKey, null, destFilePath);
            if (raceResolved) return raceResolved;

            return await Media.create({
                mediaId: `med_${crypto.randomUUID()}`,
                owner: ownerId,
                contentHash: serverHash,
                mimeType,
                fileSize: buffer.length,
                fileName: sanitizeFileName(originalName),
                storageProvider: 'local',
                storageKey
            });
        }
        throw err;
    }
}

/**
 * Retrieve media metadata and resolve authorization for a requesting user.
 * Authorization rule:
 * - Requester is owner, OR
 * - Media is attached to a Message in a Chat where requester is a participant.
 */
async function getAuthorizedMedia(mediaId, userId) {
    if (!mediaId || typeof mediaId !== 'string' || mediaId.includes('/') || mediaId.includes('\\') || mediaId.includes('..')) {
        const err = new Error('Invalid media ID');
        err.statusCode = 400;
        throw err;
    }

    const media = await Media.findOne({ mediaId });
    if (!media) {
        const err = new Error('Media not found');
        err.statusCode = 404;
        throw err;
    }

    const requesterIdStr = userId.toString();

    // Helper to format success return object based on provider
    const resolveMediaAccess = () => {
        if (media.storageProvider === 'cloudinary') {
            const cloudinaryUrl = getCloudinaryUrl(media);
            return { media, cloudinaryUrl };
        } else {
            const filePath = getSafeFilePath(media.storageKey);
            if (!fs.existsSync(filePath)) {
                const err = new Error('Media file not found on disk');
                err.statusCode = 404;
                throw err;
            }
            return { media, filePath };
        }
    };

    // Check 1: Owner access
    if (media.owner.toString() === requesterIdStr) {
        return resolveMediaAccess();
    }

    // Check 2: Explicit Message / Chat membership authorization
    const referencingMessages = await Message.find({
        $or: [
            { mediaId: media.mediaId },
            { mediaUrl: { $regex: media.mediaId } },
            { 'attachments.url': { $regex: media.mediaId } },
            { 'attachments.path': { $regex: media.mediaId } }
        ]
    }).select('chat').lean();

    if (referencingMessages && referencingMessages.length > 0) {
        const chatIds = referencingMessages.map(m => m.chat);
        const authorizedChat = await Chat.exists({
            _id: { $in: chatIds },
            participants: userId,
            isDeleted: false
        });

        if (authorizedChat) {
            return resolveMediaAccess();
        }
    }

    const authErr = new Error('Not authorized to access this media');
    authErr.statusCode = 403;
    throw authErr;
}

/**
 * Safely delete a physical media object based on its storageProvider abstraction
 * @param {Object} media - Media document or object containing storageProvider and storageKey
 * @returns {Promise<{ success: boolean, provider: string, wasMissing?: boolean, error?: string }>}
 */
async function deleteMediaObject(media) {
    if (!media || !media.storageProvider) {
        throw new Error('Invalid media object for deletion');
    }

    if (media.storageProvider === 'local') {
        const filePath = getSafeFilePath(media.storageKey);
        if (!fs.existsSync(filePath)) {
            logger.warn(`Local file already missing during deletion: ${filePath}`);
            return { success: true, provider: 'local', wasMissing: true };
        }
        try {
            fs.unlinkSync(filePath);
            return { success: true, provider: 'local' };
        } catch (err) {
            logger.error(`Error unlinking local media file ${filePath}: ${err.message}`);
            return { success: false, provider: 'local', error: err.message };
        }
    }

    if (media.storageProvider === 'cloudinary') {
        try {
            try { cloudinary.initCloudinary(); } catch (e) { /* ignore */ }

            if (!cloudinary.config().cloud_name) {
                logger.info(`Cloudinary provider deletion unconfigured in dev/test for storageKey: ${media.storageKey}`);
                return { success: true, provider: 'cloudinary', wasMissing: false };
            }

            const resourceType = getCloudinaryResourceType(media.mimeType);
            const targetType = media.deliveryType === 'authenticated' ? 'authenticated' : 'upload';
            const destroyResult = await cloudinary.uploader.destroy(media.storageKey, {
                resource_type: resourceType,
                type: targetType,
                invalidate: true
            });

            logger.info(`Cloudinary destroy for ${media.storageKey} result: ${JSON.stringify(destroyResult)}`);

            if (destroyResult && (destroyResult.result === 'ok' || destroyResult.result === 'not found')) {
                return {
                    success: true,
                    provider: 'cloudinary',
                    wasMissing: destroyResult.result === 'not found'
                };
            } else {
                return {
                    success: false,
                    provider: 'cloudinary',
                    error: destroyResult ? destroyResult.result : 'Unknown destroy result'
                };
            }
        } catch (err) {
            logger.error(`Cloudinary deletion error for key ${media.storageKey}: ${err.message}`);
            return { success: false, provider: 'cloudinary', error: err.message };
        }
    }

    return { success: false, provider: media.storageProvider, error: `Unsupported storage provider: ${media.storageProvider}` };
}

/**
 * Probe Cloudinary asset existence for a specific target type ('authenticated' or 'upload')
 */
async function probeCloudinaryAsset(storageKey, resourceType, targetType = 'authenticated') {
    try {
        try { cloudinary.initCloudinary(); } catch (e) {}
        if (!cloudinary.config().cloud_name) {
            return { exists: false, error: 'Unconfigured Cloudinary credentials' };
        }
        const result = await cloudinary.api.resource(storageKey, {
            resource_type: resourceType,
            type: targetType
        });
        return { exists: !!(result && result.public_id), details: result };
    } catch (err) {
        if (err && (err.http_code === 404 || (err.error && err.error.http_code === 404) || (err.message && err.message.includes('not found')))) {
            return { exists: false, isNotFound: true };
        }
        return { exists: false, error: err.message };
    }
}

/**
 * Execute Cloudinary rename from 'upload' to 'authenticated'
 */
async function renameCloudinaryAssetToAuthenticated(storageKey, resourceType) {
    try {
        try { cloudinary.initCloudinary(); } catch (e) {}
        if (!cloudinary.config().cloud_name) {
            return { success: false, error: 'Unconfigured Cloudinary credentials' };
        }
        const renameResult = await cloudinary.uploader.rename(storageKey, storageKey, {
            from_type: 'upload',
            to_type: 'authenticated',
            resource_type: resourceType,
            overwrite: true
        });
        return { success: true, result: renameResult };
    } catch (err) {
        const isNotFound = err && (err.http_code === 404 || (err.error && err.error.http_code === 404) || (err.message && err.message.includes('not found')));
        return { success: false, isNotFound, error: err.message };
    }
}

/**
 * Atomically update Media.deliveryType to 'authenticated' if gcState === 'ACTIVE'
 */
async function updateMediaDeliveryTypeAtomic(mediaId) {
    const updatedMedia = await Media.findOneAndUpdate(
        {
            mediaId: mediaId,
            gcState: 'ACTIVE',
            storageProvider: 'cloudinary',
            deliveryType: { $ne: 'authenticated' }
        },
        {
            $set: { deliveryType: 'authenticated' }
        },
        { new: true }
    );
    return updatedMedia;
}

module.exports = {
    calculateFileHash,
    processAndSaveMedia,
    getAuthorizedMedia,
    deleteMediaObject,
    getStorageProvider,
    getCloudinaryUrl,
    getCloudinaryResourceType,
    probeCloudinaryAsset,
    renameCloudinaryAssetToAuthenticated,
    updateMediaDeliveryTypeAtomic,
    STORAGE_ROOT
};

