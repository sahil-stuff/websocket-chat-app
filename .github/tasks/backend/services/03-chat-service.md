# Chat Service Migration Tasks

**Category:** Backend > Services > Chat
**Total Tasks:** 140
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 8 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/services/chatService.js` file
- [ ] Set up required imports (Chat, Message, User models)
- [ ] Define service class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add configuration imports
- [ ] Add JSDoc documentation header
- [ ] Create service test setup file
- [ ] Set up logging utilities
- [ ] Add socket service integration
- [ ] Add notification service integration

## Chat Creation Services (20 tasks)

### Create Direct Chat (8 tasks)
- [ ] Implement `createDirectChat` service
- [ ] Validate both users exist
- [ ] Check for existing chat between users
- [ ] Return existing chat if found
- [ ] Create new chat document
- [ ] Initialize chat metadata
- [ ] Add both users to participants
- [ ] Return created chat

### Create Group Chat (12 tasks)
- [ ] Implement `createGroupChat` service
- [ ] Validate group name (3-100 chars)
- [ ] Validate minimum participants (3 including creator)
- [ ] Check participant limit (max 256)
- [ ] Create group chat document
- [ ] Set creator as admin
- [ ] Add all participants
- [ ] Create system message (group created)
- [ ] Send notifications to participants
- [ ] Upload group avatar if provided
- [ ] Initialize group settings
- [ ] Return created group

## Message Sending Services (30 tasks)

### Send Text Message (10 tasks)
- [ ] Implement `sendTextMessage` service
- [ ] Validate chat exists and user is participant
- [ ] Validate message content (not empty, max 10k chars)
- [ ] Sanitize message content (XSS prevention)
- [ ] Create message document
- [ ] Update chat's lastMessage
- [ ] Increment unread count for other participants
- [ ] Emit socket event to online participants
- [ ] Queue push notifications for offline users
- [ ] Return created message

### Send Media Message (10 tasks)
- [ ] Implement `sendMediaMessage` service
- [ ] Validate media file
- [ ] Upload media to cloud storage
- [ ] Generate thumbnail for images/videos
- [ ] Extract media metadata
- [ ] Create message with media reference
- [ ] Update chat metadata
- [ ] Emit socket event
- [ ] Send notifications
- [ ] Return created message

### Send Reply Message (5 tasks)
- [ ] Implement `sendReplyMessage` service
- [ ] Validate replied-to message exists in same chat
- [ ] Create message with replyTo reference
- [ ] Include reply context in notification
- [ ] Return created message

### Forward Messages (5 tasks)
- [ ] Implement `forwardMessages` service
- [ ] Validate target chats
- [ ] Create forwarded message copies
- [ ] Preserve media references
- [ ] Send to all target chats

## Message Retrieval Services (20 tasks)

### Get Chat Messages (10 tasks)
- [ ] Implement `getChatMessages` service
- [ ] Validate user is chat participant
- [ ] Fetch messages with pagination
- [ ] Support cursor-based pagination
- [ ] Sort messages by timestamp
- [ ] Mark delivered messages as delivered
- [ ] Include sender details
- [ ] Include media URLs with signed tokens
- [ ] Filter deleted messages
- [ ] Return messages array

### Get Unread Messages (5 tasks)
- [ ] Implement `getUnreadMessages` service
- [ ] Fetch messages where user is not in readBy
- [ ] Group by chat
- [ ] Include sender details
- [ ] Return unread messages

### Search Messages (5 tasks)
- [ ] Implement `searchMessages` service
- [ ] Support text search in content
- [ ] Filter by chat or global search
- [ ] Add pagination
- [ ] Return search results with context

## Message Update Services (15 tasks)

### Edit Message (8 tasks)
- [ ] Implement `editMessage` service
- [ ] Verify message ownership
- [ ] Check edit time window (15 minutes)
- [ ] Validate new content
- [ ] Add old content to edit history
- [ ] Update message content and isEdited flag
- [ ] Emit socket update event
- [ ] Return updated message

### Delete Message (7 tasks)
- [ ] Implement `deleteMessage` service
- [ ] Support "delete for me" option
- [ ] Support "delete for everyone" option (within time limit)
- [ ] Verify permissions for delete for everyone
- [ ] Update message or add to deleted array
- [ ] Delete media if needed
- [ ] Emit socket event

## Reaction Services (10 tasks)

### Add Reaction (5 tasks)
- [ ] Implement `addMessageReaction` service
- [ ] Validate emoji
- [ ] Add to message reactions array
- [ ] Notify message sender
- [ ] Emit socket event

### Remove Reaction (5 tasks)
- [ ] Implement `removeMessageReaction` service
- [ ] Find and remove user's reaction
- [ ] Update reaction counts
- [ ] Emit socket event
- [ ] Return success response

## Chat Management Services (20 tasks)

### Get User Chats (8 tasks)
- [ ] Implement `getUserChats` service
- [ ] Fetch all user's chats
- [ ] Sort by lastMessage timestamp
- [ ] Include unread count per chat
- [ ] Include last message preview
- [ ] Filter archived chats unless requested
- [ ] Add pagination
- [ ] Return chats list

### Archive Chat (4 tasks)
- [ ] Implement `archiveChat` service
- [ ] Update user's archived chats array
- [ ] Preserve chat data
- [ ] Return success response

### Delete Chat (4 tasks)
- [ ] Implement `deleteChat` service
- [ ] Soft delete chat for user
- [ ] Keep messages for other participants
- [ ] Return success response

### Clear Chat History (4 tasks)
- [ ] Implement `clearChatHistory` service
- [ ] Add messages to user's deleted messages
- [ ] Update lastCleared timestamp
- [ ] Return success response

## Group Management Services (15 tasks)

### Add Members to Group (5 tasks)
- [ ] Implement `addGroupMembers` service
- [ ] Verify admin permissions
- [ ] Validate new members
- [ ] Add to participants array
- [ ] Create system messages

### Remove Member from Group (5 tasks)
- [ ] Implement `removeGroupMember` service
- [ ] Verify admin permissions
- [ ] Remove from participants
- [ ] Create system message
- [ ] Notify removed member

### Update Group Info (5 tasks)
- [ ] Implement `updateGroupInfo` service
- [ ] Verify admin permissions
- [ ] Update name, description, avatar
- [ ] Create system message
- [ ] Notify all members

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Chat Model, Message Model, User Model, Socket Service, Media Service
