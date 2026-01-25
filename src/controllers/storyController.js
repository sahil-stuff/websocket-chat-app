/**
 * Story Controller
 * 
 * Handles story creation, viewing, and management
 * 
 * @module controllers/storyController
 */

const Story = require('../models/Story');
const User = require('../models/User');

/**
 * Create story
 * POST /api/stories
 */
exports.createStory = async (req, res) => {
    try {
        const userId = req.user.id;
        const { type, mediaUrl, caption, content, backgroundColor, textColor, visibility, privacy, allowedViewers } = req.body;
        
        if (!type) {
            return res.status(400).json({
                success: false,
                message: 'Story type is required'
            });
        }
        
        if (type !== 'text' && !mediaUrl) {
            return res.status(400).json({
                success: false,
                message: 'Media URL is required for non-text stories'
            });
        }
        
        const storyData = {
            user: userId,
            type,
            mediaUrl,
            caption: caption || content, // Support both caption and content
            backgroundColor,
            textColor,
            visibility: visibility || privacy || 'friends',
            allowedViewers: allowedViewers || []
        };
        
        const story = await Story.create(storyData);
        
        res.status(201).json({
            success: true,
            message: 'Story created successfully',
            data: { story }
        });
        
    } catch (error) {
        console.error('Create story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating story',
            error: error.message
        });
    }
};

/**
 * Get active stories
 * GET /api/stories
 */
exports.getActiveStories = async (req, res) => {
    try {
        // Get all non-expired, non-deleted stories
        const stories = await Story.find({
            isDeleted: false,
            expiresAt: { $gt: new Date() }
        })
        .sort({ createdAt: -1 })
        .populate('user', 'handle name photo');
        
        res.json({
            success: true,
            data: { stories, count: stories.length }
        });
        
    } catch (error) {
        console.error('Get active stories error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching stories',
            error: error.message
        });
    }
};

/**
 * Get friends' stories
 * GET /api/stories/friends
 */
exports.getFriendsStories = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const stories = await Story.getFriendsStories(userId);
        
        await Story.populate(stories, {
            path: 'user',
            select: 'handle name avatar'
        });
        
        res.json({
            success: true,
            data: { stories, count: stories.length }
        });
        
    } catch (error) {
        console.error('Get friends stories error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching friends stories',
            error: error.message
        });
    }
};

/**
 * Get user's stories
 * GET /api/stories/user/:userId
 */
exports.getUserStories = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user?.id;
        
        console.log('getUserStories - userId param:', userId);
        console.log('getUserStories - currentUserId:', currentUserId);
        
        // Check if userId is actually a handle
        let targetUserId = userId;
        if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
            console.log('userId is a handle, looking up user...');
            // It's a handle, look up the user
            const user = await User.findByHandle(userId);
            console.log('Found user:', user ? user._id : 'null');
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            targetUserId = user._id.toString();
        }
        
        console.log('Final targetUserId:', targetUserId);
        
        const stories = await Story.getUserStories(targetUserId);
        
        // Filter based on visibility
        const visibleStories = [];
        for (const story of stories) {
            if (currentUserId) {
                const canView = await story.isVisibleTo(currentUserId);
                if (canView) visibleStories.push(story);
            } else if (story.visibility === 'everyone') {
                visibleStories.push(story);
            }
        }
        
        await Story.populate(visibleStories, {
            path: 'user',
            select: 'handle name avatar'
        });
        
        res.json({
            success: true,
            data: { stories: visibleStories, count: visibleStories.length }
        });
        
    } catch (error) {
        console.error('Get user stories error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user stories',
            error: error.message
        });
    }
};

/**
 * Get story by ID
 * GET /api/stories/:storyId
 */
exports.getStoryById = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user?.id;
        
        const story = await Story.findById(storyId)
            .populate('user', 'handle name avatar');
        
        if (!story || story.isDeleted) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        // Check visibility
        if (userId) {
            const canView = await story.isVisibleTo(userId);
            if (!canView) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to view this story'
                });
            }
            
            // Add view
            await story.addView(userId);
        } else if (story.visibility !== 'everyone') {
            return res.status(403).json({
                success: false,
                message: 'This story is private'
            });
        }
        
        res.json({
            success: true,
            data: { story }
        });
        
    } catch (error) {
        console.error('Get story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching story',
            error: error.message
        });
    }
};

/**
 * Like story
 * POST /api/stories/:storyId/like
 */
