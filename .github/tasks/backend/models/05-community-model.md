# Community Model Migration Tasks

**Category:** Backend > Models > Community
**Total Tasks:** 90
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 6 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/models/Community.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base Community schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export Community model
- [ ] Add JSDoc documentation header
- [ ] Set up model file structure comments
- [ ] Create model test setup file
- [ ] Add model version tracking

## Schema Field Definitions (45 tasks)

### Basic Community Fields (12 tasks)
- [ ] Define `name` field (String, required)
- [ ] Add name length validation (3-100 chars)
- [ ] Add name uniqueness constraint
- [ ] Define `handle` field (String, unique, required)
- [ ] Add handle validation (lowercase, alphanumeric, dashes)
- [ ] Add handle length constraints (3-50 chars)
- [ ] Define `description` field (String, required)
- [ ] Add description length constraint (10-500 chars)
- [ ] Define `category` field (enum: gaming, tech, music, art, sports, etc.)
- [ ] Define `tags` array field (String)
- [ ] Add tags limit (max 10 tags)
- [ ] Define `avatar` field (String, optional)

### Visual & Branding Fields (8 tasks)
- [ ] Define `coverImage` field (String, optional)
- [ ] Define `banner` field (String, optional)
- [ ] Define `theme` object field
- [ ] Add theme.primaryColor field
- [ ] Add theme.accentColor field
- [ ] Add theme.customCSS field (optional)
- [ ] Define `icon` field (String, optional)
- [ ] Define `verified` flag (Boolean, default false)

### Member Management Fields (10 tasks)
- [ ] Define `owner` field (ObjectId, required, ref: 'User')
- [ ] Define `admins` array (User IDs)
- [ ] Define `moderators` array (User IDs)
- [ ] Define `members` array (User IDs)
- [ ] Define `memberCount` field (Number, default 0)
- [ ] Define `bannedUsers` array (User IDs with reason, timestamp)
- [ ] Define `mutedUsers` array (User IDs with until timestamp)
- [ ] Define `invitedUsers` array (User IDs with invite code)
- [ ] Define `joinRequests` array (User IDs with timestamp)
- [ ] Define `memberLimit` field (Number, optional)

### Settings & Privacy Fields (8 tasks)
- [ ] Define `privacy` field (enum: public, private, restricted)
- [ ] Define `joinApproval` flag (Boolean, default false)
- [ ] Define `inviteOnly` flag (Boolean, default false)
- [ ] Define `postApproval` flag (Boolean, default false)
- [ ] Define `allowMemberInvites` flag (Boolean, default true)
- [ ] Define `showMemberList` flag (Boolean, default true)
- [ ] Define `nsfwContent` flag (Boolean, default false)
- [ ] Define `ageRestriction` field (Number, optional)

### Content & Activity Fields (7 tasks)
- [ ] Define `channels` array (Channel IDs or subdocuments)
- [ ] Define `posts` array (Post IDs)
- [ ] Define `postCount` field (Number, default 0)
- [ ] Define `rules` array (rule objects)
- [ ] Define `pinnedPosts` array (Post IDs)
- [ ] Define `featuredContent` array (mixed IDs)
- [ ] Define `widgets` array (widget configuration objects)

## Channel Subdocument Schema (10 tasks)

- [ ] Create Channel subdocument schema
- [ ] Define channel `name` field (String, required)
- [ ] Define channel `type` field (enum: text, voice, announcement)
- [ ] Define channel `description` field (String, optional)
- [ ] Define channel `position` field (Number)
- [ ] Define channel `permissions` object field
- [ ] Define channel `isPrivate` flag (Boolean)
- [ ] Define channel `allowedRoles` array
- [ ] Define channel `slowMode` field (Number, seconds)
- [ ] Add channel validation methods

## Methods & Virtuals (15 tasks)

### Instance Methods (10 tasks)
- [ ] Create `addMember(userId)` method
- [ ] Create `removeMember(userId)` method
- [ ] Create `promoteMember(userId, role)` method
- [ ] Create `demoteMember(userId)` method
- [ ] Create `banUser(userId, reason)` method
- [ ] Create `unbanUser(userId)` method
- [ ] Create `muteUser(userId, duration)` method
- [ ] Create `approveJoinRequest(userId)` method
- [ ] Create `hasPermission(userId, permission)` method
- [ ] Create `updateMemberCount()` method

### Static Methods (5 tasks)
- [ ] Create `findByHandle(handle)` static method
- [ ] Create `searchCommunities(query)` static method
- [ ] Create `getTrendingCommunities()` static method
- [ ] Create `getUserCommunities(userId)` static method
- [ ] Create `getPublicCommunities()` static method

## Middleware & Hooks (5 tasks)

- [ ] Add pre-save validation hook
- [ ] Add pre-save handle normalization
- [ ] Add post-save member notification
- [ ] Add pre-delete cascade cleanup
- [ ] Add post-update search index sync

## Indexes & Performance (5 tasks)

- [ ] Add unique index on handle
- [ ] Add index on category
- [ ] Add text index on name and description
- [ ] Add index on memberCount (for trending)
- [ ] Add compound index on (privacy, memberCount)

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model, Post Model
