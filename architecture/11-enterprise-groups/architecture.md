# Enterprise Groups - Technical Architecture

## System Overview

The Enterprise Groups system provides WhatsApp/Instagram-style group communication with enterprise-grade features including role-based access control, real-time messaging, media sharing, voice/video calls, and comprehensive audit trails. The architecture is designed for scalability, supporting groups with up to 10,000 members and handling millions of messages per day.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Group List   │  │ Group Chat   │  │ Group        │           │
│  │ Component    │  │ Component    │  │ Settings     │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     WebSocket Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Group Events │  │ Message      │  │ Member       │           │
│  │ (join/leave) │  │ Events       │  │ Events       │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Group API    │  │ Member API   │  │ Message API  │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Invite API   │  │ Permission   │  │ Moderation   │           │
│  │              │  │ API          │  │ API          │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Service Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Group        │  │ Member       │  │ Message      │           │
│  │ Service      │  │ Service      │  │ Service      │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Permission   │  │ Invite       │  │ Notification │           │
│  │ Service      │  │ Service      │  │ Service      │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Moderation   │  │ Analytics    │  │ Audit        │           │
│  │ Service      │  │ Service      │  │ Service      │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Data Layer                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ MongoDB      │  │ Redis Cache  │  │ S3 Storage   │           │ 
│  │ (Groups,     │  │ (Sessions,   │  │ (Media,      │           │
│  │  Members,    │  │  Permissions)│  │  Files)      │           │ 
│  │  Messages)   │  │              │  │              │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Group Service

**Responsibilities**:
- Group CRUD operations
- Group settings management
- Group metadata updates
- Group discovery and search
- Group archival and deletion

**Key Methods**:
```javascript
class GroupService {
  async createGroup(tenantId, creatorId, data)
  async getGroup(groupId, userId)
  async updateGroup(groupId, userId, updates)
  async deleteGroup(groupId, userId)
  async listGroups(tenantId, userId, filters)
  async searchGroups(tenantId, query)
  async archiveGroup(groupId, userId)
  async unarchiveGroup(groupId, userId)
  async getGroupSettings(groupId, userId)
  async updateGroupSettings(groupId, userId, settings)
  async transferOwnership(groupId, currentOwnerId, newOwnerId)
}
```

### 2. Member Service

**Responsibilities**:
- Member addition and removal
- Role management
- Permission assignment
- Member status tracking
- Bulk member operations

**Key Methods**:
```javascript
class MemberService {
  async addMember(groupId, userId, addedBy, role)
  async removeMember(groupId, userId, removedBy)
  async updateMemberRole(groupId, userId, newRole, updatedBy)
  async getMember(groupId, userId)
  async listMembers(groupId, filters, pagination)
  async getMemberCount(groupId)
  async bulkAddMembers(groupId, userIds, addedBy)
  async bulkRemoveMembers(groupId, userIds, removedBy)
  async muteMember(groupId, userId, duration, mutedBy)
  async unmuteMember(groupId, userId, unmutedBy)
  async banMember(groupId, userId, reason, bannedBy)
  async unbanMember(groupId, userId, unbannedBy)
}
```

### 3. Message Service

**Responsibilities**:
- Message sending and receiving
- Message history retrieval
- Message editing and deletion
- Message reactions
- Message pinning
- Message search

**Key Methods**:
```javascript
class MessageService {
  async sendMessage(groupId, userId, content, attachments)
  async editMessage(messageId, userId, newContent)
  async deleteMessage(messageId, userId)
  async getMessages(groupId, userId, pagination)
  async getMessage(messageId, userId)
  async reactToMessage(messageId, userId, reaction)
  async removeReaction(messageId, userId, reaction)
  async pinMessage(messageId, userId)
  async unpinMessage(messageId, userId)
  async getPinnedMessages(groupId, userId)
  async searchMessages(groupId, userId, query)
  async forwardMessage(messageId, targetGroupId, userId)
  async reportMessage(messageId, userId, reason)
}
```

### 4. Permission Service

