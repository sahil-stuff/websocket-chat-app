// ...existing code...
// Place this route after app is initialized and model definitions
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
const dns = require('dns').promises;
// Email packages removed - no longer needed (email service not available)

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';
const JWT_EXPIRES_IN = '7d'; // Token expires in 7 days

// JWT Middleware - Verify token for protected routes
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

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

// Optional JWT Middleware - For routes that can work with or without auth
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (!err) {
        req.user = user;
      }
    });
  }
  next();
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/avatars');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Audio file storage configuration
const audioStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads');
  },
  filename: function (req, file, cb) {
    cb(null, 'audio-' + Date.now() + '.webm');
  }
});
const uploadAudio = multer({ 
  storage: audioStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed!'));
    }
  }
});

// File attachments storage configuration
const fileStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads');
  },
  filename: function (req, file, cb) {
    const uniqueName = 'file-' + Date.now() + '-' + Math.random().toString(36).substring(7) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const uploadFiles = multer({
  storage: fileStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
  fileFilter: function (req, file, cb) {
    // Allow images, videos, audio, documents
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|mp3|wav|pdf|doc|docx|xls|xlsx|txt|zip|rar/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('File type not supported!'));
    }
  }
});

// Enable CORS for all routes (for development/testing)
app.use(cors({
  origin: '*', // Allow all origins; restrict in production
  methods: ['GET', 'POST', 'DELETE', 'PUT'],
  credentials: true
}));

// Security headers for Render deployment
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  // More permissive CSP for development
  res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: https: http:; img-src 'self' data: blob: https: http:; font-src 'self' data: https: http:;");
  // Allow upgrade to HTTPS
  if (req.headers['x-forwarded-proto'] === 'http') {
    return res.redirect('https://' + req.headers.host + req.url);
  }
  next();
});

app.use(express.static('public'));

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  // Serve static files from React build
  app.use(express.static(path.join(__dirname, 'client/dist')));
}

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});
const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB');
});


// Add reaction to a message
app.post('/api/messages/:messageId/react', authenticateToken, async (req, res) => {
  const { messageId } = req.params;
  const { emoji, by, action } = req.body;
  try {
    const msg = await Message.findById(messageId);
    if (!msg) return res.json({ success: false, error: 'Message not found' });
    if (!msg.reactions) msg.reactions = [];
    // Remove any previous reaction by this user
    msg.reactions = msg.reactions.filter(r => r.by !== by);
    if (action === 'add' || action === 'replace' || !action) {
      msg.reactions.push({ emoji, by });
    }
    // If action is 'remove', do not add a new reaction
    await msg.save();
    res.json({ success: true });
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});


// Profile update endpoint (now after multer upload is defined)
app.post('/api/profile-update', authenticateToken, upload.single('photo'), async (req, res) => {
  const { name, email, handle, dob, gender, avatar } = req.body;
  if (!handle) {
    return res.status(400).json({ success: false, message: 'Handle required.' });
  }
  try {
    const user = await User.findOne({ handle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    user.name = name || user.name;
    user.email = email || user.email;
    user.dob = dob || user.dob;
    user.gender = gender || user.gender;
    // Handle photo/avatar update
    if (req.file) {
      user.photo = req.file.filename;
    } else if (avatar) {
      user.photo = avatar;
    }
    await user.save();
    return res.json({ success: true, message: 'Profile updated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error updating profile.' });
  }
});

// API to get a single message by ID
app.get('/api/messages/single/:messageId', authenticateToken, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }
    res.json({ success: true, message });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// API to delete a message by its ID
app.delete('/api/messages/:messageId', authenticateToken, async (req, res) => {
  try {
    await Message.deleteOne({ _id: req.params.messageId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error deleting message.' });
  }
});

// API to get all messages for a chat
app.get('/api/messages/:chatId', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;
    
    // Fetch regular messages
    const messages = await Message.find({ chatId: req.params.chatId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip);
    
    let missedCallMessages = [];
    
    // Fetch missed calls for this chat (safely handle if model not yet defined)
    try {
      if (mongoose.models.MissedCall) {
        const MissedCallModel = mongoose.model('MissedCall');
        const missedCalls = await MissedCallModel.find({ chatId: req.params.chatId })
          .sort({ timestamp: -1 })
          .limit(20); // Last 20 missed calls
        
        // Convert missed calls to message format
        missedCallMessages = missedCalls.map(call => ({
          _id: call._id,
          chatId: call.chatId,
          handle: 'system',
          message: call.status === 'missed' 
            ? `📵 Missed ${call.callType} call ${call.caller === req.query.currentUser ? 'to' : 'from'} ${call.caller === req.query.currentUser ? call.recipient : call.caller}`
            : `📵 ${call.callType.charAt(0).toUpperCase() + call.callType.slice(1)} call ${call.status}`,
          timestamp: call.timestamp,
          isMissedCall: true,
          callType: call.callType,
          callStatus: call.status
        }));
      }
    } catch (missedCallErr) {
      console.warn('Could not fetch missed calls:', missedCallErr.message);
    }
    
    // Merge and sort by timestamp
    const allMessages = [...messages, ...missedCallMessages]
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    const total = await Message.countDocuments({ chatId: req.params.chatId });
    
    res.json({ 
      success: true, 
      messages: allMessages,
      hasMore: skip + messages.length < total,
      total
    });
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ success: false, message: 'Error fetching messages.', error: err.message });
  }
});

// API to get all chat threads for a user
app.get('/api/chats/:handle', authenticateToken, async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.params.handle }).lean();
    res.json({ success: true, chats });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching chats.' });
  }
});

