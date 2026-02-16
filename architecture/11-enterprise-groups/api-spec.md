# Enterprise Groups - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

## Group Endpoints

### Create Group

```http
POST /api/groups
```

**Request Body:**
```json
{
  "name": "Engineering Team",
  "description": "Main engineering team group",
  "type": "private",
  "avatar": "https://example.com/avatar.jpg",
  "maxMembers": 500,
  "settings": {
    "whoCanAddMembers": "admins",
    "whoCanSendMessages": "all",
    "requireApproval": false,
    "allowMediaSharing": true
  }
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "Engineering Team",
    "description": "Main engineering team group",
    "type": "private",
    "owner": "65f1a2b3c4d5e6f7g8h9i0j2",
    "memberCount": 1,
    "maxMembers": 500,
    "createdAt": "2024-02-12T10:00:00.000Z"
  }
}
```

### Get Group

```http
GET /api/groups/:groupId
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "Engineering Team",
    "description": "Main engineering team group",
    "type": "private",
    "avatar": "https://example.com/avatar.jpg",
    "owner": {
      "_id": "65f1a2b3c4d5e6f7g8h9i0j2",
      "name": "John Doe",
      "avatar": "https://example.com/user-avatar.jpg"
    },
    "memberCount": 25,
    "maxMembers": 500,
    "lastActivity": "2024-02-12T15:30:00.000Z",
    "settings": {...},
    "createdAt": "2024-02-12T10:00:00.000Z"
  }
}
```

### Update Group

```http
PATCH /api/groups/:groupId
```

**Request Body:**
```json
{
  "name": "Updated Group Name",
  "description": "Updated description",
  "avatar": "https://example.com/new-avatar.jpg"
}
```

**Response:** `200 OK`

### Delete Group

```http
DELETE /api/groups/:groupId
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Group deleted successfully"
}
```

### List Groups

```http
GET /api/groups
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `type` - Filter by type (private, public, announcement, community)
- `search` - Search by name or description
- `isArchived` - Filter archived groups (true/false)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "groups": [
      {
        "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
        "name": "Engineering Team",
        "avatar": "https://example.com/avatar.jpg",
        "memberCount": 25,
        "lastActivity": "2024-02-12T15:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    }
  }
}
```

### Archive Group

```http
POST /api/groups/:groupId/archive
```

**Response:** `200 OK`

### Unarchive Group

```http
POST /api/groups/:groupId/unarchive
```

**Response:** `200 OK`

### Transfer Ownership

```http
POST /api/groups/:groupId/transfer-ownership
```

**Request Body:**
```json
{
  "newOwnerId": "65f1a2b3c4d5e6f7g8h9i0j3"
}
```

**Response:** `200 OK`

## Member Endpoints

### Add Member

```http
POST /api/groups/:groupId/members
```

**Request Body:**
```json
{
  "userId": "65f1a2b3c4d5e6f7g8h9i0j3",
  "role": "member"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j4",
    "group": "65f1a2b3c4d5e6f7g8h9i0j1",
    "user": {
      "_id": "65f1a2b3c4d5e6f7g8h9i0j3",
      "name": "Jane Smith",
      "avatar": "https://example.com/avatar.jpg"
    },
    "role": "member",
    "joinedAt": "2024-02-12T16:00:00.000Z"
  }
}
```

### Remove Member

```http
DELETE /api/groups/:groupId/members/:userId
```

**Response:** `200 OK`

### Update Member Role

```http
PATCH /api/groups/:groupId/members/:userId/role
```

**Request Body:**
```json
{
  "role": "admin"
}
```

**Response:** `200 OK`

### List Members