exports.likeStory = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId);
        
        if (!story || story.isDeleted) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        // Check if user already liked the story
        if (story.likes.includes(userId)) {
            return res.status(400).json({
                success: false,
                message: 'You have already liked this story'
            });
        }
        
        await story.addLike(userId);
        
        res.json({
            success: true,
            message: 'Story liked successfully',
            data: { likesCount: story.likesCount }
        });
        
    } catch (error) {
        console.error('Like story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error liking story',
            error: error.message
        });
    }
};

/**
 * Unlike story
 * DELETE /api/stories/:storyId/like
 */
exports.unlikeStory = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId);
        
        if (!story) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        await story.removeLike(userId);
        
        res.json({
            success: true,
            message: 'Story unliked successfully',
            data: { likesCount: story.likesCount }
        });
        
    } catch (error) {
        console.error('Unlike story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error unliking story',
            error: error.message
        });
    }
};

/**
 * Reply to story
 * POST /api/stories/:storyId/reply
 */
exports.replyToStory = async (req, res) => {
    try {
        const { storyId } = req.params;
        const { text, message } = req.body;
        const userId = req.user.id;
        
        const replyText = text || message;
        
        if (!replyText || replyText.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Reply text is required'
            });
        }
        
        const story = await Story.findById(storyId);
        
        if (!story || story.isDeleted) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        if (!story.allowReplies) {
            return res.status(403).json({
                success: false,
                message: 'Replies are disabled for this story'
            });
        }
        
        await story.addReply(userId, replyText);
        
        res.status(201).json({
            success: true,
            message: 'Reply added successfully',
            data: { repliesCount: story.repliesCount }
        });
        
    } catch (error) {
        console.error('Reply to story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error replying to story',
            error: error.message
        });
    }
};

/**
 * Share story
 * POST /api/stories/:storyId/share
 */
exports.shareStory = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId);
        
        if (!story || story.isDeleted) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        if (!story.allowSharing) {
            return res.status(403).json({
                success: false,
                message: 'Sharing is disabled for this story'
            });
        }
        
        await story.share(userId);
        
        res.json({
            success: true,
            message: 'Story shared successfully',
            data: { sharesCount: story.sharesCount }
        });
        
    } catch (error) {
        console.error('Share story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error sharing story',
            error: error.message
        });
    }
};

/**
 * Delete story
 * DELETE /api/stories/:storyId
 */
exports.deleteStory = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId);
        
        if (!story || story.isDeleted) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        // Only owner can delete
        if (story.user.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete your own stories'
            });
        }
        
        // Soft delete
        story.isDeleted = true;
        story.deletedAt = new Date();
        story.archiveReason = 'user';
        await story.save();
        
        res.json({
            success: true,
            message: 'Story deleted successfully'
        });
        
    } catch (error) {
        console.error('Delete story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting story',
            error: error.message
        });
    }
};

/**
 * Archive story
 * POST /api/stories/:storyId/archive
 */
exports.archiveStory = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId);
        
        if (!story) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        if (story.user.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'You can only archive your own stories'
            });
        }
        
        await story.archive();
        
        res.json({
            success: true,
            message: 'Story archived successfully'
        });
        
    } catch (error) {
        console.error('Archive story error:', error);
        res.status(500).json({
            success: false,
            message: 'Error archiving story',
            error: error.message
        });
    }
};

/**
 * Get story views
 * GET /api/stories/:storyId/views
 */
exports.getStoryViews = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId)
            .populate('views.user', 'handle name avatar');
        
        if (!story) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        // Only owner can see views
        if (story.user.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'You can only view your own story analytics'
            });
        }
        
        res.json({
            success: true,
            data: {
                views: story.views,
                viewsCount: story.viewsCount,
                uniqueViewsCount: story.uniqueViewsCount
            }
        });
        
    } catch (error) {
        console.error('Get story views error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching story views',
            error: error.message
        });
    }
};

/**
 * Get story statistics
 * GET /api/stories/:storyId/stats
 */
exports.getStoryStats = async (req, res) => {
    try {
        const { storyId } = req.params;
        const userId = req.user.id;
        
        const story = await Story.findById(storyId);
        
        if (!story || story.isDeleted) {
            return res.status(404).json({
                success: false,
                message: 'Story not found'
            });
        }
        
        if (story.user.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'You can only view your own story statistics'
            });
        }
        
        const stats = await Story.getStoryAnalytics(storyId);
        
        res.json({
            success: true,
            data: { stats }
        });
        
    } catch (error) {
        console.error('Get story stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching story statistics',
            error: error.message
        });
    }
};

module.exports = exports;
