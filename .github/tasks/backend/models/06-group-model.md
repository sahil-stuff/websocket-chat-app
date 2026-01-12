# Group Model Migration Tasks

**Category:** Backend > Models > Group
**Total Tasks:** 85
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 5.5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/models/Group.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base Group schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export Group model
- [ ] Add JSDoc documentation header
- [ ] Set up model file structure comments
- [ ] Create model test setup file
- [ ] Add model version tracking

## Schema Field Definitions (40 tasks)

### Basic Group Fields (10 tasks)
- [ ] Define `name` field (String, required)
- [ ] Add name length validation (1-100 chars)
- [ ] Define `description` field (String, optional)
- [ ] Add description length constraint (max 500 chars)
- [ ] Define `avatar` field (String, optional)
- [ ] Define `coverImage` field (String, optional)
- [ ] Define `creator` field (ObjectId, required, ref: 'User')
- [ ] Define `createdAt` timestamp (auto via timestamps)
- [ ] Define `updatedAt` timestamp (auto via timestamps)
- [ ] Define `isActive` flag (Boolean, default true)

### Member Management Fields (12 tasks)
- [ ] Define `admins` array (User IDs)
- [ ] Define `members` array (User IDs)
- [ ] Define `memberCount` field (Number, default 0)
- [ ] Define `memberLimit` field (Number, optional, max 1000)
- [ ] Define `pendingMembers` array (User IDs with request timestamp)
- [ ] Define `invitedMembers` array (User IDs with invite code, expiry)
- [ ] Define `bannedMembers` array (User IDs with reason, bannedBy, timestamp)
- [ ] Define `leftMembers` array (User IDs with leave timestamp)
- [ ] Define `joinedDates` map (userId -> join timestamp)
- [ ] Define `memberRoles` map (userId -> role)
- [ ] Define `onlineMembers` array (User IDs, volatile)
- [ ] Define `typingMembers` array (User IDs, volatile)

### Settings & Permissions Fields (10 tasks)
- [ ] Define `privacy` field (enum: public, private, secret)
- [ ] Define `joinApproval` flag (Boolean, default false)
- [ ] Define `inviteLinkEnabled` flag (Boolean, default true)
- [ ] Define `inviteLink` field (String, unique, optional)
- [ ] Define `inviteLinkExpiry` field (Date, optional)
- [ ] Define `allowMemberAdd` flag (Boolean, default true)
- [ ] Define `onlyAdminsCanPost` flag (Boolean, default false)
- [ ] Define `onlyAdminsCanEditInfo` flag (Boolean, default true)
- [ ] Define `allowMentions` flag (Boolean, default true)
- [ ] Define `muteNotifications` array (User IDs who muted group)

### Group Activity Fields (8 tasks)
- [ ] Define `lastMessage` field (ObjectId, optional, ref: 'Message')
- [ ] Define `lastMessageAt` timestamp
- [ ] Define `messageCount` field (Number, default 0)
- [ ] Define `pinnedMessages` array (Message IDs)
- [ ] Define `media` array (Media IDs)
- [ ] Define `files` array (File IDs)
- [ ] Define `links` array (Link objects with metadata)
- [ ] Define `events` array (Event subdocuments)

## Group Member Subdocument Schema (8 tasks)

- [ ] Create GroupMember subdocument schema
- [ ] Define member `userId` field (ObjectId, ref: 'User')
- [ ] Define member `role` field (enum: owner, admin, member)
- [ ] Define member `joinedAt` timestamp
- [ ] Define member `addedBy` field (ObjectId, ref: 'User')
- [ ] Define member `customName` field (String, optional)
- [ ] Define member `isMuted` flag (Boolean)
- [ ] Define member `lastReadMessageId` field (ObjectId)

## Methods & Virtuals (12 tasks)

### Instance Methods (8 tasks)
- [ ] Create `addMember(userId, addedBy)` method
- [ ] Create `removeMember(userId, removedBy)` method
- [ ] Create `makeAdmin(userId)` method
- [ ] Create `removeAdmin(userId)` method
- [ ] Create `banMember(userId, reason, bannedBy)` method
- [ ] Create `generateInviteLink(expiryDays)` method
- [ ] Create `isAdmin(userId)` method
- [ ] Create `isMember(userId)` method

### Static Methods (4 tasks)
- [ ] Create `findByInviteLink(link)` static method
- [ ] Create `getUserGroups(userId)` static method
- [ ] Create `searchGroups(query)` static method
- [ ] Create `getActiveGroups()` static method

## Middleware & Hooks (10 tasks)

- [ ] Add pre-save validation hook
- [ ] Add pre-save member count update
- [ ] Add post-save notification to members
- [ ] Add pre-delete message cleanup hook
- [ ] Add pre-delete member notification
- [ ] Add post-member-add notification
- [ ] Add post-member-remove notification
- [ ] Add post-update notification (name/avatar change)
- [ ] Add validation for member limit
- [ ] Add error handling middleware

## Indexes & Performance (5 tasks)

- [ ] Add index on members array
- [ ] Add index on creator
- [ ] Add index on lastMessageAt (for sorting)
- [ ] Add text index on name and description
- [ ] Add unique index on inviteLink

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model, Message Model
