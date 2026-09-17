const Post = require('../models/Post');
const User = require('../models/User');
const Friendship = require('../models/Friendship');
const logger = require('../utils/logger');

/**
 * Get home feed posts
 * GET /api/posts/feed
 */
exports.getHomeFeed = async (req, res) => {
    try {
        const currentUserHandle = req.user.handle;
        const limit = parseInt(req.query.limit) || 20;
        const skip = parseInt(req.query.skip) || 0;
        
        // Get current user
        const currentUser = await User.findOne({ handle: currentUserHandle });
        if (!currentUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Get user's friends using ObjectId instead of handle
        const friendships = await Friendship.find({
            $or: [
                { user1: currentUser._id },
                { user2: currentUser._id }
            ]
        }).populate('user1', '_id handle name photo')
          .populate('user2', '_id handle name photo');
        
        // Extract friend IDs
        const friendIds = friendships.map(f => {
            // Return the friend's ID (not the current user's ID)
            if (f.user1._id.equals(currentUser._id)) {
                return f.user2._id;
            } else {
                return f.user1._id;
            }
        });
        
        // Include current user's posts and friends' posts
        const authorIds = [currentUser._id, ...friendIds];
        
        // Get posts from friends and self, excluding hidden posts
        const hiddenPosts = currentUser.hiddenPosts || [];
        
        let posts = await Post.find({
            author: { $in: authorIds },
            status: 'published',
            _id: { $nin: hiddenPosts },
            visibility: { $in: ['public', 'members'] }
        })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .populate('author', 'handle name photo avatar')
        .lean();

        // Fallback: If no posts from self/friends, return all public published community posts
        if (!posts || posts.length === 0) {
            posts = await Post.find({
                status: 'published',
                _id: { $nin: hiddenPosts },
                visibility: 'public'
            })
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip)
            .populate('author', 'handle name photo')
            .lean();
        }
        
        res.json({
            success: true,
            data: { posts }
        });
    } catch (error) {
        logger.error('Error getting home feed', { 
            error: error.message,
            stack: error.stack,
            userHandle: req.user?.handle
        });
        res.status(500).json({
            success: false,
            message: 'Failed to get home feed',
            error: error.message
        });
    }
};

/**
 * Create new post
 * POST /api/posts
 */
exports.createPost = async (req, res) => {
    try {
        const { content, privacy, mediaUrl, mediaType, media } = req.body;
        const authorHandle = req.user?.handle;
        const userId = req.user?.id || req.user?._id;
        
        if ((!content || !content.trim()) && !req.file && !mediaUrl && (!media || media.length === 0)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Content or media is required' 
            });
        }
        
        // Get author's ObjectId from user ID or handle
        const author = await User.findOne({
            $or: [
                ...(userId ? [{ _id: userId }] : []),
                ...(authorHandle ? [{ handle: authorHandle }] : [])
            ]
        });
        if (!author) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        let mediaItems = [];
        
        if (req.file) {
            mediaItems.push({
                type: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
                url: 'uploads/' + req.file.filename,
                originalName: req.file.originalname
            });
        } else if (Array.isArray(media) && media.length > 0) {
            mediaItems = media.map(m => typeof m === 'string' ? { type: 'image', url: m } : m);
        } else if (mediaUrl) {
            let cleanUrl = mediaUrl;
            if (cleanUrl.includes('uploads/')) {
                const idx = cleanUrl.indexOf('uploads/');
                cleanUrl = cleanUrl.substring(idx);
            }
            const isVideo = mediaType === 'video' || !!cleanUrl.match(/\.(mp4|mov|webm|avi|mkv)$/i);
            mediaItems.push({
                type: isVideo ? 'video' : 'image',
                url: cleanUrl
            });
        }
        
        const postType = mediaItems.length > 0 ? mediaItems[0].type : 'text';

        const postData = {
            author: author._id,
            content: content ? content.trim() : '',
            type: postType,
            media: mediaItems,
            visibility: privacy || 'public'
        };
        
        const post = new Post(postData);
        await post.save();
        
        // Populate author info for immediate return
        await post.populate('author', 'handle name photo avatar');
        
        // Update user's posts count
        await User.updateOne({ _id: author._id }, { $inc: { postsCount: 1 } });
        
        res.json({ 
            success: true, 
            data: { post } 
        });
    } catch (error) {
        console.error('Error creating post:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to create post', 
            error: error.message 
        });
    }
};

/**
 * Get user posts
 * GET /api/posts/:handle
 */
