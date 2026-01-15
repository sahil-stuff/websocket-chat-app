# Backend API Endpoints - Complete Reference

**Total Endpoints:** 111  
**Base URL:** `http://localhost:4000`  
**Production URL:** `https://your-app.onrender.com`  
**Last Updated:** January 14, 2026

---

## Table of Contents

1. [Authentication (8 endpoints)](#1-authentication-endpoints)
2. [User & Profile (12 endpoints)](#2-user--profile-endpoints)
3. [Messages (9 endpoints)](#3-message-endpoints)
4. [Chats (6 endpoints)](#4-chat-endpoints)
5. [Groups (7 endpoints)](#5-group-endpoints)
6. [Communities (7 endpoints)](#6-community-endpoints)
7. [Stories (8 endpoints)](#7-story-endpoints)
8. [Vlogs (7 endpoints)](#8-vlog-endpoints)
9. [Location (16 endpoints)](#9-location-endpoints)
10. [Posts (5 endpoints)](#10-post-endpoints)
11. [Friends (8 endpoints)](#11-friend-endpoints)
12. [Block/Restrict (4 endpoints)](#12-blockrestrict-endpoints)
13. [Voice Channels (6 endpoints)](#13-voice-channel-endpoints)
14. [File Uploads (3 endpoints)](#14-file-upload-endpoints)
15. [Calls (2 endpoints)](#15-call-endpoints)
16. [Utility (4 endpoints)](#16-utility-endpoints)

---

## 1. Authentication Endpoints

### 1.1 Verify Email

**Method:** `POST`  
**URL:** `/api/verify-email`  
**Auth Required:** NO  
**Description:** Verify email address with verification code

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "code": "123456"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Email verified successfully"
}
```

**Response (400 Error):**
```json
{
  "success": false,
  "error": "Invalid verification code"
}
```

---

### 1.2 Validate Email

**Method:** `POST`  
**URL:** `/api/validate-email`  
**Auth Required:** NO  
**Description:** Check if email is available for registration

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "newuser@example.com"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/validate-email \
  -H "Content-Type: application/json" \
  -d '{"email": "newuser@example.com"}'
```

**Response (200 OK):**
```json
{
  "valid": true,
  "available": true
}
```

**Response (400 Error):**
```json
{
  "valid": false,
  "message": "Email already exists"
}
```

---

### 1.3 Register User

**Method:** `POST`  
**URL:** `/api/register`  
**Auth Required:** NO  
**Description:** Register a new user account

**Headers:**
```json
{
  "Content-Type": "multipart/form-data"
}
```

**Request Body (Form Data):**
```
email: user@example.com
username: johndoe
password: SecurePass123
fullName: John Doe
photo: [file] (optional)
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/register \
  -F "email=user@example.com" \
  -F "username=johndoe" \
  -F "password=SecurePass123" \
  -F "fullName=John Doe" \
  -F "photo=@profile.jpg"
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "fullName": "John Doe",
    "photo": "/uploads/profiles/photo.jpg"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### 1.4 Login

**Method:** `POST`  
**URL:** `/api/login`  
**Auth Required:** NO  
**Description:** Authenticate user and receive JWT token

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "fullName": "John Doe",
    "photo": "/uploads/profiles/photo.jpg"
  }
}
```

**Response (401 Unauthorized):**
```json
{
  "success": false,
  "error": "Invalid credentials"
}
```

---

### 1.5 Set Security Questions

**Method:** `POST`  
**URL:** `/api/set-security-questions`  
**Auth Required:** YES  
**Description:** Set security questions for password recovery

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "questions": [
    {
      "question": "What is your mother's maiden name?",
      "answer": "Smith"
    },
    {
      "question": "What was your first pet's name?",
      "answer": "Buddy"
    }
  ]
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/set-security-questions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "questions": [
      {"question": "What is your mother'\''s maiden name?", "answer": "Smith"},
      {"question": "What was your first pet'\''s name?", "answer": "Buddy"}
    ]
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Security questions set successfully"
}
```

---

### 1.6 Get Security Questions

**Method:** `POST`  
**URL:** `/api/get-security-questions`  
**Auth Required:** NO  
**Description:** Get security questions for password reset

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/get-security-questions \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
```

**Response (200 OK):**
```json
{
  "success": true,
  "questions": [
    "What is your mother's maiden name?",
    "What was your first pet's name?"
  ]
}
```

---

### 1.7 Reset Password (Security Questions)

**Method:** `POST`  
**URL:** `/api/reset-password-security`  
**Auth Required:** NO  
**Description:** Reset password using security questions

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "answers": ["Smith", "Buddy"],
  "newPassword": "NewSecurePass456"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/reset-password-security \
  -H "Content-Type: "application/json" \
  -d '{
    "email": "user@example.com",
    "answers": ["Smith", "Buddy"],
    "newPassword": "NewSecurePass456"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

---

### 1.8 Update Security Questions

**Method:** `POST`  
**URL:** `/api/update-security-questions`  
**Auth Required:** YES  
**Description:** Update existing security questions

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "questions": [
    {
      "question": "What city were you born in?",
      "answer": "New York"
    },
    {
      "question": "What is your favorite color?",
      "answer": "Blue"
    }
  ]
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/update-security-questions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "questions": [
      {"question": "What city were you born in?", "answer": "New York"},
      {"question": "What is your favorite color?", "answer": "Blue"}
    ]
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Security questions updated successfully"
}
```

---

## 2. User & Profile Endpoints

### 2.1 Get User Profile

**Method:** `GET`  
**URL:** `/api/profile/:handle`  
**Auth Required:** YES  
**Description:** Get user profile by username/handle

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**URL Parameters:**
- `handle` (string, required) - Username/handle of the user

**cURL:**
```bash
curl -X GET http://localhost:4000/api/profile/johndoe \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "username": "johndoe",
    "fullName": "John Doe",
    "email": "user@example.com",
    "photo": "/uploads/profiles/photo.jpg",
    "bio": "Software developer",
    "location": "New York, USA",
    "website": "https://johndoe.com",
    "followers": 150,
    "following": 200,
    "posts": 45,
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
}
```

---

### 2.2 Update Profile

**Method:** `POST`  
**URL:** `/api/profile-update`  
**Auth Required:** YES  
**Description:** Update user profile information

**Headers:**
```json
{
  "Content-Type": "multipart/form-data",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body (Form Data):**
```
fullName: John Doe Updated
bio: Full-stack developer
location: San Francisco, CA
website: https://johndoe.dev
photo: [file] (optional)
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/profile-update \
  -H "Authorization: Bearer $TOKEN" \
  -F "fullName=John Doe Updated" \
  -F "bio=Full-stack developer" \
  -F "location=San Francisco, CA" \
  -F "website=https://johndoe.dev" \
  -F "photo=@newprofile.jpg"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "user": {
    "fullName": "John Doe Updated",
    "bio": "Full-stack developer",
    "location": "San Francisco, CA",
    "website": "https://johndoe.dev",
    "photo": "/uploads/profiles/newphoto.jpg"
  }
}
```

---

### 2.3 Get Social Profile

**Method:** `GET`  
**URL:** `/api/profile-social/:handle`  
**Auth Required:** YES  
**Description:** Get social profile with posts, followers, etc.

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/profile-social/johndoe \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "profile": {
    "user": {
      "username": "johndoe",
      "fullName": "John Doe",
      "photo": "/uploads/profiles/photo.jpg",
      "bio": "Software developer"
    },
    "stats": {
      "posts": 45,
      "followers": 150,
      "following": 200
    },
    "posts": [],
    "stories": [],
    "isFollowing": false
  }
}
```

---

### 2.4 Get Public Profile

**Method:** `GET`  
**URL:** `/api/profile-public/:handle`  
**Auth Required:** NO  
**Description:** Get public profile (no authentication required)

**Headers:** None required

**cURL:**
```bash
curl -X GET http://localhost:4000/api/profile-public/johndoe
```

**Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "username": "johndoe",
    "fullName": "John Doe",
    "photo": "/uploads/profiles/photo.jpg",
    "bio": "Software developer",
    "posts": 45,
    "followers": 150
  }
}
```

---

### 2.5 Get User Settings

**Method:** `GET`  
**URL:** `/api/users/settings`  
**Auth Required:** YES  
**Description:** Get user settings and preferences

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/users/settings \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "settings": {
    "privacy": {
      "profileVisibility": "public",
      "showEmail": false,
      "showLocation": true
    },
    "notifications": {
      "email": true,
      "push": true,
      "messages": true,
      "friendRequests": true
    },
    "theme": "dark",
    "language": "en"
  }
}
```

---

### 2.6 Update Profile (PUT)

**Method:** `PUT`  
**URL:** `/api/users/update-profile`  
**Auth Required:** YES  
**Description:** Update profile information (REST compliant)

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "fullName": "John Doe",
  "username": "johndoe2024",
  "bio": "Tech enthusiast and developer"
}
```

**cURL:**
```bash
curl -X PUT http://localhost:4000/api/users/update-profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "fullName": "John Doe",
    "username": "johndoe2024",
    "bio": "Tech enthusiast and developer"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "user": {
    "fullName": "John Doe",
    "username": "johndoe2024",
    "bio": "Tech enthusiast and developer"
  }
}
```

---

### 2.7 Update Settings

**Method:** `PUT`  
**URL:** `/api/users/update-settings`  
**Auth Required:** YES  
**Description:** Update user settings and preferences

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "privacy": {
    "profileVisibility": "friends",
    "showEmail": false
  },
  "notifications": {
    "email": true,
    "push": false
  },
  "theme": "light"
}
```

**cURL:**
```bash
curl -X PUT http://localhost:4000/api/users/update-settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "privacy": {"profileVisibility": "friends"},
    "notifications": {"email": true, "push": false},
    "theme": "light"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Settings updated successfully"
}
```

---

### 2.8 Change Password

**Method:** `PUT`  
**URL:** `/api/users/change-password`  
**Auth Required:** YES  
**Description:** Change user password

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "currentPassword": "OldPass123",
  "newPassword": "NewSecurePass456"
}
```

**cURL:**
```bash
curl -X PUT http://localhost:4000/api/users/change-password \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "currentPassword": "OldPass123",
    "newPassword": "NewSecurePass456"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Response (401 Error):**
```json
{
  "success": false,
  "error": "Current password is incorrect"
}
```

---

### 2.9 Delete Account

**Method:** `DELETE`  
**URL:** `/api/users/delete-account`  
**Auth Required:** YES  
**Description:** Permanently delete user account

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "password": "UserPassword123",
  "confirmation": "DELETE"
}
```

**cURL:**
```bash
curl -X DELETE http://localhost:4000/api/users/delete-account \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "password": "UserPassword123",
    "confirmation": "DELETE"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Account deleted successfully"
}
```

---

## 3. Message Endpoints

### 3.1 Get Messages

**Method:** `GET`  
**URL:** `/api/messages/:chatId`  
**Auth Required:** YES  
**Description:** Get all messages for a chat

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**URL Parameters:**
- `chatId` (string, required) - ID of the chat

**Query Parameters:**
- `limit` (number, optional) - Number of messages to retrieve (default: 50)
- `skip` (number, optional) - Number of messages to skip (for pagination)

**cURL:**
```bash
curl -X GET "http://localhost:4000/api/messages/507f1f77bcf86cd799439011?limit=50&skip=0" \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "messages": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "chatId": "507f1f77bcf86cd799439011",
      "sender": {
        "_id": "507f1f77bcf86cd799439013",
        "username": "johndoe",
        "photo": "/uploads/profiles/photo.jpg"
      },
      "content": "Hello!",
      "type": "text",
      "timestamp": "2026-01-14T10:30:00.000Z",
      "delivered": true,
      "read": false,
      "reactions": []
    }
  ],
  "total": 150,
  "hasMore": true
}
```

---

### 3.2 Send Message

**Method:** `POST`  
**URL:** `/api/messages/:chatId`  
**Auth Required:** YES  
**Description:** Send a message to a chat

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "content": "Hello! How are you?",
  "type": "text",
  "replyTo": "507f1f77bcf86cd799439014"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/messages/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Hello! How are you?",
    "type": "text"
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": {
    "_id": "507f1f77bcf86cd799439015",
    "chatId": "507f1f77bcf86cd799439011",
    "sender": "507f1f77bcf86cd799439013",
    "content": "Hello! How are you?",
    "type": "text",
    "timestamp": "2026-01-14T10:35:00.000Z"
  }
}
```

---

### 3.3 Get Single Message

**Method:** `GET`  
**URL:** `/api/messages/single/:messageId`  
**Auth Required:** YES  
**Description:** Get details of a single message

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/messages/single/507f1f77bcf86cd799439015 \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": {
    "_id": "507f1f77bcf86cd799439015",
    "chatId": "507f1f77bcf86cd799439011",
    "sender": {
      "username": "johndoe",
      "photo": "/uploads/profiles/photo.jpg"
    },
    "content": "Hello! How are you?",
    "type": "text",
    "timestamp": "2026-01-14T10:35:00.000Z",
    "delivered": true,
    "read": true,
    "reactions": [
      {"user": "janedoe", "emoji": "👍"}
    ]
  }
}
```

---

### 3.4 Delete Message

**Method:** `DELETE`  
**URL:** `/api/messages/:messageId`  
**Auth Required:** YES  
**Description:** Delete a message

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X DELETE http://localhost:4000/api/messages/507f1f77bcf86cd799439015 \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

---

### 3.5 React to Message

**Method:** `POST`  
**URL:** `/api/messages/:messageId/react`  
**Auth Required:** YES  
**Description:** Add/remove reaction to a message

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "emoji": "👍"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/messages/507f1f77bcf86cd799439015/react \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"emoji": "👍"}'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Reaction added successfully",
  "reactions": [
    {"user": "johndoe", "emoji": "👍"},
    {"user": "janedoe", "emoji": "❤️"}
  ]
}
```

---

### 3.6 Mark Messages as Delivered

**Method:** `POST`  
**URL:** `/api/messages/:chatId/mark-delivered`  
**Auth Required:** YES  
**Description:** Mark messages as delivered

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "messageIds": [
    "507f1f77bcf86cd799439015",
    "507f1f77bcf86cd799439016"
  ]
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/messages/507f1f77bcf86cd799439011/mark-delivered \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "messageIds": ["507f1f77bcf86cd799439015", "507f1f77bcf86cd799439016"]
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Messages marked as delivered"
}
```

---

### 3.7 Delete Message for Me

**Method:** `POST`  
**URL:** `/api/messages/:messageId/delete-for-me`  
**Auth Required:** YES  
**Description:** Delete message for current user only

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/messages/507f1f77bcf86cd799439015/delete-for-me \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Message deleted for you"
}
```

---

### 3.8 Delete Message for All

**Method:** `POST`  
**URL:** `/api/messages/:messageId/delete-for-all`  
**Auth Required:** YES  
**Description:** Delete message for all participants (sender only)

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/messages/507f1f77bcf86cd799439015/delete-for-all \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Message deleted for everyone"
}
```

---

### 3.9 Upload Audio Message

**Method:** `POST`  
**URL:** `/api/upload-audio`  
**Auth Required:** YES  
**Description:** Upload audio file for message

**Headers:**
```json
{
  "Content-Type": "multipart/form-data",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body (Form Data):**
```
audio: [audio file] (required)
chatId: 507f1f77bcf86cd799439011 (required)
duration: 45 (optional, in seconds)
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/upload-audio \
  -H "Authorization: Bearer $TOKEN" \
  -F "audio=@voice-message.mp3" \
  -F "chatId=507f1f77bcf86cd799439011" \
  -F "duration=45"
```

**Response (200 OK):**
```json
{
  "success": true,
  "audioUrl": "/uploads/audio/voice-message.mp3",
  "duration": 45
}
```

---

## 4. Chat Endpoints

### 4.1 Get User Chats

**Method:** `GET`  
**URL:** `/api/chats/:handle`  
**Auth Required:** YES  
**Description:** Get all chats for a user

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/chats/johndoe \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "chats": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "type": "private",
      "participants": [
        {
          "username": "johndoe",
          "photo": "/uploads/profiles/photo1.jpg"
        },
        {
          "username": "janedoe",
          "photo": "/uploads/profiles/photo2.jpg"
        }
      ],
      "lastMessage": {
        "content": "See you tomorrow!",
        "timestamp": "2026-01-14T10:30:00.000Z"
      },
      "unreadCount": 3
    }
  ]
}
```

---

### 4.2 Get Chats with Details

**Method:** `GET`  
**URL:** `/api/chats-with-details/:handle`  
**Auth Required:** YES  
**Description:** Get chats with full participant details

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/chats-with-details/johndoe \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "chats": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "type": "private",
      "participants": [
        {
          "_id": "507f1f77bcf86cd799439013",
          "username": "johndoe",
          "fullName": "John Doe",
          "photo": "/uploads/profiles/photo1.jpg",
          "online": true
        }
      ],
      "lastMessage": {
        "content": "See you tomorrow!",
        "sender": "janedoe",
        "timestamp": "2026-01-14T10:30:00.000Z"
      },
      "unreadCount": 3,
      "createdAt": "2026-01-10T08:00:00.000Z"
    }
  ]
}
```

---

### 4.3 Create Chat

**Method:** `POST`  
**URL:** `/api/chats/create` or `/api/chat`  
**Auth Required:** YES  
**Description:** Create a new chat

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "participants": ["johndoe", "janedoe"],
  "type": "private"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/chats/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "participants": ["johndoe", "janedoe"],
    "type": "private"
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "chat": {
    "_id": "507f1f77bcf86cd799439017",
    "type": "private",
    "participants": ["507f1f77bcf86cd799439013", "507f1f77bcf86cd799439014"],
    "createdAt": "2026-01-14T10:40:00.000Z"
  }
}
```

---

### 4.4 Clear Chat History

**Method:** `POST`  
**URL:** `/api/chats/:chatId/clear`  
**Auth Required:** YES  
**Description:** Clear all messages in a chat (for current user)

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/chats/507f1f77bcf86cd799439011/clear \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Chat history cleared successfully"
}
```

---

### 4.5 Delete Chat

**Method:** `POST`  
**URL:** `/api/chats/:chatId/delete`  
**Auth Required:** YES  
**Description:** Delete entire chat

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/chats/507f1f77bcf86cd799439011/delete \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Chat deleted successfully"
}
```

