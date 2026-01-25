# Frontend API Calls - Complete Reference (ALL FEATURES)

**Frontend URL:** `http://localhost:5173`
**API Base:** `http://localhost:4000/api`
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

## 📋 TABLE OF CONTENTS

1. [Authentication Flows](#1-authentication-flows)
2. [Home Page Features](#2-home-page-features)
3. [Profile Page Features](#3-profile-page-features)
4. [Friends Page Features](#4-friends-page-features)
5. [Chat/Messaging Features](#5-chatmessaging-features)
6. [Stories Page Features](#6-stories-page-features)
7. [Posts Features](#7-posts-features)
8. [Groups Page Features](#8-groups-page-features)
9. [Communities Page Features](#9-communities-page-features)
10. [Vlog Features](#10-vlog-features)
11. [Location Features](#11-location-features)
12. [Settings Page Features](#12-settings-page-features)
13. [Video Call Features](#13-video-call-features)
14. [Search Features](#14-search-features)
15. [Online Users Feature](#15-online-users-feature)

---

## 1. AUTHENTICATION FLOWS

### 1.1 Login Flow
- **Page:** `/login`
- **Component:** `client/src/pages/Login.jsx`
- **API Call:** `POST /api/auth/login`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Navigate to http://localhost:5173/login
  2. Enter email: `bekajames@gmail.com`
  3. Enter password: `Apply@2021`
  4. Click "Login"
  5. Should redirect to home page
  6. Token should be stored in Redux
  7. User should be authenticated

### 1.2 Register Flow
- **Page:** `/register`
- **Component:** `client/src/pages/Register.jsx`
- **API Call:** `POST /api/auth/register`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Navigate to http://localhost:5173/register
  2. Fill in registration form
  3. Submit
  4. Should create account and redirect

### 1.3 Logout Flow
- **Component:** Sidebar/Header
- **API Call:** `POST /api/auth/logout`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click logout button
  2. Should clear Redux state
  3. Should redirect to login

### 1.4 Password Reset Flow
- **Page:** `/forgot-password`
- **API Calls:** 
  - `POST /api/auth/password/reset-request`
  - `POST /api/auth/password/reset`
- **Status:** ⏳ PENDING

---

## 2. HOME PAGE FEATURES

### 2.1 Load Home Feed
- **Page:** `/`
- **Component:** `client/src/pages/Home.jsx`
- **API Calls:**
  - `GET /api/posts/feed`
  - `GET /api/stories`
  - `GET /api/online-users`
  - `GET /api/communities/discover`
  - `GET /api/vlogs/discover`
  - `GET /api/trending-posts`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Login and navigate to home
  2. Should see posts feed
  3. Should see stories at top
  4. Should see online users count
  5. Should see trending content

### 2.2 Create Post from Home
- **Component:** `client/src/components/posts/PostCreator.jsx`
- **API Call:** `POST /api/posts`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "What's on your mind?"
  2. Type content
  3. Add media (optional)
  4. Post
  5. Should appear in feed

### 2.3 View Online Users
- **Component:** `client/src/components/users/OnlineUsersModal.jsx`
- **API Call:** `GET /api/online-users`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Online Users" button
  2. Should show modal with online users
  3. Should update in real-time

---

## 3. PROFILE PAGE FEATURES

### 3.1 View Own Profile
- **Page:** `/profile`
- **Component:** `client/src/pages/Profile.jsx`
- **API Calls:**
  - `GET /api/users/:handle`
  - `GET /api/posts/:handle`
  - `GET /api/friends`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Profile" in sidebar
  2. Should show user's avatar
  3. Should show user's posts
  4. Should show friends list
  5. Should show edit button

### 3.2 View Other User Profile
- **Page:** `/profile/:userId`
- **Component:** `client/src/pages/Profile.jsx`
- **API Call:** `GET /api/users/:handle`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Navigate to `/profile/yo_aevin`
  2. Should show user's profile
  3. Should show "Add Friend" button
  4. Should show "Message" button

### 3.3 Send Friend Request
- **Component:** `client/src/pages/Profile.jsx`
- **API Call:** `POST /api/friends/request`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Go to another user's profile
  2. Click "Add Friend"
  3. Should show success notification
  4. Button should change to "Request Sent"

### 3.4 Send Message from Profile
- **Component:** `client/src/pages/Profile.jsx`
- **API Calls:**
  - `GET /api/chats`
  - `POST /api/chats/individual`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Go to friend's profile
  2. Click "Message" button
  3. Should open chat or redirect to chat page

### 3.5 Edit Profile
- **Page:** `/profile/edit`
- **Component:** `client/src/pages/ProfileEdit.jsx`
- **API Call:** `PATCH /api/users/profile`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Edit Profile"
  2. Update bio, avatar, etc.
  3. Save changes
  4. Should update profile

---

## 4. FRIENDS PAGE FEATURES

### 4.1 View Friends List
- **Page:** `/friends`
- **Component:** `client/src/pages/Friends.jsx`
- **API Call:** `GET /api/friends`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Friends" in sidebar
  2. Should show all friends
  3. Should show online status

### 4.2 View Friend Requests
- **Page:** `/friends` (Requests tab)
- **API Call:** `GET /api/friends/requests`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Go to Friends page
  2. Click "Requests" tab
  3. Should show pending requests

### 4.3 Accept Friend Request
- **API Call:** `POST /api/friends/accept`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Accept" on a request
  2. Should add to friends list
  3. Should remove from requests

### 4.4 Reject Friend Request
- **API Call:** `POST /api/friends/reject`
- **Status:** ⏳ PENDING

### 4.5 Remove Friend
- **API Call:** `DELETE /api/friends/:friendId`
- **Status:** ⏳ PENDING

### 4.6 Search Friends
- **Component:** Search bar in Friends page
- **API Call:** `GET /api/users/search?q=query`
- **Status:** ⏳ PENDING

---

## 5. CHAT/MESSAGING FEATURES

### 5.1 View Chat List
- **Page:** `/chats`
- **Component:** `client/src/components/chat/ChatList.jsx`
- **API Calls:**
  - `GET /api/chats`
  - `GET /api/groups`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Chats" in sidebar
  2. Should show all conversations
  3. Should show last message preview
  4. Should show unread count

### 5.2 Open Chat
- **Page:** `/chats/:chatId`
- **Component:** `client/src/components/chat/ChatWindow.jsx`
- **API Calls:**
  - `GET /api/chats/:chatId`
  - `GET /api/messages/:chatId`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click on a chat
  2. Should load message history
  3. Should show other user's avatar
  4. Should show online status

### 5.3 Send Text Message
- **Component:** `client/src/components/chat/MessageInput.jsx`
- **API Call:** `POST /api/messages`
- **WebSocket:** `message:send`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Type message in input
  2. Press Enter or click Send
  3. Should appear in chat immediately
  4. Should show "Sent" status
  5. Other user should receive via WebSocket

### 5.4 Send Image Message
- **API Calls:**
  - `POST /api/upload/media`
  - `POST /api/messages`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click image icon
  2. Select image
  3. Should upload and send
  4. Should display in chat

### 5.5 Send File Attachment
- **API Calls:**
  - `POST /api/upload/media`
  - `POST /api/messages`
- **Status:** ⏳ PENDING

### 5.6 Typing Indicator
- **WebSocket:** `typing:start` / `typing:stop`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Start typing in chat
  2. Other user should see "typing..."
  3. Stop typing
  4. Indicator should disappear

### 5.7 Read Receipts
- **WebSocket:** `message:read`
- **API Call:** `POST /api/chats/:chatId/read`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Open chat with unread messages
  2. Should mark as read
  3. Sender should see "Read" status

### 5.8 React to Message
- **API Call:** `POST /api/messages/:messageId/react`
- **Status:** ⏳ PENDING

### 5.9 Pin Message
- **API Call:** `POST /api/messages/:messageId/pin`
- **Status:** ⏳ PENDING

### 5.10 Star Message
- **API Call:** `POST /api/messages/:messageId/star`
- **Status:** ⏳ PENDING

### 5.11 Search Messages
- **API Call:** `GET /api/messages/:chatId/search`
- **Status:** ⏳ PENDING

### 5.12 Mute Chat
- **API Call:** `POST /api/chats/:chatId/mute`
- **Status:** ⏳ PENDING

### 5.13 Archive Chat
- **API Call:** `POST /api/chats/:chatId/archive`
- **Status:** ⏳ PENDING

---

## 6. STORIES PAGE FEATURES

### 6.1 View All Stories
- **Page:** `/stories`
- **Component:** `client/src/pages/Stories.jsx`
- **API Call:** `GET /api/stories`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Stories" in sidebar
  2. Should show all friends' stories
  3. Should show "Your Story" option

### 6.2 Create Story with Image
- **Component:** `client/src/components/stories/EnhancedStoryCreator.jsx`
- **API Call:** `POST /api/stories`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Your Story"
  2. Upload image
  3. Post story
  4. Should appear in stories feed

### 6.3 Create Story with Video
- **API Call:** `POST /api/stories`
- **Status:** ⏳ PENDING

### 6.4 Add Text to Story
- **Component:** Text editor in story creator
- **Status:** ⏳ PENDING

### 6.5 Add Stickers to Story
- **Component:** `client/src/components/stories/StickerPicker.jsx`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click sticker icon
  2. Select sticker
  3. Position and resize
  4. Should add to story

### 6.6 Add GIF to Story
- **Component:** `client/src/components/stories/GIFPicker.jsx`
- **API:** Giphy API
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click GIF icon
  2. Search for GIF
  3. Select GIF
  4. Should add to story

### 6.7 Add Drawing to Story
- **Component:** `client/src/components/stories/DrawingCanvas.jsx`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click draw icon
  2. Select color and brush size
  3. Draw on canvas
  4. Should save drawing

### 6.8 Add Mention to Story
- **Component:** `client/src/components/stories/MentionPicker.jsx`
- **API Call:** `GET /api/users/search`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click mention icon
  2. Search for user
  3. Select user
  4. Should add mention tag

### 6.9 Add Location to Story
- **Component:** `client/src/components/stories/LocationPicker.jsx`
- **API Call:** `GET /api/location/search`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click location icon
  2. Search for location
  3. Select location
  4. Should add location tag

### 6.10 View Story
- **Component:** `client/src/components/stories/StoryViewer.jsx`
- **API Call:** `POST /api/stories/:storyId/view`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click on a story ring
  2. Should open fullscreen viewer
  3. Should auto-progress through stories
  4. Can swipe left/right

### 6.11 Like Story
- **API Call:** `POST /api/stories/:storyId/like`
- **Status:** ⏳ PENDING

### 6.12 Reply to Story
- **API Call:** `POST /api/stories/:storyId/reply`
- **Status:** ⏳ PENDING

### 6.13 Share Story
- **API Call:** `POST /api/stories/:storyId/share`
- **Status:** ⏳ PENDING

### 6.14 Delete Story
- **API Call:** `DELETE /api/stories/:storyId`
- **Status:** ⏳ PENDING

### 6.15 View Story Viewers
- **API Call:** `GET /api/stories/:storyId/views`
- **Status:** ⏳ PENDING

### 6.16 View Story Stats
- **API Call:** `GET /api/stories/:storyId/stats`
- **Status:** ⏳ PENDING

---

## 7. POSTS FEATURES

### 7.1 View Feed
- **Page:** `/` (Home)
- **API Call:** `GET /api/posts/feed`
- **Status:** ⏳ PENDING

### 7.2 Create Text Post
- **Component:** `client/src/components/posts/PostCreator.jsx`
- **API Call:** `POST /api/posts`
- **Status:** ⏳ PENDING

### 7.3 Create Post with Image
- **API Calls:**
  - `POST /api/upload/media`
  - `POST /api/posts`
- **Status:** ⏳ PENDING

### 7.4 Create Post with Video
- **API Calls:**
  - `POST /api/upload/media`
  - `POST /api/posts`
- **Status:** ⏳ PENDING

### 7.5 Like Post
- **API Call:** `POST /api/posts/:postId/like`
- **Status:** ⏳ PENDING

### 7.6 Comment on Post
- **API Call:** `POST /api/posts/:postId/comments`
- **Status:** ⏳ PENDING

### 7.7 View Comments
- **API Call:** `GET /api/posts/:postId/comments`
- **Status:** ⏳ PENDING

### 7.8 Delete Comment
- **API Call:** `DELETE /api/posts/:postId/comments/:commentId`
- **Status:** ⏳ PENDING

### 7.9 Delete Post
- **API Call:** `DELETE /api/posts/:postId`
- **Status:** ⏳ PENDING

### 7.10 Archive Post
- **API Call:** `PATCH /api/posts/:postId/archive`
- **Status:** ⏳ PENDING

### 7.11 Hide Post
- **API Call:** `PATCH /api/posts/:postId/hide`
- **Status:** ⏳ PENDING

---

## 8. GROUPS PAGE FEATURES

### 8.1 View Groups
- **Page:** `/groups`
- **Component:** `client/src/pages/groups/GroupList.jsx`
- **API Call:** `GET /api/groups`
- **Status:** ⏳ PENDING

### 8.2 Create Group
- **API Call:** `POST /api/groups`
- **Status:** ⏳ PENDING

### 8.3 View Group Details
- **API Call:** `GET /api/groups/:groupId`
- **Status:** ⏳ PENDING

### 8.4 Group Chat
- **Page:** `/groups/:groupId`
- **Component:** `client/src/pages/groups/GroupChat.jsx`
- **API Call:** `GET /api/groups/:groupId/messages`
- **Status:** ⏳ PENDING

### 8.5 Send Group Message
- **API Call:** `POST /api/messages`
- **Status:** ⏳ PENDING

### 8.6 Add Group Member
- **API Call:** `POST /api/groups/:groupId/members`
- **Status:** ⏳ PENDING

### 8.7 Remove Group Member
- **API Call:** `DELETE /api/groups/:groupId/members/:handle`
- **Status:** ⏳ PENDING

---

## 9. COMMUNITIES PAGE FEATURES

### 9.1 View All Communities
- **Page:** `/communities`
- **Component:** `client/src/pages/Communities.jsx`
- **API Call:** `GET /api/communities`
- **Status:** ⏳ PENDING

### 9.2 View My Communities
- **API Call:** `GET /api/communities/my`
- **Status:** ⏳ PENDING

### 9.3 Discover Communities
- **API Call:** `GET /api/communities/discover`
- **Status:** ⏳ PENDING

### 9.4 Create Community
- **API Call:** `POST /api/communities`
- **Status:** ⏳ PENDING

### 9.5 Join Community
- **API Call:** `POST /api/communities/:id/join`
- **Status:** ⏳ PENDING

### 9.6 Leave Community
- **API Call:** `POST /api/communities/:id/leave`
- **Status:** ⏳ PENDING

### 9.7 View Community Details
- **API Call:** `GET /api/communities/:id`
- **Status:** ⏳ PENDING

### 9.8 Update Community
- **API Call:** `PATCH /api/communities/:id`
- **Status:** ⏳ PENDING

### 9.9 Delete Community
- **API Call:** `DELETE /api/communities/:id`
- **Status:** ⏳ PENDING

---

## 10. VLOG FEATURES

### 10.1 Discover Vlogs
- **Page:** `/vlogs`
- **API Call:** `GET /api/vlogs/discover`
- **Status:** ⏳ PENDING

### 10.2 View Vlog
- **Component:** `client/src/components/vlogs/VlogPlayer.jsx`
- **API Calls:**
  - `GET /api/vlogs/:vlogId`
  - `POST /api/vlogs/:vlogId/view`
- **Status:** ⏳ PENDING

### 10.3 Create Vlog
- **Component:** `client/src/components/vlogs/VlogCreator.jsx`
- **API Call:** `POST /api/vlogs`
- **Status:** ⏳ PENDING

### 10.4 Like Vlog
- **API Call:** `POST /api/vlogs/:vlogId/like`
- **Status:** ⏳ PENDING

### 10.5 Comment on Vlog
- **API Call:** `POST /api/vlogs/:vlogId/comment`
- **Status:** ⏳ PENDING

### 10.6 Delete Vlog
- **API Call:** `DELETE /api/vlogs/:vlogId`
- **Status:** ⏳ PENDING

### 10.7 View My Vlogs
- **API Call:** `GET /api/vlogs/my-vlogs/:handle`
- **Status:** ⏳ PENDING

---

## 11. LOCATION FEATURES

### 11.1 Update Location
- **API Call:** `POST /api/location/update`
- **Status:** ⏳ PENDING

### 11.2 View Nearby Users
- **API Call:** `GET /api/location/nearby-users`
- **Status:** ⏳ PENDING

### 11.3 View Map
- **API Call:** `GET /api/location/map-data`
- **Status:** ⏳ PENDING

### 11.4 View Nearby Communities
- **API Call:** `GET /api/location/nearby-communities`
- **Status:** ⏳ PENDING

### 11.5 View Nearby Events
- **API Call:** `GET /api/location/nearby-events`
- **Status:** ⏳ PENDING

### 11.6 Update Location Privacy
- **API Call:** `PUT /api/location/privacy`
- **Status:** ⏳ PENDING

### 11.7 View Location History
- **API Call:** `GET /api/location/history`
- **Status:** ⏳ PENDING

### 11.8 Clear Location History
- **API Call:** `DELETE /api/location/history`
- **Status:** ⏳ PENDING

---

## 12. SETTINGS PAGE FEATURES

### 12.1 View Settings
- **Page:** `/settings`
- **Component:** `client/src/pages/Settings.jsx`
- **API Call:** `GET /api/users/:handle`
- **Status:** ⏳ PENDING

### 12.2 Update Profile Settings
- **API Call:** `PATCH /api/users/profile`
- **Status:** ⏳ PENDING

### 12.3 Update Privacy Settings
- **API Call:** `PATCH /api/users/settings`
- **Status:** ⏳ PENDING

### 12.4 Update Notification Settings
- **API Call:** `PATCH /api/users/settings`
- **Status:** ⏳ PENDING

### 12.5 Change Password
- **API Call:** `POST /api/auth/password/change`
- **Status:** ⏳ PENDING

### 12.6 Deactivate Account
- **API Call:** `POST /api/users/deactivate`
- **Status:** ⏳ PENDING

### 12.7 Delete Account
- **API Call:** `DELETE /api/users/account`
- **Status:** ⏳ PENDING

---

## 13. VIDEO CALL FEATURES (WebSocket)

### 13.1 Initiate Video Call
- **Component:** Call button in chat
- **WebSocket:** `call:initiate`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Open chat with friend
  2. Click video call icon
  3. Should initiate call
  4. Other user should receive call notification

### 13.2 Answer Video Call
- **WebSocket:** `call:answer`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Receive incoming call
  2. Click "Answer"
  3. Should establish WebRTC connection
  4. Should show video streams

### 13.3 End Video Call
- **WebSocket:** `call:end`
- **Status:** ⏳ PENDING

### 13.4 View Call History
- **API Call:** `GET /api/calls/history`
- **Status:** ⏳ PENDING

---

## 14. SEARCH FEATURES

### 14.1 Global Search
- **Component:** `client/src/components/search/GlobalSearch.jsx`
- **API Call:** `GET /api/users/search?q=query`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Type in search bar
  2. Should show user suggestions
  3. Click user to go to profile

---

## 15. ONLINE USERS FEATURE

### 15.1 View Online Users
- **Component:** `client/src/components/users/OnlineUsersModal.jsx`
- **API Call:** `GET /api/online-users`
- **WebSocket:** `user:online` / `user:offline`
- **Status:** ⏳ PENDING
- **Test Steps:**
  1. Click "Online Users" on home page
  2. Should show list of online users
  3. Should update in real-time via WebSocket

---

## 📊 SUMMARY

**Total Frontend Features:** 100+
- Authentication: 4 flows
- Home Page: 3 features
- Profile: 5 features
- Friends: 6 features
- Messaging: 13 features
- Stories: 16 features
- Posts: 11 features
- Groups: 7 features
- Communities: 9 features
- Vlogs: 7 features
- Location: 8 features
- Settings: 7 features
- Video Calls: 4 features
- Search: 1 feature
- Online Users: 1 feature

**Testing Status:**
- ✅ Tested: 0 (0%)
- ⏳ Pending: 100+ (100%)

**Last Updated:** 2026-01-22 10:45 UTC
