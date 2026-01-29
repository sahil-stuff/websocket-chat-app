# Content Moderation - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication. Moderator endpoints require `moderator` or `admin` role.

## Report Endpoints

### Submit Report

```http
POST /api/moderation/reports
```

**Request Body:**
```json
{
  "contentType": "message",
  "contentId": "65a1b2c3d4e5f6g7h8i9j0k1",
  "reason": "spam",
  "description": "This message contains spam links"
}
```

**Response:** `201 Created`

### List Reports (Moderators Only)

```http
GET /api/moderation/reports
```

**Query Parameters:**
- `status` - Filter by status
- `priority` - Filter by priority
- `page`, `limit` - Pagination

**Response:** `200 OK`

### Get Report Details

```http
GET /api/moderation/reports/:id
```

**Response:** `200 OK`

### Update Report Status

```http
PATCH /api/moderation/reports/:id
```

**Request Body:**
```json
{
  "status": "resolved",
  "action": "deleted",
  "reviewNotes": "Content removed for violating community guidelines"
}
```

**Response:** `200 OK`

### Take Action on Report

```http
POST /api/moderation/reports/:id/action
```

**Request Body:**
```json
{
  "action": "suspend",
  "duration": 1440,
  "reason": "Repeated spam violations"
}
```

**Response:** `200 OK`

---

## Moderation Rule Endpoints

### Create Rule

```http
POST /api/moderation/rules
```

**Request Body:**
```json
{
  "name": "Auto-delete spam",
  "trigger": "message",
  "conditions": [
    {
      "type": "score_above",
      "field": "spam_score",
      "threshold": 0.9
    }
  ],
  "action": "delete",
  "notifyUser": false
}
```

**Response:** `201 Created`

### List Rules

```http
GET /api/moderation/rules
```

**Response:** `200 OK`

### Update Rule

```http
PATCH /api/moderation/rules/:id
```

**Response:** `200 OK`

### Delete Rule

```http
DELETE /api/moderation/rules/:id
```

**Response:** `200 OK`

---

## Moderation Queue Endpoints

### Get Queue

```http
GET /api/moderation/queue
```

**Query Parameters:**
- `status` - Filter by status
- `priority` - Filter by priority
- `detectionType` - Filter by type

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "contentType": "message",
        "detectionType": "spam",
        "confidence": 0.95,
        "priority": 4,
        "status": "pending",
        "createdAt": "2025-01-29T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 125
    }
  }
}
```

### Approve Content

```http
POST /api/moderation/queue/:id/approve
```

**Request Body:**
```json
{
  "reviewNotes": "False positive, content is acceptable"
}
```

**Response:** `200 OK`

### Reject Content

```http
POST /api/moderation/queue/:id/reject
```

**Request Body:**
```json
{
  "action": "delete",
  "reviewNotes": "Confirmed spam, content removed"
}
```

**Response:** `200 OK`

---

## User Action Endpoints

### Get User Violations

```http
GET /api/moderation/users/:id/violations
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "violationType": "spam",
      "severity": "medium",
      "action": "warned",
      "actionReason": "Posting spam links",
      "isActive": true,
      "createdAt": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

### Warn User

```http
POST /api/moderation/users/:id/warn
```

**Request Body:**
```json
{
  "reason": "Posting inappropriate content",
  "violationType": "harassment"
}
```

**Response:** `200 OK`

### Mute User

```http
POST /api/moderation/users/:id/mute
```

**Request Body:**
```json
{
  "duration": 60,
  "reason": "Spamming chat"
}
```

**Response:** `200 OK`

### Suspend User

```http
POST /api/moderation/users/:id/suspend
```

**Request Body:**
```json
{
  "duration": 1440,
  "reason": "Repeated violations of community guidelines"
}
```

**Response:** `200 OK`

### Ban User

```http
POST /api/moderation/users/:id/ban
```

**Request Body:**
```json
{
  "reason": "Severe violation - hate speech",
  "permanent": true
}
```

**Response:** `200 OK`

---

## Audit Log Endpoints

### Get Audit Logs

```http
GET /api/moderation/audit-logs
```

**Query Parameters:**
- `moderator` - Filter by moderator
- `targetUser` - Filter by target user
- `action` - Filter by action
- `startDate`, `endDate` - Date range

**Response:** `200 OK`

### Get Moderation Stats

```http
GET /api/moderation/stats
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "totalReports": 1250,
    "resolvedReports": 1100,
    "pendingReports": 150,
    "actionsTaken": {
      "warned": 450,
      "deleted": 300,
      "muted": 150,
      "suspended": 75,
      "banned": 25
    },
    "topViolations": [
      { "type": "spam", "count": 500 },
      { "type": "harassment", "count": 300 }
    ]
  }
}
```

---

## Content Analysis Endpoints

### Analyze Text

```http
POST /api/moderation/analyze/text
```

**Request Body:**
```json
{
  "content": "This is a test message"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "flagged": false,
    "categories": {
      "spam": false,
      "hate_speech": false,
      "harassment": false,
      "violence": false,
      "sexual_content": false
    },
    "scores": {
      "spam": 0.05,
      "hate_speech": 0.01,
      "harassment": 0.02
    },
    "action": "allow"
  }
}
```

### Analyze Image

```http
POST /api/moderation/analyze/image
```

**Request Body:**
```json
{
  "imageUrl": "https://example.com/image.jpg"
}
```

**Response:** `200 OK`

---

## Rate Limits

| Tier | Reports/day | Auto-moderation | Manual Review |
|------|-------------|-----------------|---------------|
| Free | 10 | Basic | No |
| Pro | 50 | Advanced | Yes |
| Business | Unlimited | Advanced | Yes |

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_PERMISSIONS",
    "message": "Moderator role required"
  }
}
```

---

**Next Steps**: Review [Moderation Guidelines](./guidelines.md) for best practices
