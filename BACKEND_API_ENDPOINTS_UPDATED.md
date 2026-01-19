# Backend API Endpoints - Complete Reference

**Last Updated:** January 16, 2026  
**Total Endpoints:** 83  
**Base URL (Dev):** `http://localhost:4000`  
**API Prefix:** `/api`

---

## 📊 Summary Statistics

- **Total Endpoints**: 83
- **Authentication Required**: 64 endpoints (77%)
- **Optional Authentication**: 9 endpoints (11%)
- **Public Access**: 10 endpoints (12%)
- **Rate Limited**: 6 endpoints

### Endpoints by Category:
| Category | Count |
|----------|-------|
| Authentication | 10 |
| User Management | 13 |
| Chat Management | 14 |
| Messages | 13 |
| Stories | 13 |
| Communities | 9 |
| Location | 9 |
| System | 2 |

---

## 📑 Table of Contents

1. [Authentication Endpoints](#1-authentication-endpoints)
2. [User Endpoints](#2-user-endpoints)
3. [Chat Endpoints](#3-chat-endpoints)
4. [Message Endpoints](#4-message-endpoints)
5. [Story Endpoints](#5-story-endpoints)
6. [Community Endpoints](#6-community-endpoints)
7. [Location Endpoints](#7-location-endpoints)
8. [System Endpoints](#8-system-endpoints)

---

## 1. Authentication Endpoints

### 1.1 Register
- **Method:** `POST`
- **Path:** `/api/register`
- **Auth:** ❌ No
- **Rate Limited:** ✅ Yes
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "handle": "username",
    "name": "User Name",
    "dateOfBirth": "1990-01-01"
  }
  ```
- **Response:** User object with tokens

### 1.2 Login
- **Method:** `POST`
- **Path:** `/api/login`
- **Auth:** ❌ No
- **Rate Limited:** ✅ Yes
- **Body:**
  ```json
  {
    "identifier": "user@example.com",
    "password": "password123"
  }
  ```
- **Response:** User object with tokens

### 1.3 Logout
- **Method:** `POST`
- **Path:** `/api/logout`
- **Auth:** ✅ Yes

### 1.4 Refresh Token
- **Method:** `POST`
- **Path:** `/api/refresh`
- **Auth:** ❌ No
- **Body:**
  ```json
  {
    "refreshToken": "token_here"
  }
  ```

### 1.5 Request Password Reset
- **Method:** `POST`
- **Path:** `/api/password/reset-request`
- **Auth:** ❌ No
- **Rate Limited:** ✅ Yes
- **Body:**
  ```json
  {
    "email": "user@example.com"
  }
  ```

### 1.6 Reset Password
- **Method:** `POST`
- **Path:** `/api/password/reset`
- **Auth:** ❌ No
- **Rate Limited:** ✅ Yes
- **Body:**
  ```json
  {
    "token": "reset_token",
    "newPassword": "newpassword123"
  }
  ```

### 1.7 Change Password
- **Method:** `POST`
- **Path:** `/api/password/change`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "currentPassword": "oldpassword",
    "newPassword": "newpassword123"
  }
  ```

### 1.8 Verify Email
- **Method:** `GET`
- **Path:** `/api/verify/:token`
- **Auth:** ❌ No

### 1.9 Resend Verification
- **Method:** `POST`
- **Path:** `/api/verify/resend`
- **Auth:** ✅ Yes
- **Rate Limited:** ✅ Yes

### 1.10 Get Current User
- **Method:** `GET`
- **Path:** `/api/me`
- **Auth:** ✅ Yes

---

## 2. User Endpoints

### 2.1 Search Users
- **Method:** `GET`
- **Path:** `/api/users/search`
- **Auth:** 🔶 Optional
- **Query:** `?q=search_term`

### 2.2 Get User Profile
- **Method:** `GET`
- **Path:** `/api/users/:identifier`
- **Auth:** 🔶 Optional

### 2.3 Update Profile
- **Method:** `PATCH`
- **Path:** `/api/users/profile`
- **Auth:** ✅ Yes
- **Body:** (all optional)
  ```json
  {
    "name": "New Name",
    "bio": "Bio text",
    "avatar": "url",
    "coverPhoto": "url"
  }
  ```

### 2.4 Update Settings
- **Method:** `PATCH`
- **Path:** `/api/users/settings`
- **Auth:** ✅ Yes

### 2.5 Follow User
- **Method:** `POST`
- **Path:** `/api/users/:userId/follow`
- **Auth:** ✅ Yes

### 2.6 Unfollow User
- **Method:** `DELETE`
- **Path:** `/api/users/:userId/follow`
- **Auth:** ✅ Yes

### 2.7 Get Followers
- **Method:** `GET`
- **Path:** `/api/users/:userId/followers`
- **Auth:** 🔶 Optional

### 2.8 Get Following
- **Method:** `GET`
- **Path:** `/api/users/:userId/following`
- **Auth:** 🔶 Optional

### 2.9 Block User
- **Method:** `POST`
- **Path:** `/api/users/:userId/block`
- **Auth:** ✅ Yes

### 2.10 Unblock User
- **Method:** `DELETE`
- **Path:** `/api/users/:userId/block`
- **Auth:** ✅ Yes

### 2.11 Get User Stats
- **Method:** `GET`
- **Path:** `/api/users/:userId/stats`
- **Auth:** 🔶 Optional

### 2.12 Deactivate Account
- **Method:** `POST`
- **Path:** `/api/users/deactivate`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "password": "current_password"
  }
  ```

### 2.13 Delete Account
- **Method:** `DELETE`
- **Path:** `/api/users/account`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "password": "current_password",
    "confirmation": "DELETE"
  }
  ```

---

## 3. Chat Endpoints

### 3.1 Get All Chats
- **Method:** `GET`
- **Path:** `/api/chats`
- **Auth:** ✅ Yes

### 3.2 Search Chats
- **Method:** `GET`
- **Path:** `/api/chats/search`
- **Auth:** ✅ Yes
- **Query:** `?q=search_term`

### 3.3 Get Unread Count
- **Method:** `GET`
- **Path:** `/api/chats/unread/count`
- **Auth:** ✅ Yes

### 3.4 Get/Create Individual Chat
- **Method:** `POST`
- **Path:** `/api/chats/individual`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "userId": "user_id"
  }
  ```

### 3.5 Create Group Chat
- **Method:** `POST`
- **Path:** `/api/chats/group`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "name": "Group Name",
    "participants": ["userId1", "userId2"]
  }
  ```

### 3.6 Get Chat Details
- **Method:** `GET`
- **Path:** `/api/chats/:chatId`
- **Auth:** ✅ Yes

### 3.7 Update Chat
- **Method:** `PATCH`
- **Path:** `/api/chats/:chatId`
- **Auth:** ✅ Yes

### 3.8 Add Participants
- **Method:** `POST`
- **Path:** `/api/chats/:chatId/participants`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "userIds": ["userId1", "userId2"]
  }
  ```

### 3.9 Remove Participant
- **Method:** `DELETE`
- **Path:** `/api/chats/:chatId/participants/:userId`
- **Auth:** ✅ Yes

### 3.10 Mute Chat
- **Method:** `POST`
- **Path:** `/api/chats/:chatId/mute`
- **Auth:** ✅ Yes

### 3.11 Unmute Chat
- **Method:** `DELETE`
- **Path:** `/api/chats/:chatId/mute`
- **Auth:** ✅ Yes

### 3.12 Archive Chat
- **Method:** `POST`
- **Path:** `/api/chats/:chatId/archive`
- **Auth:** ✅ Yes

### 3.13 Mark Chat as Read
- **Method:** `POST`
- **Path:** `/api/chats/:chatId/read`
- **Auth:** ✅ Yes

### 3.14 Delete Chat
- **Method:** `DELETE`
- **Path:** `/api/chats/:chatId`
- **Auth:** ✅ Yes

---

## 4. Message Endpoints

### 4.1 Get Starred Messages
- **Method:** `GET`
- **Path:** `/api/messages/starred`
- **Auth:** ✅ Yes

### 4.2 Get Chat Messages
- **Method:** `GET`
- **Path:** `/api/messages/:chatId`
- **Auth:** ✅ Yes
- **Query:** `?page=1&limit=50`

### 4.3 Search Messages
- **Method:** `GET`
- **Path:** `/api/messages/:chatId/search`
- **Auth:** ✅ Yes
- **Query:** `?q=search_term`

### 4.4 Get Media Messages
- **Method:** `GET`
- **Path:** `/api/messages/:chatId/media`
- **Auth:** ✅ Yes

### 4.5 Send Message
- **Method:** `POST`
- **Path:** `/api/messages`
- **Auth:** ✅ Yes
- **Rate Limited:** ✅ Yes
- **Body:**
  ```json
  {
    "chatId": "chat_id",
    "content": "Message text",
    "type": "text"
  }
  ```

### 4.6 Edit Message
- **Method:** `PATCH`
- **Path:** `/api/messages/:messageId`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "content": "Updated text"
  }
  ```

### 4.7 Delete Message
- **Method:** `DELETE`
- **Path:** `/api/messages/:messageId`
- **Auth:** ✅ Yes

### 4.8 Add Reaction
- **Method:** `POST`
- **Path:** `/api/messages/:messageId/react`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "emoji": "👍"
  }
  ```

### 4.9 Remove Reaction
- **Method:** `DELETE`
- **Path:** `/api/messages/:messageId/react`
- **Auth:** ✅ Yes

### 4.10 Mark as Read
- **Method:** `POST`
- **Path:** `/api/messages/:messageId/read`
- **Auth:** ✅ Yes

### 4.11 Pin Message
- **Method:** `POST`
- **Path:** `/api/messages/:messageId/pin`
- **Auth:** ✅ Yes

### 4.12 Unpin Message
- **Method:** `DELETE`
- **Path:** `/api/messages/:messageId/pin`
- **Auth:** ✅ Yes

### 4.13 Star Message
- **Method:** `POST`
- **Path:** `/api/messages/:messageId/star`
- **Auth:** ✅ Yes

---

## 5. Story Endpoints

### 5.1 Get All Stories
- **Method:** `GET`
- **Path:** `/api/stories`
- **Auth:** 🔶 Optional

### 5.2 Get Friends' Stories
- **Method:** `GET`
- **Path:** `/api/stories/friends`
- **Auth:** ✅ Yes

### 5.3 Get User Stories
- **Method:** `GET`
- **Path:** `/api/stories/user/:userId`
- **Auth:** 🔶 Optional

### 5.4 Create Story
- **Method:** `POST`
- **Path:** `/api/stories`
- **Auth:** ✅ Yes
- **Rate Limited:** ✅ Yes
- **Body:**
  ```json
  {
    "type": "image",
    "mediaUrl": "url",
    "caption": "Caption text"
  }
  ```

### 5.5 Get Story
- **Method:** `GET`
- **Path:** `/api/stories/:storyId`
- **Auth:** 🔶 Optional

### 5.6 Like Story
- **Method:** `POST`
- **Path:** `/api/stories/:storyId/like`
- **Auth:** ✅ Yes

### 5.7 Unlike Story
- **Method:** `DELETE`
- **Path:** `/api/stories/:storyId/like`
- **Auth:** ✅ Yes

### 5.8 Reply to Story
- **Method:** `POST`
- **Path:** `/api/stories/:storyId/reply`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "content": "Reply text"
  }
  ```

### 5.9 Share Story
- **Method:** `POST`
- **Path:** `/api/stories/:storyId/share`
- **Auth:** ✅ Yes

### 5.10 Archive Story
- **Method:** `POST`
- **Path:** `/api/stories/:storyId/archive`
- **Auth:** ✅ Yes

### 5.11 Delete Story
- **Method:** `DELETE`
- **Path:** `/api/stories/:storyId`
- **Auth:** ✅ Yes

### 5.12 Get Story Views
- **Method:** `GET`
- **Path:** `/api/stories/:storyId/views`
- **Auth:** ✅ Yes

### 5.13 Get Story Stats
- **Method:** `GET`
- **Path:** `/api/stories/:storyId/stats`
- **Auth:** ✅ Yes

---

## 6. Community Endpoints

### 6.1 Get All Communities
- **Method:** `GET`
- **Path:** `/api/communities`
- **Auth:** ✅ Yes

### 6.2 Get My Communities
- **Method:** `GET`
- **Path:** `/api/communities/my`
- **Auth:** ✅ Yes

### 6.3 Discover Communities
- **Method:** `GET`
- **Path:** `/api/communities/discover`
- **Auth:** ✅ Yes

### 6.4 Create Community
- **Method:** `POST`
- **Path:** `/api/communities`
- **Auth:** ✅ Yes

### 6.5 Get Community
- **Method:** `GET`
- **Path:** `/api/communities/:id`
- **Auth:** ✅ Yes

### 6.6 Update Community
- **Method:** `PATCH`
- **Path:** `/api/communities/:id`
- **Auth:** ✅ Yes (Admin only)

### 6.7 Delete Community
- **Method:** `DELETE`
- **Path:** `/api/communities/:id`
- **Auth:** ✅ Yes (Admin only)

### 6.8 Join Community
- **Method:** `POST`
- **Path:** `/api/communities/:id/join`
- **Auth:** ✅ Yes

### 6.9 Leave Community
- **Method:** `POST`
- **Path:** `/api/communities/:id/leave`
- **Auth:** ✅ Yes

---

## 7. Location Endpoints

### 7.1 Update Location
- **Method:** `POST`
- **Path:** `/api/location/update`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "latitude": 37.7749,
    "longitude": -122.4194
  }
  ```

### 7.2 Get Nearby Users
- **Method:** `GET`
- **Path:** `/api/location/nearby-users`
- **Auth:** ✅ Yes
- **Query:** `?radius=5000`

### 7.3 Get Map Data
- **Method:** `GET`
- **Path:** `/api/location/map-data`
- **Auth:** ✅ Yes

### 7.4 Get Nearby Communities
- **Method:** `GET`
- **Path:** `/api/location/nearby-communities`
- **Auth:** ✅ Yes
- **Query:** `?radius=5000`

### 7.5 Get Nearby Events
- **Method:** `GET`
- **Path:** `/api/location/nearby-events`
- **Auth:** ✅ Yes
- **Query:** `?radius=5000`

### 7.6 Update Privacy Settings
- **Method:** `PUT`
- **Path:** `/api/location/privacy`
- **Auth:** ✅ Yes
- **Body:**
  ```json
  {
    "shareLocation": true,
    "visibility": "friends"
  }
  ```

### 7.7 Get Location History
- **Method:** `GET`
- **Path:** `/api/location/history`
- **Auth:** ✅ Yes

### 7.8 Clear Location History
- **Method:** `DELETE`
- **Path:** `/api/location/history`
- **Auth:** ✅ Yes

### 7.9 Get Location Settings
- **Method:** `GET`
- **Path:** `/api/location/settings`
- **Auth:** ✅ Yes

---

## 8. System Endpoints

### 8.1 Health Check
- **Method:** `GET`
- **Path:** `/health`
- **Auth:** ❌ No
- **Response:**
  ```json
  {
    "status": "healthy"
  }
  ```

### 8.2 API Info
- **Method:** `GET`
- **Path:** `/api`
- **Auth:** ❌ No
- **Response:**
  ```json
  {
    "version": "1.0.0",
    "endpoints": 83
  }
  ```

---

## 🔐 Authentication

All protected endpoints require JWT token in header:
```
Authorization: Bearer <token>
```

## ⚠️ Error Responses

Standard error format:
```json
{
  "success": false,
  "message": "Error description"
}
```

HTTP Status Codes:
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `423` - Account Locked
- `429` - Too Many Requests
- `500` - Server Error

---

*End of Documentation*
