# Core Platform Architecture

## Overview

The **Core Platform** is the foundation of your application - the free tier that provides essential communication features. This is what users get when they sign up without paying.

### Current Status: ✅ IMPLEMENTED & PRODUCTION-READY

## Features Included

### 1. **User Management**
- ✅ Registration & Authentication (JWT)
- ✅ User Profiles (avatar, bio, handle)
- ✅ Friend System (requests, accept/reject)
- ✅ User Search & Discovery
- ✅ Online/Offline Status
- ✅ Blocking & Privacy Controls

### 2. **Messaging**
- ✅ 1-on-1 Chat
- ✅ Group Chat
- ✅ Text Messages
- ✅ File Attachments (images, videos, documents)
- ✅ Voice Messages
- ✅ Message Reactions
- ✅ Reply/Quote Messages
- ✅ Typing Indicators
- ✅ Read Receipts
- ✅ Message Deletion

### 3. **Voice & Video Calls**
- ✅ 1-on-1 Voice Calls (WebRTC)
- ✅ 1-on-1 Video Calls (WebRTC)
- ✅ Call Quality Monitoring
- ✅ Screen Sharing
- ✅ Call History
- ✅ Missed Call Notifications

### 4. **Stories**
- ✅ Create Stories (photo/video)
- ✅ Story Effects & Filters
- ✅ Text Overlays
- ✅ 24-hour Expiration
- ✅ Story Views
- ✅ Privacy Controls (public/friends/custom)

### 5. **Social Features**
- ✅ Posts & Feed
- ✅ Comments & Likes
- ✅ User Profiles
- ✅ Friend Lists
- ✅ Communities/Groups

### 6. **Real-time Features**
- ✅ WebSocket Connection
- ✅ Presence System (online/offline)
- ✅ Live Notifications
- ✅ Typing Indicators
- ✅ Real-time Message Delivery

## Architecture Alignment

### Backend Structure

```
src/
├── controllers/          ✅ All implemented
│   ├── authController.js
│   ├── userController.js
│   ├── chatController.js
│   ├── messageController.js
│   ├── friendController.js
│   ├── storyController.js
│   ├── postController.js
│   └── commentController.js
│
├── models/              ✅ All implemented
│   ├── User.js
│   ├── Chat.js
│   ├── Message.js
│   ├── FriendRequest.js
│   ├── Friendship.js
│   ├── Story.js
│   ├── Post.js
│   ├── Comment.js
│   └── CallLog.js
│
├── services/            ⚠️ Needs expansion
│   ├── authService.js
│   ├── notificationService.js
│   └── uploadService.js
│
├── websocket/           ✅ Well implemented
│   ├── index.js
│   ├── chatHandlers.js
│   ├── callHandlers.js
│   ├── presenceHandlers.js
│   └── notificationHandlers.js
│
└── routes/              ✅ All implemented
    ├── auth.routes.js
    ├── user.routes.js
    ├── chat.routes.js
    ├── message.routes.js
    ├── friend.routes.js
    ├── story.routes.js
    └── post.routes.js
```

### Frontend Structure

```
client/src/
├── components/          ✅ Well organized
│   ├── chat/
│   ├── call/
│   ├── stories/
│   ├── posts/
│   ├── profile/
│   └── common/
│
├── pages/               ✅ All implemented
│   ├── Home.jsx
│   ├── Chat.jsx
│   ├── Profile.jsx
│   ├── Friends.jsx
│   ├── Stories.jsx
│   ├── VoiceCall.jsx
│   └── VideoCall.jsx
│
├── services/            ✅ Clean API layer
│   ├── api.js
│   ├── authService.js
│   ├── chatService.js
│   ├── socketService.js
│   └── storyService.js
│
├── store/               ✅ Redux implemented
│   └── slices/
│       ├── authSlice.js
│       ├── chatSlice.js
│       └── messageSlice.js
│
└── hooks/               ✅ Reusable logic
    ├── useSocket.js
    ├── useWebRTC.js
    └── useFileUpload.js
```

## Improvements Needed

### 1. **Service Layer Expansion** (Priority: HIGH)

**Current Issue**: Some business logic is in controllers

**Solution**: Move business logic to services

```javascript
// ❌ Current (in controller)
exports.sendMessage = async (req, res) => {
  const message = await Message.create({...});
  // Business logic here
}

// ✅ Better (in service)
// messageService.js
exports.sendMessage = async (chatId, senderId, content) => {
  // All business logic here
  const message = await Message.create({...});
  await notificationService.notifyParticipants(chatId, message);
  return message;
}

// messageController.js
exports.sendMessage = async (req, res) => {
  const message = await messageService.sendMessage(
    req.body.chatId,
    req.user.id,
    req.body.content
  );
  res.json({ success: true, data: { message } });
}
```

**Files to Create**:
- `src/services/chatService.js`
- `src/services/messageService.js`
- `src/services/friendService.js`
- `src/services/storyService.js`

### 2. **Error Handling Standardization** (Priority: MEDIUM)

**Current Issue**: Inconsistent error responses

**Solution**: Standardize error format

```javascript
// src/utils/errors.js
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(message, 400);
  }
}

class NotFoundError extends AppError {
  constructor(resource) {
    super(`${resource} not found`, 404);
  }
}

// Usage
throw new NotFoundError('Chat');
```

### 3. **Input Validation** (Priority: HIGH)

**Current Issue**: Validation scattered across controllers

**Solution**: Centralized validation middleware