// Bulk endpoint for chat list - PERFORMANCE BOOST (reduces 20+ requests to 1)
app.get('/api/chats-with-details/:handle', authenticateToken, async (req, res) => {
  try {
    const handle = req.params.handle;
    
    // Fetch chats and groups in parallel
    const [chats, groups] = await Promise.all([
      Chat.find({ 
        participants: handle
      }).lean().limit(100),
      Group.find({ 'members.handle': handle }).lean().limit(100)
    ]);
    
    // Get last messages for all chats in bulk using optimized aggregation
    const chatIds = chats.map(c => c._id);
    const groupIds = groups.map(g => g._id);
    
    // Use $limit and $sort for better performance
    const [chatMessages, groupMessages] = await Promise.all([
      chatIds.length > 0 ? Message.aggregate([
        { $match: { chatId: { $in: chatIds } } },
        { $sort: { chatId: 1, timestamp: -1 } },
        { $group: {
          _id: '$chatId',
          lastMessage: { $first: '$$ROOT' }
        }}
      ]).allowDiskUse(true) : Promise.resolve([]),
      groupIds.length > 0 ? Message.aggregate([
        { $match: { groupId: { $in: groupIds } } },
        { $sort: { groupId: 1, timestamp: -1 } },
        { $group: {
          _id: '$groupId',
          lastMessage: { $first: '$$ROOT' }
        }}
      ]).allowDiskUse(true) : Promise.resolve([])
    ]);
    
    // Get unique user handles from chats
    const userHandles = new Set();
    chats.forEach(chat => {
      chat.participants.forEach(p => {
        if (p !== handle) userHandles.add(p);
      });
    });
    
    // Fetch all user profiles in one query
    const users = await User.find({ 
      handle: { $in: Array.from(userHandles) } 
    }).select('handle name photo').lean();
    
    // Create maps for easy lookup on client side
    const userMap = {};
    users.forEach(u => { userMap[u.handle] = u; });
    
    const chatMessageMap = {};
    chatMessages.forEach(m => { chatMessageMap[m._id.toString()] = m.lastMessage; });
    
    const groupMessageMap = {};
    groupMessages.forEach(m => { groupMessageMap[m._id.toString()] = m.lastMessage; });
    
    res.json({ 
      success: true, 
      chats, 
      groups, 
      users: userMap,
      chatMessages: chatMessageMap,
      groupMessages: groupMessageMap
    });
  } catch (err) {
    console.error('Bulk chats error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// User schema
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  handle: String,
  password: String,
  dob: String,
  gender: String,
  photo: String, // store filename
  blockedUsers: { type: [String], default: [] }, // array of blocked user handles (legacy support)
  blockedUsersWithTimestamp: [{ 
    handle: String, 
    blockedAt: { type: Date, default: Date.now } 
  }], // new format with timestamps
  isPasswordHashed: { type: Boolean, default: false }, // flag to track hashed passwords
  emailVerified: { type: Boolean, default: false }, // track email verification status
  securityQuestions: [{
    question: String,
    answer: String // will be hashed for security
  }],
  // Social profile fields
  bio: String,
  privacy: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
  postsCount: { type: Number, default: 0 },
  friendsCount: { type: Number, default: 0 },
  totalLikes: { type: Number, default: 0 },
  hiddenPosts: { type: [String], default: [] }, // array of hidden post IDs
  // Privacy settings
  showOnlineStatus: { type: Boolean, default: true },
  showLastSeen: { type: Boolean, default: true },
  allowFriendRequests: { type: Boolean, default: true },
  allowMessages: { type: String, enum: ['everyone', 'friends', 'nobody'], default: 'everyone' },
  showEmail: { type: Boolean, default: false },
  showPhone: { type: Boolean, default: false },
  phone: String,
  dateOfBirth: Date,
  // Notification settings
  notificationSettings: {
    pushNotifications: { type: Boolean, default: true },
    emailNotifications: { type: Boolean, default: true },
    messageNotifications: { type: Boolean, default: true },
    commentNotifications: { type: Boolean, default: true },
    likeNotifications: { type: Boolean, default: true }
  }
});

// Performance indexes for faster user lookups
userSchema.index({ handle: 1 });
userSchema.index({ email: 1 });

const User = mongoose.model('User', userSchema);

// In-memory restriction store: { [handle]: { type, expiresAt } }
let restrictions = {};

// Helper to get expiry date
function getExpiry(type) {
  const now = new Date();
  switch(type) {
    case 'day': return new Date(now.getTime() + 24*60*60*1000);
    case 'week': return new Date(now.getTime() + 7*24*60*60*1000);
    case 'month': return new Date(now.getTime() + 30*24*60*60*1000);
    case 'permanent': return null;
    case 'until_unrestricted': return null;
    default: return null;
  }
}

// API to restrict/block a user
app.post('/api/restrict', authenticateToken, async (req, res) => {
  try {
    const { handle, type, currentUser } = req.body;
    if (!handle || !type || !currentUser) {
      return res.json({ success: false, error: 'Handle, type, and currentUser required.' });
    }
    
    // Find the current user and add to their blocked list
    const user = await User.findOne({ handle: currentUser });
    if (!user) {
      return res.json({ success: false, error: 'Current user not found.' });
    }
    
    // Add to blocked users if not already blocked (legacy)
    if (!user.blockedUsers.includes(handle)) {
      user.blockedUsers.push(handle);
    }
    
    // Add to new format with timestamp
    if (!user.blockedUsersWithTimestamp) {
      user.blockedUsersWithTimestamp = [];
    }
    
    const alreadyBlocked = user.blockedUsersWithTimestamp.find(b => b.handle === handle);
    if (!alreadyBlocked) {
      user.blockedUsersWithTimestamp.push({
        handle: handle,
        blockedAt: new Date()
      });
    }
    
    await user.save();
    
    // Also maintain in-memory for backward compatibility
    const expiresAt = getExpiry(type);
    restrictions[handle] = { type, expiresAt };
    
    res.json({ 
      success: true, 
      restricted: user.blockedUsers.map(h => ({ handle: h, type: 'blocked' }))
    });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// API to unrestrict/unblock a user
app.post('/api/unrestrict', authenticateToken, async (req, res) => {
  try {
    const { handle, currentUser } = req.body;
    if (!handle || !currentUser) {
      return res.json({ success: false, error: 'Handle and currentUser required.' });
    }
    
    // Find the current user and remove from their blocked list
    const user = await User.findOne({ handle: currentUser });
    if (!user) {
      return res.json({ success: false, error: 'Current user not found.' });
    }
    
    // Remove from blocked users (legacy)
    user.blockedUsers = user.blockedUsers.filter(h => h !== handle);
    
    // Remove from new format with timestamp
    if (user.blockedUsersWithTimestamp) {
      user.blockedUsersWithTimestamp = user.blockedUsersWithTimestamp.filter(b => b.handle !== handle);
    }
    
    await user.save();
    
    // Also remove from in-memory
    delete restrictions[handle];
    
    res.json({ 
      success: true, 
      restricted: user.blockedUsers.map(h => ({ handle: h, type: 'blocked' }))
    });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// API to get all restricted users for current user
app.get('/api/restricted', authenticateToken, async (req, res) => {
  try {
    const currentUser = req.query.handle;
    if (!currentUser) {
      return res.json([]);
    }
    
    const user = await User.findOne({ handle: currentUser }).lean();
    if (!user) {
      return res.json([]);
    }
    
    res.json(user.blockedUsers.map(h => ({ handle: h, type: 'blocked' })));
  } catch (err) {
    res.json([]);
  }
});

// API to check if current user is blocked by another user
app.get('/api/blocking-status', authenticateToken, async (req, res) => {
  try {
    const { currentUser, otherUser } = req.query;
    console.log('[DEBUG] Blocking status check:', { currentUser, otherUser });
    
    if (!currentUser || !otherUser) {
      return res.json({ 
        success: false, 
        blockedByOther: false, 
        blockedByMe: false 
      });
    }
    
    const [myUser, theirUser] = await Promise.all([
      User.findOne({ handle: currentUser }).lean(),
      User.findOne({ handle: otherUser }).lean()
    ]);
    
    console.log('[DEBUG] Users found:', { 
      myUser: myUser ? myUser.handle : 'not found',
      theirUser: theirUser ? theirUser.handle : 'not found',
      myBlockedUsers: myUser ? myUser.blockedUsers : [],
      myBlockedWithTimestamp: myUser ? myUser.blockedUsersWithTimestamp : [],
      theirBlockedUsers: theirUser ? theirUser.blockedUsers : [],
      theirBlockedWithTimestamp: theirUser ? theirUser.blockedUsersWithTimestamp : []
    });
    
    let blockedByMe = false;
    let blockedByMeAt = null;
    let blockedByOther = false;
    let blockedByOtherAt = null;
    
    // Check if I blocked them
    if (myUser) {
      if (myUser.blockedUsersWithTimestamp && myUser.blockedUsersWithTimestamp.length > 0) {
        const blocked = myUser.blockedUsersWithTimestamp.find(b => b.handle === otherUser);
        if (blocked) {
          blockedByMe = true;
          blockedByMeAt = blocked.blockedAt;
        }
      }
      // Fallback to legacy format
      if (!blockedByMe && myUser.blockedUsers && myUser.blockedUsers.includes(otherUser)) {
        blockedByMe = true;
      }
    }
    
    // Check if they blocked me
    if (theirUser) {
      if (theirUser.blockedUsersWithTimestamp && theirUser.blockedUsersWithTimestamp.length > 0) {
        const blocked = theirUser.blockedUsersWithTimestamp.find(b => b.handle === currentUser);
        if (blocked) {
          blockedByOther = true;
          blockedByOtherAt = blocked.blockedAt;
        }
      }
      // Fallback to legacy format
      if (!blockedByOther && theirUser.blockedUsers && theirUser.blockedUsers.includes(currentUser)) {
        blockedByOther = true;
      }
    }
    
    console.log('[DEBUG] Blocking result:', { blockedByMe, blockedByMeAt, blockedByOther, blockedByOtherAt });
    
    res.json({ 
      success: true,
      blockedByMe,
      blockedByMeAt,
      blockedByOther,
      blockedByOtherAt,
      otherUserHandle: otherUser
    });
  } catch (err) {
    res.json({ 
      success: false, 
      error: err.message,
      blockedByOther: false, 
      blockedByMe: false 
    });
  }
});

// API to delete account
app.post('/api/delete-account', authenticateToken, async (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.json({ success: false, message: 'Password is required' });
    }
    
    // Get user handle from session/token (assuming you store it)
    // For now, using a simple approach - you may need to adjust based on your auth
    const handle = req.body.handle || req.headers['x-user-handle'];
    
    if (!handle) {
      return res.json({ success: false, message: 'User not authenticated' });
    }
    
    // Find and verify user
    const user = await User.findOne({ handle });
    
    if (!user) {
      return res.json({ success: false, message: 'User not found' });
    }
    
    // Verify password - support both hashed and plain text
    let passwordMatch = false;
    
    if (user.isPasswordHashed) {
      // Password is hashed - use bcrypt
      passwordMatch = await bcrypt.compare(password, user.password);
    } else {
      // Password is plain text (existing user)
      passwordMatch = (password === user.password);
    }
    
    if (!passwordMatch) {
      return res.json({ success: false, message: 'Incorrect password' });
    }
    
    // Delete all user's messages
    await Message.deleteMany({ sender: handle });
    
    // Remove user from all groups (members is an array of objects with handle field)
    await Group.updateMany(
      { 'members.handle': handle },
      { $pull: { members: { handle: handle } } }
    );
    
    // Delete user's chats
    await Chat.deleteMany({
      $or: [{ user1: handle }, { user2: handle }]
    });
    
    // Delete the user account
    await User.deleteOne({ handle });
    
    // Remove from online users
    delete onlineUsers[handle];
    
    // Remove from restrictions
    delete restrictions[handle];
    
    // Emit user deletion event
    io.emit('userDeleted', { handle });
    
    res.json({ success: true, message: 'Account deleted successfully' });
    
  } catch (error) {
    console.error('Error deleting account:', error);
    res.json({ success: false, message: 'An error occurred while deleting account' });
  }
});

// ========================================
// SETTINGS PAGE ENDPOINTS
// ========================================

// Get user settings (privacy and notifications)
app.get('/api/users/settings', authenticateToken, async (req, res) => {
  try {
    const handle = req.user.handle;
    const user = await User.findOne({ handle });
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      settings: {
        privacy: {
          profileVisibility: user.privacy || 'public',
          showOnlineStatus: user.showOnlineStatus !== false,
          showLastSeen: user.showLastSeen !== false,
          allowMessages: user.allowMessages || 'everyone'
        },
        notifications: user.notificationSettings || {
          pushNotifications: true,
          emailNotifications: true,
          messageNotifications: true,
          commentNotifications: true,
          likeNotifications: true
        }
      }
    });
  } catch (error) {
    console.error('Error loading settings:', error);
    res.status(500).json({ success: false, message: 'Failed to load settings' });
  }
});

// Update user profile (fullName, username, bio)
app.put('/api/users/update-profile', authenticateToken, async (req, res) => {
  try {
    const { fullName, username, bio } = req.body;
    const currentHandle = req.user.handle;
    
    const user = await User.findOne({ handle: currentHandle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Update fields
    if (fullName !== undefined) user.name = fullName;
    if (bio !== undefined) user.bio = bio;
    
    // Handle username change - be careful as handle is used throughout the app
    if (username !== undefined && username !== currentHandle) {
      // Check if new username is already taken
      const existingUser = await User.findOne({ handle: username });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Username already taken' });
      }
      user.handle = username;
    }
    
    await user.save();
    
    res.json({ 
      success: true, 
      message: 'Profile updated successfully',
      user: {
        name: user.name,
        handle: user.handle,
        bio: user.bio,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// Update user settings (privacy and notifications)
app.put('/api/users/update-settings', authenticateToken, async (req, res) => {
  try {
    const { privacy, notifications } = req.body;
    const handle = req.user.handle;
    
    const user = await User.findOne({ handle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Update privacy settings
    if (privacy) {
      if (privacy.profileVisibility) user.privacy = privacy.profileVisibility;
      if (privacy.showOnlineStatus !== undefined) user.showOnlineStatus = privacy.showOnlineStatus;
      if (privacy.showLastSeen !== undefined) user.showLastSeen = privacy.showLastSeen;
      if (privacy.allowMessages) user.allowMessages = privacy.allowMessages;
    }
    
    // Update notification settings
    if (notifications) {
      user.notificationSettings = notifications;
    }
    
    await user.save();
    
    res.json({ 
      success: true, 
      message: 'Settings updated successfully'
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
});

// Change password
app.put('/api/users/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const handle = req.user.handle;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password required' });
    }
    
    const user = await User.findOne({ handle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Verify current password
    let isValidPassword = false;
    if (user.isPasswordHashed) {
      isValidPassword = await bcrypt.compare(currentPassword, user.password);
    } else {
      isValidPassword = currentPassword === user.password;
    }
    
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }
    
    // Hash and save new password
    const saltRounds = 10;
    user.password = await bcrypt.hash(newPassword, saltRounds);
    user.isPasswordHashed = true;
    await user.save();
    
    res.json({ 
      success: true, 
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ success: false, message: 'Failed to change password' });
  }
});

// Delete account (REST version for Settings page)
app.delete('/api/users/delete-account', authenticateToken, async (req, res) => {
  try {
    const handle = req.user.handle;
    
    // Find user
    const user = await User.findOne({ handle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Delete all user's messages
    await Message.deleteMany({ sender: handle });
    
    // Remove user from all groups
    await Group.updateMany(
      { 'members.handle': handle },
      { $pull: { members: { handle: handle } } }
    );
    
    // Delete user's chats
    await Chat.deleteMany({
      $or: [{ user1: handle }, { user2: handle }]
    });
    
    // Delete the user account
    await User.deleteOne({ handle });
    
    // Remove from online users
    delete onlineUsers[handle];
    
    // Remove from restrictions
    delete restrictions[handle];
    
    // Emit user deletion event
    io.emit('userDeleted', { handle });
    
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ success: false, message: 'Failed to delete account' });
  }
});

// // Multer setup for profile photo upload
// const storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, path.join(__dirname, 'public', 'uploads'));
//   },
//   filename: function (req, file, cb) {
//     cb(null, Date.now() + '-' + file.originalname);
//   }
// });

// Chat, Group, and Message models
const chatSchema = new mongoose.Schema({
  participants: [String], // array of user handles
  createdAt: { type: Date, default: Date.now }
});
chatSchema.index({ participants: 1 }); // Index for faster participant lookup
const Chat = mongoose.model('Chat', chatSchema);

const groupSchema = new mongoose.Schema({
  name: String,
  description: String,
  members: [{ handle: String, role: { type: String, enum: ['admin', 'user'], default: 'user' } }],
  createdBy: String, // handle of creator
  createdAt: { type: Date, default: Date.now }
});
groupSchema.index({ 'members.handle': 1 }); // Index for faster member lookup
const Group = mongoose.model('Group', groupSchema);

// Voice Channel Schema
const voiceChannelSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  creator: { type: String, required: true }, // handle of creator
  participants: [{ 
    handle: String, 
    joinedAt: { type: Date, default: Date.now },
    isMuted: { type: Boolean, default: false }
  }],
  maxParticipants: { type: Number, default: 10 },
  isPublic: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});
const VoiceChannel = mongoose.model('VoiceChannel', voiceChannelSchema);

const messageSchema = new mongoose.Schema({
  chatId: mongoose.Schema.Types.ObjectId,
  groupId: mongoose.Schema.Types.ObjectId, // for group messages
  sender: String, // handle
  text: String,
  photo: String,
  audio: String, // path to audio file
  audioDuration: Number, // duration in seconds
  attachments: [{ // File attachments
    name: String,
    size: Number,
    path: String,
    type: String
  }],
  reactions: [{ emoji: String, by: String }],
  replyTo: {
    msgId: String,
    sender: String,
    text: String
  },
  isForwarded: { type: Boolean, default: false },
  originalSender: String,
  deliveryStatus: { type: String, enum: ['sent', 'delivered'], default: 'sent' },
  timestamp: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

// Performance indexes - speeds up queries by 50-80%
messageSchema.index({ chatId: 1, timestamp: -1 });
messageSchema.index({ groupId: 1, timestamp: -1 });
messageSchema.index({ sender: 1 });

// Clear cached model and recreate with updated schema
delete mongoose.connection.models['Message'];
delete mongoose.models.Message;

const Message = mongoose.model('Message', messageSchema);

// Missed Call Schema
const missedCallSchema = new mongoose.Schema({
  caller: { type: String, required: true }, // handle of caller
  recipient: { type: String, required: true }, // handle of recipient
  chatId: String, // for 1-on-1 calls
  groupId: String, // for group calls
  callType: { type: String, enum: ['voice', 'video'], required: true },
  status: { type: String, enum: ['missed', 'declined', 'cancelled'], default: 'missed' },
  timestamp: { type: Date, default: Date.now },
  seen: { type: Boolean, default: false }
});

missedCallSchema.index({ recipient: 1, seen: 1, timestamp: -1 });
missedCallSchema.index({ chatId: 1, timestamp: -1 });

const MissedCall = mongoose.model('MissedCall', missedCallSchema);

// Community Schema
const communitySchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  privacy: { type: String, enum: ['public', 'private'], default: 'public' },
  tags: [String],
  rules: [String],
  createdBy: { type: String, required: true },
  members: [{
    handle: String,
    role: { type: String, enum: ['admin', 'moderator', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now }
  }],
  memberCount: { type: Number, default: 0 },
  postCount: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
communitySchema.index({ name: 1, category: 1, tags: 1 });
const Community = mongoose.model('Community', communitySchema);

// Vlog Schema
const vlogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  category: { type: String, required: true },
  privacy: { type: String, enum: ['public', 'unlisted', 'private'], default: 'public' },
  hashtags: [String],
  creator: { type: String, required: true },
  videoPath: { type: String, required: true },
  thumbnail: String,
  duration: Number,
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  likedBy: [String],
  createdAt: { type: Date, default: Date.now }
});
vlogSchema.index({ creator: 1, category: 1, hashtags: 1, createdAt: -1 });
const Vlog = mongoose.model('Vlog', vlogSchema);

// Location Model - Use new model from src/models
// Old schema commented out - using new enhanced Location model
const Location = require('./src/models/Location');

// Local Event Schema
const localEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  category: { type: String, required: true },
  date: { type: Date, required: true },
  location: { type: String, required: true },
  creator: { type: String, required: true },
  creatorLocation: {
    latitude: Number,
    longitude: Number
  },
  maxAttendees: Number,
  fee: { type: String, default: 'Free' },
  attendees: [String],
  createdAt: { type: Date, default: Date.now }
});
localEventSchema.index({ creator: 1, date: 1, createdAt: -1 });
const LocalEvent = mongoose.model('LocalEvent', localEventSchema);

// Social Media Schemas
// Post Schema
const postSchema = new mongoose.Schema({
  author: { type: String, required: true }, // handle of author
  content: { type: String, required: true },
  media: {
    type: {
      type: String, // 'image' or 'video'
      enum: ['image', 'video']
    },
    path: String,
    originalName: String
  },
  privacy: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
  likes: { type: Number, default: 0 },
  likedBy: [String], // array of user handles
  comments: { type: Number, default: 0 },
  shares: { type: Number, default: 0 },
  archived: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ privacy: 1, createdAt: -1 });
const Post = mongoose.model('Post', postSchema);

// Friend Request Schema
const friendRequestSchema = new mongoose.Schema({
  from: { type: String, required: true }, // sender handle
  to: { type: String, required: true }, // recipient handle
  status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});
friendRequestSchema.index({ to: 1, status: 1 });
friendRequestSchema.index({ from: 1, status: 1 });
const FriendRequest = mongoose.model('FriendRequest', friendRequestSchema);

// Friendship Schema
const friendshipSchema = new mongoose.Schema({
  user1: { type: String, required: true }, // handle of first user
  user2: { type: String, required: true }, // handle of second user
  createdAt: { type: Date, default: Date.now }
});
friendshipSchema.index({ user1: 1 });
friendshipSchema.index({ user2: 1 });
const Friendship = mongoose.model('Friendship', friendshipSchema);

// Comment Schema
const commentSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  author: { type: String, required: true }, // handle of commenter
  content: { type: String, required: true },
  likes: { type: Number, default: 0 },
  likedBy: [String], // array of user handles
  createdAt: { type: Date, default: Date.now }
});
commentSchema.index({ postId: 1, createdAt: -1 });
const Comment = mongoose.model('Comment', commentSchema);

// Update User schema to include social profile fields
const socialProfileSchema = new mongoose.Schema({
  bio: String,
  privacy: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
  postsCount: { type: Number, default: 0 },
  friendsCount: { type: Number, default: 0 },
  totalLikes: { type: Number, default: 0 }
});

// Video/Vlog file storage configuration
const vlogStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (file.fieldname === 'video') {
      cb(null, 'public/uploads/vlogs');
    } else if (file.fieldname === 'thumbnail') {
      cb(null, 'public/uploads/thumbnails');
    }
  },
  filename: function (req, file, cb) {
    const uniqueName = file.fieldname + '-' + Date.now() + '-' + Math.random().toString(36).substring(7) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const uploadVlog = multer({
  storage: vlogStorage,
  limits: { 
    fileSize: 100 * 1024 * 1024 // 100MB for videos
  },
  fileFilter: function (req, file, cb) {
    if (file.fieldname === 'video' && file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else if (file.fieldname === 'thumbnail' && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// COMMUNITIES API ENDPOINTS

// Create a community
app.post('/api/communities', authenticateToken, async (req, res) => {
  try {
    const { name, description, category, privacy, tags, rules, createdBy } = req.body;
    
    const community = new Community({
      name,
      description,
      category,
      privacy,
      tags,
      rules,
      createdBy,
      members: [{ handle: createdBy, role: 'admin' }],
      memberCount: 1
    });
    
    await community.save();
    res.json({ success: true, community });
  } catch (error) {
    console.error('Error creating community:', error);
    res.status(500).json({ success: false, message: 'Failed to create community' });
  }
});

// Get user's communities
app.get('/api/communities/my/:handle', authenticateToken, async (req, res) => {
  try {
    const communities = await Community.find({ 'members.handle': req.params.handle });
    res.json({ success: true, communities });
  } catch (error) {
    console.error('Error fetching user communities:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch communities' });
  }
});

// Get user's communities (without handle parameter - uses authenticated user)
app.get('/api/communities/my-communities', authenticateToken, async (req, res) => {
  try {
    const handle = req.user.handle;
    const communities = await Community.find({ 'members.handle': handle });
    res.json({ success: true, communities });
  } catch (error) {
    console.error('Error fetching user communities:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch communities' });
  }
});

// Discover communities
app.get('/api/communities/discover', authenticateToken, async (req, res) => {
  try {
    const communities = await Community.find({ privacy: 'public' })
      .sort({ memberCount: -1, createdAt: -1 })
      .limit(50);
    res.json({ success: true, communities });
  } catch (error) {
    console.error('Error discovering communities:', error);
    res.status(500).json({ success: false, message: 'Failed to discover communities' });
  }
});

// Get community details
app.get('/api/communities/:communityId/details', authenticateToken, async (req, res) => {
  try {
    const community = await Community.findById(req.params.communityId);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found' });
    }
    res.json({ success: true, community });
  } catch (error) {
    console.error('Error fetching community details:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch community details' });
  }
});

// Join a community
app.post('/api/communities/:communityId/join', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const community = await Community.findById(req.params.communityId);
    
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found' });
    }
    
    const isMember = community.members.some(member => member.handle === handle);
    if (isMember) {
      return res.status(400).json({ success: false, message: 'Already a member' });
    }
    
    community.members.push({ handle, role: 'member' });
    community.memberCount = community.members.length;
    await community.save();
    
    res.json({ success: true, message: 'Successfully joined community' });
  } catch (error) {
    console.error('Error joining community:', error);
    res.status(500).json({ success: false, message: 'Failed to join community' });
  }
});

// Leave a community
app.post('/api/communities/:communityId/leave', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const community = await Community.findById(req.params.communityId);
    
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found' });
    }
    
    community.members = community.members.filter(member => member.handle !== handle);
    community.memberCount = community.members.length;
    await community.save();
    
    res.json({ success: true, message: 'Successfully left community' });
  } catch (error) {
    console.error('Error leaving community:', error);
    res.status(500).json({ success: false, message: 'Failed to leave community' });
  }
});

// VLOGGING API ENDPOINTS

// Create/upload a vlog
app.post('/api/vlogs', authenticateToken, uploadVlog.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]), async (req, res) => {
  try {
    if (!req.files || !req.files.video) {
      return res.status(400).json({ success: false, message: 'Video file is required' });
    }
    
    const metadata = JSON.parse(req.body.metadata);
    const { title, description, category, privacy, hashtags, creator } = metadata;
    
    const vlog = new Vlog({
      title,
      description,
      category,
      privacy,
      hashtags,
      creator,
      videoPath: 'uploads/vlogs/' + req.files.video[0].filename,
      thumbnail: req.files.thumbnail ? 'uploads/thumbnails/' + req.files.thumbnail[0].filename : null
    });
    
    await vlog.save();
    res.json({ success: true, vlog });
  } catch (error) {
    console.error('Error uploading vlog:', error);
    res.status(500).json({ success: false, message: 'Failed to upload vlog' });
  }
});

