const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const { authenticate } = require('../middleware');

// All routes require authentication
router.use(authenticate);

// Get home feed
router.get('/feed', postController.getHomeFeed);

// Create post (with file upload support via app.locals.uploadFiles)
router.post('/', 
    (req, res, next) => req.app.locals.uploadFiles.single('media')(req, res, next),
    postController.createPost
);

// Get user posts
router.get('/:handle', postController.getUserPosts);

// Like/unlike post
router.post('/:postId/like', postController.toggleLike);

// Delete post
router.delete('/:postId', postController.deletePost);

// Archive post
router.patch('/:postId/archive', postController.archivePost);

// Hide post
router.patch('/:postId/hide', postController.hidePost);

module.exports = router;
