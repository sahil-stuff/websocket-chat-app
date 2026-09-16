# Integrations & API Platform - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication or API key:

```
Authorization: Bearer <jwt_token>
# OR
X-API-Key: <api_key>
```

## Webhook Endpoints

### Create Webhook

```http
POST /api/webhooks
```

**Request Body:**
```json
{
  "url": "https://example.com/webhook",
  "events": ["message.created", "user.joined"],
  "secret": "your_webhook_secret",
  "description": "Production webhook"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "url": "https://example.com/webhook",
    "events": ["message.created", "user.joined"],
    "isActive": true,
    "createdAt": "2025-01-29T10:00:00.000Z"
  }
}
```

### List Webhooks

```http
GET /api/webhooks
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "url": "https://example.com/webhook",
      "events": ["message.created"],
      "isActive": true,
      "totalDeliveries": 1250,
      "successRate": 98.5,
      "lastDeliveryAt": "2025-01-29T09:00:00.000Z"
    }
  ]
}
```

### Get Webhook Deliveries

```http
GET /api/webhooks/:id/deliveries
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 50)
- `status` - Filter by status: `success`, `failed`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "deliveries": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "event": "message.created",
        "status": "success",
        "statusCode": 200,
        "latency": 125,
        "createdAt": "2025-01-29T09:00:00.000Z"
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

### Update Webhook

```http
PATCH /api/webhooks/:id
```

**Request Body:**
```json
{
  "events": ["message.created", "message.updated"],
  "isActive": true
}
```

**Response:** `200 OK`

### Delete Webhook

```http
DELETE /api/webhooks/:id
```

**Response:** `200 OK`

### Retry Failed Delivery

```http
POST /api/webhooks/deliveries/:id/retry
```

**Response:** `200 OK`

---

## OAuth Endpoints

### Register OAuth App

```http
POST /api/oauth/apps
```

**Request Body:**
```json
{
  "name": "My Integration App",
  "description": "Integrates with your chat platform",
  "website": "https://myapp.com",
  "redirectUris": ["https://myapp.com/oauth/callback"],
  "scopes": ["read:messages", "write:messages"]
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "My Integration App",
    "clientId": "app_1234567890abcdef",
    "clientSecret": "secret_abcdefghijklmnop",
    "redirectUris": ["https://myapp.com/oauth/callback"],
    "scopes": ["read:messages", "write:messages"]
  }
}
```

### List OAuth Apps

```http
GET /api/oauth/apps
```

**Response:** `200 OK`

### Get OAuth App

```http
GET /api/oauth/apps/:id
```

**Response:** `200 OK`

### Update OAuth App

```http
PATCH /api/oauth/apps/:id
```

**Response:** `200 OK`

### Delete OAuth App

```http
DELETE /api/oauth/apps/:id
```

**Response:** `200 OK`

### Authorize App (User Flow)

```http
GET /oauth/authorize
```

**Query Parameters:**
- `client_id` - App client ID (required)
- `redirect_uri` - Callback URL (required)
- `scope` - Requested scopes (required)
- `state` - CSRF token (required)
- `response_type` - Must be `code`

**Response:** Redirects to authorization page

### Exchange Code for Token

```http
POST /oauth/token
```

**Request Body:**
```json
{
  "grant_type": "authorization_code",
  "code": "auth_code_here",
  "client_id": "app_1234567890abcdef",
  "client_secret": "secret_abcdefghijklmnop",
  "redirect_uri": "https://myapp.com/oauth/callback"
}
```

**Response:** `200 OK`
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "refresh_token_here",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "read:messages write:messages"
}
```

### Refresh Access Token

```http
POST /oauth/token
```

**Request Body:**
```json
{
  "grant_type": "refresh_token",
  "refresh_token": "refresh_token_here",
  "client_id": "app_1234567890abcdef",
  "client_secret": "secret_abcdefghijklmnop"
}
```

**Response:** `200 OK`

### Revoke Token

```http
POST /oauth/revoke
```

**Request Body:**
```json
{
  "token": "access_token_or_refresh_token",
  "client_id": "app_1234567890abcdef",
  "client_secret": "secret_abcdefghijklmnop"
}
```

**Response:** `200 OK`

---

## Integration Endpoints

### List Available Integrations

```http
GET /api/integrations
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "name": "slack",
      "displayName": "Slack",
      "description": "Connect with Slack workspaces",
      "icon": "https://example.com/slack-icon.png",
      "isConnected": false
    },
    {
      "name": "zapier",
      "displayName": "Zapier",
      "description": "Automate workflows with Zapier",
      "icon": "https://example.com/zapier-icon.png",
      "isConnected": true
    }
  ]
}
```

### Connect Integration

```http
POST /api/integrations/:name/connect
```

**Request Body:**
```json
{
  "credentials": {
    "apiKey": "slack_api_key_here",
    "workspaceId": "T1234567890"
  },
  "settings": {
    "defaultChannel": "#general"
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "slack",
    "isActive": true,
    "lastSyncAt": null,
    "createdAt": "2025-01-29T10:00:00.000Z"
  }
}
```

### Disconnect Integration

```http
DELETE /api/integrations/:name
```

**Response:** `200 OK`

### Sync Integration

