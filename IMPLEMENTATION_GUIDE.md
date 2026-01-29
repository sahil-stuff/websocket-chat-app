# Core Platform Improvements - Implementation Guide

**Version**: 1.0  
**Date**: January 29, 2026  
**Status**: Phase 1 & 2 Complete, Phase 3 Infrastructure Ready

---

## 📋 Overview

This guide provides instructions for implementing and using the core platform improvements that have been completed across 3 phases.

---

## ✅ Completed Implementations

### Phase 1: Service Layer & Validation (100% Complete)

#### Service Layer Architecture
All business logic has been extracted from controllers into dedicated service modules:

**Services Created:**
- `src/services/chatService.js` - Chat operations
- `src/services/messageService.js` - Message operations
- `src/services/friendService.js` - Friend management
- `src/services/storyService.js` - Story operations

**Usage Example:**
```javascript
const chatService = require('./services/chatService');

// In your controller
const chat = await chatService.createGroupChat(
    userId,
    'My Group',
    'Group description',
    [user1Id, user2Id]
);
```

#### Validation Middleware
Comprehensive input validation using express-validator:

**Usage Example:**
```javascript
const { validateCreateGroupChat, validate } = require('./middleware/validate');

router.post('/chats/group', 
    validateCreateGroupChat,  // Validation rules
    chatController.createGroupChat
);
```

#### Error Handling
Standardized error classes for consistent API responses:

**Usage Example:**
```javascript
const { NotFoundError, ValidationError } = require('./utils/errors');

// In your service
if (!user) {
    throw new NotFoundError('User not found');
}

if (!email) {
    throw new ValidationError('Email is required');
}
```

---

### Phase 2: Performance & Security (100% Complete)

#### Database Configuration
Optimized MongoDB connection with pooling and index management:

**Setup:**
```javascript
const { connectDB } = require('./config/database');

// In your main app file
await connectDB();
```

**Utilities:**
```javascript
const { getDBStats, ensureIndexes } = require('./config/database');

// Get database statistics
const stats = await getDBStats();

// Ensure all indexes are created (production)
await ensureIndexes();
```

#### Redis Caching
Caching layer with Redis backend and memory fallback:

**Setup:**
```javascript
const { connectRedis } = require('./config/redis');

// Connect to Redis
await connectRedis();
```

**Usage:**
```javascript
const { Cache, CacheKeys, CacheTTL } = require('./utils/cache');

// Cache user data
await Cache.set(CacheKeys.user(userId), userData, CacheTTL.MEDIUM);

// Get from cache
const user = await Cache.get(CacheKeys.user(userId));

// Get or set pattern
const chats = await Cache.getOrSet(
    CacheKeys.userChats(userId),
    async () => await Chat.find({ participants: userId }),
    CacheTTL.SHORT
);

// Delete pattern
await Cache.delPattern('user:*');
```

#### Pagination
Offset and cursor-based pagination utilities:

**Usage:**
```javascript
const { paginateQuery, parsePaginationParams } = require('./utils/pagination');

// In your controller
const options = parsePaginationParams(req.query);
const result = await paginateQuery(Chat, { participants: userId }, options);

// Response format:
// {
//   data: [...],
//   pagination: {
//     currentPage: 1,
//     totalPages: 5,
//     totalItems: 100,
//     hasNextPage: true,
//     nextPage: 2
//   }
// }
```

#### Rate Limiting
Advanced rate limiting with Redis backend:

**Usage:**
```javascript
const { apiLimiter, messageLimiter, authLimiter } = require('./middleware/rateLimiter');

// Apply to routes
router.post('/auth/login', authLimiter, authController.login);
router.post('/messages', messageLimiter, messageController.sendMessage);
router.use('/api', apiLimiter); // Global API rate limit
```

**Custom Rate Limiter:**
```javascript
const { createRateLimiter } = require('./middleware/rateLimiter');

const customLimiter = createRateLimiter({
    windowMs: 60 * 1000,  // 1 minute
    max: 10               // 10 requests per minute
});

router.post('/custom-endpoint', customLimiter, handler);
```

#### Input Sanitization
XSS and MongoDB injection protection:

**Usage:**
```javascript
const { sanitize } = require('./middleware/sanitize');

// Apply globally
app.use(sanitize);

// Or per route
router.post('/posts', sanitize, postController.create);
```

#### Security Headers
CORS and Helmet configuration:

**Setup:**
```javascript
const { applySecurityMiddleware } = require('./config/security');

// Apply all security middleware
applySecurityMiddleware(app);
```

---

### Phase 3: Testing & Monitoring (Infrastructure Ready)

#### Structured Logging
Winston-based logging with multiple transports:

**Usage:**
```javascript
const logger = require('./utils/logger');

// Basic logging
logger.info('User logged in', { userId, ip: req.ip });
logger.error('Database error', { error: err.message });

// Specialized logging
logger.logRequest(req, res, responseTime);
logger.logAuth('login', userId, true);
logger.logSecurity('suspicious-activity', 'high', { ip, userId });
logger.logMetric('response-time', 150, 'ms');

// Child logger with context
const userLogger = logger.child({ userId, sessionId });
userLogger.info('Action performed');
```

#### Performance Monitoring
Request tracking and system metrics:

**Setup:**
```javascript
const { performanceMonitor, startMetricsLogging } = require('./middleware/monitoring');

// Apply middleware
app.use(performanceMonitor);

// Start periodic logging
startMetricsLogging(60000); // Every minute
```

**Endpoints:**
```javascript
const { metricsHandler, healthCheckHandler } = require('./middleware/monitoring');

// Add monitoring endpoints
app.get('/metrics', metricsHandler);
app.get('/health', healthCheckHandler);
```

