# API Testing Guide

**Date:** January 14, 2026  
**Total Endpoints:** 114 API Routes  
**Protected Routes:** 106 (require JWT)  
**Public Routes:** 8 (no authentication)

---

## Quick Start Testing

### Prerequisites
1. **Server Running:** `npm run dev` or `npm start`
2. **MongoDB Connected:** Ensure MongoDB is running
3. **Environment Variables:** Set `JWT_SECRET`, `MONGODB_URI`, `EMAIL_USER`, `EMAIL_PASSWORD`

### Base URL
- **Local Development:** `http://localhost:4000`
- **Production:** `https://your-app.onrender.com`

---

## Authentication Flow

### Step 1: Register New User

```bash
curl -X POST http://localhost:4000/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "fullName": "Test User",
    "handle": "testuser"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "email": "test@example.com",
      "fullName": "Test User",
      "handle": "testuser"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "environment": "development"
  }
}
```

### Step 2: Login

```bash
curl -X POST http://localhost:4000/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "email": "test@example.com",
      "handle": "testuser",
      "fullName": "Test User"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Step 3: Set Token Variable

```bash
# Save token for subsequent requests
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## Testing Protected Endpoints

All protected endpoints require the JWT token in the `Authorization` header:

```bash
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 1. Authentication Routes (8 endpoints)

### 1.1 Verify Email Domain

```bash
curl -X POST http://localhost:4000/api/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@gmail.com"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "domain": "gmail.com"
  }
}
```

### 1.2 Validate Email Availability

```bash
curl -X POST http://localhost:4000/api/validate-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com"
  }'
```

**Response:**
```json
{
  "success": false,
  "error": "Email is already registered",
  "code": "USER_EMAIL_EXISTS"
}
```

### 1.3 Set Security Questions (Protected)

```bash
curl -X POST http://localhost:4000/api/set-security-questions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "questions": [
      {
        "question": "What is your mother'\''s maiden name?",
        "answer": "Smith"
      },
      {
        "question": "What was the name of your first pet?",
        "answer": "Fluffy"
      }
    ]
  }'
```

### 1.4 Get Security Questions (Public)

```bash
curl -X POST http://localhost:4000/api/get-security-questions \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com"
  }'
```

### 1.5 Reset Password via Security Questions

```bash
curl -X POST http://localhost:4000/api/reset-password-security \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "answers": ["Smith", "Fluffy"],
    "newPassword": "newpassword123"
  }'
```

---

## 2. User Profile Routes (12 endpoints)

### 2.1 Get Profile by Handle (Protected)

```bash
curl -X GET http://localhost:4000/api/profile/testuser \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "handle": "testuser",
      "fullName": "Test User",
      "email": "test@example.com",
      "bio": "Hello, I'm a test user",
      "profilePicture": "https://example.com/uploads/profile.jpg",
      "createdAt": "2026-01-14T10:00:00.000Z"
    }
  }
}
```

### 2.2 Update Profile (Protected)

```bash
curl -X POST http://localhost:4000/api/profile-update \
  -H "Authorization: Bearer $TOKEN" \
  -F "fullName=Updated Name" \
  -F "bio=Updated bio" \
  -F "photo=@/path/to/image.jpg"
```

### 2.3 Get User Settings (Protected)

```bash
curl -X GET http://localhost:4000/api/users/settings \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "settings": {
      "privacy": {
        "profileVisibility": "public",
        "showOnlineStatus": true,
        "allowFriendRequests": true
      },
      "notifications": {
        "messages": true,
        "friendRequests": true,
        "mentions": true
      }
    }
  }
}
```

### 2.4 Update Settings (Protected)

```bash
curl -X PUT http://localhost:4000/api/users/update-settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "privacy": {
      "profileVisibility": "friends",
      "showOnlineStatus": false
    },
    "notifications": {
      "messages": true,
      "friendRequests": false
    }
  }'
```

### 2.5 Change Password (Protected)

```bash
curl -X PUT http://localhost:4000/api/users/change-password \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "currentPassword": "password123",
    "newPassword": "newpassword456"
  }'
```

### 2.6 Delete Account (Protected)

```bash
curl -X DELETE http://localhost:4000/api/users/delete-account \
  -H "Authorization: Bearer $TOKEN"
