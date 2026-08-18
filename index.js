/**
 * WebSocket Chat Application - Modular Backend
 * Main server file with clean architecture
 * 
 * Structure:
 * - Express app setup & middleware
 * - MongoDB models
 * - Modular routes (src/routes/*)
 * - Socket.IO real-time features
 */

require('dotenv').config();
const express = require('express');
const app = express();
const socket = require('socket.io');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const { registerRoutes } = require('./src/routes');
const { upload, uploadAudio, uploadFiles, uploadVlog } = require('./src/config/upload');
const logger = require('./src/utils/logger');

// ==========================================
// CONFIGURATION & VALIDATION
// ==========================================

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
// MIDDLEWARE SETUP
// ==========================================

// CORS - Allow localhost, ngrok, Render, and Vercel domains
app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
    /^https:\/\/[a-z0-9-]+\.ngrok-free\.app$/,
    /^https:\/\/[a-z0-9\-]+\.trycloudflare\.com$/,
    /^https:\/\/[a-z0-9-]+\.onrender\.com$/,
    /^https:\/\/[a-z0-9-]+(-[a-z0-9]+)*\.vercel\.app$/
  ],
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH', 'OPTIONS'],
  credentials: true
}));

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "data:", "blob:", "https:", "http:"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      fontSrc: ["'self'", "data:", "https:", "http:"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// HTTPS redirect for production
app.use((req, res, next) => {
  if (req.headers['x-forwarded-proto'] === 'http') {
    return res.redirect('https://' + req.headers.host + req.url);
  }
  next();
});

// Body parsers with size limits
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Request Logger (Added to visually confirm mobile app API requests)
app.use((req, res, next) => {
  logger.info(`[HTTP] ${req.method} ${req.url}`);
  next();
});

// Static file serving with CORS headers
app.use('/uploads', cors(), express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', cors(), express.static(path.join(__dirname, 'public/uploads')));
app.use('/avatars', cors(), express.static(path.join(__dirname, 'public/avatars')));

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  const clientDistPath = path.join(__dirname, 'client/dist');
  const fs = require('fs');
  
  // Check if client/dist exists
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    logger.info('Serving frontend from: ' + clientDistPath);
  } else {
    logger.warn('Frontend build not found at: ' + clientDistPath);
    logger.warn('API-only mode - frontend will not be served');
  }
}

// ==========================================
// FILE UPLOAD CONFIGURATION (from src/config/upload.js)
// ==========================================

// Export multer configs for use in routes
app.locals.upload = upload;
app.locals.uploadAudio = uploadAudio;
app.locals.uploadFiles = uploadFiles;
app.locals.uploadVlog = uploadVlog;

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (!err) req.user = user;
    });
  }
  next();
};

// Export middleware for use in routes
app.locals.authenticate = authenticateToken;
app.locals.optionalAuth = optionalAuth;
app.locals.JWT_SECRET = JWT_SECRET;
app.locals.JWT_EXPIRES_IN = JWT_EXPIRES_IN;
app.locals.bcrypt = bcrypt;
app.locals.jwt = jwt;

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

// Export models to app.locals for use in routes
app.locals.models = models;

// ==========================================
// REGISTER MODULAR ROUTES
// ==========================================

registerRoutes(app);

// Catch-all for React app (must be after API routes)
if (process.env.NODE_ENV === 'production') {
  const fs = require('fs');
  const indexPath = path.join(__dirname, 'client/dist/index.html');
  
  app.get('*', (req, res) => {
    // Check if index.html exists
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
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

// ==========================================
// SOCKET.IO SETUP
// ==========================================
// WebSocket Server Setup
// ==========================================

const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

// Initialize WebSocket with proper authentication
const { initializeWebSocket } = require('./src/websocket/index');
const io = initializeWebSocket(server);

// Make io available globally
global.io = io;

logger.info('WebSocket server initialized with JWT authentication');

// Online users tracking (kept for backward compatibility)
const onlineUsers = new Map();

// ==========================================
// OLD WEBSOCKET HANDLERS - COMMENTED OUT
// Now using proper handlers from src/websocket/
// ==========================================
/*
io.on('connection', (socketConnection) => {
  console.log('✅ New socket connection:', socketConnection.id);

  // User authentication and online status
  socketConnection.on('authenticate', async (handle) => {
    if (!handle) return;
    
    onlineUsers.set(handle, socketConnection.id);
    socketConnection.handle = handle;
    
    try {
      await User.updateOne(
        { handle },
        { $set: { isOnline: true, socketId: socketConnection.id, lastSeen: new Date() } }
      );
      io.emit('user-online', { handle, socketId: socketConnection.id });
    } catch (error) {
      console.error('Error updating user online status:', error);
    }
  });

  // ... (rest of old handlers commented out)
  // See git history for full old implementation
});
*/

// ==========================================
// END OF OLD WEBSOCKET HANDLERS
// ==========================================


// Export for testing
module.exports = { app, server, io };
