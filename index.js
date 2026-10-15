/**
 * WebSocket Chat Application - Modular Backend
 * Main server file with clean architecture
 * 
 * Structure:
 * - Express app setup & middleware (src/app.js)
 * - MongoDB models
 * - Modular routes (src/routes/*)
 * - Socket.IO real-time features
 */

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const logger = require('./src/utils/logger');
const { registerRoutes } = require('./src/routes');
const { upload, uploadAudio, uploadFiles, uploadVlog } = require('./src/config/upload');
const { initializeWebSocket } = require('./src/websocket/index');
const app = require('./src/app');

// ==========================================
// CONFIGURATION & VALIDATION
// ==========================================

// Media Storage Configuration & Validation (Phase 7B.1)
const cloudinary = require('./src/config/cloudinary');
const storageValidation = cloudinary.validateMediaStorageConfig();
if (!storageValidation.valid) {
  logger.warn(`Media storage: ${storageValidation.error} — falling back to local storage.`);
} else {
  logger.info(`Media storage initialized with provider: ${storageValidation.provider}`);
}

// JWT Configuration
if (!process.env.JWT_SECRET) {
  logger.error('FATAL: JWT_SECRET environment variable is not set');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '7d';
const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

// ==========================================
// MONGODB CONNECTION
// ==========================================

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const db = mongoose.connection;
db.on('error', (err) => logger.error('MongoDB connection error', { error: err.message }));
db.once('open', () => {
  logger.info('Connected to MongoDB');
  const chatService = require('./src/services/chatService');
  chatService.initializeChatDeletionRecovery().catch((err) => {
    logger.error('Error during chat deletion recovery:', { error: err.message });
  });
});

// ==========================================
// MONGOOSE MODELS
// ==========================================

// Import all models from the models directory
const models = require('./src/models');
const {
  User,
  Chat,
  Group,
  VoiceChannel,
  Message,
  MissedCall,
  Community,
  Vlog,
  LocalEvent,
  Post,
  FriendRequest,
  Friendship,
  Comment,
  SocialProfile,
  Story,
  Location,
  Notification,
  CallLog
} = models;

// Export models and upload middleware to app.locals for use in routes
app.locals.models = models;
app.locals.upload = upload;
app.locals.uploadFiles = uploadFiles;
app.locals.uploadAudio = uploadAudio;
app.locals.uploadVlog = uploadVlog;

// ==========================================
// STATIC FILE SERVING
// ==========================================

// Static file serving with CORS headers
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/avatars', express.static(path.join(__dirname, 'public/avatars')));

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  const clientDistPath = path.join(__dirname, 'client/dist');
  const fs = require('fs');

  // Check if client/dist exists
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));

    // Catch-all for React app (must be after API routes)
    app.get('*', (req, res) => {
      // Check if index.html exists
      if (fs.existsSync(path.join(clientDistPath, 'index.html'))) {
        res.sendFile(path.join(clientDistPath, 'index.html'));
      } else {
        // Fallback if frontend not built
        res.status(503).json({
          success: false,
          message: 'Frontend not available. API is running at /api',
          apiDocs: '/api'
        });
      }
    });
  }
}

// ==========================================
// REGISTER MODULAR ROUTES
// ==========================================

registerRoutes(app);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// SOCKET.IO SETUP
// ==========================================

const server = app.listen(PORT, '0.0.0.0', () => {
  logger.info(`Server running on port ${PORT} (0.0.0.0)`);
});

// Initialize WebSocket with proper authentication
const io = initializeWebSocket(server);

// Make io available globally (for backward compatibility with services)
global.io = io;

// Initialize SFU (mediasoup) workers — gracefully no-ops if mediasoup is not installed
const sfuService = require('./src/services/sfuService');
sfuService.initialize().then(() => {
  if (sfuService.isAvailable()) {
    logger.info('SFU (mediasoup) initialized — SFU mode active for 3+ participant channels');
  } else {
    logger.info('SFU (mediasoup) not installed — voice channels will use P2P mesh topology');
  }
}).catch((err) => {
  logger.error('SFU initialization error', { error: err.message });
});

logger.info('WebSocket server initialized with JWT authentication');

// Export for testing
module.exports = { app, server, io };