#### Test Infrastructure
Jest/Mocha setup with in-memory MongoDB:

**Setup:**
```javascript
// In your test files
require('./tests/setup');

describe('Chat Service', () => {
    it('should create a chat', async () => {
        const user1 = await testUtils.createTestUser();
        const user2 = await testUtils.createTestUser({ handle: 'user2' });
        
        const chat = await chatService.getOrCreateIndividualChat(
            user1._id,
            user2._id
        );
        
        expect(chat).toBeDefined();
        expect(chat.participants).toHaveLength(2);
    });
});
```

---

## 🚀 Quick Start Integration

### 1. Update Main Application File

```javascript
// index.js or app.js
const express = require('express');
const { connectDB } = require('./src/config/database');
const { connectRedis } = require('./src/config/redis');
const { applySecurityMiddleware } = require('./src/config/security');
const { sanitize } = require('./src/middleware/sanitize');
const { performanceMonitor, startMetricsLogging } = require('./src/middleware/monitoring');
const logger = require('./src/utils/logger');

const app = express();

// Connect to databases
await connectDB();
await connectRedis(); // Optional, app works without Redis

// Apply security middleware
applySecurityMiddleware(app);

// Apply sanitization
app.use(sanitize);

// Apply performance monitoring
app.use(performanceMonitor);

// Start metrics logging
startMetricsLogging(60000);

// Your routes here
app.use('/api/chats', require('./src/routes/chat.routes'));
app.use('/api/messages', require('./src/routes/message.routes'));

// Error handling middleware
app.use((err, req, res, next) => {
    logger.logError('Request error', err, {
        method: req.method,
        url: req.url,
        userId: req.user?.id
    });
    
    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

app.listen(4000, () => {
    logger.info('Server started', { port: 4000 });
});
```

### 2. Update Routes with Validation and Rate Limiting

```javascript
// src/routes/chat.routes.js
const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { 
    validateCreateGroupChat,
    validateChatId 
} = require('../middleware/validate');
const { apiLimiter } = require('../middleware/rateLimiter');
const { authenticate } = require('../middleware/auth');

// Apply rate limiting and authentication
router.use(apiLimiter);
router.use(authenticate);

// Routes with validation
router.post('/group', validateCreateGroupChat, chatController.createGroupChat);
router.get('/:chatId', validateChatId, chatController.getChatById);

module.exports = router;
```

### 3. Environment Variables

Add to your `.env` file:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/websocket-app

# Redis (optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Security
JWT_SECRET=your-secret-key-here
CLIENT_URL=http://localhost:5173

# Logging
LOG_LEVEL=info

# Node Environment
NODE_ENV=development
```

---

## 📊 Monitoring & Metrics

### Health Check Endpoint
```bash
GET /health

Response:
{
  "success": true,
  "data": {
    "status": "healthy",
    "issues": [],
    "metrics": {
      "heapUsedPercent": "45.23%",
      "errorRate": "0.50%",
      "avgResponseTime": "125.45ms",
      "totalRequests": 1523,
      "uptime": "2.45 hours"
    }
  }
}
```

### Metrics Endpoint
```bash
GET /metrics

Response:
{
  "success": true,
  "data": {
    "requests": {
      "total": 1523,
      "success": 1515,
      "errors": 8,
      "byMethod": { "GET": 1200, "POST": 323 },
      "byEndpoint": { ... }
    },
    "performance": {
      "avgResponseTime": 125.45,
      "maxResponseTime": 2340,
      "minResponseTime": 12
    },
    "system": { ... }
  }
}
```

---

## 🧪 Testing

### Run Tests
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- src/tests/services/chatService.test.js

# Watch mode
npm test -- --watch
```

### Writing Tests
```javascript
// src/tests/services/chatService.test.js
const chatService = require('../../services/chatService');

describe('Chat Service', () => {
    let user1, user2;
    
    beforeEach(async () => {
        user1 = await testUtils.createTestUser();
        user2 = await testUtils.createTestUser({ handle: 'user2' });
    });
    
    describe('getOrCreateIndividualChat', () => {
        it('should create new chat', async () => {
            const result = await chatService.getOrCreateIndividualChat(
                user1._id,
                user2._id
            );
            
            expect(result.chat).toBeDefined();
            expect(result.isNewChat).toBe(true);
        });
        
        it('should return existing chat', async () => {
            // Create chat first
            await chatService.getOrCreateIndividualChat(user1._id, user2._id);
            
            // Try to create again
            const result = await chatService.getOrCreateIndividualChat(
                user1._id,
                user2._id
            );
            
            expect(result.isNewChat).toBe(false);
        });
    });
});
```

---

## 🔧 Troubleshooting

### Redis Connection Issues
If Redis is not available, the app will automatically fall back to in-memory caching. Check logs for:
```
Redis client error: ...
```

### Database Performance
Monitor slow queries:
```javascript
const { analyzeSlowQueries } = require('./config/database');
const slowQueries = await analyzeSlowQueries();
console.log(slowQueries);
```

### Memory Leaks
Check memory usage in metrics endpoint or logs. If heap usage consistently grows:
1. Check for unclosed database connections
2. Review cache TTL settings
3. Monitor WebSocket connections

---

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [Mongoose Documentation](https://mongoosejs.com/)
- [Redis Documentation](https://redis.io/documentation)
- [Winston Logger](https://github.com/winstonjs/winston)
- [Helmet.js](https://helmetjs.github.io/)

---

## 🎯 Next Steps

1. **Write comprehensive tests** for all services
2. **Implement caching** in high-traffic endpoints
3. **Monitor performance** metrics in production
4. **Set up alerts** for critical issues
5. **Document API endpoints** with Swagger/OpenAPI

---

**For questions or issues, refer to the task tracker and execution summary documents.**
