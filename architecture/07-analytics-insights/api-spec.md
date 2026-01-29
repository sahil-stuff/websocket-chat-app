# Analytics & Insights - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token.

## Event Tracking Endpoints

### Track Event

```http
POST /api/analytics/events
```

**Request Body:**
```json
{
  "event": "message_sent",
  "properties": {
    "chatId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "messageType": "text",
    "length": 125
  }
}
```

**Response:** `201 Created`

### Batch Track Events

```http
POST /api/analytics/events/batch
```

**Request Body:**
```json
{
  "events": [
    {
      "event": "page_view",
      "properties": { "page": "/dashboard" },
      "timestamp": "2025-01-29T10:00:00Z"
    },
    {
      "event": "button_click",
      "properties": { "button": "send_message" },
      "timestamp": "2025-01-29T10:01:00Z"
    }
  ]
}
```

**Response:** `201 Created`

---

## Metrics Endpoints

### Get Metric

```http
GET /api/analytics/metrics/:name
```

**Query Parameters:**
- `timeRange` - `1h`, `24h`, `7d`, `30d`, `90d`
- `filters` - JSON string of filters

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "metric": "active_users",
    "value": 1250,
    "change": 12.5,
    "trend": "up",
    "timeRange": "7d"
  }
}
```

### List Metrics

```http
GET /api/analytics/metrics
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "name": "active_users",
      "displayName": "Active Users",
      "category": "engagement",
      "format": "number"
    }
  ]
}
```

### Compare Metrics

```http
GET /api/analytics/metrics/compare
```

**Query Parameters:**
- `metrics` - Comma-separated metric names
- `timeRange` - Time range
- `compareWith` - `previous_period`, `previous_year`

**Response:** `200 OK`

---

## Dashboard Endpoints

### Create Dashboard

```http
POST /api/analytics/dashboards
```

**Request Body:**
```json
{
  "name": "Executive Dashboard",
  "description": "High-level KPIs",
  "widgets": [
    {
      "type": "metric",
      "title": "Active Users",
      "metric": "active_users",
      "visualization": "number",
      "timeRange": "24h",
      "position": { "x": 0, "y": 0, "w": 3, "h": 2 }
    }
  ]
}
```

**Response:** `201 Created`

### List Dashboards

```http
GET /api/analytics/dashboards
```

**Response:** `200 OK`

### Get Dashboard

```http
GET /api/analytics/dashboards/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Executive Dashboard",
    "widgets": [
      {
        "type": "metric",
        "title": "Active Users",
        "value": 1250,
        "change": 12.5
      }
    ],
    "lastUpdated": "2025-01-29T10:00:00.000Z"
  }
}
```

### Update Dashboard

```http
PATCH /api/analytics/dashboards/:id
```

**Response:** `200 OK`

### Delete Dashboard

```http
DELETE /api/analytics/dashboards/:id
```

**Response:** `200 OK`

### Share Dashboard

```http
POST /api/analytics/dashboards/:id/share
```

**Request Body:**
```json
{
  "userIds": ["65a1b2c3d4e5f6g7h8i9j0k2"],
  "permission": "view"
}
```

**Response:** `200 OK`

---

## Report Endpoints

### Create Report

```http
POST /api/analytics/reports
```

**Request Body:**
```json
{
  "name": "Weekly Summary",
  "type": "weekly",
  "metrics": ["active_users", "messages_sent", "calls_made"],
  "recipients": ["admin@example.com"],
  "schedule": "0 9 * * 1",
  "format": "pdf"
}
```

**Response:** `201 Created`

### List Reports

```http
GET /api/analytics/reports
```

**Response:** `200 OK`

### Run Report

```http
POST /api/analytics/reports/:id/run
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Report generation started",
  "data": {
    "reportId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "status": "generating"
  }
}
```

### Download Report

```http
GET /api/analytics/reports/:id/download
```

**Response:** `200 OK` (File download)

---

## A/B Testing Endpoints

### Create A/B Test

```http
POST /api/analytics/ab-tests
```

**Request Body:**
```json
{
  "name": "New Button Color",
  "description": "Test blue vs green button",
  "feature": "send_button_color",
  "variants": [
    { "name": "control", "weight": 50, "config": { "color": "blue" } },
    { "name": "variant", "weight": 50, "config": { "color": "green" } }
  ],
  "successMetric": "button_clicks",
  "targetPercentage": 50
}
```

**Response:** `201 Created`

### List A/B Tests

```http
GET /api/analytics/ab-tests
```

**Response:** `200 OK`

### Get A/B Test

```http
GET /api/analytics/ab-tests/:id
```

**Response:** `200 OK`

### Start A/B Test

```http
POST /api/analytics/ab-tests/:id/start
```

**Response:** `200 OK`

### Stop A/B Test

```http
POST /api/analytics/ab-tests/:id/stop
```

**Response:** `200 OK`

### Get A/B Test Results

```http
GET /api/analytics/ab-tests/:id/results
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "testId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "status": "completed",
    "variants": [
      {
        "name": "control",
        "participants": 500,
        "conversions": 125,
        "conversionRate": 25.0
      },
      {
        "name": "variant",
        "participants": 500,
        "conversions": 150,
        "conversionRate": 30.0
      }
    ],
    "winner": "variant",
    "confidence": 95.5,
    "improvement": 20.0
  }
}
```

---

## Export Endpoints

### Export Data

```http
POST /api/analytics/export
```

**Request Body:**
```json
{
  "type": "events",
  "filters": {
    "event": "message_sent",
    "dateRange": {
      "start": "2025-01-01",
      "end": "2025-01-31"
    }
  },
  "format": "csv"
}
```

**Response:** `202 Accepted`
```json
{
  "success": true,
  "message": "Export started",
  "data": {
    "exportId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "status": "processing"
  }
}
```

### Download Export

```http
GET /api/analytics/export/:id
```

**Response:** `200 OK` (File download)

---

## WebSocket Events

### Subscribe to Dashboard Updates

```javascript
socket.emit('analytics:dashboard:subscribe', {
  dashboardId: '65a1b2c3d4e5f6g7h8i9j0k1'
});
```

### Dashboard Updated

```javascript
socket.on('analytics:dashboard:updated', (data) => {
  // data = { dashboardId, widgets: [...] }
});
```

### Real-time Metric Update

```javascript
socket.on('analytics:metric:updated', (data) => {
  // data = { metric: 'active_users', value: 1250 }
});
```

---

## Rate Limits

| Tier | Events/day | Dashboards | Reports | A/B Tests |
|------|------------|------------|---------|-----------|
| Free | 10,000 | 1 | 0 | 0 |
| Pro | 100,000 | 3 | 5 | 2 |
| Business | 1,000,000 | Unlimited | Unlimited | 10 |
| Enterprise | Unlimited | Unlimited | Unlimited | Unlimited |

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "ANALYTICS_LIMIT_EXCEEDED",
    "message": "Daily event limit reached",
    "details": {
      "used": 10000,
      "limit": 10000
    }
  }
}
```

---

**Next Steps**: Review [Metrics Glossary](./metrics-glossary.md) for metric definitions