```http
GET /api/groups/:groupId/members
```

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `role` - Filter by role
- `search` - Search by name

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "members": [
      {
        "_id": "65f1a2b3c4d5e6f7g8h9i0j4",
        "user": {
          "_id": "65f1a2b3c4d5e6f7g8h9i0j3",
          "name": "Jane Smith",
          "avatar": "https://example.com/avatar.jpg",
          "isOnline": true
        },
        "role": "admin",
        "joinedAt": "2024-02-12T16:00:00.000Z"
      }
    ],
    "pagination": {...}
  }
}
```

### Mute Member

```http
POST /api/groups/:groupId/members/:userId/mute
```

**Request Body:**
```json
{
  "duration": 3600
}
```

**Response:** `200 OK`

### Unmute Member

```http
POST /api/groups/:groupId/members/:userId/unmute
```

**Response:** `200 OK`

### Ban Member

```http
POST /api/groups/:groupId/members/:userId/ban
```

**Request Body:**
```json
{
  "reason": "Violation of group rules"
}
```

**Response:** `200 OK`

### Unban Member

```http
POST /api/groups/:groupId/members/:userId/unban
```

**Response:** `200 OK`

## Message Endpoints

### Send Message

```http
POST /api/groups/:groupId/messages
```

**Request Body:**
```json
{
  "content": "Hello everyone!",
  "type": "text",
  "replyTo": "65f1a2b3c4d5e6f7g8h9i0j5",
  "mentions": ["65f1a2b3c4d5e6f7g8h9i0j3"],
  "attachments": [
    {
      "type": "image",
      "url": "https://example.com/image.jpg",
      "filename": "image.jpg",
      "size": 1024000
    }
  ]
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j6",
    "group": "65f1a2b3c4d5e6f7g8h9i0j1",
    "sender": {
      "_id": "65f1a2b3c4d5e6f7g8h9i0j2",
      "name": "John Doe",
      "avatar": "https://example.com/avatar.jpg"
    },
    "content": "Hello everyone!",
    "type": "text",
    "createdAt": "2024-02-12T17:00:00.000Z"
  }
}
```

### Get Messages

```http
GET /api/groups/:groupId/messages
```

**Query Parameters:**
- `cursor` - Cursor for pagination (message ID)
- `limit` - Items per page (default: 50, max: 100)
- `before` - Get messages before this date
- `after` - Get messages after this date

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "messages": [...],
    "nextCursor": "65f1a2b3c4d5e6f7g8h9i0j7",
    "hasMore": true
  }
}
```

### Edit Message

```http
PATCH /api/groups/:groupId/messages/:messageId
```

**Request Body:**
```json
{
  "content": "Updated message content"
}
```

**Response:** `200 OK`

### Delete Message

```http
DELETE /api/groups/:groupId/messages/:messageId
```

**Response:** `200 OK`

### React to Message

```http
POST /api/groups/:groupId/messages/:messageId/reactions
```

**Request Body:**
```json
{
  "emoji": "👍"
}
```

**Response:** `200 OK`

### Remove Reaction

```http
DELETE /api/groups/:groupId/messages/:messageId/reactions/:emoji
```

**Response:** `200 OK`

### Pin Message

```http
POST /api/groups/:groupId/messages/:messageId/pin
```

**Response:** `200 OK`

### Unpin Message

```http
DELETE /api/groups/:groupId/messages/:messageId/pin
```

**Response:** `200 OK`

### Get Pinned Messages

```http
GET /api/groups/:groupId/messages/pinned
```

**Response:** `200 OK`

### Search Messages

```http
GET /api/groups/:groupId/messages/search
```

**Query Parameters:**
- `q` - Search query
- `sender` - Filter by sender ID
- `type` - Filter by message type
- `from` - Start date
- `to` - End date

**Response:** `200 OK`

### Report Message

```http
POST /api/groups/:groupId/messages/:messageId/report
```

**Request Body:**
```json
{
  "reason": "spam"
}
```

**Response:** `200 OK`

## Invite Endpoints

### Create Invite Link

```http
POST /api/groups/:groupId/invites
```

**Request Body:**
```json
{
  "maxUses": 10,
  "expiresAt": "2024-02-20T00:00:00.000Z",
  "requireApproval": false
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j8",
    "code": "abc123xyz789",
    "url": "https://app.com/invite/abc123xyz789",
    "qrCode": "data:image/png;base64,...",
    "maxUses": 10,
    "usesCount": 0,
    "expiresAt": "2024-02-20T00:00:00.000Z",
    "createdAt": "2024-02-12T18:00:00.000Z"
  }
}
```

### Get Invites

```http
GET /api/groups/:groupId/invites
```

**Response:** `200 OK`

### Revoke Invite

```http
DELETE /api/groups/:groupId/invites/:inviteId
```

**Response:** `200 OK`

### Validate Invite

```http
GET /api/invites/:code/validate
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "isValid": true,
    "group": {
      "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
      "name": "Engineering Team",
      "avatar": "https://example.com/avatar.jpg",
      "memberCount": 25
    },
    "requireApproval": false
  }
}
```

### Join via Invite

```http
POST /api/invites/:code/join
```

**Response:** `200 OK`

## Join Request Endpoints

### Create Join Request

```http
POST /api/groups/:groupId/join-requests
```

**Request Body:**
```json
{
  "message": "I would like to join this group"
}
```

**Response:** `201 Created`

### Get Join Requests

```http
GET /api/groups/:groupId/join-requests
```

**Query Parameters:**
- `status` - Filter by status (pending, approved, rejected)

**Response:** `200 OK`

### Approve Join Request