**Responsibilities**:
- Permission checking
- Role-based access control
n)
}
```

### 5. Invite Service

**Responsibilities**:
- Invite link generation
- QR code generation
- Invite validation
- Join request handling
- Invite analytics

**Key Methods**:
```javascript
class InviteService {
  async createInviteLink(groupId, userId, options)
  async revokeInviteLink(inviteId, userId)
  async validateInvite(inviteCode)
  async joinViaInvite(inviteCode, userId)
  async getInvites(groupId, userId)
  async generateQRCode(inviteCode)
  async createJoinRequest(groupId, userId)
  async approveJoinRequest(requestId, approverId)
  async rejectJoinRequest(requestId, rejectedBy)
  async getJoinRequests(groupId, userId)
}
```

### 6. Notification Service

**Responsibilities**:
- Member notifications
- Mention notifications
- Group update notifications
- Push notification delivery
- Notification preferences

**Key Methods**:
```javascript
class NotificationService {
  async notifyNewMessage(groupId, message, excludeUserId)
  async notifyMention(groupId, messageId, mentionedUserIds)
  async notifyMemberAdded(groupId, userId, addedBy)
  async notifyMemberRemoved(groupId, userId, removedBy)
  async notifyRoleChanged(groupId, userId, newRole)
  async notifyGroupUpdated(groupId, updates)
  async sendPushNotification(userId, notification)
  async getUserNotificationPreferences(userId, groupId)
  async updateNotificationPreferences(userId, groupId, preferences)
}
```

### 7. Moderation Service

**Responsibilities**:
- Content moderation
- Member moderation
- Spam detection
- Profanity filtering
- Moderation queue management

**Key Methods**:
```javascript
class ModerationService {
  async moderateContent(content, groupId)
  async flagMessage(messageId, userId, reason)
  async reviewFlaggedMessage(messageId, moderatorId, action)
  async warnMember(groupId, userId, reason, warnedBy)
  async getModerationQueue(groupId, moderatorId)
  async getModerationHistory(groupId, userId)
  async applyAutoModeration(groupId, message)
  async updateModerationRules(groupId, rules, updatedBy)
  async getModerationStats(groupId)
}
```

### 8. Analytics Service

**Responsibilities**:
- Usage tracking
- Engagement metrics
- Member analytics
- Content analytics
- Report generation

**Key Methods**:
```javascript
class AnalyticsService {
  async trackEvent(groupId, userId, event, metadata)
  async getGroupAnalytics(groupId, timeRange)
  async getMemberEngagement(groupId, userId)
  async getActiveMembers(groupId, timeRange)
  async getMessageVolume(groupId, timeRange)
  async getMediaUsage(groupId)
  async generateReport(groupId, reportType, timeRange)
  async getTopContributors(groupId, timeRange)
  async getSentimentAnalysis(groupId, timeRange)
}
```

## Data Flow

### Group Creation Flow

```
1. User clicks "Create Group"
   ↓
2. Client sends POST /api/groups
   ↓
3. API validates request (auth, permissions, limits)
   ↓
4. GroupService.createGroup()
   ├─ Create Group document
   ├─ Add creator as owner
   ├─ Set default settings
   └─ Log audit event
   ↓
5. MemberService.addMember(creator, 'owner')
   ↓
6. NotificationService.notifyGroupCreated()
   ↓
7. WebSocket: Emit 'group:created' to creator
   ↓
8. Return group data to client
   ↓
9. Client updates UI with new group
```

### Message Sending Flow

```
1. User types message and clicks send
   ↓
2. Client emits 'group:message:send' via WebSocket
   ↓
3. Server validates:
   ├─ User is member
   ├─ User has send permission
   ├─ User is not muted
   └─ Content passes moderation
   ↓
4. MessageService.sendMessage()
   ├─ Create GroupMessage document
   ├─ Process mentions
   ├─ Process atta↓
3. PermissionService.checkPermission('member.add')
   ↓
4. MemberService.addMember()
   ├─ Check group member limit
   ├─ Check if user already member
   ├─ Create GroupMember document
   ├─ Assign default role
   └─ Log audit event
   ↓
5. NotificationService.notifyMemberAdded()
   ├─ Notify new member
   └─ Notify group admins
   ↓
6. WebSocket: Broadcast to group
   socket.to(`group:${groupId}`).emit('group:member:added', member)
   ↓
7. WebSocket: Notify new member
   socket.to(`user:${userId}`).emit('group:joined', group)
   ↓
8. Update member count in group
   ↓
9. All members see updated member list
```

### Permission Check Flow

```
1. User attempts action (e.g., delete message)
   ↓