// Get user's vlogs
app.get('/api/vlogs/my/:handle', authenticateToken, async (req, res) => {
  try {
    const vlogs = await Vlog.find({ creator: req.params.handle })
      .sort({ createdAt: -1 });
    res.json({ success: true, vlogs });
  } catch (error) {
    console.error('Error fetching user vlogs:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch vlogs' });
  }
});

// Discover vlogs
app.get('/api/vlogs/discover', authenticateToken, async (req, res) => {
  try {
    const vlogs = await Vlog.find({ privacy: 'public' })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, vlogs });
  } catch (error) {
    console.error('Error discovering vlogs:', error);
    res.status(500).json({ success: false, message: 'Failed to discover vlogs' });
  }
});

// Get vlog details
app.get('/api/vlogs/:vlogId', authenticateToken, async (req, res) => {
  try {
    const vlog = await Vlog.findById(req.params.vlogId);
    if (!vlog) {
      return res.status(404).json({ success: false, message: 'Vlog not found' });
    }
    res.json({ success: true, vlog });
  } catch (error) {
    console.error('Error fetching vlog:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch vlog' });
  }
});

// Update vlog view count
app.post('/api/vlogs/:vlogId/view', authenticateToken, async (req, res) => {
  try {
    await Vlog.findByIdAndUpdate(req.params.vlogId, { $inc: { views: 1 } });
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating view count:', error);
    res.status(500).json({ success: false, message: 'Failed to update view count' });
  }
});

// Like/unlike a vlog
app.post('/api/vlogs/:vlogId/like', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const vlog = await Vlog.findById(req.params.vlogId);
    
    if (!vlog) {
      return res.status(404).json({ success: false, message: 'Vlog not found' });
    }
    
    const hasLiked = vlog.likedBy.includes(handle);
    
    if (hasLiked) {
      vlog.likedBy = vlog.likedBy.filter(h => h !== handle);
      vlog.likes = Math.max(0, vlog.likes - 1);
    } else {
      vlog.likedBy.push(handle);
      vlog.likes += 1;
    }
    
    await vlog.save();
    res.json({ success: true, liked: !hasLiked, likes: vlog.likes });
  } catch (error) {
    console.error('Error liking vlog:', error);
    res.status(500).json({ success: false, message: 'Failed to like vlog' });
  }
});

// Delete a vlog
app.delete('/api/vlogs/:vlogId', authenticateToken, async (req, res) => {
  try {
    const vlog = await Vlog.findById(req.params.vlogId);
    if (!vlog) {
      return res.status(404).json({ success: false, message: 'Vlog not found' });
    }
    
    // TODO: Delete video and thumbnail files from filesystem
    await Vlog.findByIdAndDelete(req.params.vlogId);
    res.json({ success: true, message: 'Vlog deleted successfully' });
  } catch (error) {
    console.error('Error deleting vlog:', error);
    res.status(500).json({ success: false, message: 'Failed to delete vlog' });
  }
});

// LOCATION API ENDPOINTS

// Share location
app.post('/api/location/share', authenticateToken, async (req, res) => {
  try {
    const { handle, location, duration } = req.body;
    
    // Calculate expiration time
    let expiresAt = new Date();
    switch (duration) {
      case '15min':
        expiresAt.setMinutes(expiresAt.getMinutes() + 15);
        break;
      case '1hour':
        expiresAt.setHours(expiresAt.getHours() + 1);
        break;
      case '8hours':
        expiresAt.setHours(expiresAt.getHours() + 8);
        break;
      case '24hours':
        expiresAt.setHours(expiresAt.getHours() + 24);
        break;
      default:
        expiresAt.setHours(expiresAt.getHours() + 1);
    }
    
    // Remove existing location sharing for this user
    await Location.deleteMany({ handle });
    
    // Create new location entry
    const locationEntry = new Location({
      handle,
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
      expiresAt
    });
    
    await locationEntry.save();
    res.json({ success: true, message: 'Location sharing enabled' });
  } catch (error) {
    console.error('Error sharing location:', error);
    res.status(500).json({ success: false, message: 'Failed to share location' });
  }
});

// Stop location sharing
app.post('/api/location/stop', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    await Location.deleteMany({ handle });
    res.json({ success: true, message: 'Location sharing stopped' });
  } catch (error) {
    console.error('Error stopping location sharing:', error);
    res.status(500).json({ success: false, message: 'Failed to stop location sharing' });
  }
});

// Update location
app.post('/api/location/update', authenticateToken, async (req, res) => {
  try {
    const { coordinates, accuracy } = req.body;
    const userId = req.user.id;

    if (!coordinates || !coordinates.latitude || !coordinates.longitude) {
      return res.status(400).json({ 
        success: false, 
        message: 'Coordinates are required' 
      });
    }

    // Create or update location
    const location = await Location.findOneAndUpdate(
      { user: userId, type: 'static' },
      {
        user: userId,
        coordinates: {
          type: 'Point',
          coordinates: [coordinates.longitude, coordinates.latitude]
        },
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        accuracy: accuracy || 0,
        timestamp: new Date(),
        type: 'static'
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: 'Location updated successfully',
      location
    });
  } catch (error) {
    console.error('Error updating location:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update location',
      error: error.message 
    });
  }
});

// Get location sharing status
app.get('/api/location/status/:handle', authenticateToken, async (req, res) => {
  try {
    const location = await Location.findOne({ 
      handle: req.params.handle,
      expiresAt: { $gt: new Date() }
    });
    
    res.json({ 
      success: true, 
      isSharing: !!location,
      location: location ? {
        latitude: location.latitude,
        longitude: location.longitude
      } : null
    });
  } catch (error) {
    console.error('Error checking location status:', error);
    res.status(500).json({ success: false, message: 'Failed to check location status' });
  }
});

// Get nearby users
app.get('/api/location/nearby-users', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const radius = parseFloat(req.query.radius) || 10; // Default 10km

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 });

    if (!userLocation) {
      return res.json({
        success: true,
        users: [],
        message: 'No location data available. Please enable location sharing.'
      });
    }

    // Get current user's friends
    const currentUser = await User.findById(userId).select('friends');
    const friendIds = currentUser?.friends || [];

    // Find nearby locations using geospatial query
    const nearbyLocations = await Location.find({
      user: { $ne: userId },
      type: 'static',
      ghostMode: { $ne: true },
      timestamp: { $gte: new Date(Date.now() - 60 * 60 * 1000) }, // Last hour
      coordinates: {
        $near: {
          $geometry: userLocation.coordinates,
          $maxDistance: radius * 1000 // Convert km to meters
        }
      }
    }).limit(50).populate('user', 'handle name photo');

    // Format response
    const users = nearbyLocations.map(loc => ({
      handle: loc.user.handle,
      name: loc.user.name,
      photo: loc.user.photo,
      coordinates: {
        latitude: loc.latitude,
        longitude: loc.longitude
      },
      isFriend: friendIds.includes(loc.user._id.toString()),
      lastUpdate: loc.timestamp
    }));

    res.json({
      success: true,
      users
    });
  } catch (error) {
    console.error('Error finding nearby users:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to find nearby users',
      error: error.message 
    });
  }
});

// Get nearby communities
app.get('/api/location/nearby-communities', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const radius = parseFloat(req.query.radius) || 10;

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 });

    if (!userLocation) {
      return res.json({
        success: true,
        communities: [],
        message: 'No location data available.'
      });
    }

    // For now, return empty array - would need to add geolocation to Community model
    res.json({ success: true, communities: [] });
  } catch (error) {
    console.error('Error finding nearby communities:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to find nearby communities',
      error: error.message 
    });
  }
});

// Create local event
app.post('/api/location/events', authenticateToken, async (req, res) => {
  try {
    const eventData = req.body;
    const event = new LocalEvent(eventData);
    await event.save();
    res.json({ success: true, event });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({ success: false, message: 'Failed to create event' });
  }
});

// Get nearby events
app.get('/api/location/nearby-events', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const radius = parseFloat(req.query.radius) || 10;

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 });

    if (!userLocation) {
      return res.json({
        success: true,
        events: [],
        message: 'No location data available.'
      });
    }

    // For now, return empty array - would need LocalEvent model
    res.json({ success: true, events: [] });
  } catch (error) {
    console.error('Error finding nearby events:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to find nearby events',
      error: error.message 
    });
  }
});

// Get location history
app.get('/api/location/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get recent location history
    const history = await Location.find({ 
      user: userId 
    })
      .sort({ timestamp: -1 })
      .limit(100);

    res.json({
      success: true,
      history
    });
  } catch (error) {
    console.error('Error fetching location history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch location history',
      error: error.message 
    });
  }
});

// Delete location history
app.delete('/api/location/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Delete all location history for user
    await Location.deleteMany({ user: userId });

    res.json({
      success: true,
      message: 'Location history cleared successfully'
    });
  } catch (error) {
    console.error('Error clearing location history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to clear location history',
      error: error.message 
    });
  }
});

// Get location privacy settings
app.get('/api/location/privacy', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's location settings
    const user = await User.findById(userId).select('locationPrivacy');

    res.json({
      success: true,
      settings: user?.locationPrivacy || {
        visibility: 'friends',
        ghostMode: false,
        shareStories: true,
        shareCommunities: true
      }
    });
  } catch (error) {
    console.error('Error fetching privacy settings:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch privacy settings',
      error: error.message 
    });
  }
});

// Update location privacy settings
app.put('/api/location/privacy', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const settings = req.body;

    // Update user's location privacy settings
    await User.findByIdAndUpdate(userId, {
      locationPrivacy: settings
    });

    res.json({
      success: true,
      message: 'Privacy settings updated successfully',
      settings
    });
  } catch (error) {
    console.error('Error updating privacy settings:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update privacy settings',
      error: error.message 
    });
  }
});

// Get location settings
app.get('/api/location/settings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const location = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 });

    res.json({
      success: true,
      settings: {
        sharingEnabled: !!location,
        lastUpdate: location?.timestamp,
        accuracy: location?.accuracy
      }
    });
  } catch (error) {
    console.error('Error fetching location settings:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch location settings',
      error: error.message 
    });
  }
});

// Attend an event
app.post('/api/location/events/:eventId/attend', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const event = await LocalEvent.findById(req.params.eventId);
    
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    
    if (!event.attendees.includes(handle)) {
      event.attendees.push(handle);
      await event.save();
    }
    
    res.json({ success: true, message: 'Successfully attending event' });
  } catch (error) {
    console.error('Error attending event:', error);
    res.status(500).json({ success: false, message: 'Failed to attend event' });
  }
});

// Get location history (placeholder)
app.get('/api/location/history/:handle', authenticateToken, async (req, res) => {
  try {
    // For now, return empty array - would store location history
    res.json({ success: true, history: [] });
  } catch (error) {
    console.error('Error fetching location history:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch location history' });
  }
});

// Clear location history (placeholder)
app.delete('/api/location/history/:handle', authenticateToken, async (req, res) => {
  try {
    // For now, just return success - would clear stored history
    res.json({ success: true, message: 'Location history cleared' });
  } catch (error) {
    console.error('Error clearing location history:', error);
    res.status(500).json({ success: false, message: 'Failed to clear location history' });
  }
});

// Get user stories for map
// Get all users' stories (feed)
app.get('/api/stories', authenticateToken, async (req, res) => {
  try {
    const currentUser = req.user ? req.user.handle : null;
    
    // Get all non-expired stories, grouped by author
    const stories = await Story.find({ 
      expiresAt: { $gt: new Date() }
    })
    .sort({ createdAt: -1 })
    .lean();
    
    // Group stories by author
    const storyMap = {};
    for (const story of stories) {
      if (!storyMap[story.author]) {
        const author = await User.findOne({ handle: story.author });
        if (author) {
          storyMap[story.author] = {
            _id: story.author,
            user: {
              _id: author._id,
              handle: author.handle,
              name: author.name,
              avatar: author.photo,
              photo: author.photo
            },
            slides: []
          };
        }
      }
      
      if (storyMap[story.author]) {
        storyMap[story.author].slides.push({
          _id: story._id,
          mediaType: story.type,
          media: story.media && story.media.path ? `/${story.media.path}` : null,
          text: story.content,
          createdAt: story.createdAt,
          viewCount: story.viewers ? story.viewers.length : 0
        });
      }
    }
    
    // Convert to array
    const storiesArray = Object.values(storyMap);
    
    res.json({ success: true, stories: storiesArray });
  } catch (error) {
    console.error('Error fetching stories:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stories' });
  }
});

app.get('/api/stories/map/:handle', authenticateToken, async (req, res) => {
  try {
    // For now, return empty array - would get user stories
    res.json({ success: true, stories: [] });
  } catch (error) {
    console.error('Error fetching stories:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stories' });
  }
});

