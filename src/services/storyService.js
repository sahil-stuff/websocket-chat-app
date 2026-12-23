/**
 * Story Service
 * 
 * Business logic for story operations
 * 
 * @module services/storyService
 */

const Story = require('../models/Story');
const User = require('../models/User');

/**
 * Create a story
 * @param {string} userId - Creator user ID
 * @param {Object} storyData - Story data (mediaUrl, type, caption, privacy, etc.)
 * @returns {Promise<Object>} Created story
 */
exports.createStory = async (userId, storyData) => {
    const { mediaUrl, type, caption, privacy, visibility, allowedUsers, allowedViewers, duration, backgroundColor, textColor, showOnMap, location, address, mapVisibility, business, music, stickers, text, drawings, overlays } = storyData;
    
    // For text stories, mediaUrl is not required
    if (type !== 'text' && !mediaUrl) {
        throw new Error('Media URL is required for image/video stories');
    }
    
    // Use visibility or privacy (both are accepted)
    const storyVisibility = visibility || privacy || 'friends';
    
    const story = await Story.create({
        user: userId,
        business: business || undefined,
        mediaUrl: mediaUrl || undefined,
        type: type || 'text',
        caption,
        backgroundColor: backgroundColor || '#667eea',
        textColor: textColor || '#FFFFFF',
        visibility: storyVisibility,
        allowedViewers: storyVisibility === 'custom' ? (allowedViewers || allowedUsers || []) : [],
        duration: duration || 24,
        expiresAt: new Date(Date.now() + (duration || 24) * 60 * 60 * 1000),
        showOnMap: showOnMap || false,
        location,
        address,
        mapVisibility: mapVisibility || 'public',
        music: music || undefined,
        stickers: stickers || [],
        text: text || [],
        drawings: drawings || [],
        overlays: overlays || undefined
    });
    
    await story.populate('user', 'handle name avatar');
    
    return story;
};

/**
 * Get stories for a user's feed
 * @param {string} userId - User ID requesting stories
 * @param {string} filter - Filter type ('all', 'friends')
 * @returns {Promise<Object>} Object with stories and count
 */
exports.getStories = async (userId, filter = 'all') => {
    let query = {
        expiresAt: { $gt: new Date() },
        isDeleted: false
    };
    
    if (filter === 'friends' && userId) {
        const user = await User.findById(userId).populate('friends');
        const friendIds = user.friends || [];
        
        query.$or = [
            { user: { $in: friendIds }, visibility: { $in: ['public', 'friends'] } },
            { user: userId }
        ];
    } else if (userId) {
        const user = await User.findById(userId).populate('friends');
        const friendIds = user.friends || [];
        
        query.$or = [
            { user: { $in: friendIds }, visibility: { $in: ['public', 'friends'] } },
            { user: userId },
            { visibility: 'public' },
            { visibility: 'custom', allowedViewers: userId }
        ];
    } else {
        query.visibility = 'public';
    }
    
    const stories = await Story.find(query)
        .populate('user', 'handle name avatar')
        .sort({ createdAt: -1 });
    
    return {
        stories,
        count: stories.length
    };
};

/**
 * Get user's own stories
 * @param {string} userIdOrHandle - User ID or handle
 * @param {string} currentUserId - Current user ID (for visibility check)
 * @returns {Promise<Object>} Object with stories and count
 */
exports.getUserStories = async (userIdOrHandle, currentUserId) => {
    let targetUserId = userIdOrHandle;
    
    // Check if it's a handle (not a MongoDB ObjectId)
    if (!userIdOrHandle.match(/^[0-9a-fA-F]{24}$/)) {
        const user = await User.findByHandle(userIdOrHandle);
        if (!user) {
            throw new Error('User not found');
        }
        targetUserId = user._id.toString();
    }
    
    const stories = await Story.find({
        user: targetUserId,
        expiresAt: { $gt: new Date() },
        isDeleted: false
    })
    .populate('user', 'handle name avatar')
    .sort({ createdAt: -1 });
    
    // Filter based on visibility
    const visibleStories = [];
    for (const story of stories) {
        if (currentUserId) {
            const canView = await story.isVisibleTo(currentUserId);
            if (canView) visibleStories.push(story);
        } else if (story.visibility === 'public') {
            visibleStories.push(story);
        }
    }
    
    return {
        stories: visibleStories,
        count: visibleStories.length
    };
};

/**
 * Get business stories
 * @param {string} businessId - Business ID
 * @param {string} userId - User ID requesting
 * @returns {Promise<Object>} Object with stories and count
 */
exports.getBusinessStories = async (businessId, userId) => {
    let query = {
        business: businessId,
        expiresAt: { $gt: new Date() },
        isDeleted: false
    };
    
    const stories = await Story.find(query)
        .sort({ createdAt: -1 })
        .populate('user', 'handle name avatar');
        
    return { stories, count: stories.length };
};

/**
 * Get a specific story by ID
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID requesting the story
 * @returns {Promise<Object>} Story object
 */
exports.getStoryById = async (storyId, userId) => {
    const story = await Story.findById(storyId)
        .populate('user', 'handle name avatar');
    
    if (!story) {
        const err = new Error('Story not found');
        err.statusCode = 404;
        throw err;
    }
    
    // Check if expired
    if (story.expiresAt < new Date()) {
        const err = new Error('Story has expired');
        err.statusCode = 410;
        throw err;
    }
    
    // Check privacy using canonical schema fields (visibility, allowedViewers, hiddenFrom)
    const visible = await story.isVisibleTo(userId);
    if (!visible) {
        const err = new Error('Access denied');
        err.statusCode = 403;
        throw err;
    }
    
    // Add view
    if (userId && !story.user._id.equals(userId)) {
        await story.addView(userId);
    }
    
    return story;
};

