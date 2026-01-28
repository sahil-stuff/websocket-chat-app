/**
 * Upload Routes
 * Handles file uploads for chat, groups, and audio
 */

const express = require('express');
const router = express.Router();

module.exports = (app) => {
  const authenticate = app.locals.authenticate;
  const uploadAudio = app.locals.uploadAudio;
  const uploadFiles = app.locals.uploadFiles;

  // Upload audio file
  router.post('/upload-audio', authenticate, uploadAudio.single('audio'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No audio file uploaded' });
      }

      const audioPath = 'uploads/' + req.file.filename;
      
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
        path: 'uploads/' + file.filename,
        type: file.mimetype
      }));
      
      res.json({ 
        success: true, 
        files: files,
        message: `${files.length} file(s) uploaded successfully`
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
        path: 'uploads/' + file.filename,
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

  return router;
};