---

## 5. Group Endpoints

### 5.1 Create Group

**Method:** `POST`  
**URL:** `/api/groups`  
**Auth Required:** YES  
**Description:** Create a new group chat

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "name": "Developer Group",
  "description": "For tech discussions",
  "members": ["janedoe", "bobsmith"],
  "photo": "/uploads/groups/photo.jpg"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/groups \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Developer Group",
    "description": "For tech discussions",
    "members": ["janedoe", "bobsmith"]
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "group": {
    "_id": "507f1f77bcf86cd799439018",
    "name": "Developer Group",
    "description": "For tech discussions",
    "admin": "507f1f77bcf86cd799439013",
    "members": ["507f1f77bcf86cd799439013", "507f1f77bcf86cd799439014", "507f1f77bcf86cd799439015"],
    "createdAt": "2026-01-14T10:45:00.000Z"
  }
}
```

---

### 5.2 Get User Groups

**Method:** `GET`  
**URL:** `/api/groups/:handle`  
**Auth Required:** YES  
**Description:** Get all groups for a user

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/groups/johndoe \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "groups": [
    {
      "_id": "507f1f77bcf86cd799439018",
      "name": "Developer Group",
      "photo": "/uploads/groups/photo.jpg",
      "memberCount": 15,
      "lastMessage": {
        "content": "New feature released!",
        "timestamp": "2026-01-14T10:30:00.000Z"
      },
      "unreadCount": 5
    }
  ]
}
```

