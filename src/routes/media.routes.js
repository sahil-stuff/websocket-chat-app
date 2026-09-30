/**
 * Media Routes
 * 
 * Authenticated endpoints for media gateway
 * 
 * @module routes/media.routes
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticate } = require('../middleware');
const mediaController = require('../controllers/mediaController');

// Multer memory storage configuration for media gateway
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    }
});

// Authenticated upload endpoint
router.post('/upload', authenticate, upload.single('file'), mediaController.uploadMedia);

// Authenticated retrieval endpoint
router.get('/:mediaId', authenticate, mediaController.getMedia);

module.exports = router;
