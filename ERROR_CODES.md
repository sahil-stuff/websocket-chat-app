# API Error Code System

This document defines standardized error codes for the WebSocket Chat Application API.

## Overview

All API responses should follow the standardized format:

**Success:**
```json
{
  "success": true,
  "data": { ...actual response data... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Human-readable error message",
  "code": "ERROR_CODE"
}
```

---

## Authentication Error Codes (AUTH_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `AUTH_FAILED` | 401 | General authentication failure | "Authentication failed" |
| `AUTH_NO_TOKEN` | 401 | No token provided in request | "Access token required" |
| `AUTH_INVALID_TOKEN` | 403 | Token is malformed or invalid | "Invalid or expired token" |
| `AUTH_TOKEN_EXPIRED` | 403 | JWT token has expired | "Token has expired, please log in again" |
| `AUTH_INVALID_CREDENTIALS` | 401 | Wrong email/password combination | "Invalid credentials" |
| `AUTH_UNAUTHORIZED` | 403 | User lacks permission for this action | "You are not authorized to perform this action" |

---

## User Error Codes (USER_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `USER_NOT_FOUND` | 404 | User does not exist in database | "User not found" |
| `USER_ALREADY_EXISTS` | 409 | User with email/handle already exists | "Email already registered" |
| `USER_EMAIL_EXISTS` | 409 | Email is already in use | "Email is already registered" |
| `USER_HANDLE_EXISTS` | 409 | Username is already taken | "Username already taken" |
| `USER_NOT_AUTHENTICATED` | 401 | User session invalid or expired | "User not authenticated" |
| `USER_BLOCKED` | 403 | User is blocked by recipient | "Cannot send message - you are blocked by this user" |
| `USER_BLOCKING` | 403 | User has blocked the recipient | "Cannot send message to blocked user" |

---

## Validation Error Codes (VALIDATION_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `VALIDATION_ERROR` | 400 | General validation failure | "Validation failed" |
| `VALIDATION_MISSING_FIELD` | 400 | Required field is missing | "All fields required" |
| `VALIDATION_INVALID_FORMAT` | 400 | Field format is incorrect | "Invalid email format" |
| `VALIDATION_INVALID_EMAIL` | 400 | Email format or domain invalid | "Email domain does not exist" |
| `VALIDATION_PASSWORD_TOO_SHORT` | 400 | Password doesn't meet min length | "Password must be at least 6 characters" |
| `VALIDATION_INVALID_LENGTH` | 400 | Field length out of range | "Security question answers must be at least 2 characters long" |

---

## Resource Error Codes (RESOURCE_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `RESOURCE_NOT_FOUND` | 404 | Generic resource not found | "Resource not found" |
| `RESOURCE_MESSAGE_NOT_FOUND` | 404 | Message doesn't exist | "Message not found" |
| `RESOURCE_CHAT_NOT_FOUND` | 404 | Chat doesn't exist | "Chat not found" |
| `RESOURCE_GROUP_NOT_FOUND` | 404 | Group doesn't exist | "Group not found" |
| `RESOURCE_POST_NOT_FOUND` | 404 | Post doesn't exist | "Post not found" |
| `RESOURCE_STORY_NOT_FOUND` | 404 | Story doesn't exist | "Story not found" |
| `RESOURCE_COMMUNITY_NOT_FOUND` | 404 | Community doesn't exist | "Community not found" |
| `RESOURCE_VLOG_NOT_FOUND` | 404 | Vlog doesn't exist | "Vlog not found" |
| `RESOURCE_EVENT_NOT_FOUND` | 404 | Event doesn't exist | "Event not found" |
| `RESOURCE_CHANNEL_NOT_FOUND` | 404 | Voice channel doesn't exist | "Voice channel not found" |

---

## Permission Error Codes (PERMISSION_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `PERMISSION_DENIED` | 403 | User lacks permission | "Permission denied" |
| `PERMISSION_NOT_OWNER` | 403 | Only owner can perform action | "Not authorized to delete this post" |
| `PERMISSION_NOT_ADMIN` | 403 | Admin-only action | "Only admin can add members" |
| `PERMISSION_NOT_MEMBER` | 403 | Must be member to access | "Not a group member" |
| `PERMISSION_ALREADY_MEMBER` | 400 | User is already a member | "Already a member" |

---

