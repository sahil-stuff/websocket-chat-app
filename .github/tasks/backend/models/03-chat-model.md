# Chat Model Migration Tasks

**Category:** Backend > Models > Chat
**Total Tasks:** 110
**Priority:** HIGH
**Assigned Agent:** Agent Team 1
**Estimated Time:** 5 hours

---

## File Creation (10 tasks)

- [ ] Create `/src/models/Chat.js` file
- [ ] Import dependencies (Mongoose, User, Message)
- [ ] Define Chat schema structure
- [ ] Add schema validation
- [ ] Configure schema options
- [ ] Export Chat model
- [ ] Add JSDoc documentation
- [ ] Set up error handling
- [ ] Add model utilities
- [ ] Create chat types enum

## Schema Fields - Basic (20 tasks)

- [ ] Define `type` field (enum: individual, group, community)
- [ ] Define `name` field (String, required for groups)
- [ ] Add name validation (3-100 chars)
- [ ] Define `description` field (String, optional)
- [ ] Add description length limit (max 500)
- [ ] Define `avatar` field (String, optional)
- [ ] Add avatar URL validation
- [ ] Define `participants` array (User IDs)
- [ ] Add participants validation (min 2 for individual)
- [ ] Define `creator` field (User ID ref)
- [ ] Define `admins` array (User IDs)
- [ ] Define `moderators` array (User IDs)
- [ ] Define `isGroup` virtual field
- [ ] Define `participantCount` virtual
- [ ] Define `lastMessage` ref (Message ID)
- [ ] Define `lastMessageAt` field (Date)
- [ ] Define `pinnedMessages` array (Message IDs)
- [ ] Define `mutedBy` array (User IDs + until timestamp)
- [ ] Define `archivedBy` array (User IDs)
- [ ] Define `deletedFor` array (User IDs)

## Group-Specific Fields (15 tasks)

- [ ] Define `groupSettings` object field
- [ ] Add `allowParticipantsToAddMembers` setting
- [ ] Add `allowParticipantsToChangeInfo` setting
- [ ] Add `allowParticipantsToSendMessages` setting
- [ ] Add `allowParticipantsToSendMedia` setting
- [ ] Add `requireAdminApproval` setting
- [ ] Define `inviteLink` field (String, unique)
- [ ] Define `inviteLinkExpiry` field (Date)
- [ ] Define `maxParticipants` field (Number, default 256)
- [ ] Define `isPublic` field (Boolean)
- [ ] Define `category` field (String, enum)
- [ ] Define `tags` array (String)
- [ ] Define `rules` array (String)
- [ ] Define `pinnedBy` array (admin actions)
- [ ] Define `customPermissions` object

## Chat Status & Metadata (20 tasks)

- [ ] Define `isActive` field (Boolean, default true)
- [ ] Define `isArchived` field (Boolean, default false)
- [ ] Define `isDeleted` field (Boolean, default false)
- [ ] Define `deletedAt` field (Date, soft delete)
- [ ] Define `unreadCount` map (userId → count)
- [ ] Define `typingUsers` array (User IDs + timestamp)
- [ ] Define `onlineUsers` array (User IDs)
- [ ] Define `messageCount` field (Number, default 0)
- [ ] Define `mediaCount` field (Number, default 0)
- [ ] Define `linkCount` field (Number, default 0)
- [ ] Define `encryptionEnabled` field (Boolean)
- [ ] Define `encryptionKey` field (String, encrypted)
- [ ] Define `disappearingMessages` object
- [ ] Add disappearing duration setting
- [ ] Define `autoDeleteAfter` field (Number, days)
- [ ] Define `theme` object (custom chat theme)
- [ ] Define `wallpaper` field (String URL)
- [ ] Define `customEmojis` array
- [ ] Define `chatbotEnabled` field (Boolean)
- [ ] Define `webhooks` array (for integrations)

## Instance Methods (20 tasks)

- [ ] Create `addParticipant(userId)` method
- [ ] Add participant duplicate check
- [ ] Create `removeParticipant(userId)` method
- [ ] Create `makeAdmin(userId)` method
- [ ] Create `removeAdmin(userId)` method
- [ ] Create `muteChat(userId, duration)` method
- [ ] Create `unmuteChat(userId)` method
- [ ] Create `archiveChat(userId)` method
- [ ] Create `unarchiveChat(userId)` method
- [ ] Create `deleteForUser(userId)` method
- [ ] Create `canUserSendMessages(userId)` method
- [ ] Create `canUserAddMembers(userId)` method
- [ ] Create `canUserChangeInfo(userId)` method
- [ ] Create `isUserAdmin(userId)` method
- [ ] Create `isUserModerator(userId)` method
- [ ] Create `updateLastMessage(messageId)` method
- [ ] Create `incrementUnreadCount(userId)` method
- [ ] Create `resetUnreadCount(userId)` method
- [ ] Create `addTypingUser(userId)` method
- [ ] Create `removeTypingUser(userId)` method

## Static Methods (15 tasks)

- [ ] Create `findChatByParticipants(userIds)` static
- [ ] Create `getUserChats(userId)` static
- [ ] Create `getActiveChats(userId)` static
- [ ] Create `getArchivedChats(userId)` static
- [ ] Create `searchChats(userId, query)` static
- [ ] Create `getGroupChats(userId)` static
- [ ] Create `getIndividualChats(userId)` static
- [ ] Create `getUnreadChatsCount(userId)` static
- [ ] Create `getChatStats(chatId)` static
- [ ] Create `cleanupDeletedChats()` static (cron)
- [ ] Create `findByInviteLink(link)` static
- [ ] Create `generateInviteLink(chatId)` static
- [ ] Create `getPublicGroups()` static
- [ ] Create `getTrendingGroups()` static
- [ ] Create `getSuggestedGroups(userId)` static

## Schema Hooks (10 tasks)

- [ ] Add pre-save hook for participant validation
- [ ] Add pre-save hook for group name requirement
- [ ] Add pre-remove hook for message cleanup
- [ ] Add pre-remove hook for participant notifications
- [ ] Add post-save hook for chat creation event
- [ ] Add post-save hook for participant notifications
- [ ] Add middleware for last activity update
- [ ] Add middleware for message count update
- [ ] Add virtual for unread messages
- [ ] Add virtual for chat display name

---

**Last Updated:** January 8, 2026
**Status:** Not Started
