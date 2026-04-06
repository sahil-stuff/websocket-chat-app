/**
 * Multer Upload Configuration
 * 
 * Centralized file upload configurations for avatars, audio, files, and vlogs
 * 
 * @module config/upload
 */

const multer = require('multer');
const path = require('path');

// Avatar uploads
const avatarStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/avatars'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage: avatarStorage });

// Audio uploads
const audioStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/uploads'),
    filename: (req, file, cb) => cb(null, 'audio-' + Date.now() + '.webm')
});
const uploadAudio = multer({
    storage: audioStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('audio/')) {
            cb(null, true);
        } else {
            cb(new Error('Only audio files allowed!'));
        }
    }
});

// General file uploads
const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/uploads'),
    filename: (req, file, cb) => {
        const uniqueName = 'file-' + Date.now() + '-' + Math.random().toString(36).substring(7) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});
const uploadFiles = multer({
    storage: fileStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|mp3|wav|pdf|doc|docx|xls|xlsx|txt|zip|rar/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        cb(mimetype && extname ? null : new Error('File type not supported!'), mimetype && extname);
    }
});

// Vlog uploads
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
const uploadVlog = multer({ storage: vlogStorage });

module.exports = { upload, uploadAudio, uploadFiles, uploadVlog };
