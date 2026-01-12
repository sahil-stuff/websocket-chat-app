# Notification Model Migration Tasks

**Category:** Backend > Models > Notification
**Total Tasks:** 70
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 4.5 hours

---

## File Creation Tasks (8 tasks)

- [ ] Create `/src/models/Notification.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base Notification schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export Notification model
- [ ] Add JSDoc documentation header
- [ ] Create model test setup file

## Schema Field Definitions (35 tasks)

### Core Notification Fields (12 tasks)
- [ ] Define `recipientId` field (ObjectId, required, ref: 'User')
- [ ] Add recipientId index for query optimization
- [ ] Define `senderId` field (ObjectId, optional, ref: 'User')
- [ ] Define `type` field (enum: like, comment, follow, mention, message, etc.)
- [ ] Add type validation with comprehensive enum values
- [ ] Define `title` field (String, required)
- [ ] Add title length validation (max 100 chars)
- [ ] Define `message` field (String, required)
- [ ] Add message length validation (max 500 chars)
- [ ] Define `icon` field (String, optional)
- [ ] Define `image` field (String, optional)
- [ ] Define `actionUrl` field (String, optional)

### Reference Fields (8 tasks)
- [ ] Define `entityType` field (enum: post, comment, story, message, user, etc.)
- [ ] Define `entityId` field (ObjectId, optional)
- [ ] Define `relatedEntityType` field (String, optional)
- [ ] Define `relatedEntityId` field (ObjectId, optional)
- [ ] Define `metadata` object field (flexible JSON)
- [ ] Add metadata.postId field
- [ ] Add metadata.commentId field
- [ ] Add metadata.storyId field

### Status & Delivery Fields (10 tasks)
- [ ] Define `isRead` flag (Boolean, default false)
- [ ] Define `readAt` timestamp (Date, optional)
- [ ] Define `isDelivered` flag (Boolean, default false)
- [ ] Define `deliveredAt` timestamp (Date, optional)
- [ ] Define `isSent` flag (Boolean, default false)
- [ ] Define `sentAt` timestamp (Date, optional)
- [ ] Define `isDeleted` flag (Boolean, default false)
- [ ] Define `deletedAt` timestamp (Date, optional)
- [ ] Define `priority` field (enum: low, normal, high, urgent)
- [ ] Define `expiresAt` field (Date, optional)

### Action & Interaction Fields (5 tasks)
- [ ] Define `actions` array (action button objects)
- [ ] Add action.label field (String)
- [ ] Add action.url field (String)
- [ ] Add action.type field (String)
- [ ] Define `clicked` flag (Boolean, default false)

## Notification Action Subdocument (5 tasks)

- [ ] Create NotificationAction subdocument schema
- [ ] Define action `label` field (String, required)
- [ ] Define action `actionType` field (String, required)
- [ ] Define action `actionData` field (Object)
- [ ] Define action `isPrimary` flag (Boolean)

## Methods & Virtuals (12 tasks)

### Instance Methods (7 tasks)
- [ ] Create `markAsRead()` method
- [ ] Create `markAsDelivered()` method
- [ ] Create `markAsClicked()` method
- [ ] Create `softDelete()` method
- [ ] Create `isExpired()` method
- [ ] Create `getFormattedTime()` method
- [ ] Create `toClientFormat()` method

### Static Methods (5 tasks)
- [ ] Create `findUnread(userId)` static method
- [ ] Create `markAllAsRead(userId)` static method
- [ ] Create `deleteAllRead(userId)` static method
- [ ] Create `cleanupExpired()` static method
- [ ] Create `getUserNotifications(userId, limit)` static method

## Middleware & Hooks (7 tasks)

- [ ] Add pre-save validation hook
- [ ] Add post-save real-time push notification
- [ ] Add post-save socket emission
- [ ] Add post-save email notification (if enabled)
- [ ] Add TTL cleanup for expired notifications
- [ ] Add bulk cleanup for old notifications (30 days)
- [ ] Add error handling middleware

## Indexes & Performance (3 tasks)

- [ ] Add compound index on (recipientId, isRead, createdAt)
- [ ] Add index on expiresAt for TTL cleanup
- [ ] Add index on type for filtering

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model
