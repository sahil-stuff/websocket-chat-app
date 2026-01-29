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
    const { mediaUrl, type, caption, privacy, allowedUsers, duration } = storyData;
    
    if (!mediaUrl) {
        throw new Error('Media URL is required');
    }
    
    const story = await Story.create({
        user: userId,
        mediaUrl,
        type: type || 'image',
        caption,
        privacy: privacy || 'public',
        allowedUsers: privacy === 'custom' ? allowedUsers : [],
        duration: duration || 24,
        expiresAt: new Date(Date.now() + (duration || 24) * 60 * 60 * 1000)
    });
    
    await story.populate('user', 'handle name avatar');
    
    return story;
};

/**
 * Get stories for a user's feed
 * @param {string} userId - User ID requesting stories
 * @returns {Promise<Array>} Array of stories
 */
exports.getStories = async (userId) => {
    const user = await User.findById(userId).populate('friends');
    const friendIds = user.friends || [];
    
    // Get stories from friends and public stories
    const stories = await Story.find({
        $and: [
            { expiresAt: { $gt: new Date() } },
            {
                $or: [
                    { user: { $in: friendIds }, privacy: { $in: ['public', 'friends'] } },
                    { user: userId },
                    { privacy: 'public' },
                    { privacy: 'custom', allowedUsers: userId }
                ]
            }
        ]
    })
    .populate('user', 'handle name avatar')
    .sort({ createdAt: -1 });
    
    return stories;
};

/**
 * Get user's own stories
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of user's stories
 */
exports.getUserStories = async (userId) => {
    const stories = await Story.find({
        user: userId,
        expiresAt: { $gt: new Date() }
    })
    .populate('user', 'handle name avatar')
    .sort({ createdAt: -1 });
    
    return stories;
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
        throw new Error('Story not found');
    }
    
    // Check if expired
    if (story.expiresAt < new Date()) {
        throw new Error('Story has expired');
    }
    
    // Check privacy
    if (story.privacy === 'private' && !story.user._id.equals(userId)) {
        throw new Error('Access denied');
    }
    
    if (story.privacy === 'custom' && !story.allowedUsers.includes(userId) && !story.user._id.equals(userId)) {
        throw new Error('Access denied');
    }
    
    // Add view
    if (!story.user._id.equals(userId)) {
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
    
    await story.deleteOne();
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
 * @returns {Promise<Array>} Array of views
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
    
    return story.views;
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

module.exports = exports;
