# Channels & Broadcast - Technical Architecture

## System Overview

Channels extend the existing chat infrastructure to support one-to-many broadcasting with unlimited subscribers. The architecture leverages existing WebSocket connections, message models, and real-time infrastructure.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Channel List │  │ Channel View │  │ Post Composer│       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ REST API     │  │ WebSocket    │  │ Upload API   │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Channel      │  │ Broadcast    │  │ Analytics    │       │
│  │ Service      │  │ Service      │  │ Service      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Subscriber   │  │ Moderation   │  │ Notification │       │
│  │ Service      │  │ Service      │  │ Service      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ MongoDB      │  │ Redis Cache  │  │ File Storage │       │
│  │ (Channels,   │  │ (Sessions,   │  │ (Cloudinary) │       │
│  │  Posts)      │  │  Analytics)  │  │              │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Channel Service

**Responsibilities**:
- Channel CRUD operations
- Permission management
- Discovery & search
- Verification system

**Key Methods**:
```javascript
class ChannelService {
  async createChannel(userId, data)
  async updateChannel(channelId, userId, data)
  async deleteChannel(channelId, userId)
  async getChannel(channelId, userId)
  async listChannels(filters, pagination)
  async searchChannels(query, filters)
  async verifyChannel(channelId, adminId)
  async suspendChannel(channelId, reason)
}
```

### 2. Broadcast Service

**Responsibilities**:
- Post creation & scheduling
- Media handling
- Real-time distribution
- Delivery tracking

**Key Methods**:
```javascript
class BroadcastService {
  async createPost(channelId, userId, data)
  async schedulePost(channelId, userId, data, scheduledFor)
  async publishPost(postId)
  async editPost(postId, userId, data)
  async deletePost(postId, userId)
  async broadcastToSubscribers(channelId, post)
  async trackView(postId, userId)
}
```

### 3. Subscriber Service

**Responsibilities**:
- Subscription management
- Notification preferences
- Subscriber analytics
- Export functionality

**Key Methods**:
```javascript
class SubscriberService {
  async subscribe(userId, channelId)
  async unsubscribe(userId, channelId)
  async getSubscribers(channelId, pagination)
  async getSubscriptions(userId)
  async updateNotificationSettings(userId, channelId, settings)
  async exportSubscribers(channelId, format)
  async getSubscriberStats(channelId)
}
```

### 4. Analytics Service

**Responsibilities**:
- View tracking
- Engagement metrics
- Growth analytics
- Performance insights

**Key Methods**:
```javascript
class AnalyticsService {
  async trackPostView(postId, userId)
  async trackReaction(postId, userId, emoji)
  async getPostAnalytics(postId)
  async getChannelAnalytics(channelId, timeRange)
  async getSubscriberGrowth(channelId, timeRange)
  async getEngagementRate(channelId)
  async getTopPosts(channelId, limit)
}
```

### 5. Moderation Service

**Responsibilities**:
- Content filtering
- Spam detection
- User blocking
- Abuse reporting

**Key Methods**:
```javascript
class ModerationService {
  async blockSubscriber(channelId, userId, reason)
  async unblockSubscriber(channelId, userId)
  async reportPost(postId, reporterId, reason)
  async reviewReport(reportId, moderatorId, action)
  async applyContentFilter(content)
  async detectSpam(content)
}
```

## Data Flow

### Post Creation & Broadcasting

```
1. Admin creates post via API
   ↓
2. BroadcastService validates & saves post
   ↓
3. If scheduled: Queue for later
   If immediate: Proceed to step 4
   ↓
4. Retrieve all subscribers (paginated)
   ↓
5. For each subscriber:
   - Check if online (WebSocket connected)
   - If online: Send via WebSocket
   - If offline: Queue push notification
   ↓
6. Track delivery status
   ↓
7. Update analytics (views, engagement)
```

### Subscription Flow

```
1. User clicks "Subscribe" button
   ↓
2. Frontend sends subscribe request
   ↓
3. SubscriberService adds user to channel
   ↓
4. Update subscriber count (cached)
   ↓
5. Send confirmation to user
   ↓
6. User joins WebSocket room: `channel:{channelId}`
   ↓
7. User receives real-time posts
```

## Database Design

### Indexes