```javascript
// src/middleware/validate.js
const { body, param, validationResult } = require('express-validator');

exports.validateSendMessage = [
  body('chatId').isMongoId(),
  body('content').trim().notEmpty().isLength({ max: 5000 }),
  body('attachments').optional().isArray(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array() 
      });
    }
    next();
  }
];

// Usage in routes
router.post('/messages', 
  auth, 
  validateSendMessage, 
  messageController.sendMessage
);
```

### 4. **Caching Layer** (Priority: MEDIUM)

**Current Issue**: No caching, repeated database queries

**Solution**: Add Redis caching

```javascript
// src/services/cacheService.js
const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL);

exports.get = async (key) => {
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
};

exports.set = async (key, value, ttl = 3600) => {
  await redis.setex(key, ttl, JSON.stringify(value));
};

// Usage
const cachedUser = await cacheService.get(`user:${userId}`);
if (cachedUser) return cachedUser;

const user = await User.findById(userId);
await cacheService.set(`user:${userId}`, user, 3600);
return user;
```

### 5. **Rate Limiting** (Priority: HIGH)

**Current Status**: ✅ Implemented but needs tuning

**Improvements**:
```javascript
// src/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

// Different limits for different endpoints
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many login attempts'
});

exports.apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: 'Too many requests'
});

exports.uploadLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10, // 10 uploads per minute
  message: 'Too many uploads'
});
```

## Performance Optimizations

### 1. **Database Indexing**

```javascript
// User.js
userSchema.index({ handle: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ 'status.isOnline': 1 });

// Message.js
messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });

// Chat.js
chatSchema.index({ participants: 1 });
chatSchema.index({ updatedAt: -1 });
```

### 2. **Query Optimization**

```javascript
// ❌ Bad: N+1 query problem
const chats = await Chat.find({ participants: userId });
for (const chat of chats) {
  chat.lastMessage = await Message.findOne({ chat: chat._id })
    .sort({ createdAt: -1 });
}

// ✅ Good: Use populate
const chats = await Chat.find({ participants: userId })
  .populate('participants', 'name avatar handle')
  .populate('lastMessage')
  .sort({ updatedAt: -1 });
```

### 3. **Pagination**

```javascript
// src/utils/pagination.js
exports.paginate = (query, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  return query.skip(skip).limit(limit);
};

// Usage
const messages = await paginate(
  Message.find({ chat: chatId }).sort({ createdAt: -1 }),
  req.query.page,
  20
);
```

## Security Enhancements

### 1. **Input Sanitization**

```javascript
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');

app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(xss()); // Prevent XSS attacks
```

### 2. **CORS Configuration**

```javascript
// index.js
const cors = require('cors');

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### 3. **Helmet Security Headers**

```javascript
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
```

## Testing Strategy

### 1. **Unit Tests**

```javascript
// tests/services/messageService.test.js
describe('MessageService', () => {
  describe('sendMessage', () => {
    it('should create a message', async () => {
      const message = await messageService.sendMessage(
        chatId,
        userId,
        'Hello'
      );
      expect(message).toHaveProperty('_id');
      expect(message.content).toBe('Hello');
    });

    it('should notify participants', async () => {
      const spy = jest.spyOn(notificationService, 'notifyParticipants');
      await messageService.sendMessage(chatId, userId, 'Hello');
      expect(spy).toHaveBeenCalledWith(chatId, expect.any(Object));
    });
  });
});
```

### 2. **Integration Tests**

```javascript
// tests/integration/chat.test.js
describe('Chat API', () => {
  it('should send a message', async () => {
    const response = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${token}`)
      .send({
        chatId: testChatId,
        content: 'Test message'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });
});
```

### 3. **E2E Tests**

```javascript
// tests/e2e/messaging.test.js
describe('Messaging Flow', () => {
  it('should send and receive messages in real-time', async () => {
    // User 1 connects
    const socket1 = io(SERVER_URL, { auth: { token: token1 } });
    
    // User 2 connects
    const socket2 = io(SERVER_URL, { auth: { token: token2 } });

    // User 1 sends message
    socket1.emit('chat:message', { chatId, content: 'Hello' });

    // User 2 receives message
    const message = await new Promise(resolve => {
      socket2.on('chat:message', resolve);
    });

    expect(message.content).toBe('Hello');
  });
});
```

## Monitoring & Logging

### 1. **Structured Logging**

```javascript
// src/utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

module.exports = logger;
```

### 2. **Performance Monitoring**

```javascript
// src/middleware/performance.js
const logger = require('../utils/logger');

exports.trackPerformance = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user?.id
    });
  });
  
  next();
};
```

## Deployment Checklist

- [ ] Environment variables configured
- [ ] Database indexes created
- [ ] Redis cache configured
- [ ] File storage (S3/Cloudinary) configured
- [ ] WebSocket server configured
- [ ] CORS origins whitelisted
- [ ] Rate limiting enabled
- [ ] Logging configured
- [ ] Error tracking (Sentry) configured
- [ ] Health check endpoint working
- [ ] SSL certificates installed
- [ ] Backup strategy in place

## Next Steps

1. **Immediate** (This Week):
   - Move business logic to service layer
   - Add input validation to all endpoints
   - Implement caching for frequently accessed data

2. **Short-term** (This Month):
   - Write unit tests for services
   - Add integration tests for API endpoints
   - Implement structured logging

3. **Medium-term** (Next Quarter):
   - Set up monitoring dashboard
   - Implement automated backups
   - Add performance profiling

---

**Status**: Production-Ready with Optimization Opportunities
**Last Updated**: January 2025