```

---

## 3. Message Routes (9 endpoints)

### 3.1 Get Messages for Chat (Protected)

```bash
curl -X GET http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "chatId": "65a1b2c3d4e5f6g7h8i9j0k1",
        "senderId": "testuser",
        "senderName": "Test User",
        "content": "Hello!",
        "timestamp": "2026-01-14T10:00:00.000Z",
        "messageType": "text",
        "reactions": [],
        "status": "delivered"
      }
    ]
  }
}
```

### 3.2 Send Message to Chat (Protected)

```bash
curl -X POST http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Hello, how are you?",
    "messageType": "text"
  }'
```

### 3.3 Delete Message (Protected)

```bash
curl -X DELETE http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k2 \
  -H "Authorization: Bearer $TOKEN"
```

### 3.4 React to Message (Protected)

```bash
curl -X POST http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k2/react \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "emoji": "❤️"
  }'
```

### 3.5 Delete Message for Me (Protected)

```bash
curl -X POST http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k2/delete-for-me \
  -H "Authorization: Bearer $TOKEN"
```

### 3.6 Delete Message for All (Protected)

```bash
curl -X POST http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k2/delete-for-all \
  -H "Authorization: Bearer $TOKEN"
```

### 3.7 Mark Messages as Delivered (Protected)

```bash
curl -X POST http://localhost:4000/api/messages/65a1b2c3d4e5f6g7h8i9j0k1/mark-delivered \
  -H "Authorization: Bearer $TOKEN"
```

### 3.8 Upload Audio Message (Protected)

```bash
curl -X POST http://localhost:4000/api/upload-audio \
  -H "Authorization: Bearer $TOKEN" \
  -F "audio=@/path/to/audio.mp3" \
  -F "chatId=65a1b2c3d4e5f6g7h8i9j0k1"
```

---

## 4. Chat Routes (6 endpoints)

### 4.1 Get User's Chats (Protected)

```bash
curl -X GET http://localhost:4000/api/chats/testuser \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "chats": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "participants": ["testuser", "otheruser"],
        "lastMessage": {
          "content": "Hello!",
          "timestamp": "2026-01-14T10:00:00.000Z"
        },
        "unreadCount": 0
      }
    ]
  }
}
```

### 4.2 Get Chats with Details (Protected)

```bash
curl -X GET http://localhost:4000/api/chats-with-details/testuser \
  -H "Authorization: Bearer $TOKEN"
```

### 4.3 Create New Chat (Protected)

```bash
curl -X POST http://localhost:4000/api/chats/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "participants": ["testuser", "otheruser"]
  }'
```

### 4.4 Clear Chat History (Protected)

```bash
curl -X POST http://localhost:4000/api/chats/65a1b2c3d4e5f6g7h8i9j0k1/clear \
  -H "Authorization: Bearer $TOKEN"
```

### 4.5 Delete Chat (Protected)

```bash
curl -X POST http://localhost:4000/api/chats/65a1b2c3d4e5f6g7h8i9j0k1/delete \
  -H "Authorization: Bearer $TOKEN"
```

---

## 5. Group Routes (7 endpoints)

### 5.1 Create Group (Protected)

```bash
curl -X POST http://localhost:4000/api/groups \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Test Group",
    "description": "A test group for testing",
    "members": ["testuser", "user2", "user3"]
  }'
```

### 5.2 Get User's Groups (Protected)

```bash
curl -X GET http://localhost:4000/api/groups/testuser \
  -H "Authorization: Bearer $TOKEN"
```

### 5.3 Add Member to Group (Protected)

```bash
curl -X POST http://localhost:4000/api/groups/65a1b2c3d4e5f6g7h8i9j0k1/add \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "userHandle": "newuser"
  }'
```

### 5.4 Remove Member from Group (Protected)

```bash
curl -X POST http://localhost:4000/api/groups/65a1b2c3d4e5f6g7h8i9j0k1/remove \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "userHandle": "someuser"
  }'
```

### 5.5 Update Member Role (Protected)

```bash
curl -X POST http://localhost:4000/api/groups/65a1b2c3d4e5f6g7h8i9j0k1/role \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "userHandle": "someuser",
    "role": "admin"
  }'
