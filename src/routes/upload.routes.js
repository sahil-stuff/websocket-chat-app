/**
 * Upload Routes
 * Handles file uploads for chat, groups, and audio
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'public/uploads';
    // Ensure directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
  }
});

module.exports = (app) => {
  const { authenticate } = require('../middleware');
  const { uploadAudio, uploadFiles } = require('../config/upload');
  const { useCloudinary } = require('../config/upload');

  // Upload avatar/profile photo
  router.post('/avatar', authenticate, avatarUpload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }

      const cloudinary = require('../config/cloudinary');
      let fileUrl = null;
      if (cloudinary.isCloudinaryConfigured()) {
        fileUrl = await cloudinary.uploadFileToCloudinary(req.file, 'websocket_app/avatars');
      }
      if (!fileUrl) {
        fileUrl = useCloudinary ? req.file.path : `/uploads/${req.file.filename}`;
      }
      
      res.json({
        success: true,
        data: {
          url: fileUrl,
          filename: req.file.filename,
          size: req.file.size
        },
        message: 'File uploaded successfully'
      });
    } catch (err) {
      console.error('Error uploading avatar:', err);
      res.status(500).json({ success: false, message: 'Error uploading file', error: err.message });
    }
  });

  // Upload audio file
  router.post('/upload-audio', authenticate, uploadAudio.single('audio'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No audio file uploaded' });
      }

      const audioPath = useCloudinary ? req.file.path : 'uploads/' + req.file.filename;
      
      res.json({
        success: true,
        audioPath: audioPath,
        duration: req.body.duration || 0,
        message: 'Audio uploaded successfully'
      });
    } catch (err) {
      console.error('Error uploading audio:', err);
      res.status(500).json({ success: false, message: 'Error uploading audio', error: err.message });
    }
  });

  // Upload file attachments for private chat
  router.post('/upload-chat-files', authenticate, uploadFiles.array('files', 10), async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
      }
      
      const files = req.files.map(file => ({
        name: file.originalname,
        size: file.size,
        path: useCloudinary ? file.path : 'uploads/' + file.filename,
        type: file.mimetype,
        isTransient: true,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      }));
      
      res.json({ 
        success: true, 
        files: files,
        isTransientBuffer: true,
        message: `${files.length} transient file(s) uploaded for delivery`
      });
    } catch (err) {
      console.error('Error uploading files:', err);
      res.status(500).json({ success: false, message: 'Error uploading files', error: err.message });
    }
  });

  // Upload file attachments for group chat
  router.post('/upload-group-files', authenticate, uploadFiles.array('files', 10), async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
      }
      
      const files = req.files.map(file => ({
        name: file.originalname,
        size: file.size,
        path: useCloudinary ? file.path : 'uploads/' + file.filename,
        type: file.mimetype
      }));
      
      res.json({ 
        success: true, 
        files: files,
        message: `${files.length} file(s) uploaded successfully`
      });
    } catch (err) {
      console.error('Error uploading group files:', err);
      res.status(500).json({ success: false, message: 'Error uploading files', error: err.message });
    }
  });

  // General single file upload (Phase 2 - Cloud Media Storage preparation)
  const singleFileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = 'uploads';
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  });

  const singleFileUpload = multer({ 
    storage: singleFileStorage,
    limits: { fileSize: 20 * 1024 * 1024 } // 20MB limit
  });

  router.post('/', authenticate, singleFileUpload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }

      const cloudinary = require('../config/cloudinary');
      let fileUrl = null;
      if (cloudinary.isCloudinaryConfigured()) {
        fileUrl = await cloudinary.uploadFileToCloudinary(req.file, 'websocket_app/uploads');
      }
      if (!fileUrl) {
        const rawProtocol = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : req.protocol) || 'https';
        const protocol = rawProtocol.includes('https') ? 'https' : (req.get('host')?.includes('onrender.com') ? 'https' : rawProtocol);
        const host = req.get('host') || 'localhost:4000';
        fileUrl = useCloudinary ? req.file.path : `${protocol}://${host}/uploads/${req.file.filename}`;
      }
      
      res.json({
        success: true,
        url: fileUrl,
        fileUrl: fileUrl,
        data: {
          url: fileUrl,
          filename: req.file.filename,
          size: req.file.size,
          mimetype: req.file.mimetype
        },
        message: 'File uploaded successfully'
      });
    } catch (err) {
      console.error('Error uploading file:', err);
      res.status(500).json({ success: false, message: 'Error uploading file', error: err.message });
    }
  });

  return router;
};
