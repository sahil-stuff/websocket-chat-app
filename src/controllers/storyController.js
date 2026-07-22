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
        const userId = req.user.id;
        let { type, caption, content, backgroundColor, textColor, visibility, privacy, allowedViewers } = req.body;
        
        // Validate caption/content length
        const storyContent = caption || content;
        if (storyContent && storyContent.length > 500) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: [{ message: 'Caption/content must not exceed 500 characters' }]
            });
        }
        
        // Handle uploaded file
        let mediaUrl = null;
        if (req.file) {
            // Build full URL for the uploaded file
            const protocol = req.protocol;
            const host = req.get('host');
            mediaUrl = `${protocol}://${host}/uploads/${req.file.filename}`;
            
            // Infer type from file if not provided
            if (!type) {
                if (req.file.mimetype.startsWith('image/')) {
                    type = 'image';
                } else if (req.file.mimetype.startsWith('video/')) {
                    type = 'video';
                }
            }
        } else {
            // No file uploaded, must be text story
            type = type || 'text';
        }
        
        // Validate type
        if (!['image', 'video', 'text'].includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: [{ message: 'Invalid story type. Must be image, video, or text' }]
            });
        }
        
        const storyData = {
            type,
            mediaUrl,
            caption: storyContent,
            backgroundColor,
            textColor,
            visibility: visibility || privacy || 'friends',
            allowedViewers: allowedViewers || [],
            business: req.params.id || req.body.businessId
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
        const { text, message } = req.body;
        const userId = req.user.id;
        
        const replyText = text || message;
        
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

module.exports = exports;