## File Upload Error Codes (UPLOAD_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `UPLOAD_NO_FILE` | 400 | No file provided in request | "No file uploaded" |
| `UPLOAD_INVALID_TYPE` | 400 | File type not allowed | "Only audio files are allowed" |
| `UPLOAD_TOO_LARGE` | 400 | File exceeds size limit | "File size exceeds 10MB limit" |
| `UPLOAD_FAILED` | 500 | Upload processing failed | "Error uploading file" |

---

## State/Business Logic Error Codes (STATE_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `STATE_ALREADY_EXISTS` | 400 | Resource already in desired state | "Friend request already exists" |
| `STATE_ALREADY_FRIENDS` | 400 | Users are already friends | "Already friends" |
| `STATE_CANNOT_SELF_ACTION` | 400 | Cannot perform action on self | "Cannot send friend request to yourself" |
| `STATE_CHANNEL_FULL` | 400 | Voice channel at capacity | "Voice channel is full" |
| `STATE_CHANNEL_INACTIVE` | 400 | Voice channel not active | "Voice channel is not active" |
| `STATE_INCORRECT_PASSWORD` | 401 | Current password is wrong | "Incorrect password" |
| `STATE_SECURITY_ANSWERS_WRONG` | 401 | Security question answers incorrect | "Security answers are incorrect" |

---

## Server Error Codes (SERVER_*)

| Code | HTTP Status | Description | Example Message |
|------|-------------|-------------|-----------------|
| `SERVER_ERROR` | 500 | General server error | "An error occurred" |
| `SERVER_DATABASE_ERROR` | 500 | Database operation failed | "Database error occurred" |
| `SERVER_SAVE_FAILED` | 500 | Failed to save to database | "Failed to save data" |
| `SERVER_UPDATE_FAILED` | 500 | Failed to update resource | "Failed to update profile" |
| `SERVER_DELETE_FAILED` | 500 | Failed to delete resource | "Failed to delete account" |

---

## Usage Examples

### Before (Current - Inconsistent)
```javascript
// Various inconsistent formats:
res.status(404).json({ success: false, message: 'User not found' });
res.json({ success: false, error: 'Message not found' });
res.status(401).json({ success: false, message: 'Invalid or expired token' });
```

### After (Standardized with Error Codes)
```javascript
// Consistent format with error codes:
res.status(404).json({ 
  success: false, 
  error: 'User not found',
  code: 'USER_NOT_FOUND'
});

res.status(404).json({ 
  success: false, 
  error: 'Message not found',
  code: 'RESOURCE_MESSAGE_NOT_FOUND'
});

res.status(403).json({ 
  success: false, 
  error: 'Invalid or expired token',
  code: 'AUTH_INVALID_TOKEN'
});
```

---

## Frontend Error Handling

With standardized error codes, frontend can handle errors programmatically:

```javascript
try {
  const response = await api.post('/friend-request/send', { to: userHandle });
  // Handle success
} catch (error) {
  const { code, error: message } = error.response.data;
  
  switch(code) {
    case 'STATE_ALREADY_FRIENDS':
      showNotification('You are already friends with this user', 'info');
      break;
    case 'USER_NOT_FOUND':
      showNotification('User not found', 'error');
      break;
    case 'AUTH_INVALID_TOKEN':
      // Token expired - redirect to login
      logout();
      navigate('/login');
      break;
    default:
      showNotification(message || 'An error occurred', 'error');
  }
}
```

---

## Implementation Helper

Create a helper function in backend to standardize error responses:

```javascript
// utils/responseHelpers.js

/**
 * Send standardized success response
 */
function sendSuccess(res, data = {}, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data
  });
}

/**
 * Send standardized error response
 */
function sendError(res, message, code, statusCode = 400) {
  return res.status(statusCode).json({
    success: false,
    error: message,
    code
  });
}

module.exports = { sendSuccess, sendError };
```

**Usage:**
```javascript
const { sendSuccess, sendError } = require('./utils/responseHelpers');

// Success response
sendSuccess(res, { user: userData });

// Error response
sendError(res, 'User not found', 'USER_NOT_FOUND', 404);
```

---

## Notes

- All error codes are UPPERCASE with underscores
- Error codes are grouped by prefix for easy categorization
- HTTP status codes should match the error severity:
  - 400: Client errors (bad request, validation)
  - 401: Unauthorized (authentication required)
  - 403: Forbidden (authenticated but lacks permission)
  - 404: Not found
  - 409: Conflict (resource already exists)
  - 500: Server errors

---

**Last Updated:** January 14, 2026  
**Status:** Documentation Complete - Implementation Pending