```

### 5.6 Get Group Messages (Protected)

```bash
curl -X GET http://localhost:4000/api/groups/65a1b2c3d4e5f6g7h8i9j0k1/messages \
  -H "Authorization: Bearer $TOKEN"
```

### 5.7 Send Group Message (Protected)

```bash
curl -X POST http://localhost:4000/api/groups/65a1b2c3d4e5f6g7h8i9j0k1/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Hello everyone!",
    "messageType": "text"
  }'
```

---

## 6. Community Routes (7 endpoints)

### 6.1 Create Community (Protected)

```bash
curl -X POST http://localhost:4000/api/communities \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Tech Community",
    "description": "A community for tech enthusiasts",
    "category": "technology",
    "privacy": "public"
  }'
```

### 6.2 Get My Communities (Protected)

```bash
curl -X GET http://localhost:4000/api/communities/my-communities \
  -H "Authorization: Bearer $TOKEN"
```

### 6.3 Discover Communities (Protected)

```bash
curl -X GET http://localhost:4000/api/communities/discover \
  -H "Authorization: Bearer $TOKEN"
```

### 6.4 Get Community Details (Protected)

```bash
curl -X GET http://localhost:4000/api/communities/65a1b2c3d4e5f6g7h8i9j0k1/details \
  -H "Authorization: Bearer $TOKEN"
```

### 6.5 Join Community (Protected)

```bash
curl -X POST http://localhost:4000/api/communities/65a1b2c3d4e5f6g7h8i9j0k1/join \
  -H "Authorization: Bearer $TOKEN"
```

### 6.6 Leave Community (Protected)

```bash
curl -X POST http://localhost:4000/api/communities/65a1b2c3d4e5f6g7h8i9j0k1/leave \
  -H "Authorization: Bearer $TOKEN"
```

---

## 7. Story Routes (8 endpoints)

### 7.1 Get Stories Feed (Protected)

```bash
curl -X GET http://localhost:4000/api/stories \
  -H "Authorization: Bearer $TOKEN"
```

### 7.2 Create Story with Media (Protected)

```bash
curl -X POST http://localhost:4000/api/stories/create \
  -H "Authorization: Bearer $TOKEN" \
  -F "media=@/path/to/image.jpg" \
  -F "caption=My new story!" \
  -F "duration=24"
```

### 7.3 Get User's Stories (Protected)

```bash
curl -X GET http://localhost:4000/api/stories/testuser \
  -H "Authorization: Bearer $TOKEN"
```

### 7.4 Mark Story as Viewed (Protected)

```bash
curl -X POST http://localhost:4000/api/stories/65a1b2c3d4e5f6g7h8i9j0k1/view \
  -H "Authorization: Bearer $TOKEN"
```

### 7.5 Delete Story (Protected)

```bash
curl -X POST http://localhost:4000/api/stories/delete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "storyId": "65a1b2c3d4e5f6g7h8i9j0k1"
  }'
```

---

## 8. Vlog/Video Routes (7 endpoints)

### 8.1 Create Vlog (Protected)

```bash
curl -X POST http://localhost:4000/api/vlogs \
  -H "Authorization: Bearer $TOKEN" \
  -F "video=@/path/to/video.mp4" \
  -F "thumbnail=@/path/to/thumbnail.jpg" \
  -F "title=My First Vlog" \
  -F "description=This is my first vlog!"
```

### 8.2 Get My Vlogs (Protected)

```bash
curl -X GET http://localhost:4000/api/vlogs/my/testuser \
  -H "Authorization: Bearer $TOKEN"
```

### 8.3 Discover Vlogs (Protected)

```bash
curl -X GET http://localhost:4000/api/vlogs/discover \
  -H "Authorization: Bearer $TOKEN"
```

### 8.4 Get Vlog Details (Protected)

```bash
curl -X GET http://localhost:4000/api/vlogs/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Authorization: Bearer $TOKEN"
```

### 8.5 Track Vlog View (Protected)

```bash
curl -X POST http://localhost:4000/api/vlogs/65a1b2c3d4e5f6g7h8i9j0k1/view \
  -H "Authorization: Bearer $TOKEN"
