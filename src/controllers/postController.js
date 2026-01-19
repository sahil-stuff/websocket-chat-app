const Post = require('../models/Post');
const User = require('../models/User');
const Friendship = require('../models/Friendship');

/**
 * Create new post
 * POST /api/posts
 */
exports.createPost = async (req, res) => {
    try {
        const { content, privacy } = req.body;
        const authorHandle = req.user.handle;
        
        if (!content && !req.file) {
            return res.status(400).json({ 
                success: false, 
                message: 'Content or media is required' 
            });
        }
        
        // Get author's ObjectId from handle
        const author = await User.findOne({ handle: authorHandle });
        if (!author) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const postData = {
            author: author._id,
            content: content || '',
            privacy: privacy || 'public'
        };
        
        if (req.file) {
            postData.media = {
                type: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
                path: 'uploads/' + req.file.filename,
                originalName: req.file.originalname
            };
        }
        
        const post = new Post(postData);
        await post.save();
        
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
        
        const targetUser = await User.findOne({ handle });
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