```javascript
// Channel indexes
Channel.index({ handle: 1 }, { unique: true })
Channel.index({ isPublic: 1, subscriberCount: -1 })
Channel.index({ category: 1, isPublic: 1 })
Channel.index({ 'subscribers': 1 })

// ChannelPost indexes
ChannelPost.index({ channel: 1, publishedAt: -1 })
ChannelPost.index({ channel: 1, isPinned: -1, publishedAt: -1 })
ChannelPost.index({ scheduledFor: 1, isPublished: 0 })
```

### Relationships

```
User ──< admins >── Channel
User ──< subscribers >── Channel
Channel ──< posts >── ChannelPost
User ──< reactions >── ChannelPost
User ──< views >── ChannelPost
```

## Scalability Considerations

### 1. Subscriber List Management

**Problem**: Large channels (100K+ subscribers) slow down queries

**Solution**:
- Paginate subscriber lists
- Cache subscriber count in Redis
- Use cursor-based pagination
- Index subscriber arrays

```javascript
// Efficient subscriber query
Channel.findById(channelId)
  .select('name avatar subscriberCount')
  .lean() // Don't load full subscriber array
```

### 2. Real-Time Broadcasting

**Problem**: Broadcasting to 100K+ users simultaneously

**Solution**:
- Batch WebSocket emissions (1000 at a time)
- Use Redis Pub/Sub for multi-server
- Queue offline notifications
- Implement backpressure handling

```javascript
async function broadcastToSubscribers(channelId, post) {
  const BATCH_SIZE = 1000;
  const subscribers = await getSubscribers(channelId);
  
  for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
    const batch = subscribers.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(sub => sendToSubscriber(sub, post))
    );
  }
}
```

### 3. Analytics Storage

**Problem**: Storing view/reaction data for millions of posts

**Solution**:
- Use Redis for real-time counters
- Aggregate to MongoDB hourly
- Archive old data to cold storage
- Use time-series collections

```javascript
// Redis counters
await redis.incr(`post:${postId}:views`)
await redis.hincrby(`post:${postId}:reactions`, emoji, 1)

// Hourly aggregation to MongoDB
cron.schedule('0 * * * *', aggregateAnalytics)
```

### 4. Media Storage

**Problem**: Large media files from popular channels

**Solution**:
- Use CDN (Cloudinary) for delivery
- Compress images/videos
- Generate thumbnails
- Implement lazy loading

## Security Considerations

### 1. Permission Checks

```javascript
// Always verify admin status
async function canPostToChannel(userId, channelId) {
  const channel = await Channel.findById(channelId);
  return channel.admins.includes(userId);
}

// Verify subscriber access
async function canViewChannel(userId, channelId) {
  const channel = await Channel.findById(channelId);
  if (channel.isPublic) return true;
  return channel.subscribers.includes(userId);
}
```

### 2. Rate Limiting

```javascript
// Limit post creation
const postLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 posts per hour
  keyGenerator: (req) => req.user.id
});

// Limit subscriptions
const subscribeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5 // 5 subscriptions per minute
});
```

### 3. Content Validation

```javascript
// Sanitize post content
function sanitizeContent(content) {
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['b', 'i', 'u', 'a', 'br'],
    ALLOWED_ATTR: ['href']
  });
}

// Validate media
function validateMedia(file) {
  const allowedTypes = ['image/jpeg', 'image/png', 'video/mp4'];
  const maxSize = 50 * 1024 * 1024; // 50MB
  
  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type');
  }
  
  if (file.size > maxSize) {
    throw new Error('File too large');
  }
}
```

## Performance Optimization

### 1. Caching Strategy

```javascript
// Cache channel data (1 hour)
const channel = await cache.get(`channel:${channelId}`, async () => {
  return await Channel.findById(channelId).lean();
}, { ttl: 3600 });

// Cache subscriber count (5 minutes)
const count = await cache.get(`channel:${channelId}:count`, async () => {
  return await Channel.findById(channelId).select('subscriberCount');
}, { ttl: 300 });

// Cache recent posts (10 minutes)
const posts = await cache.get(`channel:${channelId}:posts`, async () => {
  return await ChannelPost.find({ channel: channelId })
    .sort({ publishedAt: -1 })
    .limit(20)
    .lean();
}, { ttl: 600 });
```

### 2. Database Optimization