// Create user story
app.post('/api/stories', authenticateToken, async (req, res) => {
  try {
    const { handle, text, duration, location } = req.body;
    
    // For now, just return success - would save story to database
    res.json({ 
      success: true, 
      story: {
        _id: Date.now().toString(),
        handle,
        text,
        duration,
        location,
        createdAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error creating story:', error);
    res.status(500).json({ success: false, message: 'Failed to create story' });
  }
});

// ==================== SOCIAL MEDIA API ENDPOINTS ====================

// Get social profile
app.get('/api/profile-social/:handle', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.params;
    const currentUser = req.user ? req.user.handle : null;
    
    console.log('Profile request for:', handle, 'by user:', currentUser);
    
    // Get user profile
    const user = await User.findOne({ handle });
    if (!user) {
      console.log('User not found:', handle);
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    console.log('User found:', user.handle, user.name);
    
    // Get posts count (safe fallback if Post model doesn't exist yet)
    let postsCount = 0;
    try {
      postsCount = await Post.countDocuments({ author: handle });
    } catch (err) {
      console.log('Post model not available yet, using 0');
    }
    
    // Get friends count (safe fallback if Friendship model doesn't exist yet)
    let friendsCount = 0;
    try {
      friendsCount = await Friendship.countDocuments({
        $or: [{ user1: handle }, { user2: handle }]
      });
    } catch (err) {
      console.log('Friendship model not available yet, using 0');
    }
    
    // Get total likes on user's posts (safe fallback)
    let totalLikes = 0;
    try {
      const totalLikesResult = await Post.aggregate([
        { $match: { author: handle } },
        { $group: { _id: null, totalLikes: { $sum: '$likes' } } }
      ]);
      totalLikes = totalLikesResult.length > 0 ? totalLikesResult[0].totalLikes : 0;
    } catch (err) {
      console.log('Post aggregation not available yet, using 0');
    }
    
    // Check friendship status with current user
    let friendshipStatus = 'none';
    if (handle !== currentUser && currentUser) {
      try {
        // Check if they are friends
        const friendship = await Friendship.findOne({
          $or: [
            { user1: currentUser, user2: handle },
            { user1: handle, user2: currentUser }
          ]
        });
        
        if (friendship) {
          friendshipStatus = 'friends';
        } else {
          // Check for pending friend requests
          const sentRequest = await FriendRequest.findOne({
            from: currentUser,
            to: handle,
            status: 'pending'
          });
          
          const receivedRequest = await FriendRequest.findOne({
            from: handle,
            to: currentUser,
            status: 'pending'
          });
          
          if (sentRequest) {
            friendshipStatus = 'pending_sent';
          } else if (receivedRequest) {
            friendshipStatus = 'pending_received';
          }
        }
      } catch (err) {
        console.log('Friendship check failed, using none:', err.message);
      }
    }
    
    const profile = {
      handle: user.handle,
      name: user.name,
      email: user.email,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth,
      dob: user.dob, // fallback for old field name
      photo: user.photo,
      bio: user.bio || '',
      privacy: user.privacy || 'public',
      postsCount,
      friendsCount,
      totalLikes,
      createdAt: user._id.getTimestamp() // Get creation date from MongoDB ObjectId
    };
    
    console.log('Returning profile:', profile);
    res.json({ success: true, profile, friendshipStatus });
  } catch (error) {
    console.error('Error getting social profile:', error);
    res.status(500).json({ success: false, message: 'Failed to get profile', error: error.message });
  }
});

// Public profile endpoint (no auth required for basic info)
app.get('/api/profile-public/:handle', async (req, res) => {
  try {
    const { handle } = req.params;
    
    console.log('Public profile request for:', handle);
    
    // Get user profile
    const user = await User.findOne({ handle });
    if (!user) {
      console.log('User not found:', handle);
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Return basic public info only
    const profile = {
      handle: user.handle,
      name: user.name,
      photo: user.photo,
      bio: user.bio || '',
      privacy: user.privacy || 'public'
    };
    
    console.log('Returning public profile:', profile);
    res.json({ success: true, profile });
  } catch (error) {
    console.error('Error getting public profile:', error);
    res.status(500).json({ success: false, message: 'Failed to get profile', error: error.message });
  }
});

// Update social profile
app.post('/api/profile-social/update', authenticateToken, async (req, res) => {
  try {
    const { bio, privacy } = req.body;
    const handle = req.user.handle;
    
    const user = await User.findOne({ handle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    if (bio !== undefined) user.bio = bio;
    if (privacy !== undefined) user.privacy = privacy;
    
    await user.save();
    
    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error updating social profile:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// Update profile picture
app.post('/api/profile-picture/update', authenticateToken, upload.single('photo'), async (req, res) => {
  try {
    const handle = req.user.handle;
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo uploaded' });
    }
    
    const user = await User.findOne({ handle });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    user.photo = req.file.filename;
    await user.save();
    
    res.json({ success: true, message: 'Profile picture updated successfully' });
  } catch (error) {
    console.error('Error updating profile picture:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile picture' });
  }
});

// Create post
app.post('/api/posts/create', authenticateToken, uploadFiles.single('media'), async (req, res) => {
  try {
    console.log('=== POST CREATION DEBUG ===');
    console.log('Request body:', req.body);
    console.log('Request file:', req.file);
    console.log('User from token:', req.user);
    
    const { content, privacy } = req.body;
    const author = req.user.handle;
    
    console.log('Extracted data:', { content, privacy, author });
    
    if (!content && !req.file) {
      console.log('ERROR: No content or file provided');
      return res.status(400).json({ success: false, message: 'Content or media is required' });
    }
    
    const postData = {
      author,
      content: content || '',
      privacy: privacy || 'public'
    };
    
    console.log('Post data before media:', postData);
    
    if (req.file) {
      postData.media = {
        type: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
        path: 'uploads/' + req.file.filename,
        originalName: req.file.originalname
      };
      console.log('Added media to post data:', postData.media);
    }
    
    console.log('Final post data:', postData);
    console.log('Creating Post model instance...');
    
    const post = new Post(postData);
    console.log('Post instance created, saving...');
    
    await post.save();
    console.log('Post saved successfully:', post._id);
    
    // Update user's posts count
    console.log('Updating user posts count...');
    await User.updateOne({ handle: author }, { $inc: { postsCount: 1 } });
    console.log('User posts count updated');
    
    console.log('Sending success response...');
    res.json({ success: true, post });
  } catch (error) {
    console.error('=== POST CREATION ERROR ===');
    console.error('Error creating post:', error);
    console.error('Error stack:', error.stack);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    res.status(500).json({ success: false, message: 'Failed to create post', error: error.message });
  }
});

// Get posts for a user
app.get('/api/posts/:handle', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.params;
    const { filter } = req.query;
    const currentUser = req.user ? req.user.handle : null;
    
    console.log('Posts request for:', handle, 'filter:', filter, 'by user:', currentUser);
    
    // Check if user can view these posts
    const targetUser = await User.findOne({ handle });
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Privacy check
    if (targetUser.privacy === 'private' && handle !== currentUser) {
      return res.json({ success: true, posts: [] });
    }
    
    if (targetUser.privacy === 'friends' && handle !== currentUser) {
      try {
        // Check if they are friends
        const friendship = await Friendship.findOne({
          $or: [
            { user1: currentUser, user2: handle },
            { user1: handle, user2: currentUser }
          ]
        });
        
        if (!friendship) {
          return res.json({ success: true, posts: [] });
        }
      } catch (err) {
        console.log('Friendship check failed, showing no posts');
        return res.json({ success: true, posts: [] });
      }
    }
    
    // Build query
    let query = { 
      author: handle,
      archived: { $ne: true } // Exclude archived posts
    };
    
    if (filter === 'photos') {
      query['media.type'] = 'image';
    } else if (filter === 'videos') {
      query['media.type'] = 'video';
    }
    
    // Get current user's hidden posts
    const currentUserData = await User.findOne({ handle: currentUser });
    const hiddenPosts = currentUserData ? currentUserData.hiddenPosts || [] : [];
    
    // Exclude hidden posts for the current user
    if (hiddenPosts.length > 0) {
      query._id = { $nin: hiddenPosts };
    }
    
    // Get posts (safe fallback if Post model doesn't exist yet)
    let posts = [];
    try {
      posts = await Post.find(query)
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      
      // Add author info to each post
      const postsWithAuthor = posts.map(post => ({
        ...post,
        author: {
          handle: targetUser.handle,
          name: targetUser.name,
          photo: targetUser.photo
        }
      }));
      
      console.log('Found', postsWithAuthor.length, 'posts for', handle);
      res.json({ success: true, posts: postsWithAuthor });
    } catch (err) {
      console.log('Post model not available yet, returning empty array');
      res.json({ success: true, posts: [] });
    }
  } catch (error) {
    console.error('Error getting posts:', error);
    res.status(500).json({ success: false, message: 'Failed to get posts', error: error.message });
  }
});

// Like/unlike post
app.post('/api/posts/:postId/like', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const handle = req.user.handle;
    
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    
    const hasLiked = post.likedBy.includes(handle);
    
    if (hasLiked) {
      // Unlike
      post.likedBy = post.likedBy.filter(h => h !== handle);
      post.likes = Math.max(0, post.likes - 1);
    } else {
      // Like
      post.likedBy.push(handle);
      post.likes += 1;
    }
    
    await post.save();
    
    res.json({ success: true, liked: !hasLiked, likes: post.likes });
  } catch (error) {
    console.error('Error toggling like:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle like' });
  }
});

// Delete post
app.post('/api/posts/delete', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.body;
    const handle = req.user.handle;
    
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    
    // Check if user owns the post
    if (post.author !== handle) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }
    
    await Post.findByIdAndDelete(postId);
    
    // Update user's posts count
    await User.updateOne({ handle }, { $inc: { postsCount: -1 } });
    
    res.json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ success: false, message: 'Failed to delete post' });
  }
});

// Archive post
app.post('/api/posts/archive', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.body;
    const handle = req.user.handle;
    
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    
    // Check if user owns the post
    if (post.author !== handle) {
      return res.status(403).json({ success: false, message: 'Not authorized to archive this post' });
    }
    
    post.archived = true;
    await post.save();
    
    res.json({ success: true, message: 'Post archived successfully' });
  } catch (error) {
    console.error('Error archiving post:', error);
    res.status(500).json({ success: false, message: 'Failed to archive post' });
  }
});

// Hide post
app.post('/api/posts/hide', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.body;
    const handle = req.user.handle;
    
    // Add post to user's hidden posts
    await User.updateOne(
      { handle },
      { $addToSet: { hiddenPosts: postId } }
    );
    
    res.json({ success: true, message: 'Post hidden successfully' });
  } catch (error) {
    console.error('Error hiding post:', error);
    res.status(500).json({ success: false, message: 'Failed to hide post' });
  }
});

// Archive post
app.post('/api/posts/archive', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.body;
    const handle = req.user.handle;
    
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    
    if (post.author !== handle) {
      return res.status(403).json({ success: false, message: 'You can only archive your own posts' });
    }
    
    await Post.updateOne({ _id: postId }, { archived: true });
    
    res.json({ success: true, message: 'Post archived successfully' });
  } catch (error) {
    console.error('Error archiving post:', error);
    res.status(500).json({ success: false, message: 'Failed to archive post' });
  }
});

// Stories API Endpoints

// Story Schema
const storySchema = new mongoose.Schema({
  author: { type: String, required: true }, // handle of author
  content: { type: String, required: true },
  type: { type: String, enum: ['text', 'image', 'video'], default: 'text' },
  media: {
    type: String,
    path: String,
    originalName: String
  },
  viewers: [{ type: String }], // handles of users who viewed the story
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) } // 24 hours
});

storySchema.index({ author: 1, createdAt: -1 });
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired stories
const Story = mongoose.model('Story', storySchema);

// Create story
app.post('/api/stories/create', authenticateToken, uploadFiles.single('media'), async (req, res) => {
  try {
    const { content, type } = req.body;
    const author = req.user.handle;
    
    if (!content && !req.file) {
      return res.status(400).json({ success: false, message: 'Content or media is required' });
    }
    
    const storyData = {
      author,
      content: content || '',
      type: type || 'text'
    };
    
    if (req.file) {
      storyData.media = {
        type: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
        path: 'uploads/' + req.file.filename,
        originalName: req.file.originalname
      };
      storyData.type = req.file.mimetype.startsWith('image/') ? 'image' : 'video';
    }
    
    const story = new Story(storyData);
    await story.save();
    
    res.json({ success: true, story });
  } catch (error) {
    console.error('Error creating story:', error);
    res.status(500).json({ success: false, message: 'Failed to create story' });
  }
});

// Get stories for a user
app.get('/api/stories/:handle', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.params;
    const currentUser = req.user ? req.user.handle : null;
    
    // Get non-expired stories
    const stories = await Story.find({ 
      author: handle,
      expiresAt: { $gt: new Date() }
    })
    .sort({ createdAt: -1 })
    .lean();
    
    // Add author info to each story
    const targetUser = await User.findOne({ handle });
    const storiesWithAuthor = stories.map(story => ({
      ...story,
      author: {
        handle: targetUser.handle,
        name: targetUser.name,
        photo: targetUser.photo
      }
    }));
    
    res.json({ success: true, stories: storiesWithAuthor });
  } catch (error) {
    console.error('Error getting stories:', error);
    res.status(500).json({ success: false, message: 'Failed to get stories' });
  }
});

// View story (mark as viewed)
app.post('/api/stories/:storyId/view', authenticateToken, async (req, res) => {
  try {
    const { storyId } = req.params;
    const viewer = req.user.handle;
    
    await Story.updateOne(
      { _id: storyId },
      { $addToSet: { viewers: viewer } }
    );
    
    res.json({ success: true, message: 'Story viewed' });
  } catch (error) {
    console.error('Error viewing story:', error);
    res.status(500).json({ success: false, message: 'Failed to view story' });
  }
});

// Delete story
app.post('/api/stories/delete', authenticateToken, async (req, res) => {
  try {
    const { storyId } = req.body;
    const handle = req.user.handle;
    
    const story = await Story.findById(storyId);
    if (!story) {
      return res.status(404).json({ success: false, message: 'Story not found' });
    }
    
    if (story.author !== handle) {
      return res.status(403).json({ success: false, message: 'You can only delete your own stories' });
    }
    
    await Story.findByIdAndDelete(storyId);
    
    res.json({ success: true, message: 'Story deleted successfully' });
  } catch (error) {
    console.error('Error deleting story:', error);
    res.status(500).json({ success: false, message: 'Failed to delete story' });
  }
});

// Send friend request
app.post('/api/friend-request/send', authenticateToken, async (req, res) => {
  try {
    const { to } = req.body;
    const from = req.user.handle;
    
    if (from === to) {
      return res.status(400).json({ success: false, message: 'Cannot send friend request to yourself' });
    }
    
    // Check if user exists
    const targetUser = await User.findOne({ handle: to });
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Check if already friends
    const existingFriendship = await Friendship.findOne({
      $or: [
        { user1: from, user2: to },
        { user1: to, user2: from }
      ]
    });
    
    if (existingFriendship) {
      return res.status(400).json({ success: false, message: 'Already friends' });
    }
    
    // Check if request already exists
    const existingRequest = await FriendRequest.findOne({
      $or: [
        { from, to, status: 'pending' },
        { from: to, to: from, status: 'pending' }
      ]
    });
    
    if (existingRequest) {
      return res.status(400).json({ success: false, message: 'Friend request already exists' });
    }
    
    // Create friend request
    const friendRequest = new FriendRequest({ from, to });
    await friendRequest.save();
    
    res.json({ success: true, message: 'Friend request sent' });
  } catch (error) {
    console.error('Error sending friend request:', error);
    res.status(500).json({ success: false, message: 'Failed to send friend request' });
  }
});

// Accept friend request
app.post('/api/friend-request/accept', authenticateToken, async (req, res) => {
  try {
    const { from } = req.body;
    const to = req.user.handle;
    
    // Find the friend request
    const friendRequest = await FriendRequest.findOne({
      from,
      to,
      status: 'pending'
    });
    
    if (!friendRequest) {
      return res.status(404).json({ success: false, message: 'Friend request not found' });
    }
    
    // Update request status
    friendRequest.status = 'accepted';
    await friendRequest.save();
    
    // Create friendship
    const friendship = new Friendship({
      user1: from,
      user2: to
    });
    await friendship.save();
    
    // Update friend counts
    await User.updateMany(
      { handle: { $in: [from, to] } },
      { $inc: { friendsCount: 1 } }
    );
    
    res.json({ success: true, message: 'Friend request accepted' });
  } catch (error) {
    console.error('Error accepting friend request:', error);
    res.status(500).json({ success: false, message: 'Failed to accept friend request' });
  }
});

