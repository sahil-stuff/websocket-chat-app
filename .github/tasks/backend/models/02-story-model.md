# Story Model Migration Tasks

**Category:** Backend > Models > Story
**Total Tasks:** 120
**Priority:** HIGH
**Assigned Agent:** Agent Team 1
**Estimated Time:** 6 hours

---

## File Creation (10 tasks)

- [ ] Create `/src/models/Story.js` file
- [ ] Set up Mongoose schema imports
- [ ] Import User model reference
- [ ] Define Story schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options
- [ ] Export Story model
- [ ] Add JSDoc documentation
- [ ] Set up error handling
- [ ] Add model utilities

## Schema Field Definitions (50 tasks)

### Basic Fields (12 tasks)
- [ ] Define `user` field (ObjectId ref to User)
- [ ] Add user reference validation
- [ ] Define `type` field (enum: image, video, text)
- [ ] Define `mediaUrl` field (String, conditional required)
- [ ] Add media URL validation
- [ ] Define `thumbnailUrl` field (String, optional)
- [ ] Define `caption` field (String, optional, max 500 chars)
- [ ] Define `backgroundColor` field (String, for text stories)
- [ ] Define `textColor` field (String, for text stories)
- [ ] Define `fontFamily` field (String, enum fonts)
- [ ] Define `fontSize` field (Number, for text stories)
- [ ] Define `textAlignment` field (enum: left, center, right)

### Media Processing Fields (8 tasks)
- [ ] Define `duration` field (Number, for videos)
- [ ] Define `width` field (Number)
- [ ] Define `height` field (Number)
- [ ] Define `fileSize` field (Number, in bytes)
- [ ] Define `mimeType` field (String)
- [ ] Define `processingStatus` field (enum: pending, processing, ready, failed)
- [ ] Define `quality` field (enum: auto, high, medium, low)
- [ ] Define `isProcessed` field (Boolean, default false)

### Effects & Filters (10 tasks)
- [ ] Define `filters` array field (applied filters)
- [ ] Add filter schema (name, intensity, params)
- [ ] Define `stickers` array field
- [ ] Add sticker schema (type, url, position, size)
- [ ] Define `text` array field (text overlays)
- [ ] Add text overlay schema (content, position, style)
- [ ] Define `drawings` array field
- [ ] Add drawing schema (paths, color, width)
- [ ] Define `music` object field (background music)
- [ ] Add music schema (url, startTime, volume)

### Privacy & Visibility (8 tasks)
- [ ] Define `visibility` field (enum: public, friends, custom, private)
- [ ] Define `allowedViewers` array (User IDs for custom)
- [ ] Define `hiddenFrom` array (User IDs)
- [ ] Define `allowReplies` field (Boolean, default true)
- [ ] Define `allowSharing` field (Boolean, default true)
- [ ] Define `allowScreenshot` field (Boolean, default true)
- [ ] Define `isArchived` field (Boolean, default false)
- [ ] Define `archiveReason` field (String, optional)

### Engagement Fields (12 tasks)
- [ ] Define `views` array (User IDs + timestamp)
- [ ] Define `viewsCount` field (Number, default 0)
- [ ] Define `uniqueViewsCount` field (Number, default 0)
- [ ] Define `likes` array (User IDs)
- [ ] Define `likesCount` field (Number, default 0)
- [ ] Define `replies` array (Reply schema)
- [ ] Add reply schema (user, text, timestamp, type)
- [ ] Define `repliesCount` field (Number, default 0)
- [ ] Define `shares` array (User IDs + timestamp)
- [ ] Define `sharesCount` field (Number, default 0)
- [ ] Define `reactions` array (emoji reactions)
- [ ] Add reaction schema (user, emoji, timestamp)

## Story Lifecycle Fields (10 tasks)

- [ ] Define `createdAt` field (Date, auto)
- [ ] Define `expiresAt` field (Date, default +24 hours)
- [ ] Define `isExpired` virtual field
- [ ] Define `isActive` virtual field
- [ ] Define `deletedAt` field (Date, soft delete)
- [ ] Define `isDeleted` field (Boolean, default false)
- [ ] Define `reportedBy` array (User IDs + reason)
- [ ] Define `reportCount` field (Number, default 0)
- [ ] Define `moderationStatus` field (enum: pending, approved, rejected)
- [ ] Define `moderatedBy` field (User ID, optional)

## Instance Methods (15 tasks)

- [ ] Create `addView(userId)` method
- [ ] Prevent duplicate views tracking
- [ ] Create `addLike(userId)` method
- [ ] Create `removeLike(userId)` method
- [ ] Create `addReply(userId, text, type)` method
- [ ] Create `deleteReply(replyId)` method
- [ ] Create `share(userId)` method
- [ ] Create `isVisibleTo(userId)` method (privacy check)
- [ ] Create `canUserReply(userId)` method
- [ ] Create `canUserShare(userId)` method
- [ ] Create `expire()` method (soft expire)
- [ ] Create `archive()` method
- [ ] Create `restore()` method
- [ ] Create `getEngagementStats()` method
- [ ] Create `getViewersList()` method

## Static Methods (10 tasks)

- [ ] Create `getActiveStories(userId)` static method
- [ ] Create `getFriendsStories(userId)` static method
- [ ] Create `getExpiredStories()` static method
- [ ] Create `cleanupExpiredStories()` static method (cron)
- [ ] Create `getTrendingStories()` static method
- [ ] Create `getStoryById(storyId, viewerId)` with privacy check
- [ ] Create `getUserStoryTimeline(userId)` static method
- [ ] Create `searchStories(query)` static method
- [ ] Create `getStoryAnalytics(storyId)` static method
- [ ] Create `moderateStory(storyId, status)` static method

## Schema Hooks (12 tasks)

### Pre-Save (4 tasks)
- [ ] Add pre-save hook for expiresAt calculation
- [ ] Add pre-save hook for media validation
- [ ] Add pre-save hook for privacy validation
- [ ] Add pre-save hook for sanitization

### Pre-Remove (2 tasks)
- [ ] Add pre-remove hook for media cleanup
- [ ] Delete associated media files from storage

### Post-Save (3 tasks)
- [ ] Add post-save hook for notifications
- [ ] Notify followers of new story
- [ ] Update user's story count

### Background Jobs (3 tasks)
- [ ] Set up TTL index for auto-deletion after expiry
- [ ] Create background job for media cleanup
- [ ] Create background job for analytics aggregation

## Indexes & Performance (15 tasks)

- [ ] Add index on `user` field
- [ ] Add compound index on `user` and `createdAt`
- [ ] Add index on `expiresAt` for cleanup queries
- [ ] Add index on `isExpired` virtual
- [ ] Add index on `visibility` field
- [ ] Add index on `isDeleted` for filtering
- [ ] Add compound index on `user`, `isDeleted`, `expiresAt`
- [ ] Add index on `viewsCount` for trending
- [ ] Add index on `likesCount` for popular stories
- [ ] Add index on `processingStatus` for media processing
- [ ] Add TTL index on `expiresAt` (auto-delete after 24h + 7 days)
- [ ] Optimize query patterns analysis
- [ ] Test index performance
- [ ] Add geospatial index if location-based
- [ ] Document index strategy

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model completion
