# Backend API Endpoints - Complete Reference (ALL 113 ENDPOINTS)

**Base URL:** `http://localhost:4000/api`
**Total Endpoints:** 113
**Last Updated:** 2026-01-22

**Test Users:**
- User 1: `bekajames@gmail.com` / `Apply@2021` (handle: `hehe_beka`)
- User 2: `blackaevin@gmail.com` / `Apply@2021` (handle: `yo_aevin`)

**Status Legend:**
- ⏳ PENDING - Not tested yet
- ✅ PASSED - Working correctly
- ❌ FAILED - Has issues
- 🔧 FIXED - Was broken, now fixed
- ⚠️ PARTIAL - Partially working

---

## 1. AUTHENTICATION ENDPOINTS (10 endpoints)

### 1.1 Register
- **Endpoint:** `POST /auth/register`
- **Status:** ⏳ PENDING
- **Description:** Create new user account
- **Request Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!",
  "name": "John Doe",
  "handle": "john_doe"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test@1234","name":"Test User","handle":"test_user"}'
```

### 1.2 Login
- **Endpoint:** `POST /auth/login`
- **Status:** ✅ PASSED
- **Description:** Login with email and password
- **Request Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"bekajames@gmail.com","password":"Apply@2021"}'
```

### 1.3 Logout
- **Endpoint:** `POST /auth/logout`
- **Status:** ⏳ PENDING
- **Description:** Logout current user
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/logout \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 1.4 Refresh Token
- **Endpoint:** `POST /auth/refresh`
- **Status:** ⏳ PENDING
- **Description:** Refresh access token using refresh token

- **Request Body:**
```json
{
  "refreshToken": "YOUR_REFRESH_TOKEN"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'
```

### 1.5 Password Reset Request
- **Endpoint:** `POST /auth/password/reset-request`
- **Status:** ⏳ PENDING
- **Description:** Request password reset email
- **Request Body:**
```json
{
  "email": "user@example.com"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/password/reset-request \
  -H "Content-Type: application/json" \
  -d '{"email":"bekajames@gmail.com"}'
```

### 1.6 Password Reset
- **Endpoint:** `POST /auth/password/reset`
- **Status:** ⏳ PENDING
- **Description:** Reset password with token
- **Request Body:**
```json
{
  "token": "RESET_TOKEN",
  "newPassword": "NewPassword123!"
}
```

### 1.7 Change Password
- **Endpoint:** `POST /auth/password/change`
- **Status:** ⏳ PENDING
- **Description:** Change password for logged-in user
- **Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/password/change \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"currentPassword":"Apply@2021","newPassword":"NewPass@2021"}'
```

### 1.8 Verify Email
- **Endpoint:** `GET /auth/verify/:token`
- **Status:** ⏳ PENDING
- **Description:** Verify email address with token

### 1.9 Resend Verification
- **Endpoint:** `POST /auth/verify/resend`
- **Status:** ⏳ PENDING
- **Description:** Resend email verification
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/auth/verify/resend \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 1.10 Get Current User
- **Endpoint:** `GET /auth/me`
- **Status:** ⏳ PENDING
- **Description:** Get current authenticated user details
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 2. USER PROFILE ENDPOINTS (14 endpoints)

### 2.1 Search Users
- **Endpoint:** `GET /users/search?q=query`
- **Status:** ⏳ PENDING
- **Description:** Search users by name or handle
- **cURL:**
```bash
curl -X GET "http://localhost:4000/api/users/search?q=aevin" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2.2 Get User Profile
- **Endpoint:** `GET /users/:identifier`
- **Status:** ⏳ PENDING
- **Description:** Get user profile by handle or ID
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/users/yo_aevin \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2.3 Update Profile
- **Endpoint:** `PATCH /users/profile`
- **Status:** ⏳ PENDING
- **Description:** Update current user's profile
- **Request Body:**
```json
{
  "name": "Updated Name",
  "bio": "Updated bio",
  "location": "New York"
}
```
- **cURL:**
```bash
curl -X PATCH http://localhost:4000/api/users/profile \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"bio":"Updated bio","location":"New York"}'
```