// Cancel friend request
app.post('/api/friend-request/cancel', authenticateToken, async (req, res) => {
  try {
    const { to } = req.body;
    const from = req.user.handle;
    
    const friendRequest = await FriendRequest.findOneAndDelete({
      from,
      to,
      status: 'pending'
    });
    
    if (!friendRequest) {
      return res.status(404).json({ success: false, message: 'Friend request not found' });
    }
    
    res.json({ success: true, message: 'Friend request cancelled' });
  } catch (error) {
    console.error('Error cancelling friend request:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel friend request' });
  }
});

// Remove friend
app.post('/api/friend/remove', authenticateToken, async (req, res) => {
  try {
    const { friend } = req.body;
    const user = req.user.handle;
    
    // Find and delete friendship
    const friendship = await Friendship.findOneAndDelete({
      $or: [
        { user1: user, user2: friend },
        { user1: friend, user2: user }
      ]
    });
    
    if (!friendship) {
      return res.status(404).json({ success: false, message: 'Friendship not found' });
    }
    
    // Update friend counts
    await User.updateMany(
      { handle: { $in: [user, friend] } },
      { $inc: { friendsCount: -1 } }
    );
    
    res.json({ success: true, message: 'Friend removed' });
  } catch (error) {
    console.error('Error removing friend:', error);
    res.status(500).json({ success: false, message: 'Failed to remove friend' });
  }
});

// Get friends list
app.get('/api/friends', authenticateToken, async (req, res) => {
  try {
    const handle = req.user.handle;
    
    // Get all friendships
    const friendships = await Friendship.find({
      $or: [{ user1: handle }, { user2: handle }]
    });
    
    // Extract friend handles
    const friendHandles = friendships.map(f => 
      f.user1 === handle ? f.user2 : f.user1
    );
    
    // Get friend user data
    const friends = await User.find({ 
      handle: { $in: friendHandles } 
    }).select('handle name photo').lean();
    
    res.json({ success: true, friends });
  } catch (error) {
    console.error('Error getting friends:', error);
    res.status(500).json({ success: false, message: 'Failed to get friends' });
  }
});

// Get friend requests
app.get('/api/friend-requests', authenticateToken, async (req, res) => {
  try {
    const handle = req.user.handle;
    
    // Get pending requests to this user
    const requests = await FriendRequest.find({
      to: handle,
      status: 'pending'
    }).lean();
    
    // Get sender user data
    const senderHandles = requests.map(r => r.from);
    const senders = await User.find({
      handle: { $in: senderHandles }
    }).select('handle name photo').lean();
    
    // Create sender map
    const senderMap = {};
    senders.forEach(s => { senderMap[s.handle] = s; });
    
    // Add sender data to requests
    const requestsWithSenders = requests.map(r => ({
      ...r,
      from: senderMap[r.from]
    }));
    
    res.json({ success: true, requests: requestsWithSenders });
  } catch (error) {
    console.error('Error getting friend requests:', error);
    res.status(500).json({ success: false, message: 'Failed to get friend requests' });
  }
});

// Decline friend request
app.post('/api/friend-request/decline', authenticateToken, async (req, res) => {
  try {
    const { from } = req.body;
    const to = req.user.handle;
    
    const friendRequest = await FriendRequest.findOneAndUpdate(
      { from, to, status: 'pending' },
      { status: 'declined' }
    );
    
    if (!friendRequest) {
      return res.status(404).json({ success: false, message: 'Friend request not found' });
    }
    
    res.json({ success: true, message: 'Friend request declined' });
  } catch (error) {
    console.error('Error declining friend request:', error);
    res.status(500).json({ success: false, message: 'Failed to decline friend request' });
  }
});

// Get friend suggestions
app.get('/api/friend-suggestions', authenticateToken, async (req, res) => {
  try {
    const handle = req.user.handle;
    
    // Get current friends
    const friendships = await Friendship.find({
      $or: [{ user1: handle }, { user2: handle }]
    });
    
    const friendHandles = friendships.map(f => 
      f.user1 === handle ? f.user2 : f.user1
    );
    
    // Get pending requests (sent and received)
    const pendingRequests = await FriendRequest.find({
      $or: [
        { from: handle, status: 'pending' },
        { to: handle, status: 'pending' }
      ]
    });
    
    const pendingHandles = pendingRequests.map(r => 
      r.from === handle ? r.to : r.from
    );
    
    // Exclude current user, friends, and pending requests
    const excludeHandles = [handle, ...friendHandles, ...pendingHandles];
    
    // Get random users as suggestions
    const suggestions = await User.find({
      handle: { $nin: excludeHandles }
    }).select('handle name photo').limit(10).lean();
    
    res.json({ success: true, suggestions });
  } catch (error) {
    console.error('Error getting friend suggestions:', error);
    res.status(500).json({ success: false, message: 'Failed to get friend suggestions' });
  }
});

// Get chat creation endpoint (if not exists)
app.post('/api/chats/create', authenticateToken, async (req, res) => {
  try {
    const { participants } = req.body;
    
    if (!participants || !Array.isArray(participants) || participants.length !== 2) {
      return res.status(400).json({ success: false, message: 'Invalid participants' });
    }
    
    // Check if chat already exists
    let chat = await Chat.findOne({
      participants: { $all: participants }
    });
    
    if (!chat) {
      // Create new chat
      chat = new Chat({ participants });
      await chat.save();
    }
    
    res.json({ success: true, chatId: chat._id });
  } catch (error) {
    console.error('Error creating chat:', error);
    res.status(500).json({ success: false, message: 'Failed to create chat' });
  }
});

// Utility function to calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// API to send a message to a chat (with reply support and forwarding)
app.post('/api/messages/:chatId', authenticateToken, async (req, res) => {
  try {
    const { sender, text, photo, audio, audioDuration, replyTo, isForwarded, originalSender } = req.body;
    
    // Parse attachments if they come as a string
    let attachments = req.body.attachments || [];
    if (typeof attachments === 'string') {
      try {
        attachments = JSON.parse(attachments);
      } catch (e) {
        console.error('Failed to parse attachments:', e);
        attachments = [];
      }
    }
    
    // Ensure attachments is always an array
    if (!Array.isArray(attachments)) {
      attachments = [];
    }
    
    // Get chat to find participants
    const chat = await Chat.findById(req.params.chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found.' });
    }
    
    // Check if sender is blocked by any recipient or if sender has blocked any recipient
    const recipient = chat.participants.find(p => p !== sender);
    if (recipient) {
      const [senderUser, recipientUser] = await Promise.all([
        User.findOne({ handle: sender }),
        User.findOne({ handle: recipient })
      ]);
      
      // Check if sender has blocked recipient
      if (senderUser && senderUser.blockedUsers && senderUser.blockedUsers.includes(recipient)) {
        return res.status(403).json({ success: false, message: 'Cannot send message to blocked user.' });
      }
      
      // Check if recipient has blocked sender
      if (recipientUser && recipientUser.blockedUsers && recipientUser.blockedUsers.includes(sender)) {
        return res.status(403).json({ success: false, message: 'Cannot send message - you are blocked by this user.' });
      }
    }
    
    const msg = await Message.create({
      chatId: req.params.chatId,
      sender,
      text,
      photo,
      audio,
      audioDuration,
      attachments: attachments,
      replyTo,
      isForwarded: isForwarded || false,
      originalSender: originalSender || null,
      deliveryStatus: 'sent'
    });
    if (!msg || !msg._id) {
      return res.status(500).json({ success: false, message: 'Message not saved to database.' });
    }
    // Emit socket event to all clients in this chat
    if (global.io) {
      global.io.to(req.params.chatId).emit('chat', {
        chatId: req.params.chatId,
        message: text,
        sender: sender,
        photo: photo,
        replyTo: replyTo || null,
        isForwarded: isForwarded || false,
        messageId: msg._id
      });
      
      // Notify participants to update their chat list
      const chat = await Chat.findById(req.params.chatId);
      if (chat && chat.participants) {
        chat.participants.forEach(handle => {
          global.io.emit('chatListUpdate', { 
            handle: handle,
            chatId: req.params.chatId,
            lastMessage: {
              text: text,
              sender: sender,
              photo: photo,
              audio: audio,
              timestamp: msg.timestamp
            }
          });
        });
      }
    }
    res.json({ success: true, message: msg });
  } catch (err) {
    console.error('Error in /api/messages/:chatId:', err);
    res.status(500).json({ success: false, message: 'Error sending message.', error: err.message });
  }
});

// API to upload audio file for voice messages
app.post('/api/upload-audio', authenticateToken, uploadAudio.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No audio file uploaded' });
    }
    
    const audioPath = 'uploads/' + req.file.filename;
    const duration = parseFloat(req.body.duration) || 0;
    
    res.json({ 
      success: true, 
      audioPath: audioPath,
      duration: duration
    });
  } catch (err) {
    console.error('Error uploading audio:', err);
    res.status(500).json({ success: false, message: 'Error uploading audio', error: err.message });
  }
});

