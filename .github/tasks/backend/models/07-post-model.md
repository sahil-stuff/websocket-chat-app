# Post Model Migration Tasks

**Category:** Backend > Models > Post
**Total Tasks:** 75
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/models/Post.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base Post schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export Post model
- [ ] Add JSDoc documentation header
- [ ] Set up model file structure comments
- [ ] Create model test setup file
- [ ] Add model version tracking

## Schema Field Definitions (35 tasks)

### Core Post Fields (10 tasks)
- [ ] Define `author` field (ObjectId, required, ref: 'User')
- [ ] Add author index for query optimization
- [ ] Define `communityId` field (ObjectId, optional, ref: 'Community')
- [ ] Add communityId index
- [ ] Define `content` field (String, required)
- [ ] Add content length validation (1-40,000 chars)
- [ ] Define `title` field (String, optional)
- [ ] Add title length validation (max 300 chars)
- [ ] Define `postType` field (enum: text, image, video, poll, link, article)
- [ ] Define `visibility` field (enum: public, friends, private)

### Media & Attachments Fields (8 tasks)
- [ ] Define `media` array field
- [ ] Add media.url field (String)
- [ ] Add media.type field (String: image, video, gif)
- [ ] Add media.thumbnail field (String, optional)
- [ ] Add media.dimensions field (Object: width, height)
- [ ] Define `attachments` array (File objects)
- [ ] Define `linkPreview` object field
- [ ] Add linkPreview metadata (title, description, image, url)

### Engagement Fields (8 tasks)
- [ ] Define `likes` array (User IDs)
- [ ] Define `likeCount` field (Number, default 0)
- [ ] Define `comments` array (Comment IDs or subdocuments)
- [ ] Define `commentCount` field (Number, default 0)
- [ ] Define `shares` array (Share objects)
- [ ] Define `shareCount` field (Number, default 0)
- [ ] Define `views` array (User IDs or view objects)
- [ ] Define `viewCount` field (Number, default 0)

### Metadata Fields (9 tasks)
- [ ] Define `hashtags` array (String)
- [ ] Define `mentions` array (User IDs)
- [ ] Define `location` object field
- [ ] Add location.name field
- [ ] Add location.coordinates field (GeoJSON)
- [ ] Define `isPinned` flag (Boolean, default false)
- [ ] Define `isEdited` flag (Boolean, default false)
- [ ] Define `editedAt` timestamp
- [ ] Define `editHistory` array (content snapshots with timestamp)

## Comment Subdocument Schema (8 tasks)

- [ ] Create Comment subdocument schema
- [ ] Define comment `author` field (ObjectId, ref: 'User')
- [ ] Define comment `content` field (String, required)
- [ ] Define comment `likes` array (User IDs)
- [ ] Define comment `replies` array (nested comments)
- [ ] Define comment `createdAt` timestamp
- [ ] Define comment `isEdited` flag
- [ ] Define comment `isDeleted` flag

## Poll Subdocument Schema (7 tasks)

- [ ] Create Poll subdocument schema
- [ ] Define poll `question` field (String, required)
- [ ] Define poll `options` array (option objects)
- [ ] Define poll option `text` and `votes` fields
- [ ] Define poll `totalVotes` field
- [ ] Define poll `expiresAt` field (Date, optional)
- [ ] Define poll `allowMultipleAnswers` flag

## Methods & Virtuals (10 tasks)

### Instance Methods (6 tasks)
- [ ] Create `like(userId)` method
- [ ] Create `unlike(userId)` method
- [ ] Create `addComment(userId, content)` method
- [ ] Create `deleteComment(commentId)` method
- [ ] Create `incrementViews(userId)` method
- [ ] Create `isLikedBy(userId)` method

### Static Methods (4 tasks)
- [ ] Create `findByAuthor(userId)` static method
- [ ] Create `findByCommunity(communityId)` static method
- [ ] Create `getTrendingPosts(limit)` static method
- [ ] Create `searchPosts(query)` static method

## Middleware & Hooks (5 tasks)

- [ ] Add pre-save validation hook
- [ ] Add pre-save hashtag extraction
- [ ] Add pre-save mention extraction
- [ ] Add post-save notification trigger
- [ ] Add post-delete cleanup hook

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model, Community Model