2. PermissionService.checkPermission(groupId, userId, 'message.delete')
   ↓
3. Check cache for user permissions
   ├─ Cache hit: Return cached permissions
   └─ Cache miss: Query database
   ↓
4. Get user's role in group
   ↓
5. Get role's default permissions
   ↓
6. Get user's custom permissions (if any)
   ↓
7. Merge permissions (custom overrides default)
   ↓
8. Cache result (TTL: 5 minutes)
   ↓
9. Return permission result (true/false)
   ↓
10. If false: Return 403 Forbidden
    If true: Proceed with action
```

## Scalability Considerations

### 1. Avoid Large Arrays in Group Documents

**Problem**: Storing all members in a group document causes performance issues

**Solution**: Use separate GroupMember collection

```javascript
// ❌ BAD: Members array grows unbounded
const groupSchema = new mongoose.Schema({
  name: String,
  members: [{ userId: ObjectId, role: String }]  // Don't do this!
});

// ✅ GOOD: Separate collection
const groupSchema = new mongoose.Schema({
  name: String,
  memberCount: Number  // Cached count
});

const groupMemberSchema = new mongoose.Schema({
  group: { type: ObjectId, ref: 'Group', index: true },
  user: { type: ObjectId, ref: 'User', index: true },
  role: String
});
```

### 2. Message Pagination

**Problem**: Loading all messages at once is slow and memory-intensive

**Solution**: Cursor-based pagination with proper indexing

```javascript
// Efficient message pagination
async function getMessages(groupId, cursor, limit = 50) {
  const query = { group: groupId };
  
  if (cursor) {
    query._id = { $lt: cursor };  // Cursor-based pagination
  }
  
  const messages = await GroupMessage
    .find(query)
    .sort({ _id: -1 })  // Descending order (newest first)
    .limit(limit)
    .lean();
  
  return {
    messages,
    nextCursor: messages.length > 0 ? messages[messages.length - 1]._id : null,
    hasMore: messages.length === limit
  };
}
```

### 3. WebSocket Room Management

**Problem**: Broadcasting to thousands of members is inefficient

**Solution**: Use Socket.IO rooms and optimize broadcasts

```javascript
// Join group room when user connects
socket.on('group:join', async (groupId) => {
  // Verify user is member
  const isMember = await MemberService.isMember(groupId, socket.userId);
  if (!isMember) return;
  
  // Join room
  socket.join(`group:${groupId}`);
});

// Efficient broadcast to group
function broadcastToGroup(groupId, event, data, excludeUserId = null) {
  if (excludeUserId) {
    // Broadcast to all except sender
    io.to(`group:${groupId}`).except(`user:${excludeUserId}`).emit(event, data);
  } else {
    // Broadcast to all
    io.to(`group:${groupId}`).emit(event, data);
  }
}
```

### 4. Permission Caching

**Problem**: Checking permissions on every action causes database load

**Solution**: Cache permissions with smart invalidation

```javascript
const cache = require('../utils/cache');

async function getUserPermissions(groupId, userId) {
  const cacheKey = `permissions:${groupId}:${userId}`;
  
  // Try cache first
  let permissions = await cache.get(cacheKey);
  if (permissions) return permissions;
  
  // Cache miss: Query database
  const member = await GroupMember.findOne({ group: groupId, user: userId });
  if (!member) return [];
  
  permissions = getRolePermissions(member.role);
  
  // Merge custom permissions
  if (member.customPermissions) {
    permissions = mergePermissions(permissions, member.customPermissions);
  }
  
  // Cache for 5 minutes
  await cache.set(cacheKey, permissions, 300);
  
  return permissions;
}

// Invalidate cache when role changes
async function updateMemberRole(groupId, userId, newRole) {
  await GroupMember.updateOne(
    { group: groupId, user: userId },
    { role: newRole }
  );
  
  // Invalidate permission cache
  await cache.del(`permissions:${groupId}:${userId}`);
}
```

### 5. Message Delivery Optimization

**Problem**: Sending individual notifications to thousands of members is slow

**Solution**: Batch notifications and use message queues

```javascript
const Bull = require('bull');
const notificationQueue = new Bull('group-notifications');

