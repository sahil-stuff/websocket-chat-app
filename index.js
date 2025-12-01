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
const dns = require('dns').promises;
const nodemailer = require('nodemailer');
const sgMail = require('@sendgrid/mail');
const { Resend } = require('resend');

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

app.use(express.static('public'));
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
app.post('/api/messages/:messageId/react', async (req, res) => {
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
app.post('/api/profile-update', upload.single('photo'), async (req, res) => {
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
app.get('/api/messages/single/:messageId', async (req, res) => {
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
app.delete('/api/messages/:messageId', async (req, res) => {
  try {
    await Message.deleteOne({ _id: req.params.messageId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error deleting message.' });
  }
});

// API to get all messages for a chat
app.get('/api/messages/:chatId', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;
    
    const messages = await Message.find({ chatId: req.params.chatId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip);
    
    const total = await Message.countDocuments({ chatId: req.params.chatId });
    
    res.json({ 
      success: true, 
      messages: messages.reverse(), // Reverse to show oldest first
      hasMore: skip + messages.length < total,
      total
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching messages.' });
  }
});

// API to get all chat threads for a user
app.get('/api/chats/:handle', async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.params.handle }).lean();
    res.json({ success: true, chats });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching chats.' });
  }
});

// Bulk endpoint for chat list - PERFORMANCE BOOST (reduces 20+ requests to 1)
app.get('/api/chats-with-details/:handle', async (req, res) => {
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
  }]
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
app.post('/api/restrict', async (req, res) => {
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
app.post('/api/unrestrict', async (req, res) => {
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
app.get('/api/restricted', async (req, res) => {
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
app.get('/api/blocking-status', async (req, res) => {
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
app.post('/api/delete-account', async (req, res) => {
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
if (mongoose.models.Message) {
  delete mongoose.models.Message;
}
const Message = mongoose.model('Message', messageSchema);

// API to send a message to a chat (with reply support and forwarding)
app.post('/api/messages/:chatId', async (req, res) => {
  try {
    console.log('[DEBUG] POST /api/messages/:chatId', req.params.chatId, req.body);
    console.log('[DEBUG] attachments type:', typeof req.body.attachments);
    console.log('[DEBUG] attachments value:', JSON.stringify(req.body.attachments));
    const { sender, text, photo, audio, audioDuration, replyTo, isForwarded, originalSender } = req.body;
    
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
      attachments: req.body.attachments || [],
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
app.post('/api/upload-audio', uploadAudio.single('audio'), async (req, res) => {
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
app.post('/api/upload-chat-files', uploadFiles.array('files', 10), async (req, res) => {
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
app.post('/api/upload-group-files', uploadFiles.array('files', 10), async (req, res) => {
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
app.post('/api/messages/:chatId/mark-delivered', async (req, res) => {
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
app.post('/api/messages/:messageId/delete-for-me', async (req, res) => {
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
app.post('/api/messages/:messageId/delete-for-all', async (req, res) => {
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
app.post('/api/chats/:chatId/clear', async (req, res) => {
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
app.post('/api/chats/:chatId/delete', async (req, res) => {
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
app.post('/api/groups/:groupId/message', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { sender, text, photo, replyTo, isForwarded, originalSender, attachments } = req.body;
    const msg = await Message.create({
      groupId,
      sender,
      text,
      photo,
      attachments: attachments || [],
      replyTo,
      isForwarded: isForwarded || false,
      originalSender: originalSender || null
    });
    if (!msg || !msg._id) {
      return res.status(500).json({ success: false, message: 'Group message not saved to database.' });
    }
    if (global.io) {
      global.io.to(groupId).emit('groupMessage', {
        groupId,
        message: text,
        sender,
        photo,
        replyTo: replyTo || null,
        isForwarded: isForwarded || false
      });
    }
    res.json({ success: true, message: msg });
  } catch (err) {
    console.error('Error in /api/groups/:groupId/message:', err);
    res.status(500).json({ success: false, message: 'Error sending group message.', error: err.message });
  }
});
// Create a group
app.post('/api/groups', async (req, res) => {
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
app.get('/api/groups/:handle', async (req, res) => {
  const groups = await Group.find({ 'members.handle': req.params.handle });
  res.json({ success: true, groups });
});

// Add member to group (admin only)
app.post('/api/groups/:groupId/add', async (req, res) => {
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
app.post('/api/groups/:groupId/remove', async (req, res) => {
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
app.post('/api/groups/:groupId/role', async (req, res) => {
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
app.post('/api/groups/:groupId/message', async (req, res) => {
  const { sender, text, photo, audio, audioDuration, replyTo } = req.body;
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
  if (!group.members.some(m => m.handle === sender)) return res.status(403).json({ success: false, message: 'Not a group member.' });
  const msg = await Message.create({ groupId: group._id, sender, text, photo, audio, audioDuration, replyTo });
  
  // Emit real-time event to all group members
  if (global.io) {
    global.io.to(req.params.groupId).emit('groupMessage', {
      groupId: req.params.groupId,
      message: msg
    });
    
    // Notify all group members to update their chat list
    group.members.forEach(member => {
      global.io.emit('chatListUpdate', { 
        handle: member.handle,
        groupId: req.params.groupId,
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
  
  res.json({ success: true, message: msg });
});

// Get all messages for a group
app.get('/api/groups/:groupId/messages', async (req, res) => {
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
app.post('/api/voice-channels', async (req, res) => {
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
app.get('/api/voice-channels', async (req, res) => {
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
app.get('/api/voice-channels/:channelId', async (req, res) => {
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
app.post('/api/voice-channels/:channelId/join', async (req, res) => {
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
app.post('/api/voice-channels/:channelId/leave', async (req, res) => {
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
app.delete('/api/voice-channels/:channelId', async (req, res) => {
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
app.get('/api/chats/:handle', async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.params.handle });
    res.json({ success: true, chats });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching chats.' });
  }
});

// API to create or resume a chat between two users
app.post('/api/chat', async (req, res) => {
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
app.post('/api/chat', async (req, res) => {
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
app.get('/api/profile/:handle', async (req, res) => {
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
const CACHE_DURATION = 10000; // 10 seconds cache

app.get('/api/online-users', (req, res) => {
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

// ===== VERIFIED REGISTRATION ENDPOINTS =====

// Store registration verification codes (email -> {code, handle, expiresAt})
const registrationCodes = new Map();

// Step 1: Send verification code during registration
app.post('/api/register/send-verification', async (req, res) => {
  try {
    const { email, handle } = req.body;
    
    if (!email || !handle) {
      return res.json({ success: false, message: 'Email and username are required' });
    }
    
    // Validate email format
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return res.json({ success: false, message: 'Invalid email format' });
    }
    
    // Check if email already exists
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.json({ success: false, message: 'Email is already registered' });
    }
    
    // Check if username already exists
    const existingHandle = await User.findOne({ handle });
    if (existingHandle) {
      return res.json({ success: false, message: 'Username is already taken' });
    }
    
    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    
    // Store code with handle
    registrationCodes.set(email, { code, handle, expiresAt });
    
    // Send email
    const sent = await sendVerificationEmail(email, code);
    
    if (sent) {
      res.json({ 
        success: true, 
        message: 'Verification code sent to your email. Check spam folder if not received.' 
      });
    } else {
      registrationCodes.delete(email);
      res.json({ success: false, message: 'Failed to send verification email. Please try again.' });
    }
    
  } catch (err) {
    console.error('Send verification error:', err);
    res.status(500).json({ success: false, message: 'Error sending verification code' });
  }
});

// Step 2: Verify OTP code
app.post('/api/register/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.json({ success: false, message: 'Email and code are required' });
    }
    
    const regData = registrationCodes.get(email);
    if (!regData) {
      return res.json({ success: false, message: 'No verification code found. Please request a new one.' });
    }
    
    if (Date.now() > regData.expiresAt) {
      registrationCodes.delete(email);
      return res.json({ success: false, message: 'Verification code expired. Please request a new one.' });
    }
    
    if (regData.code !== code) {
      return res.json({ success: false, message: 'Invalid code. Please try again.' });
    }
    
    // Generate temporary token for completing registration
    const token = require('crypto').randomBytes(32).toString('hex');
    regData.token = token;
    regData.tokenExpiresAt = Date.now() + 30 * 60 * 1000; // 30 minutes to complete registration
    
    res.json({ success: true, message: 'Email verified successfully!', token });
    
  } catch (err) {
    console.error('Verify code error:', err);
    res.status(500).json({ success: false, message: 'Error verifying code' });
  }
});

// Step 3: Complete registration with verified email
app.post('/api/register/complete', upload.single('photo'), async (req, res) => {
  try {
    const { name, email, handle, password, dob, gender, avatar, token } = req.body;
    
    if (!name || !email || !handle || !password || !dob || !gender || !token) {
      return res.status(400).json({ success: false, message: 'All fields required.' });
    }
    
    // Verify token
    const regData = registrationCodes.get(email);
    if (!regData || regData.token !== token) {
      return res.status(401).json({ success: false, message: 'Invalid or expired verification token' });
    }
    
    if (Date.now() > regData.tokenExpiresAt) {
      registrationCodes.delete(email);
      return res.status(401).json({ success: false, message: 'Verification expired. Please start registration again.' });
    }
    
    // Verify handle matches
    if (regData.handle !== handle) {
      return res.status(400).json({ success: false, message: 'Username mismatch. Please start again.' });
    }
    
    // Double-check email and handle not taken (safety check)
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      registrationCodes.delete(email);
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }
    
    const existingHandle = await User.findOne({ handle });
    if (existingHandle) {
      registrationCodes.delete(email);
      return res.status(409).json({ success: false, message: 'Username already taken.' });
    }
    
    // Process photo/avatar
    let photo = '';
    if (req.file) {
      photo = req.file.filename;
    } else if (avatar) {
      photo = avatar; // Emoji avatar
    } else {
      // Assign random default avatar
      let avatars = [];
      if (gender && gender.toLowerCase() === 'male') {
        avatars = ['avatars/man1.png', 'avatars/man2.png', 'avatars/man3.png', 'avatars/man4.png', 'avatars/man5.png'];
      } else if (gender && gender.toLowerCase() === 'female') {
        avatars = ['avatars/woman1.png', 'avatars/woman2.png', 'avatars/woman3.png', 'avatars/woman4.png', 'avatars/woman5.png'];
      } else {
        avatars = ['avatars/apple.png', 'avatars/banana.png', 'avatars/orange.png', 'avatars/grape.png', 'avatars/watermelon.png', 'avatars/strawberry.png', 'avatars/pineapple.png', 'avatars/cherry.png'];
      }
      photo = avatars[Math.floor(Math.random() * avatars.length)];
    }
    
    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create user with emailVerified flag
    const user = new User({ 
      name, 
      email, 
      handle, 
      password: hashedPassword, 
      dob, 
      gender, 
      photo,
      emailVerified: true // Mark as verified
    });
    
    await user.save();
    
    // Clear registration data
    registrationCodes.delete(email);
    
    res.json({ success: true, message: 'Account created successfully!' });
    
  } catch (err) {
    console.error('Complete registration error:', err);
    res.status(500).json({ success: false, message: 'Error creating account' });
  }
});

// Email sending function for verification
async function sendVerificationEmail(email, code) {
  try {
    console.log(`📧 Sending verification code ${code} to ${email}`);
    
    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f7fa; border-radius: 10px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🚀 Welcome to Chat App!</h1>
          </div>
          
          <div style="background: white; padding: 40px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
              Thank you for signing up! To complete your registration, please use the verification code below:
            </p>
            
            <div style="background: #f8f9fa; border: 2px dashed #667eea; padding: 20px; border-radius: 10px; text-align: center; margin: 30px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 10px 0;">Your Verification Code:</p>
              <h2 style="color: #667eea; font-size: 36px; margin: 0; letter-spacing: 8px; font-weight: bold;">${code}</h2>
            </div>
            
            <p style="font-size: 14px; color: #666; margin-top: 20px;">
              ⏰ This code will expire in <strong>10 minutes</strong>.
            </p>
            
            <p style="font-size: 14px; color: #666; margin-top: 20px;">
              If you didn't request this code, please ignore this email.
            </p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="font-size: 12px; color: #999; text-align: center; margin: 0;">
              This is an automated email. Please do not reply.
            </p>
          </div>
        </div>
      `;
    
    // Use Resend if available (production - preferred)
    if (useResend) {
      try {
        const { data, error } = await resendClient.emails.send({
          from: 'WebSocket Chat <onboarding@resend.dev>',
          to: email,
          subject: 'Verify Your Email - WebSocket Chat',
          html: htmlContent
        });
        
        if (error) {
          console.error('❌ Resend API error:', error);
          return false;
        }
        
        console.log('✅ Verification email sent via Resend to:', email);
        console.log(`📧 Email ID: ${data?.id || 'N/A'}`);
        return true;
      } catch (err) {
        console.error('❌ Resend error:', err);
        return false;
      }
    }
    // Fallback to SendGrid
    else if (useSendGrid) {
      const msg = {
        to: email,
        from: {
          email: process.env.EMAIL_USER || 'websocketchat.help@gmail.com',
          name: 'WebSocket Chat App'
        },
        subject: 'Verify Your Email - WebSocket Chat',
        html: htmlContent
      };
      
      await sgMail.send(msg);
      console.log('✅ Verification email sent via SendGrid to:', email);
      return true;
    } 
    // Fallback to SMTP (local development)
    else if (emailTransporter) {
      const mailOptions = {
        from: {
          name: 'WebSocket Chat App',
          address: process.env.EMAIL_USER
        },
        to: email,
        replyTo: process.env.EMAIL_USER,
        subject: 'Verify Your Email - WebSocket Chat',
        html: htmlContent
      };
      
      const info = await emailTransporter.sendMail(mailOptions);
      console.log('✅ Verification email sent via SMTP to:', email);
      console.log(`📧 Message ID: ${info.messageId}`);
      return true;
    } else {
      console.log('⚠️ No email service configured');
      return false;
    }
  } catch (error) {
    console.error('❌ Error sending verification email:', error);
    console.error('❌ Error details:', JSON.stringify(error, null, 2));
    return false;
  }
}

// ===== END VERIFIED REGISTRATION =====

// Registration route
app.post('/api/register', upload.single('photo'), async (req, res) => {
  const { name, email, handle, password, dob, gender, avatar } = req.body;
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
  if (!name || !email || !handle || !password || !dob || !gender) {
    return res.status(400).json({ success: false, message: 'All fields required.' });
  }
  try {
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }
    
    // Hash the password for new users
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    const user = new User({ 
      name, 
      email, 
      handle, 
      password: hashedPassword, 
      dob, 
      gender, 
      photo,
      isPasswordHashed: true // Mark that this password is hashed
    });
    await user.save();
    return res.json({ success: true, message: 'Registration successful.' });
  } catch (err) {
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
    
    return res.json({ success: true, handle: user.handle, message: 'Login successful.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error logging in.' });
  }
});

// Password reset functionality
// Store reset codes temporarily (in production, use Redis or similar)
const resetCodes = new Map(); // { email: { code, expiresAt } }

// Configure email service (Resend for production, Nodemailer for local)
let emailTransporter = null;
let resendClient = null;
let useSendGrid = false;
let useResend = false;

// Initialize Resend if API key is provided (preferred for production)
if (process.env.RESEND_API_KEY) {
  resendClient = new Resend(process.env.RESEND_API_KEY);
  useResend = true;
  console.log('✅ Email service configured with Resend');
}
// Fallback to SendGrid if available
else if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  useSendGrid = true;
  console.log('✅ Email service configured with SendGrid');
} 
// Fallback to Gmail SMTP for local development
else if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
  emailTransporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2'
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000
  });
  console.log('✅ Email service configured with Gmail SMTP (local development)');
} else {
  console.log('⚠️  Email credentials not found');
  console.log('💡 Add SENDGRID_API_KEY (production) or EMAIL_USER/EMAIL_PASSWORD (local) to .env');
}

// Email sending function
async function sendResetCodeEmail(email, code) {
  try {
    // Always log to console for debugging
    console.log(`\n${'='.repeat(50)}`);
    console.log(`📧 PASSWORD RESET CODE`);
    console.log(`${'='.repeat(50)}`);
    console.log(`   Email: ${email}`);
    console.log(`   Code:  ${code}`);
    console.log(`   Valid for: 15 minutes`);
    console.log(`${'='.repeat(50)}`);
    console.log(`🔑 COPY THIS CODE: ${code}`);
    console.log(`${'='.repeat(50)}\n`);
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .code-box { background: white; border: 3px dashed #667eea; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
          .code { font-size: 36px; font-weight: bold; color: #667eea; letter-spacing: 8px; font-family: 'Courier New', monospace; }
          .warning { color: #e74c3c; font-size: 14px; margin-top: 20px; padding: 15px; background: #fff3cd; border-left: 4px solid #ffc107; border-radius: 5px; }
          .footer { text-align: center; color: #777; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin:0; font-size:28px;">🔒 Password Reset Request</h1>
          </div>
          <div class="content">
            <p style="font-size:16px;">Hello,</p>
            <p>You requested to reset your password for your WebSocket Chat account. Use the verification code below:</p>
            
            <div class="code-box">
              <p style="margin:0; color:#666; font-size:14px; margin-bottom:10px;">Your 6-Digit Code:</p>
              <div class="code">${code}</div>
            </div>
            
            <p style="text-align:center; color:#666; font-size:14px;">
              ⏰ This code will expire in <strong>15 minutes</strong>
            </p>
            
            <div class="warning">
              <strong>⚠️ Security Notice:</strong><br>
              If you didn't request this password reset, please ignore this email and ensure your account is secure.
              Never share this code with anyone.
            </div>
          </div>
          <div class="footer">
            <p>This is an automated message from WebSocket Chat<br>Please do not reply to this email</p>
          </div>
        </div>
      </body>
      </html>
    `;
    
    // Use Resend if available (production - preferred)
    if (useResend) {
      try {
        const { data, error } = await resendClient.emails.send({
          from: 'WebSocket Chat <onboarding@resend.dev>',
          to: email,
          subject: 'Password Reset Code - WebSocket Chat',
          html: htmlContent
        });
        
        if (error) {
          console.error('❌ Resend API error:', error);
          return false;
        }
        
        console.log(`✅ Email sent via Resend to ${email}`);
        console.log(`📧 Email ID: ${data?.id || 'N/A'}`);
        console.log(`📧 Full response:`, JSON.stringify(data, null, 2));
        return true;
      } catch (err) {
        console.error('❌ Resend error:', err);
        return false;
      }
    }
    // Fallback to SendGrid
    else if (useSendGrid) {
      const msg = {
        to: email,
        from: {
          email: process.env.EMAIL_USER || 'websocketchat.help@gmail.com',
          name: 'WebSocket Chat App'
        },
        subject: 'Password Reset Code - WebSocket Chat',
        html: htmlContent
      };
      
      await sgMail.send(msg);
      console.log(`✅ Email sent via SendGrid to ${email}`);
      return true;
    } 
    // Fallback to SMTP (local development)
    else if (emailTransporter) {
      const mailOptions = {
        from: {
          name: 'WebSocket Chat App',
          address: process.env.EMAIL_USER
        },
        to: email,
        replyTo: process.env.EMAIL_USER,
        subject: 'Password Reset Code - WebSocket Chat',
        html: htmlContent
      };
      
      const info = await emailTransporter.sendMail(mailOptions);
      console.log(`✅ Email sent successfully to ${email}`);
      console.log(`📧 Message ID: ${info.messageId}`);
      console.log(`📬 Response: ${info.response}`);
      return true;
    } else {
      console.log('⚠️  Email not sent - emailTransporter not configured');
      console.log('💡 Using console code for development/testing');
      return false; // Return false so the response indicates email service issue
    }
  } catch (err) {
    console.error('❌ Email sending error:', err);
    console.error('❌ Error details:', JSON.stringify(err, null, 2));
    return false; // Return false to indicate email failure
  }
}

// Forgot password - send reset code
app.post('/api/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.json({ success: false, message: 'Email is required' });
    }
    
    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      // Better UX - tell user the email doesn't exist
      return res.json({ success: false, message: 'No account found with this email address. Please check and try again.' });
    }
    
    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store code with 15 minute expiration
    resetCodes.set(email, {
      code: code,
      expiresAt: Date.now() + 15 * 60 * 1000 // 15 minutes
    });
    
    // Send email with reset code
    const emailSent = await sendResetCodeEmail(email, code);
    
    if (emailSent) {
      res.json({ 
        success: true, 
        message: 'Verification code sent to your email. Please check your inbox and spam folder.'
      });
    } else {
      // Email service failed - show error
      res.json({ 
        success: false, 
        message: 'Failed to send verification email. Please try again later or contact support.'
      });
    }
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ success: false, message: 'Error processing request' });
  }
});

// Verify reset code (new endpoint for 2-step process)
app.post('/api/verify-reset-code', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.json({ success: false, message: 'Email and code are required' });
    }
    
    // Verify code
    const resetData = resetCodes.get(email);
    if (!resetData) {
      return res.json({ success: false, message: 'Invalid or expired reset code' });
    }
    
    if (Date.now() > resetData.expiresAt) {
      resetCodes.delete(email);
      return res.json({ success: false, message: 'Reset code has expired. Please request a new one.' });
    }
    
    if (resetData.code !== code) {
      return res.json({ success: false, message: 'Invalid code. Please check and try again.' });
    }
    
    // Code is valid, don't delete yet - will delete after password reset
    res.json({ success: true, message: 'Code verified successfully' });
  } catch (err) {
    console.error('Verify code error:', err);
    res.status(500).json({ success: false, message: 'Error verifying code' });
  }
});

// Reset password with code
app.post('/api/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    
    if (!email || !code || !newPassword) {
      return res.json({ success: false, message: 'All fields are required' });
    }
    
    // Verify code
    const resetData = resetCodes.get(email);
    if (!resetData) {
      return res.json({ success: false, message: 'Invalid or expired reset code' });
    }
    
    if (Date.now() > resetData.expiresAt) {
      resetCodes.delete(email);
      return res.json({ success: false, message: 'Reset code has expired' });
    }
    
    if (resetData.code !== code) {
      return res.json({ success: false, message: 'Invalid reset code' });
    }
    
    // Find user and update password
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: 'User not found' });
    }
    
    // Hash the new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    user.password = hashedPassword;
    user.isPasswordHashed = true;
    await user.save();
    
    // Remove used code
    resetCodes.delete(email);
    
    console.log(`✅ Password reset successful for user: ${user.handle}`);
    
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ success: false, message: 'Error resetting password' });
  }
});

// ==================================================
// SECURITY QUESTIONS ENDPOINTS
// ==================================================

// Set up security questions (during registration or in settings)
app.post('/api/set-security-questions', async (req, res) => {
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
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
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

const port = process.env.PORT || 4000;
const fs = require('fs');
// Bonjour for zero-config LAN discovery
const bonjour = require('bonjour')();
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve static pages for login, register, home, and profile
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});
app.get('/home', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

// API endpoint to get current tunnel URL
app.get('/api/tunnel-url', (req, res) => {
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
  // Advertise the chat server on LAN
  bonjour.publish({ name: 'WebSocketChat', type: 'http', port });
});

// Enable CORS for socket.io
var io = require('socket.io')(server, {
  cors: {
    origin: '*', // Allow all origins; restrict in production
    methods: ['GET', 'POST']
  }
});


// Make io globally available for REST API routes
global.io = io;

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
    onlineUsers[handle] = socket.id;
    onlineUsersCache.timestamp = 0; // Invalidate cache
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
    await Message.create({
      chatId: data.chatId,
      sender: data.handle,
      text: data.message,
      photo: photo
    });
    io.to(data.chatId).emit('chat', {
      chatId: data.chatId,
      message: data.message,
      sender: data.handle,
      photo: photo
    });
  });

  socket.on('typing', (data) => {
    // data should be { chatId, handle }
    if (data && data.chatId) {
      socket.to(data.chatId).emit('typing', data.handle);
    }
  });

  socket.on('disconnect', () => {
    console.log('user disconnected');
  });
  socket.on('joinChat', (chatId) => {
    socket.join(chatId);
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
});

