```javascript
// Use lean() for read-only queries
const channels = await Channel.find({ isPublic: true })
  .select('name handle avatar subscriberCount')
  .lean();

// Project only needed fields
const posts = await ChannelPost.find({ channel: channelId })
  .select('content media publishedAt views')
  .limit(20);

// Use aggregation for complex queries
const stats = await ChannelPost.aggregate([
  { $match: { channel: channelId } },
  { $group: {
    _id: null,
    totalViews: { $sum: '$views' },
    avgViews: { $avg: '$views' },
    totalPosts: { $sum: 1 }
  }}
]);
```

### 3. WebSocket Optimization

```javascript
// Use rooms for efficient broadcasting
io.to(`channel:${channelId}`).emit('channel:new_post', post);

// Compress large payloads
socket.compress(true).emit('channel:new_post', post);

// Batch multiple updates
const updates = [];
updates.push({ type: 'new_post', data: post1 });
updates.push({ type: 'new_post', data: post2 });
socket.emit('channel:batch_update', updates);
```

## Integration with Existing System

### Reuse Existing Components

1. **Message Model** - Extend for ChannelPost
2. **WebSocket Infrastructure** - Use existing Socket.IO setup
3. **Media Upload** - Leverage Cloudinary integration
4. **Authentication** - Use existing JWT middleware
5. **Notification System** - Extend for channel notifications

### New Components Required

1. **Channel Model** - New MongoDB schema
2. **ChannelPost Model** - New MongoDB schema
3. **Channel Controllers** - New API endpoints
4. **Channel Handlers** - New WebSocket events
5. **Analytics Service** - New service layer

## Testing Strategy

### Unit Tests
- Channel CRUD operations
- Subscriber management
- Post creation & scheduling
- Analytics calculations

### Integration Tests
- API endpoint flows
- WebSocket event handling
- Database operations
- Cache invalidation

### Load Tests
- 10K concurrent subscribers
- 1K posts per minute
- 100K subscriber channel
- Real-time broadcasting latency

### Security Tests
- Permission enforcement
- Rate limiting
- Content validation
- SQL injection prevention

## Monitoring & Observability

### Key Metrics

```javascript
// Application metrics
metrics.gauge('channels.total', channelCount);
metrics.gauge('channels.active', activeChannelCount);
metrics.gauge('subscribers.total', totalSubscribers);
metrics.counter('posts.created', 1);
metrics.histogram('broadcast.latency', latencyMs);

// Business metrics
metrics.gauge('channels.paid', paidChannelCount);
metrics.counter('subscriptions.new', 1);
metrics.counter('subscriptions.cancelled', 1);
```

### Logging

```javascript
logger.info('Channel created', {
  channelId,
  userId,
  name: channel.name,
  isPublic: channel.isPublic
});

logger.warn('Broadcast delayed', {
  channelId,
  postId,
  subscriberCount,
  delayMs
});

logger.error('Post creation failed', {
  channelId,
  userId,
  error: error.message
});
```

## Deployment Considerations

### Environment Variables

```bash
# Channel limits
MAX_CHANNELS_FREE=1
MAX_CHANNELS_PRO=10
MAX_CHANNELS_BUSINESS=999999

MAX_SUBSCRIBERS_FREE=100
MAX_SUBSCRIBERS_PRO=10000
MAX_SUBSCRIBERS_BUSINESS=999999

# Feature flags
ENABLE_CHANNEL_COMMENTS=false
ENABLE_CHANNEL_POLLS=true
ENABLE_SCHEDULED_POSTS=true

# Performance
BROADCAST_BATCH_SIZE=1000
ANALYTICS_AGGREGATION_INTERVAL=3600
CACHE_TTL_CHANNEL=3600
CACHE_TTL_POSTS=600
```

### Database Migrations

```javascript
// Migration: Add channel fields to existing users
db.users.updateMany(
  {},
  { $set: { 
    channelsOwned: [],
    channelsSubscribed: [],
    channelTier: 'free'
  }}
);

// Migration: Create indexes
db.channels.createIndex({ handle: 1 }, { unique: true });
db.channels.createIndex({ isPublic: 1, subscriberCount: -1 });
db.channelPosts.createIndex({ channel: 1, publishedAt: -1 });
```

---

**Next Steps**: Review [Data Models](./data-models.md) for detailed schema definitions