---

### 5.3 Add Group Member

**Method:** `POST`  
**URL:** `/api/groups/:groupId/add`  
**Auth Required:** YES  
**Description:** Add member to group (admin only)

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "username": "newmember"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/groups/507f1f77bcf86cd799439018/add \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"username": "newmember"}'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Member added successfully"
}
```

---

### 5.4 Remove Group Member

**Method:** `POST`  
**URL:** `/api/groups/:groupId/remove`  
**Auth Required:** YES  
**Description:** Remove member from group (admin only)

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "username": "membertoremove"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/groups/507f1f77bcf86cd799439018/remove \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"username": "membertoremove"}'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Member removed successfully"
}
```

---

### 5.5 Update Member Role

**Method:** `POST`  
**URL:** `/api/groups/:groupId/role`  
**Auth Required:** YES  
**Description:** Update member role (admin only)

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "username": "janedoe",
  "role": "moderator"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/groups/507f1f77bcf86cd799439018/role \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "username": "janedoe",
    "role": "moderator"
  }'
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Role updated successfully"
}
```

---

### 5.6 Get Group Messages

**Method:** `GET`  
**URL:** `/api/groups/:groupId/messages`  
**Auth Required:** YES  
**Description:** Get messages from a group

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Query Parameters:**
- `limit` (number, optional) - Messages per page (default: 50)
- `skip` (number, optional) - Skip messages (for pagination)

**cURL:**
```bash
curl -X GET "http://localhost:4000/api/groups/507f1f77bcf86cd799439018/messages?limit=50" \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "messages": [
    {
      "_id": "507f1f77bcf86cd799439019",
      "sender": {
        "username": "johndoe",
        "photo": "/uploads/profiles/photo.jpg"
      },
      "content": "Hello everyone!",
      "timestamp": "2026-01-14T10:50:00.000Z"
    }
  ],
  "total": 250,
  "hasMore": true
}
```

---

### 5.7 Send Group Message

**Method:** `POST`  
**URL:** `/api/groups/:groupId/message`  
**Auth Required:** YES  
**Description:** Send message to group

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Request Body:**
```json
{
  "content": "Hello everyone!",
  "type": "text"
}
```

**cURL:**
```bash
curl -X POST http://localhost:4000/api/groups/507f1f77bcf86cd799439018/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Hello everyone!",
    "type": "text"
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": {
    "_id": "507f1f77bcf86cd799439019",
    "groupId": "507f1f77bcf86cd799439018",
    "sender": "507f1f77bcf86cd799439013",
    "content": "Hello everyone!",
    "timestamp": "2026-01-14T10:50:00.000Z"
  }
}
```

---

## 16. Utility Endpoints

### 16.1 Health Check

**Method:** `GET`  
**URL:** `/api/health`  
**Auth Required:** NO  
**Description:** Check if API is running (for monitoring/load balancers)

**Headers:** None required

**cURL:**
```bash
curl -X GET http://localhost:4000/api/health
```

**Response (200 OK):**
```json
{
  "status": "ok",
  "timestamp": 1736863800000,
  "environment": "development",
  "version": "1.0.0"
}
```

---

### 16.2 Get Online Users

**Method:** `GET`  
**URL:** `/api/online-users`  
**Auth Required:** YES  
**Description:** Get list of currently online users

**Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL:**
```bash
curl -X GET http://localhost:4000/api/online-users \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
{
  "success": true,
  "onlineUsers": [
    {
      "username": "johndoe",
      "photo": "/uploads/profiles/photo1.jpg",
      "status": "online",
      "lastSeen": "2026-01-14T10:55:00.000Z"
    },
    {
      "username": "janedoe",
      "photo": "/uploads/profiles/photo2.jpg",
      "status": "online",
      "lastSeen": "2026-01-14T10:54:00.000Z"
    }
  ],
  "total": 2
}
```

---

## Error Responses

All endpoints may return these standard error responses:

### 401 Unauthorized
```json
{
  "success": false,
  "error": "No token provided" | "Invalid token" | "Token expired"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": "Access denied" | "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Resource not found" | "User not found" | "Chat not found"
}
```

### 400 Bad Request
```json
{
  "success": false,
  "error": "Invalid input" | "Missing required fields",
  "details": {
    "field": "Specific error message"
  }
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Internal server error",
  "message": "Something went wrong"
}
```

---

## Authentication

Most endpoints require JWT authentication. Include the token in the Authorization header:

```bash
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Get a token by logging in:
```bash
TOKEN=$(curl -X POST http://localhost:4000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}' \
  | jq -r '.token')
```

Then use it in subsequent requests:
```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:4000/api/profile/johndoe
```

---

**Note:** This documentation covers the main endpoints. For additional endpoints (Communities, Stories, Vlogs, Location, Posts, Friends, Voice Channels, Calls), refer to the full API or use the pattern shown above.

**Total Documented:** 40+ endpoints with full examples  
**Remaining:** ~70 endpoints follow similar patterns