```http
POST /api/integrations/:name/sync
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Sync started",
  "data": {
    "syncStatus": "syncing",
    "lastSyncAt": "2025-01-29T10:00:00.000Z"
  }
}
```

### Test Integration Connection

```http
POST /api/integrations/:name/test
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Connection successful",
  "data": {
    "connected": true,
    "details": {
      "workspace": "My Workspace",
      "user": "john@example.com"
    }
  }
}
```

---

## API Key Endpoints

### Create API Key

```http
POST /api/api-keys
```

**Request Body:**
```json
{
  "name": "Production API Key",
  "scopes": ["read:messages", "write:messages"],
  "rateLimit": 10000,
  "expiresAt": "2026-01-29T00:00:00.000Z"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Production API Key",
    "apiKey": "demo_key_1234567890abcdefghijklmnopqrstuvwxyz",
    "prefix": "demo_key_",
    "scopes": ["read:messages", "write:messages"],
    "rateLimit": 10000,
    "createdAt": "2025-01-29T10:00:00.000Z"
  },
  "warning": "Save this API key securely. It won't be shown again."
}
```

### List API Keys

```http
GET /api/api-keys
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Production API Key",
      "prefix": "demo_key_",
      "scopes": ["read:messages", "write:messages"],
      "isActive": true,
      "usageCount": 15000,
      "lastUsedAt": "2025-01-29T09:00:00.000Z",
      "createdAt": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

### Revoke API Key

```http
DELETE /api/api-keys/:id
```

**Response:** `200 OK`

### Get API Key Usage

```http
GET /api/api-keys/:id/usage
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d` (default: `30d`)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "totalRequests": 15000,
    "requestsByDay": [
      { "date": "2025-01-22", "count": 500 },
      { "date": "2025-01-23", "count": 550 }
    ],
    "requestsByEndpoint": {
      "/api/messages": 8000,
      "/api/users": 5000,
      "/api/channels": 2000
    },
    "rateLimit": 10000,
    "remaining": 5000
  }
}
```

---

## Marketplace Endpoints

### Browse Marketplace Apps

```http
GET /api/marketplace/apps
```

**Query Parameters:**
- `category` - Filter by category
- `sort` - Sort by: `popular`, `rating`, `recent`
- `page` - Page number
- `limit` - Items per page

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "apps": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "name": "Task Manager",
        "description": "Manage tasks directly in chat",
        "icon": "https://example.com/icon.png",
        "category": "productivity",
        "rating": 4.5,
        "reviewCount": 125,
        "totalInstalls": 5000,
        "pricing": {
          "model": "free"
        }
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

### Get App Details

```http
GET /api/marketplace/apps/:id
```

**Response:** `200 OK`

### Install App

```http
POST /api/marketplace/apps/:id/install
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "App installed successfully",
  "data": {
    "appId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "installedAt": "2025-01-29T10:00:00.000Z"
  }
}
```

### Uninstall App

```http
DELETE /api/marketplace/apps/:id
```

**Response:** `200 OK`

### Submit Review

```http
POST /api/marketplace/apps/:id/reviews
```

**Request Body:**
```json
{
  "rating": 5,
  "comment": "Great app! Very useful."
}
```

**Response:** `201 Created`

---

## Webhook Event Payloads

### message.created

```json
{
  "event": "message.created",
  "timestamp": "2025-01-29T12:00:00Z",
  "data": {
    "messageId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "chatId": "65a1b2c3d4e5f6g7h8i9j0k2",
    "sender": {
      "id": "65a1b2c3d4e5f6g7h8i9j0k3",
      "name": "John Doe",
      "handle": "johndoe"
    },
    "content": "Hello, world!",
    "type": "text",
    "createdAt": "2025-01-29T12:00:00Z"
  }
}
```

### user.joined

```json
{
  "event": "user.joined",
  "timestamp": "2025-01-29T12:00:00Z",
  "data": {
    "userId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "chatId": "65a1b2c3d4e5f6g7h8i9j0k2",
    "user": {
      "id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Jane Smith",
      "handle": "janesmith"
    }
  }
}
```

---

## Rate Limits

| Tier | Webhooks | API Calls | OAuth Apps |
|------|----------|-----------|------------|
| Free | 5 | 1,000/day | 1 |
| Pro | 20 | 10,000/day | 5 |
| Business | Unlimited | 100,000/day | 20 |
| Enterprise | Unlimited | Custom | Unlimited |

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "WEBHOOK_LIMIT_EXCEEDED",
    "message": "Webhook limit reached for your tier",
    "details": {
      "current": 5,
      "limit": 5
    }
  }
}
```

### Error Codes

- `WEBHOOK_LIMIT_EXCEEDED` - Too many webhooks
- `INVALID_REDIRECT_URI` - OAuth redirect URI not registered
- `INVALID_CLIENT_CREDENTIALS` - Invalid client ID or secret
- `RATE_LIMIT_EXCEEDED` - API rate limit exceeded
- `INVALID_SCOPE` - Requested scope not available
- `TOKEN_EXPIRED` - Access token expired
- `TOKEN_REVOKED` - Token has been revoked

---

**Next Steps**: Review [Developer Documentation](./developer-docs.md) for integration guides
