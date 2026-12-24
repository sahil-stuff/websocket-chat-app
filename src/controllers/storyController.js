/**
 * Story Controller
 * 
 * Handles HTTP requests for story operations
 * Delegates business logic to storyService
 * 
 * @module controllers/storyController
 */

const storyService = require('../services/storyService');

/**
 * Create story
 * POST /api/stories
 */
exports.createStory = async (req, res, next) => {
    try {
        const userId = req.user?.id || req.user?._id;
        let { type, caption, content, storyTextContent, backgroundColor, textColor, visibility, privacy, allowedViewers, overlays, music, stickers, text, drawings, mediaUrl } = req.body;
        
        let parsedOverlays = overlays;
        if (typeof overlays === 'string') {
            try { parsedOverlays = JSON.parse(overlays); } catch (_) {}
        }

        let parsedMusic = music;
        if (typeof music === 'string') {
            try { parsedMusic = JSON.parse(music); } catch (_) {}
        }
        if (!parsedMusic && parsedOverlays?.overlays) {
          const m = parsedOverlays.overlays.find((o) => o.type === 'music');
          if (m) parsedMusic = { title: m.content || m.title, url: m.url };
        }

        const storyContent = caption || content || storyTextContent || '';
        
        let storyMediaUrl = mediaUrl || null;
        if (req.file) {
            const cloudinary = require('../config/cloudinary');
            let uploadedUrl = null;
            if (cloudinary.isCloudinaryConfigured()) {
                uploadedUrl = await cloudinary.uploadFileToCloudinary(req.file, 'websocket_app/stories');
            }
            storyMediaUrl = uploadedUrl || ('uploads/' + req.file.filename);
            if (!type) {
                type = req.file.mimetype.startsWith('image/') ? 'image' : (req.file.mimetype.startsWith('video/') ? 'video' : 'image');
            }
        } else if (storyMediaUrl) {
            let cleanUrl = storyMediaUrl;
            if (cleanUrl.includes('uploads/')) {
                const idx = cleanUrl.indexOf('uploads/');
                cleanUrl = cleanUrl.substring(idx);
            }
            storyMediaUrl = cleanUrl;
            if (!type || type === 'text') {
                type = storyMediaUrl.match(/\.(mp4|mov|webm|avi|mkv)$/i) ? 'video' : 'image';
            }
        } else {
            type = type || 'text';
        }

        const storyData = {
            type,
            mediaUrl: storyMediaUrl,
            caption: storyContent,
            backgroundColor,
            textColor,
            visibility: visibility || privacy || 'friends',
            allowedViewers: allowedViewers || [],
            business: req.params.id || req.body.businessId,
            overlays: parsedOverlays,
            music: parsedMusic,
            stickers,
            text,
            drawings
        };
        
        const story = await storyService.createStory(userId, storyData);
        
        res.status(201).json({
            success: true,
            message: 'Story created successfully',
            data: { story }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get active stories
 * GET /api/stories
 */
exports.getActiveStories = async (req, res, next) => {
    try {
        const userId = req.user?.id;
        
        const result = await storyService.getStories(userId);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get friends' stories
 * GET /api/stories/friends
 */
exports.getFriendsStories = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        const result = await storyService.getStories(userId, 'friends');
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user's stories
 * GET /api/stories/user/:userId
 */
exports.getUserStories = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user?.id;
        
        const result = await storyService.getUserStories(userId, currentUserId);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get business stories
 * GET /api/business/:id/stories
 */
exports.getBusinessStories = async (req, res, next) => {
    try {
        const { id } = req.params;
        const currentUserId = req.user?.id;
        
        const result = await storyService.getBusinessStories(id, currentUserId);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get story by ID
 * GET /api/stories/:storyId
 */
exports.getStoryById = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user?.id;
        
        const story = await storyService.getStoryById(storyId, userId);
        
        res.json({
            success: true,
            data: { story }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Like story
 * POST /api/stories/:storyId/like
 */
exports.likeStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const likesCount = await storyService.likeStory(storyId, userId);
        
        res.json({
            success: true,
            message: 'Story liked successfully',
            data: { likesCount }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Unlike story
 * DELETE /api/stories/:storyId/like
 */
exports.unlikeStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const likesCount = await storyService.unlikeStory(storyId, userId);
        
        res.json({
            success: true,
            message: 'Story unliked successfully',
            data: { likesCount }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Reply to story
 * POST /api/stories/:storyId/reply
 */
exports.replyToStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const { text, message, content } = req.body;
        const userId = req.user.id;
        
        const replyText = text || message || content;
        
        const repliesCount = await storyService.replyToStory(storyId, userId, replyText);
        
        res.status(201).json({
            success: true,
            message: 'Reply added successfully',
            data: { repliesCount }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Share story
 * POST /api/stories/:storyId/share
 */
exports.shareStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const sharesCount = await storyService.shareStory(storyId, userId);
        
        res.json({
            success: true,
            message: 'Story shared successfully',
            data: { sharesCount }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete story
 * DELETE /api/stories/:storyId
 */
exports.deleteStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        await storyService.deleteStory(storyId, userId);
        
        res.json({
            success: true,
            message: 'Story deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Archive story
 * POST /api/stories/:storyId/archive
 */
exports.archiveStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        await storyService.archiveStory(storyId, userId);
        
        res.json({
            success: true,
            message: 'Story archived successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get story views
 * GET /api/stories/:storyId/views
 */
exports.getStoryViews = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const result = await storyService.getStoryViews(storyId, userId);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get story statistics
 * GET /api/stories/:storyId/stats
 */
exports.getStoryStats = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const stats = await storyService.getStoryStats(storyId, userId);
        
        res.json({
            success: true,
            data: { stats }
        });
    } catch (error) {
        next(error);
    }
};
/**
 * Record story view
 * POST /api/stories/:storyId/views or POST /api/stories/:storyId/view
 */
exports.viewStory = async (req, res, next) => {
    try {
        const { storyId } = req.params;
        const userId = req.user?.id;
        const result = await storyService.recordStoryView(storyId, userId);
        res.json({
            success: true,
            message: 'Story view recorded',
            data: result
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
