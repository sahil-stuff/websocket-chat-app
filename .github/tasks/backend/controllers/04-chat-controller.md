# Chat Controller Migration Tasks

**Category:** Backend > Controllers > Chat
**Total Tasks:** 140
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 8 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/controllers/chatController.js` file
- [ ] Set up required imports (Chat, Message, User models)
- [ ] Define controller class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add response formatting helpers
- [ ] Add JSDoc documentation header
- [ ] Set up async error wrapper
- [ ] Create controller test setup file
- [ ] Add validation middleware references
- [ ] Add authentication middleware references

## Chat Creation & Management (25 tasks)

### Create Direct Chat (7 tasks)
- [ ] Implement `createDirectChat` controller
- [ ] Validate target user exists
- [ ] Check if chat already exists between users
- [ ] Create new chat document
- [ ] Initialize chat metadata
- [ ] Notify participants
- [ ] Return created chat

### Create Group Chat (8 tasks)
- [ ] Implement `createGroupChat` controller
- [ ] Validate group name and participants (min 2)
- [ ] Check participant limits (max 256)
- [ ] Create group chat document
- [ ] Set creator as admin
- [ ] Send join notifications
- [ ] Create system message
- [ ] Return created group

### Get Chat by ID (5 tasks)
- [ ] Implement `getChatById` controller
- [ ] Validate chat exists
- [ ] Check user is participant
- [ ] Populate participant details
- [ ] Return chat data

### Delete Chat (5 tasks)
- [ ] Implement `deleteChat` controller
- [ ] Verify user is admin or owner
- [ ] Soft delete chat document
- [ ] Archive messages
- [ ] Notify participants

## Chat List & Discovery (20 tasks)

### Get User Chats (8 tasks)
- [ ] Implement `getUserChats` controller
- [ ] Fetch all chats where user is participant
- [ ] Sort by last message timestamp
- [ ] Include unread count per chat
- [ ] Populate last message details
- [ ] Add pagination
- [ ] Filter archived chats
- [ ] Return chats list

### Get Archived Chats (5 tasks)
- [ ] Implement `getArchivedChats` controller
- [ ] Fetch user's archived chats
- [ ] Add pagination
- [ ] Include last message
- [ ] Return archived chats

### Archive Chat (4 tasks)
- [ ] Implement `archiveChat` controller
- [ ] Update chat archive status for user
- [ ] Return success response
- [ ] Emit socket event

### Unarchive Chat (3 tasks)
- [ ] Implement `unarchiveChat` controller
- [ ] Update chat archive status
- [ ] Return success response

## Message Operations (30 tasks)

### Send Message (10 tasks)
- [ ] Implement `sendMessage` controller
- [ ] Validate chat exists and user is participant
- [ ] Validate message content or media
- [ ] Create message document
- [ ] Update chat's last message
- [ ] Increment unread count for other participants
- [ ] Emit socket event to participants
- [ ] Send push notifications
- [ ] Update delivery status
- [ ] Return created message

### Get Chat Messages (8 tasks)
- [ ] Implement `getChatMessages` controller
- [ ] Validate chat access
- [ ] Fetch messages with pagination
- [ ] Sort by timestamp (newest or oldest first)
- [ ] Mark fetched messages as delivered
- [ ] Include media URLs
- [ ] Return messages array
- [ ] Update read receipts

### Edit Message (6 tasks)
- [ ] Implement `editMessage` controller
- [ ] Verify message ownership
- [ ] Validate edit time window (15 minutes)
- [ ] Update message content
- [ ] Add to edit history
- [ ] Emit socket update

### Delete Message (6 tasks)
- [ ] Implement `deleteMessage` controller
- [ ] Verify message ownership or admin rights
- [ ] Support "delete for me" vs "delete for everyone"
- [ ] Update message status
- [ ] Emit socket event
- [ ] Return success response

## Message Reactions & Interactions (15 tasks)

### Add Reaction (5 tasks)
- [ ] Implement `addReaction` controller
- [ ] Validate emoji/reaction type
- [ ] Add reaction to message
- [ ] Notify message sender
- [ ] Emit socket event

### Remove Reaction (4 tasks)
- [ ] Implement `removeReaction` controller
- [ ] Remove user's reaction
- [ ] Emit socket event
- [ ] Return success response

### Forward Message (6 tasks)
- [ ] Implement `forwardMessage` controller
- [ ] Validate target chat(s)
- [ ] Create forwarded message copies
- [ ] Preserve media references
- [ ] Notify recipients
- [ ] Return forwarded messages

## Group Chat Management (25 tasks)

### Add Group Members (6 tasks)
- [ ] Implement `addGroupMembers` controller
- [ ] Verify admin permissions
- [ ] Validate new members
- [ ] Add to group participants
- [ ] Send join notifications
- [ ] Create system message

### Remove Group Member (6 tasks)
- [ ] Implement `removeGroupMember` controller
- [ ] Verify admin permissions
- [ ] Remove from participants
- [ ] Send notification
- [ ] Create system message
- [ ] Handle admin removal

### Leave Group (4 tasks)
- [ ] Implement `leaveGroup` controller
- [ ] Remove user from participants
- [ ] Transfer admin if last admin
- [ ] Create system message

### Update Group Info (5 tasks)
- [ ] Implement `updateGroupInfo` controller
- [ ] Verify admin permissions
- [ ] Update name, description, avatar
- [ ] Notify members
- [ ] Return updated group

### Promote to Admin (4 tasks)
- [ ] Implement `promoteToAdmin` controller
- [ ] Verify current admin permissions
- [ ] Add user to admins array
- [ ] Send notification

## Chat Settings & Preferences (15 tasks)

### Mute Chat (4 tasks)
- [ ] Implement `muteChat` controller
- [ ] Update user's mute settings for chat
- [ ] Set mute duration
- [ ] Return success response

### Unmute Chat (3 tasks)
- [ ] Implement `unmuteChat` controller
- [ ] Remove mute settings
- [ ] Return success response

### Pin Chat (4 tasks)
- [ ] Implement `pinChat` controller
- [ ] Add to user's pinned chats (max 3)
- [ ] Update chat order
- [ ] Return success response

### Clear Chat History (4 tasks)
- [ ] Implement `clearChatHistory` controller
- [ ] Delete or hide messages for user
- [ ] Update last cleared timestamp
- [ ] Return success response

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Chat Model, Message Model, User Model, Socket Service