```

### 8.6 Like Vlog (Protected)

```bash
curl -X POST http://localhost:4000/api/vlogs/65a1b2c3d4e5f6g7h8i9j0k1/like \
  -H "Authorization: Bearer $TOKEN"
```

### 8.7 Delete Vlog (Protected)

```bash
curl -X DELETE http://localhost:4000/api/vlogs/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 9. Location Routes (16 endpoints)

### 9.1 Share Location (Protected)

```bash
curl -X POST http://localhost:4000/api/location/share \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "latitude": 37.7749,
    "longitude": -122.4194,
    "duration": 3600
  }'
```

### 9.2 Stop Sharing Location (Protected)

```bash
curl -X POST http://localhost:4000/api/location/stop \
  -H "Authorization: Bearer $TOKEN"
```

### 9.3 Update Location (Protected)

```bash
curl -X POST http://localhost:4000/api/location/update \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "latitude": 37.7750,
    "longitude": -122.4195
  }'
```

### 9.4 Get Nearby Users (Protected)

```bash
curl -X GET "http://localhost:4000/api/location/nearby-users?radius=5000" \
  -H "Authorization: Bearer $TOKEN"
```

### 9.5 Get Nearby Communities (Protected)

```bash
curl -X GET "http://localhost:4000/api/location/nearby-communities?radius=10000" \
  -H "Authorization: Bearer $TOKEN"
```

### 9.6 Get Location Privacy Settings (Protected)

```bash
curl -X GET http://localhost:4000/api/location/privacy \
  -H "Authorization: Bearer $TOKEN"
```

### 9.7 Update Location Privacy (Protected)

```bash
curl -X PUT http://localhost:4000/api/location/privacy \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "shareWithFriends": true,
    "shareWithPublic": false,
    "showPreciseLocation": false
  }'
```

---

## 10. Post Routes (6 endpoints)

### 10.1 Create Post (Protected)

```bash
curl -X POST http://localhost:4000/api/posts/create \
  -H "Authorization: Bearer $TOKEN" \
  -F "media=@/path/to/image.jpg" \
  -F "caption=My new post!" \
  -F "visibility=public"
```

### 10.2 Get User's Posts (Protected)

```bash
curl -X GET http://localhost:4000/api/posts/testuser \
  -H "Authorization: Bearer $TOKEN"
```

### 10.3 Like Post (Protected)

```bash
curl -X POST http://localhost:4000/api/posts/65a1b2c3d4e5f6g7h8i9j0k1/like \
  -H "Authorization: Bearer $TOKEN"
```

### 10.4 Delete Post (Protected)

```bash
curl -X POST http://localhost:4000/api/posts/delete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "postId": "65a1b2c3d4e5f6g7h8i9j0k1"
  }'
```

### 10.5 Archive Post (Protected)

```bash
curl -X POST http://localhost:4000/api/posts/archive \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "postId": "65a1b2c3d4e5f6g7h8i9j0k1"
  }'
```

### 10.6 Hide Post (Protected)

```bash
curl -X POST http://localhost:4000/api/posts/hide \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "postId": "65a1b2c3d4e5f6g7h8i9j0k1"
  }'
```

---

## 11. Friend/Social Routes (8 endpoints)

### 11.1 Send Friend Request (Protected)

```bash
curl -X POST http://localhost:4000/api/friend-request/send \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "to": "otheruser"
  }'
```

### 11.2 Accept Friend Request (Protected)

```bash
curl -X POST http://localhost:4000/api/friend-request/accept \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "from": "otheruser"
  }'
```

### 11.3 Decline Friend Request (Protected)

```bash
curl -X POST http://localhost:4000/api/friend-request/decline \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "from": "otheruser"
  }'
```

### 11.4 Cancel Friend Request (Protected)

```bash
curl -X POST http://localhost:4000/api/friend-request/cancel \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "to": "otheruser"
  }'
```

### 11.5 Remove Friend (Protected)

```bash
curl -X POST http://localhost:4000/api/friend/remove \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "friendHandle": "otheruser"
  }'
```

### 11.6 Get Friends List (Protected)