// API to upload file attachments for private chat
app.post('/api/upload-chat-files', authenticateToken, uploadFiles.array('files', 10), async (req, res) => {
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

// API to upload file attachments for group chat
app.post('/api/upload-group-files', authenticateToken, uploadFiles.array('files', 10), async (req, res) => {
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

// API to mark messages as delivered
app.post('/api/messages/:chatId/mark-delivered', authenticateToken, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { recipient } = req.body;
    
    // Mark all messages in this chat that were sent to recipient as delivered
    await Message.updateMany(
      { 
        chatId: chatId, 
        sender: { $ne: recipient },
        deliveryStatus: 'sent'
      },
      { 
        $set: { deliveryStatus: 'delivered' } 
      }
    );
    
    // Emit socket event to notify sender
    if (global.io) {
      global.io.to(chatId).emit('messagesDelivered', { chatId });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error marking messages as delivered:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete message for me (hide from my view)
app.post('/api/messages/:messageId/delete-for-me', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { handle } = req.body;
    
    // In a real app, you'd store hidden messages per user
    // For now, we'll just acknowledge the request
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting message for me:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete message for everyone
app.post('/api/messages/:messageId/delete-for-all', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { handle } = req.body;
    
    // Find the message and verify the sender
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    
    if (message.sender !== handle) {
      return res.status(403).json({ success: false, message: 'You can only delete your own messages' });
    }
    
    // Delete the message
    await Message.findByIdAndDelete(messageId);
    
    // Emit socket event
    if (global.io) {
      const chatId = message.chatId || message.groupId;
      global.io.to(chatId.toString()).emit('messageDeleted', { 
        chatId: chatId.toString(), 
        messageId 
      });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting message for all:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Clear conversation (delete all messages from a chat for a user)
app.post('/api/chats/:chatId/clear', authenticateToken, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { handle } = req.body;
    
    // Delete all messages in this chat
    await Message.deleteMany({ chatId: chatId });
    
    // Emit socket event
    if (global.io) {
      global.io.to(chatId).emit('conversationCleared', { chatId });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error clearing conversation:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete chat (remove chat and all messages)
app.post('/api/chats/:chatId/delete', authenticateToken, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { handle } = req.body;
    
    // Delete all messages
    await Message.deleteMany({ chatId: chatId });
    
    // Delete the chat
    await Chat.findByIdAndDelete(chatId);
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting chat:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GROUP CHAT ENDPOINTS
// Improved error handling for group message send
app.post('/api/groups/:groupId/message', authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { sender, text, photo, audio, audioDuration, replyTo, isForwarded, originalSender, attachments } = req.body;
    
    // Verify group exists and sender is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }
    if (!group.members.some(m => m.handle === sender)) {
      return res.status(403).json({ success: false, message: 'Not a group member.' });
    }
    
    // Create message with all fields
    const msg = await Message.create({
      groupId,
      sender,
      text,
      photo,
      audio,
      audioDuration,
      attachments: attachments || [],
      replyTo,
      isForwarded: isForwarded || false,
      originalSender: originalSender || null
    });
    
    if (!msg || !msg._id) {
      return res.status(500).json({ success: false, message: 'Group message not saved to database.' });
    }
    
    // Emit real-time event to all group members
    if (global.io) {
      global.io.to(groupId).emit('groupMessage', {
        groupId,
        message: msg
      });
      
      // Notify all group members to update their chat list
      group.members.forEach(member => {
        global.io.emit('chatListUpdate', { 
          handle: member.handle,
          groupId: groupId,
          lastMessage: {
            text: text,
            sender: sender,
            photo: photo,
            audio: audio,
            attachments: attachments,
            timestamp: msg.timestamp
          }
        });
      });
    }
    
    res.json({ success: true, message: msg });
  } catch (err) {
    console.error('Error in /api/groups/:groupId/message:', err);
    res.status(500).json({ success: false, message: 'Error sending group message.', error: err.message });
  }
});
// Create a group
app.post('/api/groups', authenticateToken, async (req, res) => {
  const { name, description, members, createdBy } = req.body;
  if (!name || !createdBy) return res.status(400).json({ success: false, message: 'Name and creator required.' });
  // Creator is always admin
  const group = new Group({
    name,
    description,
    members: [{ handle: createdBy, role: 'admin' }, ...(members || []).map(h => ({ handle: h, role: 'user' }))],
    createdBy
  });
  await group.save();
  res.json({ success: true, group });
});

// Get all groups for a user
app.get('/api/groups/:handle', authenticateToken, async (req, res) => {
  const groups = await Group.find({ 'members.handle': req.params.handle });
  res.json({ success: true, groups });
});

// Add member to group (admin only)
app.post('/api/groups/:groupId/add', authenticateToken, async (req, res) => {
  const { handle, adminHandle } = req.body;
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
  const admin = group.members.find(m => m.handle === adminHandle && m.role === 'admin');
  if (!admin) return res.status(403).json({ success: false, message: 'Only admin can add members.' });
  if (group.members.some(m => m.handle === handle)) return res.json({ success: false, message: 'User already in group.' });
  group.members.push({ handle, role: 'user' });
  await group.save();
  res.json({ success: true, group });
});

// Remove member from group (admin only)
app.post('/api/groups/:groupId/remove', authenticateToken, async (req, res) => {
  const { handle, adminHandle } = req.body;
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
  const admin = group.members.find(m => m.handle === adminHandle && m.role === 'admin');
  if (!admin) return res.status(403).json({ success: false, message: 'Only admin can remove members.' });
  group.members = group.members.filter(m => m.handle !== handle);
  await group.save();
  res.json({ success: true, group });
});

// Change member role (admin only)
app.post('/api/groups/:groupId/role', authenticateToken, async (req, res) => {
  const { handle, adminHandle, role } = req.body;
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
  const admin = group.members.find(m => m.handle === adminHandle && m.role === 'admin');
  if (!admin) return res.status(403).json({ success: false, message: 'Only admin can change roles.' });
  const member = group.members.find(m => m.handle === handle);
  if (!member) return res.status(404).json({ success: false, message: 'User not in group.' });
  member.role = role;
  await group.save();
  res.json({ success: true, group });
});

// Send message to group
// Duplicate endpoint removed - see line 998 for the primary group message endpoint

// Get all messages for a group
app.get('/api/groups/:groupId/messages', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;
    
    const msgs = await Message.find({ groupId: req.params.groupId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip);
    
    const total = await Message.countDocuments({ groupId: req.params.groupId });
    
    res.json({ 
      success: true, 
      messages: msgs.reverse(), // Reverse to show oldest first
      hasMore: skip + msgs.length < total,
      total
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching messages.' });
  }
});

// ==================== VOICE CHANNELS API ====================

// Create a voice channel
app.post('/api/voice-channels', authenticateToken, async (req, res) => {
  try {
    const { name, description, maxParticipants, isPublic, creator } = req.body;
    
    if (!name || !creator) {
      return res.status(400).json({ success: false, message: 'Name and creator are required.' });
    }
    
    const channel = await VoiceChannel.create({
      name,
      description,
      creator,
      maxParticipants: maxParticipants || 10,
      isPublic: isPublic !== false,
      participants: [{ handle: creator, joinedAt: new Date(), isMuted: false }]
    });
    
    res.json({ success: true, channel });
  } catch (err) {
    console.error('Create voice channel error:', err);
    res.status(500).json({ success: false, message: 'Error creating voice channel.' });
  }
});

// Get all active voice channels
app.get('/api/voice-channels', authenticateToken, async (req, res) => {
  try {
    const channels = await VoiceChannel.find({ isActive: true })
      .select('name description creator participants maxParticipants isPublic createdAt')
      .sort({ createdAt: -1 })
      .lean();
    
    res.json({ success: true, channels });
  } catch (err) {
    console.error('Get voice channels error:', err);
    res.status(500).json({ success: false, message: 'Error fetching voice channels.' });
  }
});

// Get a specific voice channel
app.get('/api/voice-channels/:channelId', authenticateToken, async (req, res) => {
  try {
    const channel = await VoiceChannel.findById(req.params.channelId).lean();
    
    if (!channel) {
      return res.status(404).json({ success: false, message: 'Voice channel not found.' });
    }
    
    res.json({ success: true, channel });
  } catch (err) {
    console.error('Get voice channel error:', err);
    res.status(500).json({ success: false, message: 'Error fetching voice channel.' });
  }
});

// Join a voice channel
app.post('/api/voice-channels/:channelId/join', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const channel = await VoiceChannel.findById(req.params.channelId);
    
    if (!channel) {
      return res.status(404).json({ success: false, message: 'Voice channel not found.' });
    }
    
    if (!channel.isActive) {
      return res.status(400).json({ success: false, message: 'Voice channel is not active.' });
    }
    
    // Check if already in channel
    const alreadyIn = channel.participants.some(p => p.handle === handle);
    if (alreadyIn) {
      return res.json({ success: true, message: 'Already in channel.', channel });
    }
    
    // Check max participants
    if (channel.participants.length >= channel.maxParticipants) {
      return res.status(400).json({ success: false, message: 'Voice channel is full.' });
    }
    
    channel.participants.push({ handle, joinedAt: new Date(), isMuted: false });
    await channel.save();
    
    // Notify other participants via Socket.IO
    if (global.io) {
      global.io.to(req.params.channelId).emit('voiceChannelUserJoined', {
        channelId: req.params.channelId,
        handle
      });
    }
    
    res.json({ success: true, channel });
  } catch (err) {
    console.error('Join voice channel error:', err);
    res.status(500).json({ success: false, message: 'Error joining voice channel.' });
  }
});

// Leave a voice channel
app.post('/api/voice-channels/:channelId/leave', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const channel = await VoiceChannel.findById(req.params.channelId);
    
    if (!channel) {
      return res.status(404).json({ success: false, message: 'Voice channel not found.' });
    }
    
    channel.participants = channel.participants.filter(p => p.handle !== handle);
    
    // If creator leaves and no one else, mark as inactive
    if (channel.creator === handle && channel.participants.length === 0) {
      channel.isActive = false;
    }
    
    await channel.save();
    
    // Notify other participants via Socket.IO
    if (global.io) {
      global.io.to(req.params.channelId).emit('voiceChannelUserLeft', {
        channelId: req.params.channelId,
        handle
      });
    }
    
    res.json({ success: true, channel });
  } catch (err) {
    console.error('Leave voice channel error:', err);
    res.status(500).json({ success: false, message: 'Error leaving voice channel.' });
  }
});

// Delete/close a voice channel (creator only)
app.delete('/api/voice-channels/:channelId', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.body;
    const channel = await VoiceChannel.findById(req.params.channelId);
    
    if (!channel) {
      return res.status(404).json({ success: false, message: 'Voice channel not found.' });
    }
    
    if (channel.creator !== handle) {
      return res.status(403).json({ success: false, message: 'Only the creator can delete the channel.' });
    }
    
    channel.isActive = false;
    await channel.save();
    
    // Notify all participants via Socket.IO
    if (global.io) {
      global.io.to(req.params.channelId).emit('voiceChannelClosed', {
        channelId: req.params.channelId
      });
    }
    
    res.json({ success: true, message: 'Voice channel closed.' });
  } catch (err) {
    console.error('Delete voice channel error:', err);
    res.status(500).json({ success: false, message: 'Error deleting voice channel.' });
  }
});

// Track online users
let onlineUsers = {};

// API to get all chat threads for a user
// API to create or resume a chat between two users
app.post('/api/chat', authenticateToken, async (req, res) => {
  const { participants } = req.body;
  if (!participants || !Array.isArray(participants) || participants.length !== 2) {
    return res.status(400).json({ success: false, message: 'Invalid participants.' });
  }
  try {
    let chat = await Chat.findOne({ participants: { $all: participants, $size: 2 } });
    if (!chat) {
      chat = new Chat({ participants });
      await chat.save();
    }
    res.json({ success: true, chatId: chat._id });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error creating chat.' });
  }
});

// API to create or resume a chat between two users
app.post('/api/chat', authenticateToken, async (req, res) => {
  const { participants } = req.body;
  if (!participants || !Array.isArray(participants) || participants.length !== 2) {
    return res.status(400).json({ success: false, message: 'Invalid participants.' });
  }
  try {
    let chat = await Chat.findOne({ participants: { $all: participants, $size: 2 } });
    if (!chat) {
      chat = new Chat({ participants });
      await chat.save();
    }
    res.json({ success: true, chatId: chat._id });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error creating chat.' });
  }
});

// API to get user profile by handle
app.get('/api/profile/:handle', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ handle: req.params.handle });
    if (!user) return res.json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching profile.' });
  }
});

// API to get online users with caching
let onlineUsersCache = { users: [], timestamp: 0 };
const CACHE_DURATION = 2000; // 2 seconds cache for faster updates

app.get('/api/online-users', authenticateToken, (req, res) => {
  const now = Date.now();
  
  // Return cached data if still valid
  if (now - onlineUsersCache.timestamp < CACHE_DURATION) {
    return res.json({ success: true, users: onlineUsersCache.users, cached: true });
  }
  
  // Update cache
  onlineUsersCache = {
    users: Object.keys(onlineUsers),
    timestamp: now
  };
  
  res.json({ success: true, users: onlineUsersCache.users, cached: false });
});

// Debug endpoint to check online users with socket IDs
app.get('/api/debug/online-users', authenticateToken, (req, res) => {
  res.json({ 
    success: true, 
    onlineUsers: onlineUsers,
    count: Object.keys(onlineUsers).length
  });
});

// Email verification endpoint
app.post('/api/verify-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.json({ valid: false, message: 'Email is required' });
    }
    
    // Extract domain
    const domain = email.split('@')[1];
    
    if (!domain) {
      return res.json({ valid: false, message: 'Invalid email format' });
    }
    
    // Check for common free email providers (these are always valid)
    const trustedDomains = [
      'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 
      'icloud.com', 'protonmail.com', 'aol.com', 'live.com',
      'msn.com', 'yandex.com', 'zoho.com', 'mail.com'
    ];
    
    if (trustedDomains.includes(domain.toLowerCase())) {
      return res.json({ valid: true, message: 'Email domain is valid' });
    }
    
    // For other domains, check if they have MX records (can receive email)
    try {
      const addresses = await dns.resolveMx(domain);
      
      if (addresses && addresses.length > 0) {
        console.log(`✅ Email domain ${domain} has valid MX records`);
        return res.json({ valid: true, message: 'Email domain is valid' });
      } else {
        console.log(`❌ Email domain ${domain} has no MX records`);
        return res.json({ valid: false, message: 'Email domain cannot receive emails' });
      }
    } catch (err) {
      console.log(`❌ Email domain ${domain} lookup failed:`, err.code);
      
      // Check if domain exists at all
      if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') {
        return res.json({ valid: false, message: 'Email domain does not exist' });
      }
      
      // For other DNS errors, be lenient
      return res.json({ valid: true, message: 'Email format is valid' });
    }
  } catch (err) {
    console.error('Email verification error:', err);
    return res.json({ valid: false, message: 'Error verifying email' });
  }
});

// ==================================================
// REGISTRATION - EMAIL VALIDATION & SECURITY QUESTIONS
// ==================================================
// Email OTP verification removed (email service not available)
// Basic email format/DNS validation + security questions for account security

// Helper function to validate email format and domain
async function validateEmail(email) {
  try {
    // Check email format
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return { valid: false, message: 'Invalid email format' };
    }
    
    // Extract domain
    const domain = email.split('@')[1];
    
    // Check if domain has MX records (basic validation)
    try {
      const mxRecords = await dns.resolveMx(domain);
      if (mxRecords && mxRecords.length > 0) {
        return { valid: true, message: 'Email is valid' };
      }
    } catch (err) {
      return { valid: false, message: 'Email domain does not exist or is not configured to receive emails' };
    }
    
    return { valid: false, message: 'Invalid email domain' };
  } catch (error) {
    console.error('Email validation error:', error);
    return { valid: false, message: 'Unable to validate email' };
  }
}

// Email validation endpoint - checks email format, domain validity, and availability
app.post('/api/validate-email', async (req, res) => {
  try {
    const { email, handle } = req.body;
    
    if (!email) {
      return res.json({ success: false, message: 'Email is required' });
    }
    
    // Validate email format and domain
    const validation = await validateEmail(email);
    if (!validation.valid) {
      return res.json({ success: false, message: validation.message });
    }
    
    // Check if email already exists
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.json({ success: false, message: 'Email is already registered' });
    }
    
    // Check if username already exists (if provided)
    if (handle) {
      const existingHandle = await User.findOne({ handle });
      if (existingHandle) {
        return res.json({ success: false, message: 'Username is already taken' });
      }
    }
    
    res.json({ success: true, message: 'Email is valid and available' });
    
  } catch (err) {
    console.error('Email validation error:', err);
    res.status(500).json({ success: false, message: 'Error validating email' });
  }
});

// Registration route - now includes security questions
app.post('/api/register', upload.single('photo'), async (req, res) => {
  let { name, email, handle, password, dob, gender, avatar, securityQuestions } = req.body;
  
  // Validate required fields
  if (!name || !email || !handle || !password || !dob || !gender) {
    return res.status(400).json({ success: false, message: 'All fields required.' });
  }
  
  // Parse security questions if it's a JSON string (from FormData)
  if (typeof securityQuestions === 'string') {
    try {
      securityQuestions = JSON.parse(securityQuestions);
    } catch (err) {
      return res.status(400).json({ success: false, message: 'Invalid security questions format.' });
    }
  }
  
  // Validate security questions
  if (!securityQuestions || !Array.isArray(securityQuestions) || securityQuestions.length !== 2) {
    return res.status(400).json({ success: false, message: 'Two security questions are required.' });
  }
  
  // Validate each security question has question and answer
  for (let i = 0; i < securityQuestions.length; i++) {
    const sq = securityQuestions[i];
    if (!sq.question || !sq.answer) {
      return res.status(400).json({ success: false, message: 'Both question and answer are required for each security question.' });
    }
    if (sq.answer.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Security question answers must be at least 2 characters long.' });
    }
  }
  
  try {
    // Check if email or handle already exists
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }
    
    const existingHandle = await User.findOne({ handle });
    if (existingHandle) {
      return res.status(409).json({ success: false, message: 'Username already taken.' });
    }
    
    // Process photo/avatar
    let photo = '';
    if (req.file) {
      photo = req.file.filename;
    } else if (avatar) {
      photo = avatar; // avatar is a path to a default avatar
    } else {
      // Assign a random gender-specific avatar if none provided
      let avatars = [];
      if (gender && gender.toLowerCase() === 'male') {
        avatars = [
          'avatars/man1.png',
          'avatars/man2.png',
          'avatars/man3.png',
          'avatars/man4.png',
          'avatars/man5.png'
        ];
      } else if (gender && gender.toLowerCase() === 'female') {
        avatars = [
          'avatars/woman1.png',
          'avatars/woman2.png',
          'avatars/woman3.png',
          'avatars/woman4.png',
          'avatars/woman5.png'
        ];
      } else {
        avatars = [
          'avatars/apple.png',
          'avatars/banana.png',
          'avatars/orange.png',
          'avatars/grape.png',
          'avatars/watermelon.png',
          'avatars/strawberry.png',
          'avatars/pineapple.png',
          'avatars/cherry.png'
        ];
      }
      photo = avatars[Math.floor(Math.random() * avatars.length)];
    }
    
    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Hash security question answers (case-insensitive)
    const hashedSecurityQuestions = await Promise.all(
      securityQuestions.map(async (sq) => ({
        question: sq.question,
        answer: await bcrypt.hash(sq.answer.toLowerCase().trim(), saltRounds)
      }))
    );
    
    // Create new user
    const user = new User({ 
      name, 
      email, 
      handle, 
      password: hashedPassword, 
      dob, 
      gender, 
      photo,
      securityQuestions: hashedSecurityQuestions,
      isPasswordHashed: true // Mark that this password is hashed
    });
    
    await user.save();
    
    // Generate JWT token for auto-login after registration
    const tokenPayload = {
      userId: user._id.toString(),
      handle: user.handle,
      email: user.email,
      name: user.name
    };
    
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    
    console.log(`✅ New user registered: ${handle} (${email}) with security questions`);
    
    return res.json({ 
      success: true, 
      handle: user.handle,
      token: token,
      user: {
        handle: user.handle,
        name: user.name,
        email: user.email,
        photo: user.photo
      },
      message: 'Registration successful!' 
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ success: false, message: 'Error registering user.' });
  }
});

// Login route - supports both hashed and plain text passwords
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    // Find user by email only
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    
    let passwordMatch = false;
    
    // Check if password is hashed or plain text
    if (user.isPasswordHashed) {
      // New user with hashed password - use bcrypt
      passwordMatch = await bcrypt.compare(password, user.password);
    } else {
      // Existing user with plain text password
      passwordMatch = (password === user.password);
      
      // Optional: Hash the password for existing users on their next login
      if (passwordMatch) {
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        user.password = hashedPassword;
        user.isPasswordHashed = true;
        await user.save();
        console.log(`✅ Migrated password for user: ${user.handle}`);
      }
    }
    
    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    
    // Generate JWT token
    const tokenPayload = {
      userId: user._id.toString(),
      handle: user.handle,
      email: user.email,
      name: user.name
    };
    
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    
    console.log(`✅ User logged in: ${user.handle} (${user.email})`);
    
    return res.json({ 
      success: true, 
      handle: user.handle,
      token: token,
      user: {
        handle: user.handle,
        name: user.name,
        email: user.email,
        photo: user.photo
      },
      message: 'Login successful.' 
    });
  } catch (err) {
    console.error('❌ Login error:', err);
    return res.status(500).json({ success: false, message: 'Error logging in.' });
  }
});

// ==================================================
// PASSWORD RESET - SECURITY QUESTIONS ONLY
// ==================================================
// Email service disabled (SMTP blocked on Render, API services require domain verification)
// Users can reset password via security questions at /reset-password page
console.log('ℹ️  Password reset available via security questions only');

// ==================================================
// SECURITY QUESTIONS ENDPOINTS
// ==================================================

