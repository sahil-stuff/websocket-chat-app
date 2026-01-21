const Post = require('../models/Post');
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
        
        // Add comment
        const comment = {
            user: userId,
            content: content.trim(),
            createdAt: new Date()
        };
        
        post.comments.push(comment);
        post.commentCount = (post.commentCount || 0) + 1;
        await post.save();
        
        // Populate user info
        await post.populate('comments.user', 'handle name avatar');
        
        const addedComment = post.comments[post.comments.length - 1];
        
        res.json({
            success: true,
            data: { comment: addedComment }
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
        
        const post = await Post.findById(postId)
            .populate('comments.user', 'handle name avatar')
            .select('comments');
        
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        const comments = post.comments
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(skip, skip + limit);
        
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
        
        const comment = post.comments.id(commentId);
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
        
        comment.remove();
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

// Functions are already exported via exports.functionName above
// No need for module.exports
