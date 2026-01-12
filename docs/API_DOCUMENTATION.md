# API Documentation - WebSocket Chat Application

## Base URL
- **Development:** `http://localhost:3000`
- **Production:** `https://your-domain.com`

---

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <token>
```

### POST /api/auth/register
Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123!",
  "handle": "johndoe",
  "dateOfBirth": "1990-01-01"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "handle": "johndoe",
      "avatar": null,
      "isVerified": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### POST /api/auth/login
Login to existing account.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { /* user object */ },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### POST /api/auth/logout
Logout current user.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## Users

### GET /api/users/:identifier
Get user profile by ID or handle.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "handle": "johndoe",
      "avatar": "https://...",
      "bio": "Software developer",
      "location": "New York",
      "isVerified": true,
      "stats": {
        "followers": 150,
        "following": 200,
        "posts": 45
      }
    }
  }
}
```

### PATCH /api/users/profile
Update current user's profile.

**Headers:** Authorization required

**Request Body:**
```json
{
  "bio": "Updated bio",
  "location": "San Francisco",
  "website": "https://example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "user": { /* updated user object */ }
  }
}
```

### POST /api/users/:userId/follow
Follow a user.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "User followed successfully"
}
```

### DELETE /api/users/:userId/follow
Unfollow a user.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "User unfollowed successfully"
}
```

### GET /api/users/search
Search for users.

**Query Parameters:**
- `q` (required): Search query
- `limit` (optional): Results limit (default: 20)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [/* array of user objects */],
    "count": 15
  }
}
```

---

## Chats

### GET /api/chats
Get all chats for current user.

**Headers:** Authorization required

**Query Parameters:**
- `limit` (optional): Number of chats (default: 50)
- `skip` (optional): Pagination offset (default: 0)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "chats": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "type": "direct",
        "participants": [/* user objects */],
        "lastMessage": {
          "content": "Hello!",
          "createdAt": "2026-01-12T00:00:00Z"
        },
        "unreadCount": 2
      }
    ]
  }
}
```

### POST /api/chats
Create a new chat.

**Headers:** Authorization required

**Request Body:**
```json
{
  "participants": ["userId1", "userId2"],
  "type": "direct"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "chat": { /* chat object */ }
  }
}
```

### GET /api/chats/:chatId
Get specific chat details.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "data": {
    "chat": { /* detailed chat object */ }
  }
}
```

---

## Messages

### GET /api/messages/:chatId
Get messages for a specific chat.

**Headers:** Authorization required

**Query Parameters:**
- `limit` (optional): Number of messages (default: 50)
- `before` (optional): Get messages before this ID

**Response (200):**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "chatId": "...",
        "sender": { /* user object */ },
        "content": "Hello!",
        "type": "text",
        "createdAt": "2026-01-12T00:00:00Z",
        "readBy": ["userId1"]
      }
    ],
    "hasMore": true
  }
}
```

### POST /api/messages
Send a new message.

**Headers:** Authorization required

**Request Body:**
```json
{
  "chatId": "507f1f77bcf86cd799439011",
  "content": "Hello!",
  "type": "text"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "message": { /* message object */ }
  }
}
```

### PATCH /api/messages/:messageId/read
Mark message as read.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "Message marked as read"
}
```

### DELETE /api/messages/:messageId
Delete a message.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

---

## Stories

### GET /api/stories
Get stories from followed users.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "data": {
    "stories": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "user": { /* user object */ },
        "content": {
          "type": "image",
          "url": "https://...",
          "text": "Story text"
        },
        "privacy": "public",
        "expiresAt": "2026-01-13T00:00:00Z",
        "views": 45
      }
    ]
  }
}
```

### POST /api/stories
Create a new story.

**Headers:** Authorization required

**Request Body:**
```json
{
  "content": {
    "type": "text",
    "text": "My story!",
    "backgroundColor": "#FF5733"
  },
  "privacy": "public"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "story": { /* story object */ }
  }
}
```

### POST /api/stories/:storyId/view
Record a story view.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "View recorded"
}
```

### DELETE /api/stories/:storyId
Delete a story.

**Headers:** Authorization required

**Response (200):**
```json
{
  "success": true,
  "message": "Story deleted successfully"
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "message": "Error message",
  "error": "Detailed error information"
}
```

### Common HTTP Status Codes
- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate resource)
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

---

## Rate Limiting

- **General API:** 100 requests per 15 minutes per IP
- **Authentication:** 5 requests per 15 minutes per IP
- **Message sending:** 60 messages per minute per user

Rate limit headers included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1641945600
```

---

## WebSocket Events

### Connection
```javascript
const socket = io('http://localhost:3000', {
  auth: { token: 'your-jwt-token' }
});
```

### Events to Listen

**message** - New message received
```javascript
socket.on('message', (data) => {
  // data: { message, chatId }
});
```

**typing** - User is typing
```javascript
socket.on('typing', (data) => {
  // data: { userId, chatId }
});
```

**online** - User came online
```javascript
socket.on('online', (data) => {
  // data: { userId }
});
```

**notification** - New notification
```javascript
socket.on('notification', (data) => {
  // data: { type, title, body }
});
```

### Events to Emit

**join-chat** - Join a chat room
```javascript
socket.emit('join-chat', { chatId });
```

**typing-start** - Start typing indicator
```javascript
socket.emit('typing-start', { chatId });
```

**typing-stop** - Stop typing indicator
```javascript
socket.emit('typing-stop', { chatId });
```

---

## Pagination

Most list endpoints support pagination:

**Query Parameters:**
- `limit`: Number of items (max 100)
- `skip`: Number to skip
- `before`: Cursor-based (for messages)

**Example:**
```
GET /api/chats?limit=20&skip=40
```

---

## File Uploads

**Endpoint:** `POST /api/upload`

**Headers:** 
- Authorization required
- Content-Type: multipart/form-data

**Form Data:**
- `file`: The file to upload
- `type`: avatar | media | document

**Response (200):**
```json
{
  "success": true,
  "data": {
    "url": "https://storage.../file.jpg",
    "filename": "file.jpg",
    "size": 102400,
    "mimetype": "image/jpeg"
  }
}
```

**File Size Limits:**
- Avatar: 5 MB
- Images: 10 MB
- Videos: 100 MB
- Documents: 20 MB

**Allowed Types:**
- Images: jpg, png, gif, webp
- Videos: mp4, mov, avi
- Documents: pdf, doc, docx, xls, xlsx

---

## Timestamps

All timestamps are in ISO 8601 format (UTC):
```
2026-01-12T00:00:00.000Z
```

---

## Best Practices

1. **Always handle errors** - Check success field
2. **Use pagination** - Don't fetch all data at once
3. **Implement retry logic** - For failed requests
4. **Cache when appropriate** - Reduce API calls
5. **Use WebSocket for real-time** - Don't poll for updates
6. **Respect rate limits** - Implement backoff strategy

---

## SDK Examples

### JavaScript/Node.js
```javascript
const response = await fetch('http://localhost:3000/api/users/me', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
```

### React/Axios
```javascript
const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { data } = await api.get('/users/me');
```

---

For more examples and detailed usage, see the [Developer Guide](DEVELOPER_GUIDE.md).
