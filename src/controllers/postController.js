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
        const currentUserHandle = req.user?.handle;
        const currentUserId = req.user?.id || req.user?._id;
        const limit = parseInt(req.query.limit) || 20;
        const skip = parseInt(req.query.skip) || 0;
        
        // Get current user
        const currentUser = await User.findOne({
            $or: [
                ...(currentUserId ? [{ _id: currentUserId }] : []),
                ...(currentUserHandle ? [{ handle: currentUserHandle }] : [])
            ]
        });
        if (!currentUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get blocked user IDs in both directions
        const blockedByMe = currentUser.blockedUsers || [];
        const usersWhoBlockedMeDocs = await User.find({ blockedUsers: currentUser._id }).select('_id').lean();
        const usersWhoBlockedMe = usersWhoBlockedMeDocs.map(u => u._id);
        const allBlockedUserIds = [...blockedByMe, ...usersWhoBlockedMe];
        
        // Get user's friends from SOT
        const friendIds = Array.isArray(currentUser.friends) ? currentUser.friends.map(id => id.toString()) : [];
        
        // Include current user's posts and friends' posts, filtering out blocked users
        const candidateAuthorIds = [currentUser._id, ...friendIds];
        const authorIds = candidateAuthorIds.filter(id => 
            !allBlockedUserIds.some(bId => bId.toString() === id.toString())
        );
        
        // Get posts from friends and self, excluding hidden posts & blocked users
        const hiddenPosts = currentUser.hiddenPosts || [];
        
        // Always include both own/friends/following posts ('public'|'members') AND global public posts
        const posts = await Post.find({
            status: 'published',
            _id: { $nin: hiddenPosts },
            author: { $nin: allBlockedUserIds },
            $or: [
                { author: { $in: authorIds }, visibility: { $in: ['public', 'members'] } },
                { visibility: 'public' }
            ]
        })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .populate('author', 'handle name avatar')
        .lean();
        
        const uidStr = String(currentUser._id || currentUserId || '');
        const enrichedPosts = (posts || []).map((p) => ({
            ...p,
            isLiked: Boolean(uidStr && Array.isArray(p.likes) && p.likes.some((id) => String(id) === uidStr)),
        }));

        res.json({
            success: true,
            data: { posts: enrichedPosts }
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
            const cloudinary = require('../config/cloudinary');
            let uploadedUrl = null;
            if (cloudinary.isCloudinaryConfigured()) {
                uploadedUrl = await cloudinary.uploadFileToCloudinary(req.file, 'websocket_app/posts');
            }
            mediaItems.push({
                type: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
                url: uploadedUrl || ('uploads/' + req.file.filename),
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
        const currentUserHandle = req.user ? req.user.handle : null;
        const currentUserId = req.user ? (req.user.id || req.user._id) : null;
        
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

        // Block check in both directions
        const currentUserData = await User.findOne({
            $or: [
                ...(currentUserId ? [{ _id: currentUserId }] : []),
                ...(currentUserHandle ? [{ handle: currentUserHandle }] : [])
            ]
        });
        if (currentUserData) {
            const isTargetBlockedByMe = currentUserData.blockedUsers?.some(id => id.toString() === targetUser._id.toString());
            const amIBlockedByTarget = targetUser.blockedUsers?.some(id => id.toString() === currentUserData._id.toString());
            if (isTargetBlockedByMe || amIBlockedByTarget) {
                return res.json({ success: true, data: { posts: [] } });
            }
        }
        
        // Privacy check using User.privacySettings.profileVisibility (not nonexistent targetUser.privacy)
        const targetVisibility = targetUser.privacySettings?.profileVisibility || (targetUser.isPrivateAccount ? 'private' : 'public');
        const isSelfView = Boolean(
            (currentUserHandle && targetUser.handle === currentUserHandle) ||
            (currentUserId && targetUser._id.toString() === currentUserId.toString())
        );

        if (targetVisibility === 'private' && !isSelfView) {
            const isFriend = Boolean(
                currentUserData &&
                (
                    (Array.isArray(targetUser.friends) && targetUser.friends.some((fid) => fid.toString() === currentUserData._id.toString())) ||
                    await Friendship.exists({
                        $or: [
                            { user1: currentUserData._id, user2: targetUser._id },
                            { user1: targetUser._id, user2: currentUserData._id }
                        ]
                    })
                )
            );
            if (!isFriend) {
                return res.json({ success: true, data: { posts: [] } });
            }
        }
        
        if (targetVisibility === 'friends' && !isSelfView) {
            const friendship = await Friendship.findOne({
                $or: [
                    { user1: currentUserData?._id || currentUserId, user2: targetUser._id },
                    { user1: targetUser._id, user2: currentUserData?._id || currentUserId }
                ]
            });
            
            if (!friendship) {
                return res.json({ success: true, data: { posts: [] } });
            }
        }
        
        const isSelf = currentUserData?._id && targetUser._id && currentUserData._id.toString() === targetUser._id.toString();
        let query = { 
            author: targetUser._id,
            status: (filter === 'archived' && isSelf) ? 'archived' : { $ne: 'archived' }
        };
        
        if (filter === 'photos') {
            query['media.type'] = 'image';
        } else if (filter === 'videos') {
            query['media.type'] = 'video';
        }
        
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
                _id: targetUser._id,
                handle: targetUser.handle,
                name: targetUser.name,
                avatar: targetUser.avatar || targetUser.photo || null,
                photo: targetUser.avatar || targetUser.photo || null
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
        
        // Broadcast post like event to all connected devices in real time
        const io = req.app.locals.io;
        if (io) {
            io.emit('post:like', {
                postId,
                userId,
                liked: !hasLiked,
                likesCount: post.likeCount,
                likeCount: post.likeCount,
                likes: post.likes
            });
        }

        res.json({ 
            success: true, 
            data: { 
                liked: !hasLiked, 
                likes: post.likeCount,
                likesCount: post.likeCount,
                likeCount: post.likeCount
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
        const userId = req.user?.id || req.user?._id;
        const userHandle = req.user?.handle;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ 
                success: false, 
                message: 'Post not found' 
            });
        }
        
        // Robust author check supporting raw ObjectId, populated Object, and handle matching
        const authorId = post.author?._id ? post.author._id.toString() : post.author?.toString();
        const isAuthor = (authorId === userId?.toString()) || (post.author?.handle === userHandle);
        
        if (!isAuthor && req.user?.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: 'Not authorized to delete this post' 
            });
        }
        
        await Post.findByIdAndDelete(postId);
        
        if (authorId) {
            await User.updateOne({ _id: authorId }, { $inc: { postsCount: -1 } });
        }
        
        // Broadcast socket event in real time
        const io = req.app.locals.io;
        if (io) {
            io.emit('post:deleted', { postId });
        }
        
        return res.json({ 
            success: true, 
            message: 'Post deleted successfully',
            data: { postId }
        });
    } catch (error) {
        logger.error('Error deleting post:', { error: error.message, postId: req.params.postId });
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to delete post',
            error: error.message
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
        const userId = req.user?.id || req.user?._id;
        const userHandle = req.user?.handle;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ 
                success: false, 
                message: 'Post not found' 
            });
        }
        
        const authorId = post.author?._id ? post.author._id.toString() : post.author?.toString();
        const isAuthor = (authorId === userId?.toString()) || (post.author?.handle === userHandle);
        
        if (!isAuthor && req.user?.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: 'Not authorized to archive this post' 
            });
        }
        
        post.status = 'archived';
        await post.save();
        
        const io = req.app.locals.io;
        if (io) {
            io.emit('post:archived', { postId });
        }
        
        return res.json({ 
            success: true, 
            message: 'Post archived successfully',
            data: { postId }
        });
    } catch (error) {
        logger.error('Error archiving post:', { error: error.message, postId: req.params.postId });
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to archive post',
            error: error.message
        });
    }
};

