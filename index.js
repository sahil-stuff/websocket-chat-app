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
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const { registerRoutes } = require('./src/routes');

// ==========================================
// CONFIGURATION & VALIDATION
// ==========================================

// JWT Configuration
if (!process.env.JWT_SECRET) {
  console.error('🚨 FATAL ERROR: JWT_SECRET environment variable is not set!');
  console.error('   Please add JWT_SECRET to your .env file.');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '7d';
const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

// ==========================================
// MIDDLEWARE SETUP
// ==========================================

// CORS - Allow all origins for development
app.use(cors({
  // origin: '*',
  origin: "http://localhost:5173",
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],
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

// Body parsers
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static file serving with CORS headers
app.use('/uploads', cors(), express.static(path.join(__dirname, 'public/uploads')));
app.use('/avatars', cors(), express.static(path.join(__dirname, 'public/avatars')));

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/dist')));
}

// ==========================================
// MULTER FILE UPLOAD CONFIGURATION
// ==========================================

// Avatar uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/avatars'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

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
db.on('error', console.error.bind(console, '❌ MongoDB connection error:'));
db.once('open', () => {
  console.log('✅ Connected to MongoDB');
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
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/dist/index.html'));
  });
}

// ==========================================
// SOCKET.IO SETUP
// ==========================================

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

const io = socket(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Online users tracking
const onlineUsers = new Map();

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

  // Chat message
  socketConnection.on('chat', async (data) => {
    try {
      const newMessage = new Message({
        chatId: data.chatId,
        sender: data.from,
        senderName: data.senderName,
        text: data.message,
        timestamp: new Date(),
        read: false,
        files: data.files || [],
        audio: data.audio
      });
      
      await newMessage.save();
      await Chat.updateOne(
        { _id: data.chatId },
        { $set: { lastMessage: new Date() } }
      );
      
      io.emit('chat', {
        ...data,
        messageId: newMessage._id
      });
    } catch (error) {
      console.error('Error saving chat message:', error);
    }
  });

  // Group message
  socketConnection.on('group-message', async (data) => {
    try {
      const newMessage = new Message({
        chat: data.groupId, // Use 'chat' field to reference Chat model
        sender: data.from,
        type: 'text',
        content: data.message
      });
      
      await newMessage.save();
      
      // Emit to all users in the group
      io.to(`group-${data.groupId}`).emit('group-message', { 
        ...data, 
        messageId: newMessage._id,
        timestamp: newMessage.createdAt
      });
    } catch (error) {
      console.error('Error saving group message:', error);
    }
  });

  // Join group room
  socketConnection.on('join-group', (groupId) => {
    try {
      socketConnection.join(`group-${groupId}`);
      console.log(`User ${socketConnection.handle} joined group ${groupId}`);
      
      // Notify other group members
      socketConnection.to(`group-${groupId}`).emit('group:member-joined', {
        groupId,
        user: {
          handle: socketConnection.handle,
          name: socketConnection.userName || socketConnection.handle
        }
      });
    } catch (error) {
      console.error('Error joining group:', error);
    }
  });

  // Leave group room
  socketConnection.on('leave-group', (groupId) => {
    try {
      socketConnection.leave(`group-${groupId}`);
      console.log(`User ${socketConnection.handle} left group ${groupId}`);
      
      // Notify other group members
      socketConnection.to(`group-${groupId}`).emit('group:member-left', {
        groupId,
        user: {
          handle: socketConnection.handle,
          name: socketConnection.userName || socketConnection.handle
        }
      });
    } catch (error) {
      console.error('Error leaving group:', error);
    }
  });

  // Group typing indicator
  socketConnection.on('group-typing', (data) => {
    socketConnection.to(`group-${data.groupId}`).emit('group:typing', {
      ...data,
      user: socketConnection.handle
    });
  });

  // Typing indicator
  socketConnection.on('typing', (data) => {
    socketConnection.broadcast.emit('typing', data);
  });

  // Voice channel events
  socketConnection.on('voice-join', (data) => {
    io.emit('voice-join', data);
  });

  socketConnection.on('voice-leave', (data) => {
    io.emit('voice-leave', data);
  });

  // WebRTC signaling
  socketConnection.on('offer', (data) => {
    io.to(data.to).emit('offer', data);
  });

  socketConnection.on('answer', (data) => {
    io.to(data.to).emit('answer', data);
  });

  socketConnection.on('ice-candidate', (data) => {
    io.to(data.to).emit('ice-candidate', data);
  });

  // Call events
  socketConnection.on('call', (data) => {
    const recipientSocketId = onlineUsers.get(data.to);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('incoming-call', data);
    }
  });

  socketConnection.on('call-accepted', (data) => {
    const callerSocketId = onlineUsers.get(data.to);
    if (callerSocketId) {
      io.to(callerSocketId).emit('call-accepted', data);
    }
  });

  socketConnection.on('call-rejected', (data) => {
    const callerSocketId = onlineUsers.get(data.to);
    if (callerSocketId) {
      io.to(callerSocketId).emit('call-rejected', data);
    }
  });

  socketConnection.on('end-call', (data) => {
    const recipientSocketId = onlineUsers.get(data.to);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('call-ended', data);
    }
  });

  // Message reactions
  socketConnection.on('message-reaction', (data) => {
    io.emit('message-reaction', data);
  });

  // Video/Voice Call Events (WebRTC signaling)
  socketConnection.on('call:join', (data) => {
    const { callId, userId } = data;
    socketConnection.join(`call-${callId}`);
    console.log(`User ${userId} joined call ${callId}`);
    
    // Notify other participants
    socketConnection.to(`call-${callId}`).emit('call:user-joined', {
      userId,
      socketId: socketConnection.id
    });
  });

  socketConnection.on('call:offer', (data) => {
    const { callId, offer, to } = data;
    // Send offer to specific user
    io.to(`call-${callId}`).emit('call:offer', {
      offer,
      from: socketConnection.id
    });
  });

  socketConnection.on('call:answer', (data) => {
    const { callId, answer, to } = data;
    // Send answer back to caller
    io.to(`call-${callId}`).emit('call:answer', {
      answer,
      from: socketConnection.id
    });
  });

  socketConnection.on('call:ice-candidate', (data) => {
    const { callId, candidate } = data;
    // Broadcast ICE candidate to other participants
    socketConnection.to(`call-${callId}`).emit('call:ice-candidate', {
      candidate,
      from: socketConnection.id
    });
  });

  socketConnection.on('call:leave', (data) => {
    const { callId, userId } = data;
    socketConnection.leave(`call-${callId}`);
    console.log(`User ${userId} left call ${callId}`);
    
    // Notify other participants
    socketConnection.to(`call-${callId}`).emit('call:user-left', {
      userId,
      socketId: socketConnection.id
    });
  });

  // Disconnect
  socketConnection.on('disconnect', async () => {
    console.log('❌ User disconnected:', socketConnection.id);
    
    if (socketConnection.handle) {
      onlineUsers.delete(socketConnection.handle);
      
      try {
        await User.updateOne(
          { handle: socketConnection.handle },
          { $set: { isOnline: false, lastSeen: new Date() } }
        );
        io.emit('user-offline', { handle: socketConnection.handle });
      } catch (error) {
        console.error('Error updating user offline status:', error);
      }
    }
  });
});

// Export for testing
module.exports = { app, server, io };
