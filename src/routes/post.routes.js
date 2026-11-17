const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');
const { authenticate } = require('../middleware');

// All routes require authentication
router.use(authenticate);

// Get home feed
router.get('/', postController.getHomeFeed);
router.get('/feed', postController.getHomeFeed);

// Create post (with file upload support via app.locals.uploadFiles or fallback)
router.post('/', 
    (req, res, next) => {
        const uploader = req.app.locals.uploadFiles || req.app.locals.upload;
        if (uploader && typeof uploader.single === 'function') {
            return uploader.single('media')(req, res, next);
        }
        next();
    },
    postController.createPost
);

// Like/unlike post
router.post('/:postId/like', postController.toggleLike);

// Report post
router.post('/:postId/report', postController.reportPost);

// Archive post
router.patch('/:postId/archive', postController.archivePost);

// Unarchive post
router.patch('/:postId/unarchive', postController.unarchivePost);

// Get archived posts (defined before /:handle wildcard)
router.get('/archived', postController.getArchivedPosts);

// Hide post
router.patch('/:postId/hide', postController.hidePost);

// Delete post
router.delete('/:postId', postController.deletePost);

// Comment routes
router.post('/:postId/comments', commentController.addComment);
router.get('/:postId/comments', commentController.getComments);
router.post('/:postId/comments/:commentId/like', commentController.likeComment);
router.post('/:postId/comments/:commentId/reply', commentController.replyToComment);
router.delete('/:postId/comments/:commentId', commentController.deleteComment);

// Get user posts by handle or ID
router.get('/:handle', postController.getUserPosts);

module.exports = router;