/**
 * Unarchive post
 * PATCH /api/posts/:postId/unarchive
 */
exports.unarchivePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user?.id || req.user?._id;
        const userHandle = req.user?.handle;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ 
                success: false, 
                message: 'Post not found' 
            });
        }
        
        const authorId = post.author?._id ? post.author._id.toString() : post.author?.toString();
        const isAuthor = (authorId === userId?.toString()) || (post.author?.handle === userHandle);
        
        if (!isAuthor && req.user?.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: 'Not authorized to unarchive this post' 
            });
        }
        
        post.status = 'published';
        await post.save();
        
        const io = req.app.locals.io;
        if (io) {
            io.emit('post:unarchived', { postId });
        }
        
        return res.json({ 
            success: true, 
            message: 'Post unarchived successfully',
            data: { postId }
        });
    } catch (error) {
        logger.error('Error unarchiving post:', { error: error.message, postId: req.params.postId });
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to unarchive post',
            error: error.message
        });
    }
};

/**
 * Get user's archived posts
 * GET /api/posts/archived
 */
exports.getArchivedPosts = async (req, res) => {
    try {
        const userId = req.user?.id || req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Authentication required' });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const posts = await Post.find({
            author: userId,
            status: 'archived'
        })
        .populate('author', 'name handle avatar isVerified')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

        const total = await Post.countDocuments({
            author: userId,
            status: 'archived'
        });

        return res.json({
            success: true,
            data: {
                posts,
                total,
                page,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        logger.error('Error fetching archived posts:', { error: error.message });
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch archived posts',
            error: error.message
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
        const userId = req.user?.id || req.user?._id;
        const handle = req.user?.handle;
        
        await User.updateOne(
            { $or: [{ _id: userId }, { handle }] },
            { $addToSet: { hiddenPosts: postId } }
        );
        
        return res.json({ 
            success: true, 
            message: 'Post hidden successfully',
            data: { postId }
        });
    } catch (error) {
        logger.error('Error hiding post:', { error: error.message, postId: req.params.postId });
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to hide post',
            error: error.message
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
        const reporterHandle = req.user?.handle;
        const reporterId = req.user?.id || req.user?._id;
        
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
        
        if (!post.reports) {
            post.reports = [];
        }
        
        const alreadyReported = post.reports.some(
            report => report.reporter === reporterHandle || (report.reporterUser && report.reporterUser.toString() === reporterId?.toString())
        );
        
        if (alreadyReported) {
            return res.status(400).json({
                success: false,
                message: 'You have already reported this post'
            });
        }
        
        post.reports.push({
            reporter: reporterHandle,
            reporterUser: reporterId,
            reason: reason.trim(),
            reportedAt: new Date()
        });
        
        if (!post.moderationFlags) post.moderationFlags = [];
        post.moderationFlags.push({
            type: 'other',
            flaggedBy: reporterId,
            reason: reason.trim(),
            timestamp: new Date()
        });
        post.moderationStatus = 'flagged';
        
        await post.save();
        
        return res.json({
            success: true,
            message: 'Post reported successfully. Our team will review it.',
            data: { postId }
        });
    } catch (error) {
        logger.error('Error reporting post:', { error: error.message, postId: req.params.postId });
        return res.status(500).json({
            success: false,
            message: 'Failed to report post',
            error: error.message
        });
    }
};