```http
POST /api/groups/:groupId/join-requests/:requestId/approve
```

**Response:** `200 OK`

### Reject Join Request

```http
POST /api/groups/:groupId/join-requests/:requestId/reject
```

**Request Body:**
```json
{
  "reason": "Does not meet group requirements"
}
```

**Response:** `200 OK`

## Settings Endpoints

### Get Group Settings

```http
GET /api/groups/:groupId/settings
```

**Response:** `200 OK`

### Update Group Settings

```http
PATCH /api/groups/:groupId/settings
```

**Request Body:**
```json
{
  "whoCanAddMembers": "admins",
  "whoCanSendMessages": "all",
  "requireApproval": true,
  "allowMediaSharing": true,
  "maxFileSize": 104857600,
  "enableEncryption": false
}
```

**Response:** `200 OK`

## Analytics Endpoints

### Get Group Analytics

```http
GET /api/groups/:groupId/analytics
```

**Query Parameters:**
- `timeRange` - Time range (7d, 30d, 90d, 1y)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "memberGrowth": [...],
    "messageVolume": [...],
    "activeMembers": 18,
    "topContributors": [...],
    "peakActivityTimes": [...]
  }
}
```

## WebSocket Events

### Client → Server Events

#### Join Group Room

```javascript
socket.emit('group:join', {
  groupId: '65f1a2b3c4d5e6f7g8h9i0j1'
});
```

#### Leave Group Room

```javascript
socket.emit('group:leave', {
  groupId: '65f1a2b3c4d5e6f7g8h9i0j1'
});
```

#### Send Message

```javascript
socket.emit('group:message:send', {
  groupId: '65f1a2b3c4d5e6f7g8h9i0j1',
  content: 'Hello everyone!',
  type: 'text',
  replyTo: null,
  mentions: []
});
```

#### Typing Indicator

```javascript
socket.emit('group:typing:start', {
  groupId: '65f1a2b3c4d5e6f7g8h9i0j1'
});

socket.emit('group:typing:stop', {
  groupId: '65f1a2b3c4d5e6f7g8h9i0j1'
});
```

#### Mark as Read

```javascript
socket.emit('group:message:read', {
  groupId: '65f1a2b3c4d5e6f7g8h9i0j1',
  messageId: '65f1a2b3c4d5e6f7g8h9i0j6'
});
```

### Server → Client Events

#### New Message

```javascript
socket.on('group:message:new', (data) => {
  // data: { groupId, message }
});
```

#### Message Edited

```javascript
socket.on('group:message:edited', (data) => {
  // data: { groupId, messageId, content }
});
```

#### Message Deleted

```javascript
socket.on('group:message:deleted', (data) => {
  // data: { groupId, messageId }
});
```

#### Message Reaction

```javascript
socket.on('group:message:reaction', (data) => {
  // data: { groupId, messageId, userId, emoji, action: 'add'|'remove' }
});
```

#### Member Added

```javascript
socket.on('group:member:added', (data) => {
  // data: { groupId, member }
});
```

#### Member Removed

```javascript
socket.on('group:member:removed', (data) => {
  // data: { groupId, userId }
});
```

#### Member Role Changed

```javascript
socket.on('group:member:role-changed', (data) => {
  // data: { groupId, userId, newRole }
});
```

#### Group Updated

```javascript
socket.on('group:updated', (data) => {
  // data: { groupId, updates }
});
```

#### Typing Indicator

```javascript
socket.on('group:typing', (data) => {
  // data: { groupId, userId, isTyping }
});
```

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| Create Group | 5 | 1 hour |
| Send Message | 20 | 1 minute |
| Add Member | 10 | 1 minute |
| Create Invite | 10 | 1 hour |
| Update Settings | 10 | 1 hour |

## Error Responses

### Standard Error Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

### Error Codes

- `GROUP_NOT_FOUND` - Group does not exist
- `PERMISSION_DENIED` - User lacks required permission
- `MEMBER_LIMIT_REACHED` - Group has reached max members
- `ALREADY_MEMBER` - User is already a member
- `NOT_MEMBER` - User is not a member
- `INVALID_ROLE` - Invalid role specified
- `INVITE_INVALID` - Invite code is invalid or expired
- `INVITE_EXPIRED` - Invite has expired
- `INVITE_MAX_USES` - Invite has reached max uses
- `MESSAGE_TOO_LONG` - Message exceeds max length
- `FILE_TOO_LARGE` - File exceeds size limit
- `RATE_LIMIT_EXCEEDED` - Too many requests

---

**Implementation Status**: Architecture Complete  
**Next Steps**: Begin Phase 1 implementation (Core Groups)