exports.getUserPosts = async (req, res) => {
    try {
        const { handle } = req.params;
        const { filter } = req.query;
        const currentUser = req.user ? req.user.handle : null;
        
        const mongoose = require('mongoose');
        const isObjectId = mongoose.Types.ObjectId.isValid(handle);
        const targetUser = await User.findOne({
            $or: [
                { handle },
                ...(isObjectId ? [{ _id: handle }] : [])
            ]
        });
        if (!targetUser) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        // Privacy check
        if (targetUser.privacy === 'private' && handle !== currentUser) {
            return res.json({ success: true, data: { posts: [] } });
        }
        
        if (targetUser.privacy === 'friends' && handle !== currentUser) {
            const friendship = await Friendship.findOne({
                $or: [
                    { user1: currentUser, user2: handle },
                    { user1: handle, user2: currentUser }
                ]
            });
            
            if (!friendship) {
                return res.json({ success: true, data: { posts: [] } });
            }
        }
        
        let query = { 
            author: targetUser._id,
            status: { $ne: 'archived' }
        };
        
        if (filter === 'photos') {
            query['media.type'] = 'image';
        } else if (filter === 'videos') {
            query['media.type'] = 'video';
        }
        
        const currentUserData = await User.findOne({ handle: currentUser });
        const hiddenPosts = currentUserData?.hiddenPosts || [];
        
        if (hiddenPosts.length > 0) {
            query._id = { $nin: hiddenPosts };
        }
        
        const posts = await Post.find(query)
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();
        
        const postsWithAuthor = posts.map(post => ({
            ...post,
            author: {
                handle: targetUser.handle,
                name: targetUser.name,
                photo: targetUser.photo
            }
        }));
        
        res.json({ 
            success: true, 
            data: { posts: postsWithAuthor } 
        });
    } catch (error) {
        console.error('Error getting posts:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get posts', 
            error: error.message 
        });
    }
};

/**
 * Like/unlike post
 * POST /api/posts/:postId/like
 */
exports.toggleLike = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ 
                success: false, 
                message: 'Post not found' 
            });
        }
        
        // Check if user has already liked using ObjectId comparison
        const hasLiked = post.likes?.some(likeId => likeId.toString() === userId);
        
        if (hasLiked) {
            // Remove like
            post.likes = post.likes.filter(likeId => likeId.toString() !== userId);
            post.likeCount = Math.max(0, (post.likeCount || 0) - 1);
        } else {
            // Add like
            if (!post.likes) post.likes = [];
            post.likes.push(userId);
            post.likeCount = (post.likeCount || 0) + 1;
        }
        
        await post.save();
        
        res.json({ 
            success: true, 
            data: { 
                liked: !hasLiked, 
                likes: post.likeCount 
            } 
        });
    } catch (error) {
        console.error('Error toggling like:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to toggle like',
            error: error.message
        });
    }
};

/**
 * Delete post
 * DELETE /api/posts/:postId
 */
exports.deletePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ 
                success: false, 
                message: 'Post not found' 
            });
        }
        
        // Compare ObjectIds properly (userId is already a string from middleware)
        if (post.author.toString() !== userId) {
            return res.status(403).json({ 
                success: false, 
                message: 'Not authorized to delete this post' 
            });
        }
        
        await Post.findByIdAndDelete(postId);
        await User.updateOne({ _id: userId }, { $inc: { postsCount: -1 } });
        
        res.json({ 
            success: true, 
            message: 'Post deleted successfully' 
        });
    } catch (error) {
        console.error('Error deleting post:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to delete post' 
        });
    }
};

/**
 * Archive post
 * PATCH /api/posts/:postId/archive
 */
exports.archivePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ 
                success: false, 
                message: 'Post not found' 
            });
        }
        
        // Compare ObjectIds properly (userId is already a string from middleware)
        if (post.author.toString() !== userId) {
            return res.status(403).json({ 
                success: false, 
                message: 'Not authorized to archive this post' 
            });
        }
        
        post.status = 'archived';
        await post.save();
        
        res.json({ 
            success: true, 
            message: 'Post archived successfully' 
        });
    } catch (error) {
        console.error('Error archiving post:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to archive post' 
        });
    }
};

/**
 * Hide post
 * PATCH /api/posts/:postId/hide
 */
exports.hidePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const handle = req.user.handle;
        
        await User.updateOne(
            { handle },
            { $addToSet: { hiddenPosts: postId } }
        );
        
        res.json({ 
            success: true, 
            message: 'Post hidden successfully' 
        });
    } catch (error) {
        console.error('Error hiding post:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to hide post' 
        });
    }
};

/**
 * Report post
 * POST /api/posts/:postId/report
 */
exports.reportPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { reason } = req.body;
        const reporterHandle = req.user.handle;
        
        if (!reason || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Report reason is required'
            });
        }
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        // Initialize reports array if it doesn't exist
        if (!post.reports) {
            post.reports = [];
        }
        
        // Check if user already reported this post
        const alreadyReported = post.reports.some(
            report => report.reporter === reporterHandle
        );
        
        if (alreadyReported) {
            return res.status(400).json({
                success: false,
                message: 'You have already reported this post'
            });
        }
        
        // Add report
        post.reports.push({
            reporter: reporterHandle,
            reason: reason.trim(),
            reportedAt: new Date()
        });
        
        await post.save();
        
        res.json({
            success: true,
            message: 'Post reported successfully. Our team will review it.'
        });
    } catch (error) {
        console.error('Error reporting post:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to report post'
        });
    }
};
