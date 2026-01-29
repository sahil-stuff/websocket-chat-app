# Channels & Broadcast - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token:

```
Authorization: Bearer <jwt_token>
```

## Channel Endpoints

### Create Channel

```http
POST /api/channels
```

**Request Body:**
```json
{
  "name": "Tech News Daily",
  "handle": "tech_news_daily",
  "description": "Latest technology news and updates",
  "avatar": "https://example.com/avatar.jpg",
  "category": "technology",
  "isPublic": true,
  "tags": ["tech", "news", "innovation"]
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Tech News Daily",
    "handle": "tech_news_daily",
    "description": "Latest technology news and updates",
    "avatar": "https://example.com/avatar.jpg",
    "creator": "65a1b2c3d4e5f6g7h8i9j0k2",
    "admins": ["65a1b2c3d4e5f6g7h8i9j0k2"],
    "subscribers": ["65a1b2c3d4e5f6g7h8i9j0k2"],
    "subscriberCount": 1,
    "isPublic": true,
    "category": "technology",
    "tags": ["tech", "news", "innovation"],
    "tier": "free",
    "subscriberLimit": 100,
    "createdAt": "2025-01-29T10:00:00.000Z",
    "url": "/channels/tech_news_daily"
  }
}
```

**Errors:**
- `400` - Validation error (invalid name, handle taken, etc.)
- `401` - Unauthorized
- `403` - Channel limit reached for tier

---

### Get Channel

```http
GET /api/channels/:id
```

**Parameters:**
- `id` - Channel ID or handle

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Tech News Daily",
    "handle": "tech_news_daily",
    "description": "Latest technology news and updates",
    "avatar": "https://example.com/avatar.jpg",
    "creator": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
      "name": "John Doe",
      "handle": "johndoe",
      "avatar": "https://example.com/user.jpg"
    },
    "subscriberCount": 1250,
    "postCount": 45,
    "isPublic": true,
    "isVerified": false,
    "category": "technology",
    "tags": ["tech", "news", "innovation"],
    "isSubscribed": false,
    "isAdmin": false,
    "createdAt": "2025-01-29T10:00:00.000Z"
  }
}
```

**Errors:**
- `404` - Channel not found
- `403` - Private channel, not subscribed

---

### Update Channel

```http
PATCH /api/channels/:id
```

**Request Body:**
```json
{
  "name": "Tech News Daily - Updated",
  "description": "Your daily dose of tech news",
  "avatar": "https://example.com/new-avatar.jpg",
  "allowComments": true
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Tech News Daily - Updated",
    "description": "Your daily dose of tech news",
    "avatar": "https://example.com/new-avatar.jpg",
    "allowComments": true,
    "updatedAt": "2025-01-29T11:00:00.000Z"
  }
}
```

**Errors:**
- `401` - Unauthorized
- `403` - Not an admin
- `404` - Channel not found

---

### Delete Channel

```http
DELETE /api/channels/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Channel deleted successfully"
}
```

**Errors:**
- `401` - Unauthorized
- `403` - Not the creator
- `404` - Channel not found

---

### List Channels

```http
GET /api/channels
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `category` - Filter by category
- `sort` - Sort by: `subscribers`, `recent`, `popular` (default: `subscribers`)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "channels": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "name": "Tech News Daily",
        "handle": "tech_news_daily",
        "avatar": "https://example.com/avatar.jpg",
        "description": "Latest technology news",
        "subscriberCount": 1250,
        "isVerified": false,
        "category": "technology"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "pages": 8
    }
  }
}
```

---

### Search Channels

```http
GET /api/channels/search
```

**Query Parameters:**
- `q` - Search query (required)
- `category` - Filter by category
- `limit` - Results limit (default: 20)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Tech News Daily",
      "handle": "tech_news_daily",
      "avatar": "https://example.com/avatar.jpg",
      "description": "Latest technology news",
      "subscriberCount": 1250,
      "isVerified": false,
      "category": "technology",
      "relevance": 0.95
    }
  ]
}
```

---

### Discover Channels

```http
GET /api/channels/discover
```