/**
 * Delete a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID deleting the story
 * @returns {Promise<void>}
 */
exports.deleteStory = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story) {
        throw new Error('Story not found');
    }
    
    if (!story.user.equals(userId)) {
        throw new Error('You can only delete your own stories');
    }
    
    // Use the model's delete method for soft delete
    await story.delete();
};

/**
 * Add view to a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID viewing the story
 * @returns {Promise<void>}
 */
exports.addView = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story) {
        throw new Error('Story not found');
    }
    
    if (!story.user.equals(userId)) {
        await story.addView(userId);
    }
};

/**
 * Get story views
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID requesting views
 * @returns {Promise<Object>} Object with views data
 */
exports.getStoryViews = async (storyId, userId) => {
    const story = await Story.findById(storyId)
        .populate('views.user', 'handle name avatar');
    
    if (!story) {
        throw new Error('Story not found');
    }
    
    if (!story.user.equals(userId)) {
        throw new Error('You can only view your own story views');
    }
    
    return {
        views: story.views,
        viewsCount: story.viewsCount,
        uniqueViewsCount: story.uniqueViewsCount
    };
};

/**
 * Delete expired stories (cleanup job)
 * @returns {Promise<number>} Number of deleted stories
 */
exports.deleteExpiredStories = async () => {
    const result = await Story.deleteMany({
        expiresAt: { $lt: new Date() }
    });
    
    return result.deletedCount;
};

/**
 * Get stories near location
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} radius - Radius in meters
 * @param {string} userId - User ID requesting stories
 * @returns {Promise<Array>} List of stories
 */
exports.getNearbyStories = async (lat, lng, radius, userId) => {
    const query = {
        location: {
            $near: {
                $geometry: {
                    type: 'Point',
                    coordinates: [lng, lat]
                },
                $maxDistance: radius
            }
        },
        showOnMap: true,
        isDeleted: false,
        expiresAt: { $gt: new Date() },
        $or: [
            { mapVisibility: 'public' },
            { user: userId }
        ]
    };
    
    // Add logic for 'friends' map visibility if needed
    if (userId) {
        const user = await User.findById(userId).populate('friends');
        if (user && user.friends && user.friends.length > 0) {
            query.$or.push({
                mapVisibility: 'friends',
                user: { $in: user.friends }
            });
        }
    }
    
    const stories = await Story.find(query)
        .limit(50)
        .populate('user', 'handle name avatar')
        .lean();
        
    return stories.map(story => ({
        ...story,
        serviceType: 'story',
        icon: '📱',
        color: '#FF4757'
    }));
};

exports.recordStoryView = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    if (!story || story.isDeleted) return { viewsCount: 0 };
    if (!story.views) story.views = [];
    const alreadyViewed = story.views.some(v => v.user?.toString() === userId);
    if (!alreadyViewed) {
        story.views.push({ user: userId, viewedAt: new Date() });
        story.viewsCount = (story.viewsCount || 0) + 1;
        await story.save().catch(() => {});
    }
    return { viewsCount: story.viewsCount };
};

module.exports = exports;

/**
 * Like a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID liking the story
 * @returns {Promise<number>} Updated likes count
 */
exports.likeStory = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story || story.isDeleted) {
        throw new Error('Story not found');
    }
    
    if (story.likes && story.likes.includes(userId)) {
        throw new Error('You have already liked this story');
    }
    
    await story.addLike(userId);
    
    return story.likesCount;
};

/**
 * Unlike a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID unliking the story
 * @returns {Promise<number>} Updated likes count
 */
exports.unlikeStory = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story) {
        throw new Error('Story not found');
    }
    
    await story.removeLike(userId);
    
    return story.likesCount;
};

/**
 * Reply to a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID replying
 * @param {string} text - Reply text
 * @returns {Promise<number>} Updated replies count
 */
exports.replyToStory = async (storyId, userId, text) => {
    if (!text || text.trim().length === 0) {
        throw new Error('Reply text is required');
    }
    
    const story = await Story.findById(storyId);
    
    if (!story || story.isDeleted) {
        throw new Error('Story not found');
    }
    
    if (!story.allowReplies) {
        throw new Error('Replies are disabled for this story');
    }
    
    await story.addReply(userId, text);
    
    return story.repliesCount;
};

/**
 * Share a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID sharing
 * @returns {Promise<number>} Updated shares count
 */
exports.shareStory = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story || story.isDeleted) {
        throw new Error('Story not found');
    }
    
    if (!story.allowSharing) {
        throw new Error('Sharing is disabled for this story');
    }
    
    await story.share(userId);
    
    return story.sharesCount;
};

/**
 * Archive a story
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID archiving
 * @returns {Promise<void>}
 */
exports.archiveStory = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story) {
        throw new Error('Story not found');
    }
    
    if (story.user.toString() !== userId) {
        throw new Error('You can only archive your own stories');
    }
    
    await story.archive();
};

/**
 * Get story statistics
 * @param {string} storyId - Story ID
 * @param {string} userId - User ID requesting stats
 * @returns {Promise<Object>} Story statistics
 */
exports.getStoryStats = async (storyId, userId) => {
    const story = await Story.findById(storyId);
    
    if (!story || story.isDeleted) {
        throw new Error('Story not found');
    }
    
    if (story.user.toString() !== userId) {
        throw new Error('You can only view your own story statistics');
    }
    
    const stats = await Story.getStoryAnalytics(storyId);
    
    return stats;
};
