# Message Model Migration Tasks

**Category:** Backend > Models > Message
**Total Tasks:** 80
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/models/Message.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base Message schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export Message model
- [ ] Add JSDoc documentation header
- [ ] Set up model file structure comments
- [ ] Create model test setup file
- [ ] Add model version tracking

## Schema Field Definitions (40 tasks)

### Core Message Fields (15 tasks)
- [ ] Define `chatId` field (ObjectId, required, ref: 'Chat')
- [ ] Add chatId index for query optimization
- [ ] Define `senderId` field (ObjectId, required, ref: 'User')
- [ ] Add senderId index
- [ ] Define `content` field (String, optional)
- [ ] Add content length validation (max 10,000 chars)
- [ ] Define `messageType` field (enum: text, image, video, audio, file, location, contact, poll, deleted)
- [ ] Add messageType validation
- [ ] Define `replyTo` field (ObjectId, optional, ref: 'Message')
- [ ] Define `forwardedFrom` field (ObjectId, optional, ref: 'Message')
- [ ] Define `editHistory` array field
- [ ] Add edit timestamp to history
- [ ] Define `isEdited` flag (Boolean, default false)
- [ ] Define `isDeleted` flag (Boolean, default false)
- [ ] Define `deletedAt` timestamp field

### Media Fields (10 tasks)
- [ ] Define `media` object field
- [ ] Add media.url field (String)
- [ ] Add media.type field (String: image, video, audio, file)
- [ ] Add media.thumbnail field (String, optional)
- [ ] Add media.size field (Number, bytes)
- [ ] Add media.duration field (Number, seconds for audio/video)
- [ ] Add media.dimensions field (Object: width, height)
- [ ] Add media.fileName field (String)
- [ ] Add media.mimeType field (String)
- [ ] Add media.uploadedAt timestamp

### Delivery Status Fields (8 tasks)
- [ ] Define `status` field (enum: sending, sent, delivered, read, failed)
- [ ] Define `sentAt` timestamp
- [ ] Define `deliveredAt` timestamp
- [ ] Define `readAt` timestamp
- [ ] Define `readBy` array (User IDs with timestamp for group chats)
- [ ] Define `deliveredTo` array (User IDs with timestamp)
- [ ] Define `failureReason` field (String, optional)
- [ ] Define `retryCount` field (Number, default 0)

### Reaction & Interaction Fields (7 tasks)
- [ ] Define `reactions` array field
- [ ] Add reaction schema (emoji, userId, timestamp)
- [ ] Add reaction count aggregation
- [ ] Define `mentions` array (User IDs)
- [ ] Define `hashtags` array (String)
- [ ] Define `links` array (String)
- [ ] Define `isPinned` flag (Boolean, default false)

## Methods & Virtuals (15 tasks)

### Instance Methods (8 tasks)
- [ ] Create `markAsRead()` method
- [ ] Create `markAsDelivered()` method
- [ ] Create `addReaction(userId, emoji)` method
- [ ] Create `removeReaction(userId, emoji)` method
- [ ] Create `softDelete()` method
- [ ] Create `edit(newContent)` method
- [ ] Create `getDeliveryInfo()` method
- [ ] Create `isReadByUser(userId)` method

### Static Methods (7 tasks)
- [ ] Create `findByChatId(chatId)` static method
- [ ] Create `findUnreadMessages(userId)` static method
- [ ] Create `markAllAsRead(chatId, userId)` static method
- [ ] Create `deleteMessagesOlderThan(date)` static method
- [ ] Create `searchMessages(query, chatId)` static method
- [ ] Create `getMediaMessages(chatId)` static method
- [ ] Create `getPinnedMessages(chatId)` static method

## Middleware & Hooks (10 tasks)

- [ ] Add pre-save validation hook
- [ ] Add pre-save content sanitization
- [ ] Add pre-save link extraction
- [ ] Add pre-save mention extraction
- [ ] Add pre-save hashtag extraction
- [ ] Add post-save notification trigger
- [ ] Add post-save chat update hook (lastMessage)
- [ ] Add post-delete cleanup hook
- [ ] Add post-update notification
- [ ] Add error handling middleware

## Indexes & Performance (5 tasks)

- [ ] Add compound index on (chatId, createdAt)
- [ ] Add index on senderId
- [ ] Add text index on content for search
- [ ] Add index on status for delivery tracking
- [ ] Add TTL index for auto-deletion (optional)

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Chat Model, User Model