**Query Parameters:**
- `category` - Filter by category
- `limit` - Results limit (default: 20)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "trending": [...],
    "recommended": [...],
    "byCategory": {
      "technology": [...],
      "news": [...],
      "entertainment": [...]
    }
  }
}
```

---

## Subscription Endpoints

### Subscribe to Channel

```http
POST /api/channels/:id/subscribe
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Successfully subscribed to channel",
  "data": {
    "channelId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "subscriberCount": 1251
  }
}
```

**Errors:**
- `400` - Already subscribed
- `403` - Channel at subscriber limit
- `404` - Channel not found

---

### Unsubscribe from Channel

```http
DELETE /api/channels/:id/subscribe
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Successfully unsubscribed from channel",
  "data": {
    "channelId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "subscriberCount": 1250
  }
}
```

---

### Get Subscribers (Admin Only)

```http
GET /api/channels/:id/subscribers
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 50, max: 100)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "subscribers": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "name": "John Doe",
        "handle": "johndoe",
        "avatar": "https://example.com/user.jpg",
        "subscribedAt": "2025-01-29T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 1250,
      "pages": 25
    }
  }
}
```

**Errors:**
- `403` - Not an admin

---

### Get User Subscriptions

```http
GET /api/channels/subscriptions
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Tech News Daily",
      "handle": "tech_news_daily",
      "avatar": "https://example.com/avatar.jpg",
      "subscriberCount": 1250,
      "lastPostAt": "2025-01-29T09:00:00.000Z",
      "unreadCount": 3
    }
  ]
}
```

---

## Post Endpoints

### Create Post

```http
POST /api/channels/:id/posts
```

**Request Body:**
```json
{
  "type": "text",
  "content": "Breaking: New AI model released!",
  "media": [
    {
      "type": "image",
      "url": "https://example.com/image.jpg",
      "thumbnailUrl": "https://example.com/thumb.jpg"
    }
  ],
  "scheduledFor": null
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
    "channel": "65a1b2c3d4e5f6g7h8i9j0k1",
    "author": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
      "name": "John Doe",
      "handle": "johndoe",
      "avatar": "https://example.com/user.jpg"
    },
    "type": "text",
    "content": "Breaking: New AI model released!",
    "media": [...],
    "isPublished": true,
    "publishedAt": "2025-01-29T12:00:00.000Z",
    "views": 0,
    "reactionCount": 0,
    "createdAt": "2025-01-29T12:00:00.000Z"
  }
}
```

**Errors:**
- `401` - Unauthorized
- `403` - Not an admin
- `404` - Channel not found

---

### Get Channel Posts

```http
GET /api/channels/:id/posts
```

**Query Parameters:**
- `limit` - Posts per page (default: 20, max: 50)
- `before` - Get posts before this date (ISO 8601)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
        "channel": "65a1b2c3d4e5f6g7h8i9j0k1",
        "author": {
          "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
          "name": "John Doe",
          "handle": "johndoe",
          "avatar": "https://example.com/user.jpg"
        },
        "type": "text",
        "content": "Breaking: New AI model released!",
        "media": [...],
        "publishedAt": "2025-01-29T12:00:00.000Z",
        "views": 125,
        "reactionCount": 15,
        "isPinned": false
      }
    ],
    "hasMore": true
  }
}
```

---

### Get Single Post

```http
GET /api/channels/:channelId/posts/:postId
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
    "channel": {...},
    "author": {...},
    "content": "Breaking: New AI model released!",
    "media": [...],
    "publishedAt": "2025-01-29T12:00:00.000Z",
    "views": 125,
    "reactions": [
      { "emoji": "👍", "count": 10 },
      { "emoji": "❤️", "count": 5 }
    ],
    "reactionCount": 15,
    "userReaction": "👍"
  }
}
```

---

### Update Post

```http
PATCH /api/channels/:channelId/posts/:postId
```

**Request Body:**
```json
{
  "content": "Updated: New AI model released with improvements!"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
    "content": "Updated: New AI model released with improvements!",
    "isEdited": true,
    "editedAt": "2025-01-29T13:00:00.000Z"
  }
}
```

**Errors:**
- `403` - Not the author or admin
- `404` - Post not found

---

### Delete Post

```http
DELETE /api/channels/:channelId/posts/:postId
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```

**Errors:**
- `403` - Not the author or admin
- `404` - Post not found

---

### Pin/Unpin Post

```http
PATCH /api/channels/:channelId/posts/:postId/pin
```