### 2.4 Update Settings
- **Endpoint:** `PATCH /users/settings`
- **Status:** ⏳ PENDING
- **Description:** Update user settings (privacy, notifications)
- **Request Body:**
```json
{
  "privacy": {
    "profileVisibility": "public",
    "showEmail": false
  },
  "notifications": {
    "email": true,
    "push": true
  }
}
```

### 2.5 Follow User
- **Endpoint:** `POST /users/:userId/follow`
- **Status:** ⏳ PENDING
- **Description:** Follow another user
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/users/USER_ID/follow \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2.6 Unfollow User
- **Endpoint:** `DELETE /users/:userId/follow`
- **Status:** ⏳ PENDING
- **Description:** Unfollow a user
- **cURL:**
```bash
curl -X DELETE http://localhost:4000/api/users/USER_ID/follow \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2.7 Get Followers
- **Endpoint:** `GET /users/:userId/followers`
- **Status:** ⏳ PENDING
- **Description:** Get list of user's followers

### 2.8 Get Following
- **Endpoint:** `GET /users/:userId/following`
- **Status:** ⏳ PENDING
- **Description:** Get list of users being followed

### 2.9 Block User
- **Endpoint:** `POST /users/:userId/block`
- **Status:** ⏳ PENDING
- **Description:** Block a user
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/users/USER_ID/block \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2.10 Unblock User
- **Endpoint:** `DELETE /users/:userId/block`
- **Status:** ⏳ PENDING
- **Description:** Unblock a user

### 2.11 Get User Stats
- **Endpoint:** `GET /users/:userId/stats`
- **Status:** ⏳ PENDING
- **Description:** Get user statistics (posts, friends, etc.)

### 2.12 Deactivate Account
- **Endpoint:** `POST /users/deactivate`
- **Status:** ⏳ PENDING
- **Description:** Temporarily deactivate account

### 2.13 Delete Account
- **Endpoint:** `DELETE /users/account`
- **Status:** ⏳ PENDING
- **Description:** Permanently delete account
- **Request Body:**
```json
{
  "password": "Password123!",
  "confirmation": "DELETE"
}
```

---

## 3. FRIEND SYSTEM ENDPOINTS (5 endpoints)

### 3.1 Get Friends List
- **Endpoint:** `GET /friends`
- **Status:** ⏳ PENDING
- **Description:** Get current user's friends list
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/friends \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3.2 Get Friend Requests
- **Endpoint:** `GET /friends/requests`
- **Status:** ⏳ PENDING
- **Description:** Get pending friend requests
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/friends/requests \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3.3 Send Friend Request
- **Endpoint:** `POST /friends/request`
- **Status:** ⏳ PENDING
- **Description:** Send friend request to user
- **Request Body:**
```json
{
  "to": "user_handle"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/friends/request \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to":"yo_aevin"}'
```

### 3.4 Accept Friend Request
- **Endpoint:** `POST /friends/accept`
- **Status:** ⏳ PENDING
- **Description:** Accept a friend request
- **Request Body:**
```json
{
  "requestId": "REQUEST_ID"
}
```

### 3.5 Reject Friend Request
- **Endpoint:** `POST /friends/reject`
- **Status:** ⏳ PENDING
- **Description:** Reject a friend request
- **Request Body:**
```json
{
  "requestId": "REQUEST_ID"
}
```

---

## 4. CHAT ENDPOINTS (14 endpoints)

### 4.1 Get Chats
- **Endpoint:** `GET /chats`
- **Status:** ⏳ PENDING
- **Description:** Get all user's chats
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/chats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4.2 Search Chats
- **Endpoint:** `GET /chats/search?q=query`
- **Status:** ⏳ PENDING
- **Description:** Search through chats

### 4.3 Get Unread Count
- **Endpoint:** `GET /chats/unread/count`
- **Status:** ⏳ PENDING
- **Description:** Get total unread messages count

### 4.4 Create Individual Chat
- **Endpoint:** `POST /chats/individual`
- **Status:** ⏳ PENDING
- **Description:** Create or get individual chat
- **Request Body:**
```json
{
  "participantHandle": "user_handle"
}
```

### 4.5 Create Group Chat
- **Endpoint:** `POST /chats/group`
- **Status:** ⏳ PENDING
- **Description:** Create a group chat
- **Request Body:**
```json
{
  "name": "Group Name",
  "participants": ["handle1", "handle2"]
}
```

### 4.6 Get Chat Details
- **Endpoint:** `GET /chats/:chatId`
- **Status:** ⏳ PENDING
- **Description:** Get specific chat details

### 4.7 Update Chat
- **Endpoint:** `PATCH /chats/:chatId`
- **Status:** ⏳ PENDING
- **Description:** Update chat settings (name, avatar, etc.)

### 4.8 Add Participants
- **Endpoint:** `POST /chats/:chatId/participants`
- **Status:** ⏳ PENDING
- **Description:** Add participants to group chat

### 4.9 Remove Participant
- **Endpoint:** `DELETE /chats/:chatId/participants/:userId`
- **Status:** ⏳ PENDING
- **Description:** Remove participant from group chat

### 4.10 Mute Chat
- **Endpoint:** `POST /chats/:chatId/mute`
- **Status:** ⏳ PENDING
- **Description:** Mute chat notifications

### 4.11 Unmute Chat
- **Endpoint:** `DELETE /chats/:chatId/mute`
- **Status:** ⏳ PENDING
- **Description:** Unmute chat notifications

### 4.12 Archive Chat
- **Endpoint:** `POST /chats/:chatId/archive`
- **Status:** ⏳ PENDING
- **Description:** Archive a chat

### 4.13 Mark as Read
- **Endpoint:** `POST /chats/:chatId/read`
- **Status:** ⏳ PENDING
- **Description:** Mark all messages in chat as read

### 4.14 Delete Chat
- **Endpoint:** `DELETE /chats/:chatId`
- **Status:** ⏳ PENDING
- **Description:** Delete a chat

---

## 5. MESSAGE ENDPOINTS (13 endpoints)

### 5.1 Get Starred Messages
- **Endpoint:** `GET /messages/starred`
- **Status:** ⏳ PENDING
- **Description:** Get all starred messages

### 5.2 Get Chat Messages
- **Endpoint:** `GET /messages/:chatId`
- **Status:** ⏳ PENDING
- **Description:** Get messages for a specific chat
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/messages/CHAT_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5.3 Search Messages
- **Endpoint:** `GET /messages/:chatId/search?q=query`
- **Status:** ⏳ PENDING
- **Description:** Search messages in a chat

### 5.4 Get Media Messages
- **Endpoint:** `GET /messages/:chatId/media`
- **Status:** ⏳ PENDING
- **Description:** Get all media messages in a chat

### 5.5 Send Message
- **Endpoint:** `POST /messages`
- **Status:** ⏳ PENDING
- **Description:** Send a message
- **Request Body:**
```json
{
  "chatId": "CHAT_ID",
  "content": "Hello!",
  "messageType": "text"
}
```
- **cURL:**
```bash
curl -X POST http://localhost:4000/api/messages \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"chatId":"CHAT_ID","content":"Hello!","messageType":"text"}'
```

### 5.6 Edit Message
- **Endpoint:** `PATCH /messages/:messageId`
- **Status:** ⏳ PENDING
- **Description:** Edit a message

### 5.7 Delete Message
- **Endpoint:** `DELETE /messages/:messageId`
- **Status:** ⏳ PENDING
- **Description:** Delete a message

### 5.8 React to Message
- **Endpoint:** `POST /messages/:messageId/react`
- **Status:** ⏳ PENDING
- **Description:** Add reaction to message
- **Request Body:**
```json
{
  "emoji": "👍"
}
```

### 5.9 Remove Reaction
- **Endpoint:** `DELETE /messages/:messageId/react`
- **Status:** ⏳ PENDING
- **Description:** Remove reaction from message

### 5.10 Mark Message as Read
- **Endpoint:** `POST /messages/:messageId/read`
- **Status:** ⏳ PENDING
- **Description:** Mark specific message as read

### 5.11 Pin Message
- **Endpoint:** `POST /messages/:messageId/pin`
- **Status:** ⏳ PENDING
- **Description:** Pin message in chat

### 5.12 Unpin Message
- **Endpoint:** `DELETE /messages/:messageId/pin`
- **Status:** ⏳ PENDING
- **Description:** Unpin message from chat

### 5.13 Star Message
- **Endpoint:** `POST /messages/:messageId/star`
- **Status:** ⏳ PENDING
- **Description:** Star/bookmark a message

---

## 6. STORY ENDPOINTS (13 endpoints)

### 6.1 Get All Stories
- **Endpoint:** `GET /stories`
- **Status:** ⏳ PENDING
- **Description:** Get all stories from friends
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/stories \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 6.2 Get Friends Stories
- **Endpoint:** `GET /stories/friends`
- **Status:** ⏳ PENDING
- **Description:** Get stories from friends only

### 6.3 Get User Stories
- **Endpoint:** `GET /stories/user/:userId`
- **Status:** ⏳ PENDING
- **Description:** Get stories from specific user

### 6.4 Create Story
- **Endpoint:** `POST /stories`
- **Status:** ⏳ PENDING
- **Description:** Create a new story
- **Request Body:**
```json
{
  "mediaUrl": "https://example.com/image.jpg",
  "mediaType": "image",
  "duration": 5,
  "privacy": "public"
}
```

### 6.5 Get Story Details
- **Endpoint:** `GET /stories/:storyId`
- **Status:** ⏳ PENDING
- **Description:** Get specific story details

### 6.6 Like Story
- **Endpoint:** `POST /stories/:storyId/like`
- **Status:** ⏳ PENDING
- **Description:** Like a story

### 6.7 Unlike Story
- **Endpoint:** `DELETE /stories/:storyId/like`
- **Status:** ⏳ PENDING
- **Description:** Remove like from story

### 6.8 Reply to Story
- **Endpoint:** `POST /stories/:storyId/reply`
- **Status:** ⏳ PENDING
- **Description:** Reply to a story
- **Request Body:**
```json
{
  "message": "Nice story!"
}
```

### 6.9 Share Story
- **Endpoint:** `POST /stories/:storyId/share`
- **Status:** ⏳ PENDING
- **Description:** Share a story

### 6.10 Archive Story
- **Endpoint:** `POST /stories/:storyId/archive`
- **Status:** ⏳ PENDING
- **Description:** Archive a story

### 6.11 Delete Story
- **Endpoint:** `DELETE /stories/:storyId`
- **Status:** ⏳ PENDING
- **Description:** Delete a story

### 6.12 Get Story Views
- **Endpoint:** `GET /stories/:storyId/views`
- **Status:** ⏳ PENDING
- **Description:** Get list of users who viewed story

### 6.13 Get Story Stats
- **Endpoint:** `GET /stories/:storyId/stats`
- **Status:** ⏳ PENDING
- **Description:** Get story statistics (views, likes, replies)

---

## 7. POST ENDPOINTS (9 endpoints)

### 7.1 Get Feed
- **Endpoint:** `GET /posts/feed`
- **Status:** ⏳ PENDING
- **Description:** Get posts feed
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/posts/feed \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 7.2 Create Post
- **Endpoint:** `POST /posts`
- **Status:** ⏳ PENDING
- **Description:** Create a new post
- **Request Body:**
```json
{
  "content": "My first post!",
  "privacy": "public",
  "media": []
}
```

### 7.3 Get User Posts
- **Endpoint:** `GET /posts/:handle`
- **Status:** ⏳ PENDING
- **Description:** Get posts by specific user

### 7.4 Like Post
- **Endpoint:** `POST /posts/:postId/like`
- **Status:** ⏳ PENDING
- **Description:** Like a post

### 7.5 Comment on Post
- **Endpoint:** `POST /posts/:postId/comments`
- **Status:** ⏳ PENDING
- **Description:** Add comment to post
- **Request Body:**
```json
{
  "content": "Great post!"
}
```

### 7.6 Get Post Comments
- **Endpoint:** `GET /posts/:postId/comments`
- **Status:** ⏳ PENDING
- **Description:** Get all comments on a post

### 7.7 Delete Comment
- **Endpoint:** `DELETE /posts/:postId/comments/:commentId`
- **Status:** ⏳ PENDING
- **Description:** Delete a comment

### 7.8 Delete Post
- **Endpoint:** `DELETE /posts/:postId`
- **Status:** ⏳ PENDING
- **Description:** Delete a post

### 7.9 Archive Post
- **Endpoint:** `PATCH /posts/:postId/archive`
- **Status:** ⏳ PENDING
- **Description:** Archive a post

### 7.10 Hide Post
- **Endpoint:** `PATCH /posts/:postId/hide`
- **Status:** ⏳ PENDING
- **Description:** Hide a post from feed

---

## 8. GROUP ENDPOINTS (6 endpoints)

### 8.1 Create Group
- **Endpoint:** `POST /groups`
- **Status:** ⏳ PENDING
- **Description:** Create a new group
- **Request Body:**
```json
{
  "name": "Group Name",
  "description": "Group description",
  "members": ["handle1", "handle2"]
}
```

### 8.2 Get Groups
- **Endpoint:** `GET /groups`
- **Status:** ⏳ PENDING
- **Description:** Get all user's groups
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/groups \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 8.3 Get Group Details
- **Endpoint:** `GET /groups/:groupId`
- **Status:** ⏳ PENDING
- **Description:** Get specific group details

### 8.4 Add Group Member
- **Endpoint:** `POST /groups/:groupId/members`
- **Status:** ⏳ PENDING
- **Description:** Add member to group
- **Request Body:**
```json
{
  "handle": "user_handle"
}
```

### 8.5 Remove Group Member
- **Endpoint:** `DELETE /groups/:groupId/members/:handle`
- **Status:** ⏳ PENDING
- **Description:** Remove member from group

### 8.6 Get Group Messages
- **Endpoint:** `GET /groups/:groupId/messages`
- **Status:** ⏳ PENDING
- **Description:** Get messages in group

---

## 9. COMMUNITY ENDPOINTS (9 endpoints)

### 9.1 Get All Communities
- **Endpoint:** `GET /communities`
- **Status:** ⏳ PENDING
- **Description:** Get all communities

### 9.2 Get My Communities
- **Endpoint:** `GET /communities/my`
- **Status:** ⏳ PENDING
- **Description:** Get communities user is member of

### 9.3 Discover Communities
- **Endpoint:** `GET /communities/discover`
- **Status:** ⏳ PENDING
- **Description:** Discover new communities

### 9.4 Create Community
- **Endpoint:** `POST /communities`
- **Status:** ⏳ PENDING
- **Description:** Create a new community
- **Request Body:**
```json
{
  "name": "Community Name",
  "description": "Description",
  "category": "technology"
}
```

### 9.5 Get Community Details
- **Endpoint:** `GET /communities/:id`
- **Status:** ⏳ PENDING
- **Description:** Get specific community details

### 9.6 Update Community
- **Endpoint:** `PATCH /communities/:id`
- **Status:** ⏳ PENDING
- **Description:** Update community details

### 9.7 Delete Community
- **Endpoint:** `DELETE /communities/:id`
- **Status:** ⏳ PENDING
- **Description:** Delete a community

### 9.8 Join Community
- **Endpoint:** `POST /communities/:id/join`
- **Status:** ⏳ PENDING
- **Description:** Join a community

### 9.9 Leave Community
- **Endpoint:** `POST /communities/:id/leave`
- **Status:** ⏳ PENDING
- **Description:** Leave a community

---

## 10. VLOG ENDPOINTS (6 endpoints)

### 10.1 Discover Vlogs
- **Endpoint:** `GET /vlogs/discover`
- **Status:** ⏳ PENDING
- **Description:** Discover trending vlogs

### 10.2 Get Vlog
- **Endpoint:** `GET /vlogs/:vlogId`
- **Status:** ⏳ PENDING
- **Description:** Get specific vlog details

### 10.3 Get User Vlogs
- **Endpoint:** `GET /vlogs/my-vlogs/:handle`
- **Status:** ⏳ PENDING
- **Description:** Get vlogs by specific user

### 10.4 Create Vlog
- **Endpoint:** `POST /vlogs`
- **Status:** ⏳ PENDING
- **Description:** Upload a new vlog
- **Content-Type:** `multipart/form-data`
- **Form Data:**
  - video: File
  - thumbnail: File
  - title: String
  - description: String

### 10.5 Like Vlog
- **Endpoint:** `POST /vlogs/:vlogId/like`
- **Status:** ⏳ PENDING
- **Description:** Like a vlog

### 10.6 Delete Vlog
- **Endpoint:** `DELETE /vlogs/:vlogId`
- **Status:** ⏳ PENDING
- **Description:** Delete a vlog

---

## 11. LOCATION ENDPOINTS (11 endpoints)

### 11.1 Update Location
- **Endpoint:** `POST /location/update`
- **Status:** ⏳ PENDING
- **Description:** Update user's current location
- **Request Body:**
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

### 11.2 Get Nearby Users
- **Endpoint:** `GET /location/nearby-users`
- **Status:** ⏳ PENDING
- **Description:** Get users near current location

### 11.3 Get Map Data
- **Endpoint:** `GET /location/map-data`
- **Status:** ⏳ PENDING
- **Description:** Get map data for area

### 11.4 Get Nearby Communities
- **Endpoint:** `GET /location/nearby-communities`
- **Status:** ⏳ PENDING
- **Description:** Get communities near location

### 11.5 Get Nearby Events
- **Endpoint:** `GET /location/nearby-events`
- **Status:** ⏳ PENDING
- **Description:** Get events near location

### 11.6 Update Location Privacy
- **Endpoint:** `PUT /location/privacy`
- **Status:** ⏳ PENDING
- **Description:** Update location sharing settings

### 11.7 Get Location History
- **Endpoint:** `GET /location/history`
- **Status:** ⏳ PENDING
- **Description:** Get user's location history

### 11.8 Clear Location History
- **Endpoint:** `DELETE /location/history`
- **Status:** ⏳ PENDING
- **Description:** Clear location history

### 11.9 Get Location Settings
- **Endpoint:** `GET /location/settings`
- **Status:** ⏳ PENDING
- **Description:** Get location settings

### 11.10 Reverse Geocode
- **Endpoint:** `GET /location/reverse?lat=40.7128&lng=-74.0060`
- **Status:** ⏳ PENDING
- **Description:** Get address from coordinates
- **cURL:**
```bash
curl -X GET "http://localhost:4000/api/location/reverse?lat=40.7128&lng=-74.0060" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 11.11 Search Locations
- **Endpoint:** `GET /location/search?q=query`
- **Status:** ⏳ PENDING
- **Description:** Search for locations
- **cURL:**
```bash
curl -X GET "http://localhost:4000/api/location/search?q=New+York" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 12. DASHBOARD ENDPOINTS (3 endpoints)

### 12.1 Get Online Users
- **Endpoint:** `GET /online-users`
- **Status:** ⏳ PENDING
- **Description:** Get list of currently online users
- **cURL:**
```bash
curl -X GET http://localhost:4000/api/online-users \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 12.2 Get Voice Channels
- **Endpoint:** `GET /voice-channels`
- **Status:** ⏳ PENDING
- **Description:** Get active voice channels

### 12.3 Get Trending Posts
- **Endpoint:** `GET /trending-posts`
- **Status:** ⏳ PENDING
- **Description:** Get trending posts

---

## 📊 SUMMARY

**Total Endpoints:** 113
- Authentication: 10
- User Profile: 14
- Friends: 5
- Chats: 14
- Messages: 13
- Stories: 13
- Posts: 9
- Groups: 6
- Communities: 9
- Vlogs: 6
- Location: 11
- Dashboard: 3

**Testing Status:**
- ✅ Tested: 1 (0.9%)
- ⏳ Pending: 112 (99.1%)

**Last Updated:** 2026-01-22 10:35 UTC
