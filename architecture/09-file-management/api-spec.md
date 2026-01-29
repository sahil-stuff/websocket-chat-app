# File Management & Storage - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token.

## File Endpoints

### Get Upload URL

```http
POST /api/files/upload-url
```

**Request Body:**
```json
{
  "fileName": "document.pdf",
  "fileType": "application/pdf",
  "fileSize": 1048576,
  "folderId": "65a1b2c3d4e5f6g7h8i9j0k1"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://s3.amazonaws.com/...",
    "key": "user123/1706529600000_document.pdf",
    "fileId": "65a1b2c3d4e5f6g7h8i9j0k2"
  }
}
```

### Complete Upload

```http
POST /api/files/:id/complete
```

**Response:** `200 OK`

### List Files

```http
GET /api/files
```

**Query Parameters:**
- `folderId` - Filter by folder
- `type` - Filter by MIME type
- `page`, `limit` - Pagination

**Response:** `200 OK`

### Get File

```http
GET /api/files/:id
```

**Response:** `200 OK`

### Download File

```http
GET /api/files/:id/download
```

**Response:** `302 Redirect` to signed URL

### Update File

```http
PATCH /api/files/:id
```

**Request Body:**
```json
{
  "name": "new-name.pdf",
  "tags": ["important", "2025"]
}
```

**Response:** `200 OK`

### Delete File

```http
DELETE /api/files/:id
```

**Response:** `200 OK`

### Get File Preview

```http
GET /api/files/:id/preview
```

**Response:** `200 OK` (Image or redirect)

---

## Version Endpoints

### List Versions

```http
GET /api/files/:id/versions
```

**Response:** `200 OK`

### Upload New Version

```http
POST /api/files/:id/versions
```

**Response:** `201 Created`

### Restore Version

```http
POST /api/files/:id/restore/:versionId
```

**Response:** `200 OK`

---

## Folder Endpoints

### Create Folder

```http
POST /api/folders
```

**Request Body:**
```json
{
  "name": "Documents",
  "parentId": null
}
```

**Response:** `201 Created`

### List Folders

```http
GET /api/folders
```

**Response:** `200 OK`

### Get Folder Contents

```http
GET /api/folders/:id
```

**Response:** `200 OK`

### Update Folder

```http
PATCH /api/folders/:id
```

**Response:** `200 OK`

### Delete Folder

```http
DELETE /api/folders/:id
```

**Response:** `200 OK`

### Move Folder

```http
POST /api/folders/:id/move
```

**Request Body:**
```json
{
  "parentId": "65a1b2c3d4e5f6g7h8i9j0k1"
}
```

**Response:** `200 OK`

---

## Sharing Endpoints

### Share File

```http
POST /api/files/:id/share
```

**Request Body:**
```json
{
  "userIds": ["65a1b2c3d4e5f6g7h8i9j0k1"],
  "permission": "view"
}
```

**Response:** `200 OK`

### Generate Share Link

```http
POST /api/files/:id/share-link
```

**Request Body:**
```json
{
  "expiresAt": "2025-02-28T00:00:00.000Z",
  "password": "optional_password",
  "maxDownloads": 10
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "shareUrl": "https://app.com/share/abc123def456",
    "token": "abc123def456",
    "expiresAt": "2025-02-28T00:00:00.000Z"
  }
}
```

### Unshare File

```http
DELETE /api/files/:id/share/:userId
```

**Response:** `200 OK`

### Get Shared Files

```http
GET /api/files/shared-with-me
```

**Response:** `200 OK`

---

## Search Endpoints

### Search Files

```http
GET /api/files/search
```

**Query Parameters:**
- `q` - Search query (required)
- `type` - Filter by MIME type
- `folderId` - Filter by folder
- `tags` - Filter by tags

**Response:** `200 OK`

---

## Analytics Endpoints

### Get Storage Analytics

```http
GET /api/files/analytics
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "totalSize": 524288000,
    "totalFiles": 1250,
    "storageLimit": 1073741824,
    "usagePercentage": 48.8,
    "byType": {
      "images": { "count": 500, "size": 262144000 },
      "documents": { "count": 400, "size": 209715200 },
      "videos": { "count": 50, "size": 52428800 }
    },
    "largestFiles": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "name": "video.mp4",
        "size": 52428800,
        "sizeFormatted": "50 MB"
      }
    ]
  }
}
```

### Get File Usage

```http
GET /api/files/analytics/usage
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d`

**Response:** `200 OK`

---

## Rate Limits

| Tier | Storage | File Size | Versions | Sharing |
|------|---------|-----------|----------|---------|
| Free | 1 GB | 10 MB | 0 | No |
| Pro | 100 GB | 100 MB | 10 | Yes |
| Business | 1 TB | 1 GB | Unlimited | Yes |
| Enterprise | Unlimited | Custom | Unlimited | Yes |

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "STORAGE_QUOTA_EXCEEDED",
    "message": "Storage limit reached. Upgrade to add more files.",
    "details": {
      "used": 1073741824,
      "limit": 1073741824
    }
  }
}
```

---

**Next Steps**: Review [Storage Guide](./storage-guide.md) for best practices