**Request Body:**
```json
{
  "pinned": true
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
    "isPinned": true,
    "pinnedAt": "2025-01-29T13:00:00.000Z"
  }
}
```

---

## Engagement Endpoints

### React to Post

```http
POST /api/channels/:channelId/posts/:postId/react
```

**Request Body:**
```json
{
  "emoji": "👍"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "postId": "65a1b2c3d4e5f6g7h8i9j0k3",
    "emoji": "👍",
    "reactionCount": 16
  }
}
```

---

### Remove Reaction

```http
DELETE /api/channels/:channelId/posts/:postId/react
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "postId": "65a1b2c3d4e5f6g7h8i9j0k3",
    "reactionCount": 15
  }
}
```

---

### Track View

```http
POST /api/channels/:channelId/posts/:postId/view
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "postId": "65a1b2c3d4e5f6g7h8i9j0k3",
    "views": 126
  }
}
```

---

## Analytics Endpoints (Admin Only)

### Get Channel Analytics

```http
GET /api/channels/:id/analytics
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d`, `all` (default: `30d`)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "overview": {
      "subscriberCount": 1250,
      "subscriberGrowth": 125,
      "postCount": 45,
      "totalViews": 15000,
      "totalReactions": 850,
      "engagementRate": 5.67
    },
    "subscriberGrowth": [
      { "date": "2025-01-22", "count": 1125 },
      { "date": "2025-01-23", "count": 1140 },
      { "date": "2025-01-24", "count": 1165 }
    ],
    "topPosts": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
        "content": "Breaking: New AI model released!",
        "views": 500,
        "reactionCount": 45,
        "publishedAt": "2025-01-29T12:00:00.000Z"
      }
    ],
    "engagementByDay": [
      { "day": "Monday", "views": 2100, "reactions": 120 },
      { "day": "Tuesday", "views": 2300, "reactions": 135 }
    ]
  }
}
```

**Errors:**
- `403` - Not an admin

---

### Get Post Analytics

```http
GET /api/channels/:channelId/posts/:postId/analytics
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "views": 500,
    "uniqueViews": 450,
    "reactionCount": 45,
    "reactionBreakdown": {
      "👍": 25,
      "❤️": 15,
      "🔥": 5
    },
    "commentCount": 12,
    "forwardCount": 8,
    "shareCount": 3,
    "engagementRate": 9.0,
    "viewsByHour": [...]
  }
}
```

---

## WebSocket Events

### Client → Server

#### Subscribe to Channel Updates

```javascript
socket.emit('channel:subscribe', {
  channelId: '65a1b2c3d4e5f6g7h8i9j0k1'
});
```

#### Unsubscribe from Channel Updates

```javascript
socket.emit('channel:unsubscribe', {
  channelId: '65a1b2c3d4e5f6g7h8i9j0k1'
});
```

#### Track Post View

```javascript
socket.emit('channel:post:view', {
  channelId: '65a1b2c3d4e5f6g7h8i9j0k1',
  postId: '65a1b2c3d4e5f6g7h8i9j0k3'
});
```

### Server → Client

#### New Post Published

```javascript
socket.on('channel:new_post', (data) => {
  // data = { channelId, post }
});
```

#### Post Updated

```javascript
socket.on('channel:post_updated', (data) => {
  // data = { channelId, postId, updates }
});
```

#### Post Deleted

```javascript
socket.on('channel:post_deleted', (data) => {
  // data = { channelId, postId }
});
```

#### Stats Updated

```javascript
socket.on('channel:stats_updated', (data) => {
  // data = { channelId, subscriberCount, postCount }
});
```

---

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| Create Channel | 5 | 1 hour |
| Create Post | 10 | 1 hour |
| Subscribe | 20 | 1 minute |
| React | 100 | 1 minute |
| View Post | 1000 | 1 minute |

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Channel name is required",
    "details": {
      "field": "name",
      "value": ""
    }
  }
}
```

### Error Codes

- `VALIDATION_ERROR` - Invalid input data
- `UNAUTHORIZED` - Missing or invalid token
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource not found
- `RATE_LIMIT_EXCEEDED` - Too many requests
- `SUBSCRIBER_LIMIT_REACHED` - Channel at capacity
- `CHANNEL_LIMIT_REACHED` - User at channel limit for tier

---

**Next Steps**: Review [Implementation Roadmap](./implementation-roadmap.md) for development plan
