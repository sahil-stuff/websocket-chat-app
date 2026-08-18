const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');

/**
 * Add comment to post
 * POST /api/posts/:postId/comments
 */
exports.addComment = async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;
        
        if (!content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Comment content is required'
            });
        }
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        // Create comment document
        const comment = await Comment.create({
            post: postId,
            user: userId,
            content: content.trim()
        });
        
        // Add comment reference to post
        post.comments.push(comment._id);
        post.commentCount = (post.commentCount || 0) + 1;
        await post.save();
        
        // Populate user info
        await comment.populate('user', 'handle name avatar');
        
        res.json({
            success: true,
            data: { comment }
        });
    } catch (error) {
        console.error('Error adding comment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add comment',
            error: error.message
        });
    }
};

/**
 * Get comments for post
 * GET /api/posts/:postId/comments
 */
exports.getComments = async (req, res) => {
    try {
        const { postId } = req.params;
        const limit = parseInt(req.query.limit) || 20;
        const skip = parseInt(req.query.skip) || 0;
        
        const post = await Post.findById(postId);
        
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        // Get comments with populated user info and replies
        const comments = await Comment.find({ 
            post: postId,
            isDeleted: { $ne: true } 
        })
            .populate('user', 'handle name avatar')
            .populate({
                path: 'replies',
                match: { isDeleted: false },
                populate: {
                    path: 'user',
                    select: 'handle name avatar'
                }
            })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);
        
        res.json({
            success: true,
            data: { comments }
        });
    } catch (error) {
        console.error('Error getting comments:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get comments',
            error: error.message
        });
    }
};

/**
 * Delete comment
 * DELETE /api/posts/:postId/comments/:commentId
 */
exports.deleteComment = async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const userId = req.user.id;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        const comment = await Comment.findById(commentId);
        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found'
            });
        }
        
        // Check if user owns the comment or the post
        if (comment.user.toString() !== userId && post.author.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this comment'
            });
        }
        
        // Soft delete
        comment.isDeleted = true;
        comment.deletedAt = new Date();
        await comment.save();
        
        // Remove from post's comments array
        post.comments = post.comments.filter(id => id.toString() !== commentId);
        post.commentCount = Math.max(0, (post.commentCount || 0) - 1);
        await post.save();
        
        res.json({
            success: true,
            message: 'Comment deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting comment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete comment',
            error: error.message
        });
    }
};

/**
 * Like/unlike comment
 * POST /api/posts/:postId/comments/:commentId/like
 */
exports.likeComment = async (req, res) => {
    try {
        const { commentId } = req.params;
        const userId = req.user.id;
        
        const comment = await Comment.findById(commentId);
        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found'
            });
        }
        
        // Toggle like
        const likeIndex = comment.likes.findIndex(id => id.toString() === userId.toString());
        if (likeIndex > -1) {
            comment.likes.splice(likeIndex, 1);
        } else {
            comment.likes.push(userId);
        }
        
        await comment.save();
        
        res.json({
            success: true,
            data: {
                liked: likeIndex === -1,
                likeCount: comment.likes.length
            }
        });
    } catch (error) {
        console.error('Error liking comment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to like comment',
            error: error.message
        });
    }
};

/**
 * Reply to comment
 * POST /api/posts/:postId/comments/:commentId/reply
 */
exports.replyToComment = async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;
        
        if (!content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Reply content is required'
            });
        }
        
        const parentComment = await Comment.findById(commentId);
        if (!parentComment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found'
            });
        }
        
        // Create reply as a new comment
        const reply = await Comment.create({
            post: postId,
            user: userId,
            content: content.trim()
        });
        
        // Add reply to parent comment
        parentComment.replies.push(reply._id);
        await parentComment.save();
        
        // Populate user info
        await reply.populate('user', 'handle name avatar');
        
        res.json({
            success: true,
            data: { reply }
        });
    } catch (error) {
        console.error('Error replying to comment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reply to comment',
            error: error.message
        });
    }
};

// Functions are already exported via exports.functionName above
// No need for module.exports