// Producer: Queue notification job
async function notifyNewMessage(groupId, message) {
  await notificationQueue.add('new-message', {
    groupId,
    messageId: message._id,
    senderId: message.sender
  }, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 }
  });
}

// Consumer: Process notifications in batches
notificationQueue.process('new-message', async (job) => {
  const { groupId, messageId, senderId } = job.data;
  
  // Get members who should be notified (not muted, not sender)
  const members = await GroupMember.find({
    group: groupId,
    user: { $ne: senderId },
    isMuted: false
  }).select('user notificationPreferences').lean();
  
  // Batch send push notifications
  const notifications = members.map(member => ({
    userId: member.user,
    title: 'New message',
    body: 'You have a new message in a group',
    data: { groupId, messageId }
  }));
  
  await sendBatchPushNotifications(notifications);
});
```

### 6. Database Sharding Strategy

**Problem**: Single database becomes bottleneck at scale

**Solution**: Shard by group ID

```javascript
// Shard key: groupId
// This ensures all data for a group is on the same shard

// MongoDB sharding configuration
sh.enableSharding("chatapp");
sh.shardCollection("chatapp.groups", { _id: "hashed" });
sh.shardCollection("chatapp.groupmembers", { group: 1 });
sh.shardCollection("chatapp.groupmessages", { group: 1, createdAt: -1 });

// Benefits:
// - All group data co-located on same shard
// - Queries for a group don't cross shards
// - Horizontal scaling as groups grow
```

## Security Considerations

### 1. Permission Validation

```javascript
// Always validate permissions before actions
async function deleteMessage(messageId, userId) {
  const message = await GroupMessage.findById(messageId);
  if (!message) throw new NotFoundError('Message not found');
  
  // Check if user can delete this message
  const canDelete = await PermissionService.checkPermission(
    message.group,
    userId,
    'message.delete'
  );
  
  // Or if user is the message sender
  const isOwner = message.sender.equals(userId);
  
  if (!canDelete && !isOwner) {
    throw new ForbiddenError('You cannot delete this message');
  }
  
  // Soft delete
  message.isDeleted = true;
  message.deletedAt = new Date();
  message.deletedBy = userId;
  await message.save();
  
  // Audit log
  await AuditLog.log({
    tenant: message.tenant,
    user: userId,
    action: 'message_deleted',
    resource: 'message',
    resourceId: messageId,
    details: { groupId: message.group }
  });
  
  return message;
}
```

### 2. Input Sanitization

```javascript
const sanitizeHtml = require('sanitize-html');

function sanitizeMessageContent(content) {
  // Remove dangerous HTML/scripts
  const clean = sanitizeHtml(content, {
    allowedTags: ['b', 'i', 'em', 'strong', 'code', 'pre'],
    allowedAttributes: {}
  });
  
  // Limit length
  if (clean.length > 10000) {
    throw new ValidationError('Message too long');
  }
  
  return clean;
}
```

### 3. Rate Limiting

```javascript
const rateLimit = require('express-rate-limit');

// Limit message sending
const messageLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 20,  // 20 messages per minute
  message: 'Too many messages, please slow down',
  keyGenerator: (req) => `${req.user.id}:${req.params.groupId}`
});

router.post('/groups/:groupId/messages', 
  auth.requireAuth,
  messageLimiter,
  groupController.sendMessage
);
```

### 4. Tenant Isolation

```javascript
// Always filter by tenant
async function getGroup(groupId, userId) {
  const user = await User.findById(userId);
  
  const group = await Group.findOne({
    _id: groupId,
    tenant: user.tenant  // Ensure tenant isolation
  });
  
  if (!group) throw new NotFoundError('Group not found');
  
  return group;
}
```

## Performance Optimization

### 1. Database Indexes

```javascript
// Group indexes
Group.index({ tenant: 1, createdAt: -1 });
Group.index({ tenant: 1, type: 1, isArchived: 1 });
Group.index({ tenant: 1, name: 'text', description: 'text' });

// GroupMember indexes
GroupMember.index({ group: 1, user: 1 }, { unique: true });
GroupMember.index({ user: 1, joinedAt: -1 });
GroupMember.index({ group: 1, role: 1 });