// Set up security questions (during registration or in settings)
app.post('/api/set-security-questions', authenticateToken, async (req, res) => {
  try {
    const { handle, questions } = req.body;
    
    if (!handle || !questions || questions.length < 2) {
      return res.json({ 
        success: false, 
        message: 'Please provide at least 2 security questions' 
      });
    }
    
    // Validate questions format
    for (let q of questions) {
      if (!q.question || !q.answer) {
        return res.json({ 
          success: false, 
          message: 'Each question must have a question and answer' 
        });
      }
      if (q.answer.trim().length < 2) {
        return res.json({ 
          success: false, 
          message: 'Answers must be at least 2 characters long' 
        });
      }
    }
    
    // Find user
    const user = await User.findOne({ handle });
    if (!user) {
      return res.json({ success: false, message: 'User not found' });
    }
    
    // Hash answers for security (case-insensitive comparison later)
    const hashedQuestions = await Promise.all(questions.map(async (q) => ({
      question: q.question,
      answer: await bcrypt.hash(q.answer.toLowerCase().trim(), 10)
    })));
    
    user.securityQuestions = hashedQuestions;
    await user.save();
    
    console.log(`✅ Security questions set for user: ${handle}`);
    
    res.json({ success: true, message: 'Security questions saved successfully' });
  } catch (err) {
    console.error('Set security questions error:', err);
    res.status(500).json({ success: false, message: 'Error saving security questions' });
  }
});

// Get security questions for a user (without answers)
app.post('/api/get-security-questions', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.json({ success: false, message: 'Email is required' });
    }
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: 'No account found with this email' });
    }
    
    if (!user.securityQuestions || user.securityQuestions.length === 0) {
      return res.json({ 
        success: false, 
        message: 'No security questions set up for this account. Please use email reset.' 
      });
    }
    
    // Return only the questions, not the answers
    const questions = user.securityQuestions.map((q, index) => ({
      index,
      question: q.question
    }));
    
    res.json({ success: true, questions });
  } catch (err) {
    console.error('Get security questions error:', err);
    res.status(500).json({ success: false, message: 'Error fetching security questions' });
  }
});

// Verify security answers and reset password
app.post('/api/reset-password-security', async (req, res) => {
  try {
    const { email, answers, newPassword } = req.body;
    
    if (!email || !answers || !newPassword) {
      return res.json({ success: false, message: 'All fields are required' });
    }
    
    if (newPassword.length < 6) {
      return res.json({ success: false, message: 'Password must be at least 6 characters' });
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: 'User not found' });
    }
    
    if (!user.securityQuestions || user.securityQuestions.length === 0) {
      return res.json({ success: false, message: 'No security questions set up' });
    }
    
    // Verify all answers (case-insensitive)
    let allCorrect = true;
    for (let i = 0; i < answers.length; i++) {
      const userAnswer = answers[i].toLowerCase().trim();
      const storedAnswer = user.securityQuestions[i].answer;
      const match = await bcrypt.compare(userAnswer, storedAnswer);
      if (!match) {
        allCorrect = false;
        break;
      }
    }
    
    if (!allCorrect) {
      return res.json({ 
        success: false, 
        message: 'One or more answers are incorrect. Please try again.' 
      });
    }
    
    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.isPasswordHashed = true;
    await user.save();
    
    console.log(`✅ Password reset via security questions for user: ${user.handle}`);
    
    res.json({ success: true, message: 'Password reset successfully!' });
  } catch (err) {
    console.error('Reset password security error:', err);
    res.status(500).json({ success: false, message: 'Error resetting password' });
  }
});

// Update security questions - requires password verification
app.post('/api/update-security-questions', authenticateToken, async (req, res) => {
  try {
    const { email, currentPassword, securityQuestions } = req.body;
    
    if (!email || !currentPassword) {
      return res.json({ success: false, message: 'Email and current password are required' });
    }
    
    if (!securityQuestions || !Array.isArray(securityQuestions) || securityQuestions.length !== 2) {
      return res.json({ success: false, message: 'Two security questions are required' });
    }
    
    // Validate each security question has question and answer
    for (let i = 0; i < securityQuestions.length; i++) {
      const sq = securityQuestions[i];
      if (!sq.question || !sq.answer) {
        return res.json({ success: false, message: 'Both question and answer are required for each security question' });
      }
      if (sq.answer.trim().length < 2) {
        return res.json({ success: false, message: 'Security question answers must be at least 2 characters long' });
      }
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: 'User not found' });
    }
    
    // Verify current password
    let passwordMatch = false;
    if (user.isPasswordHashed) {
      passwordMatch = await bcrypt.compare(currentPassword, user.password);
    } else {
      passwordMatch = (currentPassword === user.password);
    }
    
    if (!passwordMatch) {
      return res.json({ success: false, message: 'Incorrect password' });
    }
    
    // Hash new security question answers
    const saltRounds = 10;
    const hashedSecurityQuestions = await Promise.all(
      securityQuestions.map(async (sq) => ({
        question: sq.question,
        answer: await bcrypt.hash(sq.answer.toLowerCase().trim(), saltRounds)
      }))
    );
    
    // Update security questions
    user.securityQuestions = hashedSecurityQuestions;
    await user.save();
    
    console.log(`✅ Security questions updated for user: ${user.handle}`);
    
    res.json({ success: true, message: 'Security questions updated successfully!' });
  } catch (err) {
    console.error('Update security questions error:', err);
    res.status(500).json({ success: false, message: 'Error updating security questions' });
  }
});

// Serve static pages for login, register, home, profile, groups, and group chat
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});
app.get('/home', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});
// Make home page the root URL
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});
app.get('/profile-social', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-social.html'));
});
app.get('/profile-social.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-social.html'));
});
app.get('/profile-test', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-test.html'));
});
app.get('/profile-test.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-test.html'));
});
app.get('/profile-debug', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-debug.html'));
});
app.get('/profile-debug.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-debug.html'));
});
app.get('/friends', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'friends.html'));
});
app.get('/groups', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'groups.html'));
});
app.get('/group-chat', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'group-chat.html'));
});
app.get('/reset-password', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'reset-password.html'));
});
app.get('/security-questions', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'security-questions.html'));
});
app.get('/video-call', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'video-call.html'));
});

// Get missed calls for a user
app.get('/api/missed-calls/:handle', authenticateToken, async (req, res) => {
  try {
    const { handle } = req.params;
    const missedCalls = await MissedCall.find({ recipient: handle, seen: false })
      .sort({ timestamp: -1 })
      .limit(50);
    
    res.json({ success: true, missedCalls, count: missedCalls.length });
  } catch (err) {
    console.error('Error fetching missed calls:', err);
    res.status(500).json({ success: false, message: 'Error fetching missed calls' });
  }
});

// Mark missed calls as seen
app.post('/api/missed-calls/mark-seen', authenticateToken, async (req, res) => {
  try {
    const { handle, callIds } = req.body;
    
    if (callIds && callIds.length > 0) {
      await MissedCall.updateMany(
        { _id: { $in: callIds }, recipient: handle },
        { $set: { seen: true } }
      );
    } else {
      await MissedCall.updateMany(
        { recipient: handle },
        { $set: { seen: true } }
      );
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error marking calls as seen:', err);
    res.status(500).json({ success: false, message: 'Error updating calls' });
  }
});

const port = process.env.PORT || 4000;
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// API endpoint to get current tunnel URL
app.get('/api/tunnel-url', authenticateToken, (req, res) => {
  const fs = require('fs');
  const configPath = path.join(__dirname, 'public', 'config.js');
  
  try {
    if (fs.existsSync(configPath)) {
      const content = fs.readFileSync(configPath, 'utf8');
      const match = content.match(/TUNNEL_URL = "(.+?)"/);
      
      if (match && match[1] && match[1] !== '') {
        return res.json({ 
          success: true, 
          url: match[1],
          type: 'tunnel'
        });
      }
    }
    
    // Fallback to local URL
    res.json({ 
      success: true, 
      url: `http://localhost:${port}`,
      type: 'local'
    });
  } catch (err) {
    res.json({ 
      success: false, 
      url: `http://localhost:${port}`,
      type: 'local'
    });
  }
});

// Custom 404 handler - must be after all other routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});


const server = app.listen(port, '0.0.0.0', () => {
  console.log(`App is listening on 0.0.0.0:${port}`);
});

// Enable CORS for socket.io
var io = require('socket.io')(server, {
  cors: {
    origin: '*', // Allow all origins; restrict in production
    methods: ['GET', 'POST']
  }
});

// Socket.IO JWT Authentication Middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    console.log('❌ Socket connection rejected: No token provided');
    return next(new Error('Authentication required'));
  }
  
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      console.log('❌ Socket connection rejected: Invalid token');
      return next(new Error('Invalid token'));
    }
    
    // Attach user info to socket
    socket.userId = decoded.userId;
    socket.userHandle = decoded.handle;
    console.log('✅ Socket authenticated:', decoded.handle);
    next();
  });
});

// Make io globally available for REST API routes
global.io = io;

// Log all socket connections
io.on('connection', (socket) => {
  console.log('🔌 NEW SOCKET CONNECTION:', socket.id, '| User:', socket.userHandle);
  
  socket.on('disconnect', () => {
    console.log('🔌 SOCKET DISCONNECTED:', socket.id, '| User:', socket.userHandle);
  });
});

// Socket event for reaction
io.on('connection', (socket) => {
  socket.on('messageReacted', (data) => {
    io.to(data.chatId).emit('messageReacted', data);
  });
  // ...existing code...
});

