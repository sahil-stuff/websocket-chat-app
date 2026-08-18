/**
 * Multer Upload Configuration
 * 
 * Centralized file upload configurations for avatars, audio, files, and vlogs
 * 
 * @module config/upload
 */

const multer = require('multer');
const path = require('path');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('./cloudinary');

const useCloudinary = !!(process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME);

// --- CLOUDINARY STORAGE CONFIGURATIONS ---
const cloudAvatarStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'avatars',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
        transformation: [{ width: 500, height: 500, crop: 'limit' }]
    }
});

const cloudAudioStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'audio',
        resource_type: 'video', // Cloudinary treats audio as video resource type
        allowed_formats: ['webm', 'mp3', 'wav', 'm4a', 'ogg']
    }
});

const cloudFileStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'uploads',
        resource_type: 'auto'
    }
});

const cloudVlogStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'vlogs',
        resource_type: 'video',
        allowed_formats: ['mp4', 'mov', 'avi', 'webm']
    }
});

// --- LOCAL DISK STORAGE CONFIGURATIONS ---
const avatarStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/avatars'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});

const audioStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/uploads'),
    filename: (req, file, cb) => cb(null, 'audio-' + Date.now() + '.webm')
});

const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/uploads'),
    filename: (req, file, cb) => {
        const uniqueName = 'file-' + Date.now() + '-' + Math.random().toString(36).substring(7) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const vlogStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = file.fieldname === 'video' ? 'public/vlogs' : 'public/vlog-thumbs';
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const prefix = file.fieldname === 'video' ? 'vlog-' : 'thumb-';
        cb(null, prefix + Date.now() + path.extname(file.originalname));
    }
});

// --- MULTER INSTANCES ---
const upload = multer({ storage: useCloudinary ? cloudAvatarStorage : avatarStorage });

const uploadAudio = multer({
    storage: useCloudinary ? cloudAudioStorage : audioStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('audio/') || file.mimetype.includes('webm') || file.mimetype.includes('mp4')) {
            cb(null, true);
        } else {
            cb(new Error('Only audio files allowed!'));
        }
    }
});

const uploadFiles = multer({
    storage: useCloudinary ? cloudFileStorage : fileStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|mp3|wav|pdf|doc|docx|xls|xlsx|txt|zip|rar/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        cb(mimetype && extname ? null : new Error('File type not supported!'), mimetype && extname);
    }
});

const uploadVlog = multer({ storage: useCloudinary ? cloudVlogStorage : vlogStorage });

module.exports = { upload, uploadAudio, uploadFiles, uploadVlog, useCloudinary };
