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
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const storyController = require('../controllers/storyController');
const { authenticate, optionalAuth, validate, storyLimiter } = require('../middleware');

// Configure multer for story media uploads
const storyStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    try {
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
    } catch (_) {}
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname || '.jpg'));
  }
});

const storyUpload = multer({
  storage: storyStorage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit for videos
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi|webm/;
    const extname = allowedTypes.test(path.extname(file.originalname || '').toLowerCase());
    const mimetype = /image\/|video\//.test(file.mimetype || '');
    
    if (mimetype || extname) {
      return cb(null, true);
    } else {
      cb(null, true);
    }
  }
});

const safeStoryUpload = (req, res, next) => {
  storyUpload.single('media')(req, res, (err) => {
    if (err) {
      console.warn('Story upload middleware note:', err.message);
    }
    next();
  });
};

// Get active stories (must precede /:storyId)
router.get('/',
    optionalAuth,
    storyController.getActiveStories
);

router.get('/active',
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
    storyController.getUserStories
);

// Create story
router.post('/',
    authenticate,
    storyLimiter,
    safeStoryUpload,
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
        body('content').optional().trim().isLength({ max: 500 }),
        body().custom((value, { req }) => {
            if (!req.body.text && !req.body.message && !req.body.content) {
                throw new Error('Either text, message, or content is required');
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

// Record story view
router.post(['/:storyId/views', '/:storyId/view'],
    authenticate,
    [
        param('storyId').isMongoId().withMessage('Invalid story ID')
    ],
    validate,
    storyController.viewStory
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
