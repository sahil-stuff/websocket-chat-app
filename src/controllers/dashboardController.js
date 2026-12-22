/**
 * Dashboard Controller
 * 
 * Handles dashboard statistics and data endpoints
 * Used for home page stats, trending content, etc.
 */

const { User, Community, VoiceChannel, Post, Vlog } = require('../models');

const { toPublicUserDTO } = require('../dtos/PublicUserDTO');

/**
 * Get online users
 * Returns list of users currently online
 */
const getOnlineUsers = async (req, res) => {
  try {
    // Get users with isOnline = true who haven't disabled showOnlineStatus
    const onlineUsers = await User.find({
      isOnline: true,
      'privacySettings.showOnlineStatus': { $ne: false }
    })
      .select('_id handle name avatar bio isVerified isOnline lastSeen lastActive followers followersCount following followingCount friends privacySettings isPrivateAccount createdAt')
      .limit(100);

    const sanitizedUsers = onlineUsers.map(user => toPublicUserDTO(user));

    return res.status(200).json({
      success: true,
      users: sanitizedUsers,
      count: sanitizedUsers.length
    });
  } catch (error) {
    console.error('❌ Error fetching online users:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching online users',
      error: error.message
    });
  }
};

/**
 * Get voice channels
 * Returns all available voice channels
 */
const getVoiceChannels = async (req, res) => {
  try {
    const channels = await VoiceChannel.find({ active: true })
      .select('_id name description memberCount isActive createdAt')
      .limit(20)
      .sort({ memberCount: -1 });

    return res.status(200).json({
      success: true,
      channels: channels,
      count: channels.length
    });
  } catch (error) {
    console.error('❌ Error fetching voice channels:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching voice channels',
      error: error.message
    });
  }
};

/**
 * Get trending posts
 * Returns trending/popular posts
 */
const getTrendingPosts = async (req, res) => {
  try {
    const posts = await Post.find({ 
      status: 'published',
      isDeleted: false,
      visibility: { $in: ['public', 'members'] }
    })
      .populate('author', '_id handle name avatar')
      .select('_id title content media likeCount commentCount author createdAt publishedAt')
      .limit(10)
      .sort({ likeCount: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      posts: posts,
      count: posts.length
    });
  } catch (error) {
    console.error('❌ Error fetching trending posts:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching trending posts',
      error: error.message
    });
  }
};

module.exports = {
  getOnlineUsers,
  getVoiceChannels,
  getTrendingPosts
};
