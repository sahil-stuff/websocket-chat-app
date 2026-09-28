/**
 * Media Controller
 * 
 * Express endpoints for authenticated media upload and retrieval
 * 
 * @module controllers/mediaController
 */

const mediaStorageService = require('../services/mediaStorageService');
const logger = require('../utils/logger');

/**
 * Handle authenticated media upload
 * POST /api/v1/media/upload
 */
exports.uploadMedia = async (req, res, next) => {
    try {
        if (!req.file && (!req.files || req.files.length === 0)) {
            return res.status(400).json({
                success: false,
                message: 'No media file provided'
            });
        }

        const file = req.file || (req.files && req.files[0]);
        const clientHashHint = req.body.contentHash || req.headers['x-content-hash'];

        const media = await mediaStorageService.processAndSaveMedia({
            fileBuffer: file.buffer,
            tempFilePath: file.path,
            originalName: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size,
            ownerId: req.user.id,
            clientHashHint
        });

        return res.status(200).json({
            success: true,
            media: {
                mediaId: media.mediaId,
                contentHash: media.contentHash,
                mimeType: media.mimeType,
                fileSize: media.fileSize,
                fileName: media.fileName,
                storageProvider: media.storageProvider,
                createdAt: media.createdAt
            }
        });
    } catch (err) {
        if (err.statusCode) {
            return res.status(err.statusCode).json({
                success: false,
                message: err.message
            });
        }
        logger.error('Error uploading media:', err);
        return res.status(500).json({
            success: false,
            message: 'Error processing media upload'
        });
    }
};

/**
 * Handle authenticated media retrieval
 * GET /api/v1/media/:mediaId
 */
exports.getMedia = async (req, res, next) => {
    try {
        const { mediaId } = req.params;

        const { media, filePath, cloudinaryUrl } = await mediaStorageService.getAuthorizedMedia(mediaId, req.user.id);

        // Set secure response headers
        res.setHeader('Content-Type', media.mimeType);
        res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('X-Content-Type-Options', 'nosniff');

        // Handle Cloudinary provider streaming
        if (media.storageProvider === 'cloudinary' || cloudinaryUrl) {
            const https = require('https');
            const http = require('http');
            const targetUrl = cloudinaryUrl || mediaStorageService.getCloudinaryUrl(media);
            const client = targetUrl.startsWith('https') ? https : http;

            return client.get(targetUrl, (streamRes) => {
                if (streamRes.statusCode >= 400 && !res.headersSent) {
                    logger.error(`Cloudinary stream error: HTTP ${streamRes.statusCode}`);
                    return res.status(502).json({
                        success: false,
                        message: 'Cloud storage fetch failed'
                    });
                }
                streamRes.pipe(res);
            }).on('error', (err) => {
                if (!res.headersSent) {
                    logger.error('Cloudinary stream network error:', err);
                    return res.status(502).json({
                        success: false,
                        message: 'Cloud storage network error'
                    });
                }
            });
        }

        // Handle Local file stream
        return res.sendFile(filePath, (err) => {
            if (err && !res.headersSent) {
                logger.error('Error sending media file:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Error streaming media file'
                });
            }
        });
    } catch (err) {
        if (err.statusCode) {
            return res.status(err.statusCode).json({
                success: false,
                message: err.message
            });
        }
        logger.error('Error retrieving media:', err);
        return res.status(500).json({
            success: false,
            message: 'Error retrieving media'
        });
    }
};