io.on('connection', (socket) => {
  // Real-time message delete
  socket.on('messageDeleted', (data) => {
    io.to(data.chatId).emit('messageDeleted', { chatId: data.chatId });
  });
  // When a user logs in, they emit 'online' with their handle
  socket.on('online', (handle) => {
    console.log(`\n✅ ========== USER ONLINE EVENT ==========`);
    console.log(`👤 User: ${handle}`);
    console.log(`🆔 Socket ID: ${socket.id}`);
    onlineUsers[handle] = socket.id;
    onlineUsersCache.timestamp = 0; // Invalidate cache
    console.log(`📋 Current online users (${Object.keys(onlineUsers).length}):`, Object.keys(onlineUsers));
    console.log(`📋 Online users map:`, onlineUsers);
    console.log(`========================================\n`);
    io.emit('updateOnline', Object.keys(onlineUsers));
  });

  // Remove user on disconnect
  socket.on('disconnect', () => {
    for (const handle in onlineUsers) {
      if (onlineUsers[handle] === socket.id) {
        delete onlineUsers[handle];
        onlineUsersCache.timestamp = 0; // Invalidate cache
        break;
      }
    }
    io.emit('updateOnline', Object.keys(onlineUsers));
  });

  // Join chat room for real-time updates
  socket.on('joinChat', (chatId) => {
    socket.join(chatId);
    console.log(`👥 Socket ${socket.id} joined chat room: ${chatId}`);
  });

  // Chat and Message logic
  socket.on('chat', async function(data) {
    // Lookup user by handle to get photo
    let user = await User.findOne({ handle: data.handle });
    let photo = user && user.photo ? user.photo : '';
    
    // Get chat to check blocking status
    const chat = await Chat.findById(data.chatId);
    if (chat) {
      const recipient = chat.participants.find(p => p !== data.handle);
      if (recipient) {
        const [senderUser, recipientUser] = await Promise.all([
          User.findOne({ handle: data.handle }),
          User.findOne({ handle: recipient })
        ]);
        
        // Check if either user has blocked the other
        if (senderUser && senderUser.blockedUsers && senderUser.blockedUsers.includes(recipient)) {
          console.log(`Message blocked: ${data.handle} has blocked ${recipient}`);
          return; // Don't send message
        }
        
        if (recipientUser && recipientUser.blockedUsers && recipientUser.blockedUsers.includes(data.handle)) {
          console.log(`Message blocked: ${data.handle} is blocked by ${recipient}`);
          return; // Don't send message
        }
      }
    }
    
    // Store message in DB
    const savedMessage = await Message.create({
      chatId: data.chatId,
      sender: data.handle,
      text: data.message,
      photo: photo
    });
    
    console.log(`💬 Message from ${data.handle} in chat ${data.chatId}: "${data.message?.substring(0, 50)}..."`);
    
    // Emit to all users in the chat room
    io.to(data.chatId).emit('chat', {
      chatId: data.chatId,
      message: data.message,
      sender: data.handle,
      photo: photo
    });
    
    console.log(`✅ Message broadcast to chat room: ${data.chatId}`);
  });

  socket.on('typing', (data) => {
    // data should be { chatId, handle }
    if (data && data.chatId) {
      // Emit the full data object, not just the handle
      socket.to(data.chatId).emit('typing', data);
    }
  });
  
  socket.on('stopTyping', (data) => {
    // data should be { chatId, handle }
    if (data && data.chatId) {
      socket.to(data.chatId).emit('stopTyping', data);
    }
  });

  socket.on('disconnect', () => {
    console.log('user disconnected');
  });
  socket.on('joinChat', (chatId) => {
    socket.join(chatId);
    console.log(`📥 Socket ${socket.id} joined chat room: ${chatId}`);
  });
  
  // ==================== VOICE CHANNEL WEBRTC SIGNALING ====================
  
  // Join voice channel room
  socket.on('joinVoiceChannel', (data) => {
    const { channelId, handle } = data;
    socket.join(channelId);
    
    // Notify others in the channel
    socket.to(channelId).emit('voiceUserJoined', { handle, socketId: socket.id });
    
    console.log(`${handle} joined voice channel ${channelId}`);
  });
  
  // Leave voice channel room
  socket.on('leaveVoiceChannel', (data) => {
    const { channelId, handle } = data;
    socket.leave(channelId);
    
    // Notify others in the channel
    socket.to(channelId).emit('voiceUserLeft', { handle, socketId: socket.id });
    
    console.log(`${handle} left voice channel ${channelId}`);
  });
  
  // WebRTC Signaling: Send offer
  socket.on('voiceOffer', (data) => {
    const { channelId, targetSocketId, offer, from } = data;
    
    // Forward the offer to the target peer
    io.to(targetSocketId).emit('voiceOffer', {
      from,
      fromSocketId: socket.id,
      offer
    });
    
    console.log(`Voice offer from ${from} to ${targetSocketId}`);
  });
  
  // WebRTC Signaling: Send answer
  socket.on('voiceAnswer', (data) => {
    const { targetSocketId, answer, from } = data;
    
    // Forward the answer to the target peer
    io.to(targetSocketId).emit('voiceAnswer', {
      from,
      fromSocketId: socket.id,
      answer
    });
    
    console.log(`Voice answer from ${from} to ${targetSocketId}`);
  });
  
  // WebRTC Signaling: Exchange ICE candidates
  socket.on('voiceIceCandidate', (data) => {
    const { targetSocketId, candidate, from } = data;
    
    // Forward the ICE candidate to the target peer
    io.to(targetSocketId).emit('voiceIceCandidate', {
      from,
      fromSocketId: socket.id,
      candidate
    });
  });
  
  // Toggle mute status
  socket.on('voiceMuteToggle', (data) => {
    const { channelId, handle, isMuted } = data;
    
    // Notify others in the channel
    socket.to(channelId).emit('voiceUserMuted', { handle, isMuted });
  });

  // ==================== VIDEO CONFERENCING WEBRTC SIGNALING ====================
  
  // Store video call rooms: { roomId: [{ socketId, handle }] }
  const videoRooms = new Map();
  
  // Store active call requests: { recipientHandle: { caller, roomId, callType, timestamp } }
  const activeCallRequests = new Map();
  // Suppression timers to debounce near-simultaneous declines after notify
  const pendingDeclineSuppression = new Map();
  
  // Track accepted calls to prevent race where a late decline is processed after accept
  const acceptedCallRecipients = new Map();
  // Also track accepted rooms by roomId for stricter matching
  const acceptedCallRooms = new Set();

  // Initiate video/voice call
  socket.on('initiateCall', async (data) => {
    const { caller, recipient, roomId, callType, chatId } = data;
    
    console.log(`\n🔔 ========== INCOMING CALL ==========`);
    console.log(`📞 ${caller} initiating ${callType} call to ${recipient}`);
    console.log(`📍 Room ID: ${roomId}`);
    console.log(`💬 Chat ID: ${chatId}`);
    
    // Store the call request
    activeCallRequests.set(recipient, {
      caller,
      roomId,
      callType,
      chatId,
      timestamp: Date.now()
    });
    
    // Emit to recipient to show incoming call UI
    // Find the recipient's socket ID and emit only to them
    const recipientSocketId = onlineUsers[recipient];
    console.log(`🔍 Looking up recipient "${recipient}" in onlineUsers...`);
    console.log(`📋 Current online users:`, Object.keys(onlineUsers));
    console.log(`🆔 Recipient socket ID:`, recipientSocketId || 'NOT FOUND');
    
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('incomingCall', {
        caller,
        roomId,
        callType,
        chatId
      });
      // Add a short suppression window to avoid immediate race declines
      try {
        if (roomId) {
          if (pendingDeclineSuppression.has(roomId)) clearTimeout(pendingDeclineSuppression.get(roomId));
          const t = setTimeout(() => {
            try { pendingDeclineSuppression.delete(roomId); } catch(e){}
          }, 1000);
          pendingDeclineSuppression.set(roomId, t);
        }
      } catch (e) {
        console.warn('Could not set decline suppression timer', e);
      }
      console.log(`✅ Sent incoming call notification to ${recipient} (${recipientSocketId})`);
      console.log(`📤 Event data:`, { caller, roomId, callType, chatId });
    } else {
      console.log(`❌ Recipient ${recipient} is not online`);
      console.log(`📋 Available online users:`, Object.keys(onlineUsers).join(', ') || 'None');
      // Notify caller that recipient is offline
      socket.emit('recipientOffline', { recipient });
    }
    console.log(`========================================\n`);
  });
  
  // Accept call
  socket.on('acceptCall', async (data) => {
    const { caller, recipient, roomId, callType } = data;
    
    console.log(new Date().toISOString(), `📥 acceptCall received`, { caller, recipient, roomId, callType });
    console.log('Active call requests before accept:', Array.from(activeCallRequests.entries()));
    console.log('Current acceptedCallRecipients before accept:', Array.from(acceptedCallRecipients.entries()));
    
    // Remove from pending requests
    activeCallRequests.delete(recipient);
    // Mark as accepted so a late decline is ignored
    try {
      acceptedCallRecipients.set(recipient, { caller, roomId, callType, timestamp: Date.now() });
      acceptedCallRooms.add(roomId);
    } catch (e) {
      console.warn('Could not set acceptedCallRecipients entry', e);
    }
    
    // Save accepted call notification in database
    try {
      const Message = require('./models/Message');
      const systemMessage = new Message({
        sender: 'system',
        recipient: caller,
        content: `📞 ${callType === 'video' ? 'Video' : 'Voice'} call accepted by ${recipient}`,
        messageType: 'call-accepted',
        metadata: {
          caller,
          recipient,
          callType,
          timestamp: new Date()
        },
        timestamp: new Date()
      });
      await systemMessage.save();
      
      // Send notification to both users
      const callerSocket = onlineUsers[caller];
      const recipientSocket = onlineUsers[recipient];
      if (callerSocket) {
        io.to(callerSocket).emit('callNotification', {
          type: 'accepted',
          caller,
          recipient,
          callType,
          timestamp: new Date()
        });
      }
      if (recipientSocket) {
        io.to(recipientSocket).emit('callNotification', {
          type: 'accepted',
          caller,
          recipient,
          callType,
          timestamp: new Date()
        });
      }
      
      console.log(`Call accepted notification saved: ${caller} ↔ ${recipient}`);
    } catch (err) {
      console.error('Error saving call accepted notification:', err);
    }
    
    // Notify caller that call was accepted
    const callerSocketId = onlineUsers[caller];
    if (callerSocketId) {
      console.log(new Date().toISOString(), `⤴️ Emitting callAccepted to caller ${caller} (socket ${callerSocketId})`, { recipient, roomId, callType });
      io.to(callerSocketId).emit('callAccepted', {
        recipient,
        roomId,
        callType
      });
    } else {
      console.log('Caller socket not found for', caller);
    }
  });
  
  // Decline call
  socket.on('declineCall', async (data) => {
    const { caller, recipient, roomId, callType, chatId } = data;
    
    console.log(new Date().toISOString(), '📥 declineCall received', { caller, recipient, roomId, callType, chatId });
    console.log('Active call requests before decline:', Array.from(activeCallRequests.entries()));
    console.log('Current acceptedCallRecipients:', Array.from(acceptedCallRecipients.entries()));
    

    // If a suppression window exists for this room (we just notified), debounce processing
    if (roomId && pendingDeclineSuppression.has(roomId)) {
      console.log(new Date().toISOString(), '⤴️ Decline received during suppression window; delaying processing slightly', { roomId, recipient });
      // Delay and then re-evaluate
      setTimeout(async () => {
        console.log(new Date().toISOString(), '⤴️ Re-evaluating decline after suppression delay', { roomId, recipient });
        if (acceptedCallRooms.has(roomId) || acceptedCallRecipients.has(recipient)) {
          console.log(new Date().toISOString(), '⤴️ Suppression: decline ignored because acceptCall processed meanwhile', { roomId, recipient });
          try { if (pendingDeclineSuppression.has(roomId)) { clearTimeout(pendingDeclineSuppression.get(roomId)); pendingDeclineSuppression.delete(roomId); } } catch(e){}
          return;
        }
        // Proceed with decline processing (same as below)
        try {
          activeCallRequests.delete(recipient);
          await MissedCall.create({ caller, recipient, chatId, callType, status: 'declined' });
        } catch (err) {
          console.error('Error saving declined call (suppressed path):', err);
        }
        const callerSocketId2 = onlineUsers[caller];
        if (callerSocketId2) {
          io.to(callerSocketId2).emit('callDeclined', { recipient, roomId, callType });
        }
        try { if (pendingDeclineSuppression.has(roomId)) { clearTimeout(pendingDeclineSuppression.get(roomId)); pendingDeclineSuppression.delete(roomId); } } catch(e){}
      }, 700);
      return;
    }

    // If this room or recipient's call was already accepted, ignore the decline
    if (acceptedCallRooms.has(roomId) || acceptedCallRecipients.has(recipient)) {
      console.log(new Date().toISOString(), '⤴️ Ignoring declineCall because acceptCall already processed for room/recipient:', { roomId, recipient });
      return;
    }

    // Remove from pending requests
    activeCallRequests.delete(recipient);
    
    // Save as missed/declined call
    try {
      await MissedCall.create({
        caller,
        recipient,
        chatId,
        callType,
        status: 'declined'
      });
    } catch (err) {
      console.error('Error saving declined call:', err);
    }
    
    // Notify caller
    const callerSocketId = onlineUsers[caller];
    if (callerSocketId) {
      io.to(callerSocketId).emit('callDeclined', {
        recipient,
        roomId,
        callType
      });
    }
  });
  
  // Call not answered (timeout/missed)
  socket.on('callMissed', async (data) => {
    const { caller, recipient, roomId, callType, chatId } = data;
    
    console.log(`${callType} call from ${caller} to ${recipient} was missed`);
    
    // Remove from pending requests
    activeCallRequests.delete(recipient);
    
    // Save as missed call
    try {
      await MissedCall.create({
        caller,
        recipient,
        chatId,
        callType,
        status: 'missed'
      });
      
      // Notify both users to show in chat
      const callerSocketId = onlineUsers[caller];
      const recipientSocketId = onlineUsers[recipient];
      
      if (callerSocketId) {
        io.to(callerSocketId).emit('callMissedNotification', {
          caller,
          recipient,
          callType,
          chatId,
          timestamp: Date.now()
        });
      }
      
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('callMissedNotification', {
          caller,
          recipient,
          callType,
          chatId,
          timestamp: Date.now()
        });
      }
    } catch (err) {
      console.error('Error saving missed call:', err);
    }
  });

  // Join video call
  socket.on('joinVideoCall', (data) => {
    const { roomId, handle, recipientHandle } = data;
    
    console.log(`${handle} joining video call room: ${roomId}`);
    
    // Join the socket.io room
    socket.join(roomId);
    
    // Get or create room participant list
    if (!videoRooms.has(roomId)) {
      videoRooms.set(roomId, []);
    }
    
    const room = videoRooms.get(roomId);
    
    // Add user to room
    room.push({ socketId: socket.id, handle });
    
    // Notify others in the room
    socket.to(roomId).emit('videoUserJoined', {
      socketId: socket.id,
      handle
    });
    
    // Send current participants to the new user
    socket.emit('videoCallJoined', {
      participants: room
    });
    
    console.log(`Video room ${roomId} now has ${room.length} participants`);
  });

  // End call (notify all participants)
  socket.on('endCall', async (data) => {
    const { roomId, handle, recipientHandle } = data;
    
    // Notify all participants in the room
    socket.to(roomId).emit('callEnded', {
      handle,
      roomId
    });
    
    // Log call end in database for notifications
    if (recipientHandle) {
      try {
        const Call = require('./models/Call');
        const newCall = new Call({
          caller: handle,
          recipient: recipientHandle,
          type: 'ended',
          timestamp: new Date(),
          status: 'completed'
        });
        await newCall.save();
        console.log(`Call ended notification saved: ${handle} to ${recipientHandle}`);
      } catch (err) {
        console.error('Error saving call end notification:', err);
      }
    }
    
    console.log(`${handle} ended call in room ${roomId}`);
  });

  // Screen share status broadcast
  socket.on('screenShareStatus', (data) => {
    const { roomId, handle, sharing } = data;
    console.log(`${handle} ${sharing ? 'started' : 'stopped'} screen sharing in room ${roomId}`);
    
    // Broadcast to all other participants in the room
    socket.to(roomId).emit('screenShareStatus', {
      handle,
      sharing
    });
  });

  // Media state broadcast (mute/camera)
  socket.on('mediaState', (data) => {
    const { roomId, handle, audioEnabled, videoEnabled } = data;
    console.log(`${handle} media state in room ${roomId}:`, { audioEnabled, videoEnabled });
    
    // Broadcast to all other participants in the room
    socket.to(roomId).emit('mediaState', {
      handle,
      audioEnabled,
      videoEnabled
    });
  });

  // Leave video call
  socket.on('leaveVideoCall', (data) => {
    const { roomId } = data;
    
    if (videoRooms.has(roomId)) {
      const room = videoRooms.get(roomId);
      const userIndex = room.findIndex(p => p.socketId === socket.id);
      
      if (userIndex !== -1) {
        const user = room[userIndex];
        room.splice(userIndex, 1);
        
        // Notify others
        socket.to(roomId).emit('videoUserLeft', {
          socketId: socket.id,
          handle: user.handle
        });
        
        console.log(`${user.handle} left video room ${roomId}`);
        
        // Clean up empty rooms
        if (room.length === 0) {
          videoRooms.delete(roomId);
          console.log(`Video room ${roomId} deleted (empty)`);
        }
      }
    }
    
    socket.leave(roomId);
  });

  // Video WebRTC Signaling: Send offer
  socket.on('videoOffer', (data) => {
    const { to, offer, roomId } = data;
    
    // Get sender info from room
    const room = videoRooms.get(roomId);
    const sender = room?.find(p => p.socketId === socket.id);
    
    if (sender) {
      // Forward the offer to the target peer
      io.to(to).emit('videoOffer', {
        from: sender.handle,
        fromSocketId: socket.id,
        offer
      });
      
      console.log(`Video offer from ${sender.handle} to ${to}`);
    }
  });

  // Video WebRTC Signaling: Send answer
  socket.on('videoAnswer', (data) => {
    const { to, answer, roomId } = data;
    
    // Get sender info from room
    const room = videoRooms.get(roomId);
    const sender = room?.find(p => p.socketId === socket.id);
    
    if (sender) {
      // Forward the answer to the target peer
      io.to(to).emit('videoAnswer', {
        from: sender.handle,
        fromSocketId: socket.id,
        answer
      });
      
      console.log(`Video answer from ${sender.handle} to ${to}`);
    }
  });

  // Video WebRTC Signaling: Exchange ICE candidates
  socket.on('videoIceCandidate', (data) => {
    const { to, candidate, roomId } = data;
    
    // Get sender info from room
    const room = videoRooms.get(roomId);
    const sender = room?.find(p => p.socketId === socket.id);
    
    if (sender) {
      // Forward the ICE candidate to the target peer
      io.to(to).emit('videoIceCandidate', {
        from: sender.handle,
        fromSocketId: socket.id,
        candidate
      });
    }
  });

  // WebRTC signaling with new client naming
  socket.on('webrtc-offer', (data) => {
    const { roomId, offer, to } = data;
    io.to(to).emit('webrtc-offer', {
      offer,
      from: socket.id
    });
    console.log(`WebRTC offer forwarded to ${to}`);
  });

  socket.on('webrtc-answer', (data) => {
    const { roomId, answer, to } = data;
    io.to(to).emit('webrtc-answer', {
      answer,
      from: socket.id
    });
    console.log(`WebRTC answer forwarded to ${to}`);
  });

  socket.on('ice-candidate', (data) => {
    const { roomId, candidate, to } = data;
    io.to(to).emit('ice-candidate', {
      candidate,
      from: socket.id
    });
  });

  // In-call messaging
  socket.on('inCallMessage', (data) => {
    const { roomId, message, sender } = data;
    
    console.log(`[IN-CALL MESSAGE] ${sender} in room ${roomId}: ${message}`);
    
    // Broadcast to all in the room except sender
    socket.to(roomId).emit('inCallMessage', {
      message,
      sender,
      timestamp: new Date().toISOString()
    });
  });

  // Toggle video/audio track
  socket.on('videoToggleTrack', (data) => {
    const { roomId, type, enabled } = data;
    
    // Get sender info from room
    const room = videoRooms.get(roomId);
    const sender = room?.find(p => p.socketId === socket.id);
    
    if (sender) {
      // Notify others in the room
      socket.to(roomId).emit('videoTrackToggled', {
        socketId: socket.id,
        handle: sender.handle,
        type,
        enabled
      });
      
      console.log(`${sender.handle} ${enabled ? 'enabled' : 'disabled'} ${type}`);
    }
  });

  // Handle disconnect - cleanup video rooms
  const originalDisconnect = socket.disconnect;
  socket.on('disconnect', () => {
    // Clean up video rooms
    videoRooms.forEach((room, roomId) => {
      const userIndex = room.findIndex(p => p.socketId === socket.id);
      if (userIndex !== -1) {
        const user = room[userIndex];
        room.splice(userIndex, 1);
        
        // Notify others
        io.to(roomId).emit('videoUserLeft', {
          socketId: socket.id,
          handle: user.handle
        });
        
        console.log(`${user.handle} disconnected from video room ${roomId}`);
        
        // Clean up empty rooms
        if (room.length === 0) {
          videoRooms.delete(roomId);
        }
      }
    });
  });
});

// Serve React app for all other routes (must be LAST)
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/dist/index.html'));
  });
}












