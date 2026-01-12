/**
 * Upload Service
 * 
 * File upload handling for media, avatars, documents
 * Supports local storage and cloud providers
 * 
 * @module services/uploadService
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

// Upload directories
const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const AVATAR_DIR = path.join(UPLOAD_DIR, 'avatars');
const MEDIA_DIR = path.join(UPLOAD_DIR, 'media');
const DOCUMENTS_DIR = path.join(UPLOAD_DIR, 'documents');

// File size limits (in bytes)
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024; // 10MB
const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024; // 20MB

// Allowed file types
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo'];
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg'];
const ALLOWED_DOCUMENT_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];

/**
 * Initialize upload directories
 */
exports.initializeDirectories = async () => {
    const dirs = [UPLOAD_DIR, AVATAR_DIR, MEDIA_DIR, DOCUMENTS_DIR];
    
    for (const dir of dirs) {
        try {
            await fs.access(dir);
        } catch {
            await fs.mkdir(dir, { recursive: true });
        }
    }
};

/**
 * Generate unique filename
 */
const generateFilename = (originalname) => {
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(originalname);
    return `${timestamp}-${random}${ext}`;
};

/**
 * Storage configuration for multer
 */
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let uploadPath = MEDIA_DIR;
        
        if (file.fieldname === 'avatar') {
            uploadPath = AVATAR_DIR;
        } else if (ALLOWED_DOCUMENT_TYPES.includes(file.mimetype)) {
            uploadPath = DOCUMENTS_DIR;
        }
        
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, generateFilename(file.originalname));
    }
});

/**
 * File filter function
 */
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        ...ALLOWED_IMAGE_TYPES,
        ...ALLOWED_VIDEO_TYPES,
        ...ALLOWED_AUDIO_TYPES,
        ...ALLOWED_DOCUMENT_TYPES
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error(`File type ${file.mimetype} not allowed`), false);
    }
};

/**
 * Multer upload middleware
 */
exports.upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE
    }
});

/**
 * Upload avatar
 */
exports.uploadAvatar = multer({
    storage: multer.diskStorage({
        destination: AVATAR_DIR,
        filename: (req, file, cb) => {
            cb(null, generateFilename(file.originalname));
        }
    }),
    fileFilter: (req, file, cb) => {
        if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only images allowed for avatar'), false);
        }
    },
    limits: {
        fileSize: MAX_AVATAR_SIZE
    }
});

/**
 * Upload media (images/videos)
 */
exports.uploadMedia = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowed = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only images and videos allowed'), false);
        }
    },
    limits: {
        fileSize: MAX_VIDEO_SIZE
    }
});

/**
 * Delete file
 */
exports.deleteFile = async (filepath) => {
    try {
        const fullPath = path.join(process.cwd(), filepath);
        await fs.unlink(fullPath);
        return true;
    } catch (error) {
        console.error('Delete file error:', error);
        return false;
    }
};

/**
 * Get file info
 */
exports.getFileInfo = async (filepath) => {
    try {
        const stats = await fs.stat(filepath);
        return {
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime
        };
    } catch (error) {
        throw new Error('File not found');
    }
};

/**
 * Validate file size
 */
exports.validateFileSize = (size, type) => {
    const limits = {
        image: MAX_IMAGE_SIZE,
        video: MAX_VIDEO_SIZE,
        audio: MAX_FILE_SIZE,
        document: MAX_DOCUMENT_SIZE,
        default: MAX_FILE_SIZE
    };

    const limit = limits[type] || limits.default;
    return size <= limit;
};

/**
 * Get file URL
 */
exports.getFileUrl = (filepath) => {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/${filepath}`;
};

/**
 * Process uploaded file
 */
exports.processUpload = (file) => {
    return {
        url: this.getFileUrl(file.path),
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        path: file.path
    };
};