// GroupMessage indexes
GroupMessage.index({ group: 1, createdAt: -1 });
GroupMessage.index({ group: 1, sender: 1, createdAt: -1 });
GroupMessage.index({ group: 1, isPinned: 1, createdAt: -1 });
GroupMessage.index({ content: 'text' });
```

### 2. Query Optimization

```javascript
// Use lean() for read-only queries
const groups = await Group.find({ tenant: tenantId })
  .select('name description memberCount')
  .lean();

// Project only needed fields
const members = await GroupMember.find({ group: groupId })
  .select('user role joinedAt')
  .populate('user', 'name avatar')
  .limit(100);

// Use aggregation for complex queries
const stats = await GroupMessage.aggregate([
  { $match: { group: groupId } },
  { $group: {
    _id: '$sender',
    messageCount: { $sum: 1 },
    lastMessage: { $max: '$createdAt' }
  }},
  { $sort: { messageCount: -1 } },
  { $limit: 10 }
]);
```

### 3. Caching Strategy

```javascript
// Cache group metadata
async function getGroupMetadata(groupId) {
  const cacheKey = `group:${groupId}:metadata`;
  
  let metadata = await cache.get(cacheKey);
  if (metadata) return metadata;
  
  metadata = await Group.findById(groupId)
    .select('name description avatar memberCount')
    .lean();
  
  await cache.set(cacheKey, metadata, 3600);  // 1 hour
  
  return metadata;
}

// Cache member count
async function getMemberCount(groupId) {
  const cacheKey = `group:${groupId}:memberCount`;
  
  let count = await cache.get(cacheKey);
  if (count !== null) return count;
  
  count = await GroupMember.countDocuments({ group: groupId });
  
  await cache.set(cacheKey, count, 300);  // 5 minutes
  
  return count;
}
```

## Monitoring & Observability

### Key Metrics

```javascript
// Group metrics
metrics.gauge('groups.total', groupCount);
metrics.gauge('groups.active', activeGroupCount);
metrics.histogram('groups.member_count', memberCount);

// Message metrics
metrics.counter('messages.sent', 1, { groupId });
metrics.histogram('messages.delivery_time', deliveryTimeMs);
metrics.counter('messages.failed', 1, { reason });

// Performance metrics
metrics.histogram('api.group.create.duration', durationMs);
metrics.histogram('api.message.send.duration', durationMs);
metrics.histogram('websocket.broadcast.duration', durationMs);
```

### Logging

```javascript
logger.info('Group created', {
  groupId,
  name: group.name,
  type: group.type,
  createdBy: userId,
  tenant: tenantId
});

logger.warn('Message moderation flagged', {
  messageId,
  groupId,
  reason: 'profanity',
  sender: userId
});

logger.error('Message delivery failed', {
  messageId,
  groupId,
  error: error.message,
  recipients: failedRecipients
});
```

## Deployment Considerations

### Environment Variables

```bash
# Group settings
MAX_GROUP_MEMBERS=10000
MAX_GROUPS_PER_USER=100
MAX_MESSAGE_LENGTH=10000
MAX_FILE_SIZE=104857600  # 100 MB

# Features
ENABLE_GROUP_CALLS=true
ENABLE_MESSAGE_ENCRYPTION=false
ENABLE_AUTO_MODERATION=true

# Performance
MESSAGE_CACHE_TTL=300
PERMISSION_CACHE_TTL=300
GROUP_METADATA_CACHE_TTL=3600

# Notifications
BATCH_NOTIFICATION_SIZE=100
NOTIFICATION_QUEUE_CONCURRENCY=10
```

### Infrastructure Requirements

**Minimum** (< 1,000 groups):
- 4 CPU cores
- 8 GB RAM
- 100 GB SSD storage
- Redis 6+
- MongoDB 5+

**Recommended** (1,000-10,000 groups):
- 8 CPU cores
- 16 GB RAM
- 500 GB SSD storage
- Redis Cluster (3 nodes)
- MongoDB Replica Set (3 nodes)
- Load balancer
- CDN for media

**Enterprise** (10,000+ groups):
- 16+ CPU cores
- 32+ GB RAM
- 1+ TB SSD storage
- Redis Cluster (5+ nodes)
- MongoDB Sharded Cluster
- Multiple load balancers
- CDN with edge caching
- Message queue (Bull/RabbitMQ)

---

**Next Steps**: Review [Data Models](./data-models.md) for detailed schema definitions