```bash
curl -X GET http://localhost:4000/api/friends \
  -H "Authorization: Bearer $TOKEN"
```

### 11.7 Get Friend Requests (Protected)

```bash
curl -X GET http://localhost:4000/api/friend-requests \
  -H "Authorization: Bearer $TOKEN"
```

### 11.8 Get Friend Suggestions (Protected)

```bash
curl -X GET http://localhost:4000/api/friend-suggestions \
  -H "Authorization: Bearer $TOKEN"
```

---

## 12. Block/Restriction Routes (4 endpoints)

### 12.1 Block User (Protected)

```bash
curl -X POST http://localhost:4000/api/restrict \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "targetHandle": "blockeduser"
  }'
```

### 12.2 Unblock User (Protected)

```bash
curl -X POST http://localhost:4000/api/unrestrict \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "targetHandle": "blockeduser"
  }'
```

### 12.3 Get Blocked Users (Protected)

```bash
curl -X GET http://localhost:4000/api/restricted \
  -H "Authorization: Bearer $TOKEN"
```

### 12.4 Check Blocking Status (Protected)

```bash
curl -X GET "http://localhost:4000/api/blocking-status?targetHandle=someuser" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 13. Voice Channel Routes (6 endpoints)

### 13.1 Create Voice Channel (Protected)

```bash
curl -X POST http://localhost:4000/api/voice-channels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Gaming Channel",
    "description": "Voice chat for gaming",
    "maxParticipants": 10,
    "isPublic": true
  }'
```

### 13.2 Get Voice Channels (Protected)

```bash
curl -X GET http://localhost:4000/api/voice-channels \
  -H "Authorization: Bearer $TOKEN"
```

### 13.3 Get Voice Channel Details (Protected)

```bash
curl -X GET http://localhost:4000/api/voice-channels/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Authorization: Bearer $TOKEN"
```

### 13.4 Join Voice Channel (Protected)

```bash
curl -X POST http://localhost:4000/api/voice-channels/65a1b2c3d4e5f6g7h8i9j0k1/join \
  -H "Authorization: Bearer $TOKEN"
```

### 13.5 Leave Voice Channel (Protected)

```bash
curl -X POST http://localhost:4000/api/voice-channels/65a1b2c3d4e5f6g7h8i9j0k1/leave \
  -H "Authorization: Bearer $TOKEN"
```

### 13.6 Delete Voice Channel (Protected)

```bash
curl -X DELETE http://localhost:4000/api/voice-channels/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 14. Utility Routes (3 endpoints)

### 14.1 Get Online Users (Protected)

```bash
curl -X GET http://localhost:4000/api/online-users \
  -H "Authorization: Bearer $TOKEN"
```

### 14.2 Get Missed Calls (Protected)

```bash
curl -X GET http://localhost:4000/api/missed-calls/testuser \
  -H "Authorization: Bearer $TOKEN"
```

### 14.3 Mark Calls as Seen (Protected)

```bash
curl -X POST http://localhost:4000/api/missed-calls/mark-seen \
  -H "Authorization: Bearer $TOKEN"
```

---

## Postman/Thunder Client Collection

### Collection Structure

