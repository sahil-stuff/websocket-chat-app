/**
 * Story Routes
 * 
 * Story creation and viewing endpoints
 * 
 * @module routes/story
 */

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const storyController = require('../controllers/storyController');
const { authenticate, optionalAuth, validate, storyLimiter } = require('../middleware');

// Get active stories
router.get('/',
    optionalAuth,
    storyController.getActiveStories
);

// Get friends' stories
router.get('/friends',
    authenticate,
    storyController.getFriendsStories
);

// Get user's stories
router.get('/user/:userId',
    optionalAuth,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    storyController.getUserStories
);

// Create story
router.post('/',
    authenticate,
    storyLimiter,
    [
        body('type').isIn(['image', 'video', 'text']).withMessage('Invalid story type'),
        body('mediaUrl').optional().isURL().withMessage('Invalid media URL'),
        body('caption').optional().isLength({ max: 500 }).withMessage('Caption too long')
    ],
    validate,
    storyController.createStory
);

// Get story by ID
router.get('/:storyId',
    optionalAuth,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.getStoryById
);

// Like story
router.post('/:storyId/like',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.likeStory
);

// Unlike story
router.delete('/:storyId/like',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.unlikeStory
);

// Reply to story
router.post('/:storyId/reply',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID'),
        body('text').optional().trim().isLength({ max: 500 }),
        body('message').optional().trim().isLength({ max: 500 }),
        body().custom((value, { req }) => {
            if (!req.body.text && !req.body.message) {
                throw new Error('Either text or message is required');
            }
            return true;
        })
    ],
    validate,
    storyController.replyToStory
);

// Share story
router.post('/:storyId/share',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.shareStory
);

// Archive story
router.post('/:storyId/archive',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.archiveStory
);

// Delete story
router.delete('/:storyId',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.deleteStory
);

// Get story views
router.get('/:storyId/views',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.getStoryViews
);

// Get story stats
router.get('/:storyId/stats',
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.getStoryStats
);

module.exports = router;
