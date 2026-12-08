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
const { upload, uploadAudio, uploadFiles, uploadVlog } = require('./src/config/upload');
const { initializeWebSocket } = require('./src/websocket/index');
const redisConfig = require('./src/config/redis');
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

const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

// ==========================================
// MONGOOSE MODELS & LOCALS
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

// Health check endpoint (also registered on API routers)
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    redis: redisConfig.isRedisConnected()
  });
});

let server = null;
let io = null;

/**
 * Start the application server and all backing services in strict dependency order:
 * 1. Validate mandatory configuration (JWT_SECRET, RATE_LIMIT_SECRET)
 * 2. Connect to MongoDB (awaited)
 * 3. Connect to Redis (awaited, fail-closed if unavailable)
 * 4. HTTP Server listening (only after DB + Redis are ready)
 * 5. Socket.IO & SFU initialization
 */
async function startServer(customPort = null) {
  const listenPort = customPort !== null ? customPort : PORT;

  // 1. Mandatory Security Environment Validation
  if (!process.env.JWT_SECRET) {
    logger.error('FATAL: JWT_SECRET environment variable is not set');
    throw new Error('FATAL: JWT_SECRET environment variable is not set');
  }

  const rateLimitSecret = process.env.RATE_LIMIT_SECRET;
  if (!rateLimitSecret || rateLimitSecret.trim().length < 16) {
    const rateLimitSecretErr = new Error(
      'FATAL: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters. Rate limiting cannot initialize without an HMAC secret.'
    );
    logger.error(rateLimitSecretErr.message);
    throw rateLimitSecretErr;
  }

  // 2. Connect to MongoDB (if not already connected by test harness)
  if (mongoose.connection.readyState === 0) {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    logger.info('Connected to MongoDB');
  }

  // Background chat deletion recovery
  try {
    const chatService = require('./src/services/chatService');
    if (chatService && typeof chatService.initializeChatDeletionRecovery === 'function') {
      await chatService.initializeChatDeletionRecovery();
    }
  } catch (err) {
    logger.error('Error during chat deletion recovery:', { error: err.message });
  }

  // 3. Connect to Redis (MANDATORY FOR RATE LIMITING & SECURITY)
  logger.info('Connecting to Redis for distributed rate limiting...');
  await redisConfig.connectRedis();
  if (!redisConfig.isRedisConnected()) {
    const redisErr = new Error('FATAL: Redis connection failed or client is not ready. Rate limiting and security services require Redis.');
    logger.error(redisErr.message);
    throw redisErr;
  }
  logger.info('Connected to Redis — Distributed rate limiting active and ready');

  // 4. HTTP Server Listening
  await new Promise((resolve, reject) => {
    server = app.listen(listenPort, '0.0.0.0', () => {
      logger.info(`Server running on port ${listenPort} (0.0.0.0)`);
      resolve(server);
    });
    server.once('error', (err) => {
      logger.error('Server listen error:', { error: err.message });
      reject(err);
    });
  });

  // 5. Initialize WebSockets with authentication
  io = initializeWebSocket(server);
  global.io = io;
  logger.info('WebSocket server initialized with JWT authentication');

  // 6. Initialize SFU (mediasoup) workers
  try {
    const sfuService = require('./src/services/sfuService');
    await sfuService.initialize();
    if (sfuService.isAvailable()) {
      logger.info('SFU (mediasoup) initialized — SFU mode active for 3+ participant channels');
    } else {
      logger.info('SFU (mediasoup) not installed — voice channels will use P2P mesh topology');
    }
  } catch (err) {
    logger.error('SFU initialization error', { error: err.message });
  }

  try {
    const locationPersistenceWorker = require('./src/services/locationPersistenceWorker');
    const mapOutboxWorker = require('./src/services/mapOutboxWorker');
    locationPersistenceWorker.start();
    mapOutboxWorker.start();
  } catch (err) {
    logger.warn('Alive Map worker startup warning', { error: err.message });
  }

  return { app, server, io };
}

/**
 * Gracefully shut down the HTTP server, Socket.IO, Redis, and MongoDB connections
 */
async function shutdownServer(closeDatabase = (process.env.NODE_ENV !== 'test')) {
  logger.info('Gracefully shutting down server...');

  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }

  if (io) {
    if (typeof io.close === 'function') {
      io.close();
    }
    io = null;
    global.io = null;
  }

  try {
    const locationPersistenceWorker = require('./src/services/locationPersistenceWorker');
    const mapOutboxWorker = require('./src/services/mapOutboxWorker');
    await Promise.all([
      locationPersistenceWorker.drainAndStop(5000),
      mapOutboxWorker.drainAndStop(5000),
    ]);
  } catch (err) {
    logger.warn('Alive Map worker drain warning', { error: err.message });
  }

  await redisConfig.disconnectRedis();

  if (closeDatabase && mongoose.connection && mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }

  logger.info('Server and all connections closed gracefully');
}

// Graceful shutdown listeners for process signals
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Starting graceful shutdown...');
  await shutdownServer();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received. Starting graceful shutdown...');
  await shutdownServer();
  process.exit(0);
});

// Auto-start when executed as the main application script
if (require.main === module) {
  startServer().catch((err) => {
    logger.error('Application startup aborted due to critical error:', { error: err.message });
    process.exit(1);
  });
}

module.exports = { app, server, io, startServer, shutdownServer };