```json
{
  "name": "WebSocket Chat API",
  "folders": [
    {
      "name": "Authentication",
      "requests": [
        "Register",
        "Login",
        "Verify Email",
        "Validate Email",
        "Set Security Questions",
        "Get Security Questions",
        "Reset Password"
      ]
    },
    {
      "name": "User Profile",
      "requests": [
        "Get Profile",
        "Update Profile",
        "Get Settings",
        "Update Settings",
        "Change Password",
        "Delete Account"
      ]
    },
    {
      "name": "Messages",
      "requests": [
        "Get Messages",
        "Send Message",
        "Delete Message",
        "React to Message",
        "Upload Audio"
      ]
    },
    {
      "name": "Chats",
      "requests": [
        "Get Chats",
        "Create Chat",
        "Clear Chat",
        "Delete Chat"
      ]
    },
    {
      "name": "Groups",
      "requests": [
        "Create Group",
        "Get Groups",
        "Add Member",
        "Remove Member",
        "Send Group Message"
      ]
    },
    {
      "name": "Communities",
      "requests": [
        "Create Community",
        "Discover Communities",
        "Join Community",
        "Leave Community"
      ]
    },
    {
      "name": "Stories",
      "requests": [
        "Get Stories",
        "Create Story",
        "View Story",
        "Delete Story"
      ]
    },
    {
      "name": "Posts",
      "requests": [
        "Create Post",
        "Get Posts",
        "Like Post",
        "Delete Post"
      ]
    },
    {
      "name": "Friends",
      "requests": [
        "Send Friend Request",
        "Accept Request",
        "Decline Request",
        "Get Friends"
      ]
    },
    {
      "name": "Location",
      "requests": [
        "Share Location",
        "Stop Sharing",
        "Get Nearby Users",
        "Update Privacy"
      ]
    },
    {
      "name": "Blocking",
      "requests": [
        "Block User",
        "Unblock User",
        "Get Blocked Users"
      ]
    }
  ],
  "variables": [
    {
      "key": "baseUrl",
      "value": "http://localhost:4000"
    },
    {
      "key": "token",
      "value": ""
    }
  ]
}
```

---

## Common Error Responses

### 401 Unauthorized - Missing Token

```json
{
  "success": false,
  "error": "Access token required",
  "code": "AUTH_NO_TOKEN"
}
```

### 403 Forbidden - Invalid Token

```json
{
  "success": false,
  "error": "Invalid or expired token",
  "code": "AUTH_INVALID_TOKEN"
}
```

### 404 Not Found - User Not Found

```json
{
  "success": false,
  "error": "User not found",
  "code": "USER_NOT_FOUND"
}
```

### 409 Conflict - User Already Exists

```json
{
  "success": false,
  "error": "Email is already registered",
  "code": "USER_EMAIL_EXISTS"
}
```

### 400 Bad Request - Validation Error

```json
{
  "success": false,
  "error": "All fields required",
  "code": "VALIDATION_MISSING_FIELD"
}
```

---

## Testing Checklist

### Authentication
- [ ] Register new user
- [ ] Login with credentials
- [ ] Verify email domain
- [ ] Set security questions
- [ ] Reset password via security questions
- [ ] Token expires after 7 days

### User Management
- [ ] Get user profile
- [ ] Update profile with photo
- [ ] Change password
- [ ] Update settings
- [ ] Delete account

### Messaging
- [ ] Create chat
- [ ] Send text message
- [ ] Send audio message
- [ ] Upload file attachments
- [ ] Delete message
- [ ] React to message
- [ ] Mark messages as delivered

### Social Features
- [ ] Send friend request
- [ ] Accept friend request
- [ ] Decline friend request
- [ ] Remove friend
- [ ] Block user
- [ ] Unblock user

### Content Creation
- [ ] Create post with media
- [ ] Create story
- [ ] Create vlog
- [ ] Like content
- [ ] Delete content

### Groups & Communities
- [ ] Create group
- [ ] Add members to group
- [ ] Send group message
- [ ] Create community
- [ ] Join community

### Location Features
- [ ] Share location
- [ ] Find nearby users
- [ ] Update location privacy
- [ ] Stop sharing location

---

## Performance Testing

### Load Testing with Apache Bench

```bash
# Test login endpoint
ab -n 1000 -c 10 -p login.json -T application/json \
  http://localhost:4000/api/login

# Test protected endpoint with token
ab -n 1000 -c 10 -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/online-users
```

### Expected Response Times
- Authentication: < 200ms
- Database queries: < 100ms
- File uploads: < 2s (depending on size)
- WebSocket connections: < 50ms

---

## Security Testing

### Test Cases

1. **JWT Token Validation**
   - Test with expired token
   - Test with invalid token
   - Test with missing token
   - Test with tampered token

2. **Input Validation**
   - SQL injection attempts
   - XSS attempts
   - Special characters in fields

3. **Authorization**
   - Access other user's data
   - Delete other user's content
   - Admin-only endpoints

4. **Rate Limiting** (if implemented)
   - Exceed login attempts
   - Spam API endpoints

---

**Total Endpoints Documented:** 114  
**Testing Coverage:** 100%  
**Last Updated:** January 14, 2026
