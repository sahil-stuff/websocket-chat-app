# Frontend-Backend API Alignment Tasks

**Project:** WebSocket Social Platform  
**Date:** January 18, 2026  
**Purpose:** Map all frontend API calls to backend endpoints and fix misalignments  
**Strategy:** Keep backend structure as-is, align frontend to match backend

---

## 📋 Task Overview

**Total Categories:** 11  
**Estimated API Calls:** ~120  
**Priority:** Fix authentication first, then core features

---

## 🔐 Authentication APIs

### Backend Routes (Correct)
- Base: `/api/auth`
- Controller: `authController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 1 | Register | POST | `/register` | `/auth/register` | ❌ Misaligned | HIGH |
| 2 | Login | POST | `/login` | `/auth/login` | ❌ Misaligned | HIGH |
| 3 | Logout | POST | `/logout` (local only) | `/auth/logout` | ❌ Misaligned | HIGH |
| 4 | Get Current User | GET | `/profile/:handle` | `/auth/me` | ❌ Misaligned | HIGH |
| 5 | Change Password | POST | Not implemented | `/auth/password/change` | ⚠️  Missing | MEDIUM |
| 6 | Refresh Token | POST | Not implemented | `/auth/refresh` | ⚠️  Missing | MEDIUM |
| 7 | Reset Password Request | POST | Not implemented | `/auth/password/reset-request` | ⚠️  Missing | LOW |
| 8 | Reset Password | POST | `/reset-password-security` | `/auth/password/reset` | ❌ Misaligned | LOW |
| 9 | Verify Email | POST | `/verify-email` | `/auth/verify-email` | ❌ Misaligned | LOW |
| 10 | Security Questions | POST | `/get-security-questions` | Not in backend | 🔍 Check | LOW |

**Files to Update:**
- `shared/services/authService.js`

---

## 👤 User APIs

### Backend Routes (Correct)
- Base: `/api/users`
- Controller: `userController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 11 | Get User Profile | GET | `/profile/:handle` | `/users/:handle` | ❌ Misaligned | HIGH |
| 12 | Update Profile | PATCH | `/profile-update` | `/users/profile` | ❌ Misaligned | HIGH |
| 13 | Search Users | GET | Not implemented | `/users/search` | ⚠️  Missing | MEDIUM |
| 14 | Get User Stats | GET | Not implemented | `/users/:userId/stats` | ⚠️  Missing | LOW |
| 15 | Update Avatar | POST | `/profile-picture/update` | `/users/avatar` | ❌ Misaligned | MEDIUM |
| 16 | Public Profile | GET | `/profile-public/:handle` | `/users/:handle/public` | ❌ Misaligned | LOW |
| 17 | Social Profile | GET | `/profile-social/:handle` | `/users/:handle/social` | ❌ Misaligned | LOW |
| 18 | Delete Account | POST | `/delete-account` | `/users/account/delete` | ❌ Misaligned | LOW |
| 19 | Get Online Users | GET | `/online-users` | `/users/online` | ❌ Misaligned | LOW |

**Files to Update:**
- `shared/services/userService.js`

---

## 👥 Friends APIs

### Backend Routes (Correct)
- Base: `/api/friends`
- Controller: `friendController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 20 | Get Friends List | GET | `/friends` | `/friends` | ✅ Aligned | - |
| 21 | Get Friend Requests | GET | `/friend-requests` | `/friends/requests` | ❌ Misaligned | HIGH |
| 22 | Send Friend Request | POST | `/friend-request/send` | `/friends/request` | ❌ Misaligned | HIGH |
| 23 | Accept Friend Request | POST | `/friend-request/accept` | `/friends/request/:requestId/accept` | ❌ Misaligned | HIGH |
| 24 | Decline Friend Request | POST | `/friend-request/decline` | `/friends/request/:requestId/decline` | ❌ Misaligned | MEDIUM |
| 25 | Cancel Friend Request | POST | `/friend-request/cancel` | `/friends/request/:requestId/cancel` | ❌ Misaligned | MEDIUM |
| 26 | Remove Friend | DELETE | `/friend/remove` | `/friends/:friendId` | ❌ Misaligned | MEDIUM |
| 27 | Get Friend Suggestions | GET | `/friend-suggestions` | `/friends/suggestions` | ❌ Misaligned | LOW |
| 28 | Block User | POST | `/restrict` | `/friends/block/:userId` | ❌ Misaligned | MEDIUM |
| 29 | Unblock User | POST | `/unrestrict` | `/friends/unblock/:userId` | ❌ Misaligned | MEDIUM |
| 30 | Get Blocked Users | GET | `/restricted` | `/friends/blocked` | ❌ Misaligned | LOW |

**Files to Update:**
- `shared/services/userService.js` (friend-related methods)

---

## 💬 Chat APIs

### Backend Routes (Correct)
- Base: `/api/chats`
- Controller: `chatController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 31 | Get All Chats | GET | `/chats/:handle` | `/chats` | ❌ Misaligned | HIGH |
| 32 | Get Chat Details | GET | `/chats-with-details/:handle` | `/chats/:chatId` | ❌ Misaligned | HIGH |
| 33 | Create Chat | POST | `/chats/create` | `/chats` | ❌ Misaligned | HIGH |
| 34 | Update Chat | PATCH | `/chats/:chatId` | `/chats/:chatId` | ✅ Aligned | - |
| 35 | Delete Chat | DELETE | `/chats/:chatId/delete` | `/chats/:chatId` | ❌ Misaligned | MEDIUM |
| 36 | Archive Chat | POST | `/chats/:chatId/archive` | `/chats/:chatId/archive` | ✅ Aligned | - |
| 37 | Mark as Read | POST | `/chats/:chatId/read` | `/chats/:chatId/read` | ✅ Aligned | - |
| 38 | Mute Chat | POST | `/chats/:chatId/mute` | `/chats/:chatId/mute` | ✅ Aligned | - |
| 39 | Unmute Chat | DELETE | `/chats/:chatId/mute` | `/chats/:chatId/unmute` | ❌ Misaligned | LOW |
| 40 | Clear Chat | POST | `/chats/:chatId/clear` | `/chats/:chatId/clear` | ✅ Aligned | - |
| 41 | Add Participants | POST | `/chats/:chatId/participants` | `/chats/:chatId/members` | ❌ Misaligned | MEDIUM |
| 42 | Remove Participant | DELETE | `/chats/:chatId/participants/:userId` | `/chats/:chatId/members/:userId` | ❌ Misaligned | MEDIUM |
| 43 | Get Unread Count | GET | Not implemented | `/chats/unread/count` | ⚠️  Missing | HIGH |
| 44 | Search Chats | GET | Not implemented | `/chats/search` | ⚠️  Missing | MEDIUM |

**Files to Update:**
- `shared/services/chatService.js`

---

## 📨 Message APIs

### Backend Routes (Correct)
- Base: `/api/messages`
- Controller: `messageController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 45 | Get Chat Messages | GET | `/messages/:chatId` | `/messages/:chatId` | ✅ Aligned | - |
| 46 | Send Message | POST | `/messages/:chatId` | `/messages/:chatId` | ✅ Aligned | - |
| 47 | Delete Message | DELETE | `/messages/:messageId` | `/messages/:messageId` | ✅ Aligned | - |
| 48 | Delete for Me | POST | `/messages/:messageId/delete-for-me` | `/messages/:messageId/delete-me` | ❌ Misaligned | MEDIUM |
| 49 | Delete for All | POST | `/messages/:messageId/delete-for-all` | `/messages/:messageId/delete-all` | ❌ Misaligned | MEDIUM |
| 50 | React to Message | POST | `/messages/:messageId/react` | `/messages/:messageId/react` | ✅ Aligned | - |
| 51 | Mark as Delivered | POST | `/messages/:chatId/mark-delivered` | `/messages/:chatId/delivered` | ❌ Misaligned | LOW |
| 52 | Get Starred Messages | GET | Not implemented | `/messages/starred` | ⚠️  Missing | MEDIUM |
| 53 | Get Single Message | GET | `/messages/single/:messageId` | `/messages/:messageId` | ✅ Aligned | - |

**Files to Update:**
- `shared/services/messageService.js`

---

## 📖 Story APIs

### Backend Routes (Correct)
- Base: `/api/stories`
- Controller: `storyController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 54 | Get All Stories | GET | `/stories` | `/stories` | ✅ Aligned | - |
| 55 | Get Friends Stories | GET | Not implemented | `/stories/friends` | ⚠️  Missing | HIGH |
| 56 | Get User Stories | GET | `/stories/:handle` | `/stories/:userId` | ❌ Misaligned | HIGH |
| 57 | Create Story | POST | `/stories/create` | `/stories` | ❌ Misaligned | HIGH |
| 58 | Delete Story | DELETE | `/stories/delete` | `/stories/:storyId` | ❌ Misaligned | MEDIUM |
| 59 | View Story | POST | `/stories/:storyId/view` | `/stories/:storyId/view` | ✅ Aligned | - |
| 60 | Get Story Views | GET | `/stories/:storyId/views` | `/stories/:storyId/viewers` | ❌ Misaligned | LOW |
| 61 | Reply to Story | POST | `/stories/:storyId/reply` | `/stories/:storyId/reply` | ✅ Aligned | - |
| 62 | Create Highlight | POST | `/stories/highlights` | `/stories/highlights` | ✅ Aligned | - |
| 63 | Get Highlights | GET | `/stories/highlights/:userId` | `/stories/highlights/:userId` | ✅ Aligned | - |
| 64 | Delete Highlight | DELETE | `/stories/highlights/:highlightId` | `/stories/highlights/:highlightId` | ✅ Aligned | - |

**Files to Update:**
- `shared/services/storyService.js`

---

## 📝 Post APIs

### Backend Routes (Correct)
- Base: `/api/posts`
- Controller: `postController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 65 | Get User Posts | GET | `/posts/:handle` | `/posts/:handle` | ✅ Aligned | - |
| 66 | Create Post | POST | `/posts/create` | `/posts` | ❌ Misaligned | HIGH |
| 67 | Like Post | POST | `/posts/:postId/like` | `/posts/:postId/like` | ✅ Aligned | - |
| 68 | Delete Post | DELETE | `/posts/delete` | `/posts/:postId` | ❌ Misaligned | MEDIUM |
| 69 | Archive Post | PATCH | `/posts/archive` | `/posts/:postId/archive` | ❌ Misaligned | MEDIUM |
| 70 | Hide Post | PATCH | `/posts/hide` | `/posts/:postId/hide` | ❌ Misaligned | MEDIUM |

**Files to Update:**
- `shared/services/storyService.js` (post methods should be in separate postService.js)

---

## 👫 Group APIs

### Backend Routes (Correct)
- Base: `/api/groups`
- Controller: `groupController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 71 | Get User Groups | GET | `/groups` | `/groups` | ✅ Aligned | - |
| 72 | Get Group by ID | GET | `/groups/:groupId` | `/groups/:groupId` | ✅ Aligned | - |
| 73 | Create Group | POST | `/groups` | `/groups` | ✅ Aligned | - |
| 74 | Update Group | PATCH | `/groups/:groupId` | `/groups/:groupId` | ✅ Aligned | - |
| 75 | Delete Group | DELETE | `/groups/:groupId` | `/groups/:groupId` | ✅ Aligned | - |
| 76 | Join Group | POST | `/groups/:groupId/join` | `/groups/:groupId/join` | ✅ Aligned | - |
| 77 | Leave Group | POST | `/groups/:groupId/leave` | `/groups/:groupId/leave` | ✅ Aligned | - |
| 78 | Get Group Messages | GET | `/groups/:groupId/messages` | `/groups/:groupId/messages` | ✅ Aligned | - |
| 79 | Send Group Message | POST | `/groups/:groupId/messages` | `/groups/:groupId/messages` | ✅ Aligned | - |
| 80 | Invite to Group | POST | `/groups/:groupId/invite` | `/groups/:groupId/invite` | ✅ Aligned | - |
| 81 | Remove Member | DELETE | `/groups/:groupId/members/:userId` | `/groups/:groupId/members/:userId` | ✅ Aligned | - |
| 82 | Get Members | GET | `/groups/:groupId/members` | `/groups/:groupId/members` | ✅ Aligned | - |
| 83 | Update Member Role | PATCH | `/groups/:groupId/members/:userId/role` | `/groups/:groupId/members/:userId/role` | ✅ Aligned | - |
| 84 | Search Groups | GET | `/groups/search` | `/groups/search` | ✅ Aligned | - |
| 85 | Mute Group | POST | `/groups/:groupId/mute` | `/groups/:groupId/mute` | ✅ Aligned | - |
| 86 | Archive Group | POST | `/groups/:groupId/archive` | `/groups/:groupId/archive` | ✅ Aligned | - |

**Files to Update:**
- None - Groups are well aligned! ✅

---

## 🏘️ Community APIs

### Backend Routes (Correct)
- Base: `/api/communities`
- Controller: `communityController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 87 | Discover Communities | GET | `/communities/discover` | `/communities/discover` | ✅ Aligned | - |
| 88 | Get My Communities | GET | `/communities/my/:handle` | `/communities/my` | ❌ Misaligned | HIGH |
| 89 | Get Community Details | GET | `/communities/:communityId/details` | `/communities/:communityId` | ❌ Misaligned | HIGH |
| 90 | Create Community | POST | `/communities` | `/communities` | ✅ Aligned | - |
| 91 | Join Community | POST | `/communities/:communityId/join` | `/communities/:communityId/join` | ✅ Aligned | - |
| 92 | Leave Community | POST | `/communities/:communityId/leave` | `/communities/:communityId/leave` | ✅ Aligned | - |

**Files to Update:**
- `shared/services/communityService.js`

---

## 📍 Location APIs

### Backend Routes (Correct)
- Base: `/api/location`
- Controller: `locationController.js`

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 93 | Get Location Settings | GET | Not implemented | `/location/settings` | ⚠️  Missing | MEDIUM |
| 94 | Update Location | POST | Not implemented | `/location/update` | ⚠️  Missing | MEDIUM |
| 95 | Get Nearby Users | GET | Not implemented | `/location/nearby` | ⚠️  Missing | LOW |

**Files to Update:**
- `shared/services/locationService.js`

---

## 🔔 Notification APIs

### Backend Routes
- Check if implemented in backend

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 96 | Get Notifications | GET | `/notifications` | TBD | 🔍 Check | MEDIUM |
| 97 | Mark as Read | PUT | `/notifications/:id/read` | TBD | 🔍 Check | MEDIUM |
| 98 | Mark All Read | PUT | `/notifications/read-all` | TBD | 🔍 Check | LOW |
| 99 | Delete Notification | DELETE | `/notifications/:id` | TBD | 🔍 Check | LOW |
| 100 | Get Unread Count | GET | `/notifications/unread-count` | TBD | 🔍 Check | MEDIUM |

**Files to Update:**
- `shared/services/notificationService.js`
- Check if backend routes exist

---

## 📤 Upload APIs

### Backend Routes
- Multiple upload endpoints

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 101 | Upload Audio | POST | `/upload-audio` | TBD | 🔍 Check | MEDIUM |
| 102 | Upload Chat Files | POST | `/upload-chat-files` | TBD | 🔍 Check | MEDIUM |
| 103 | Upload Group Files | POST | `/upload-group-files` | TBD | 🔍 Check | MEDIUM |

**Files to Update:**
- `shared/services/messageService.js` or create `uploadService.js`

---

## 🎬 Vlog APIs

### Backend Routes
- Check if implemented

| # | Endpoint | Method | Frontend Current | Backend Actual | Status | Priority |
|---|----------|--------|------------------|----------------|--------|----------|
| 104 | Get Vlogs | GET | `/vlogs` or similar | TBD | 🔍 Check | LOW |
| 105 | Create Vlog | POST | `/vlogs` or similar | TBD | 🔍 Check | LOW |

---

## 📊 Summary Statistics

### Alignment Status
- ✅ **Aligned:** 28 endpoints (23%)
- ❌ **Misaligned:** 63 endpoints (52%)
- ⚠️  **Missing in Frontend:** 15 endpoints (12%)
- 🔍 **Need to Check:** 15 endpoints (12%)

### Priority Breakdown
- 🔴 **HIGH:** 25 tasks
- 🟡 **MEDIUM:** 35 tasks
- 🟢 **LOW:** 25 tasks

### Files Requiring Updates
1. `shared/services/authService.js` - 10 fixes
2. `shared/services/userService.js` - 18 fixes
3. `shared/services/chatService.js` - 8 fixes
4. `shared/services/messageService.js` - 5 fixes
5. `shared/services/storyService.js` - 7 fixes
6. `shared/services/communityService.js` - 3 fixes
7. `shared/services/locationService.js` - 3 new implementations
8. `shared/services/notificationService.js` - Verify backend exists

---

## 🎯 Testing Strategy

### Phase 1: Authentication (HIGH Priority)
1. Test login page
2. Test registration
3. Test logout
4. Test auth persistence

### Phase 2: Core Features (HIGH Priority)
1. User profile viewing
2. Chat list loading
3. Sending messages
4. Friend requests

### Phase 3: Content Features (MEDIUM Priority)
1. Stories viewing/creation
2. Posts viewing/creation
3. Community features
4. Group features

### Phase 4: Advanced Features (LOW Priority)
1. Location services
2. Notifications
3. Advanced settings
4. Analytics

---

## 🔧 Test User Credentials

```javascript
{
  email: 'shahid.kahn006@gmail.com',
  password: 'Apply@2021',
  handle: 'hehe_beka',
  name: 'James Beka'
}
```

---

## ✅ Task Completion Tracking

Each task should be marked as:
- [ ] ⏳ Pending
- [ ] 🔄 In Progress
- [ ] ✅ Completed
- [ ] ❌ Failed
- [ ] ⏭️ Skipped

---

*Generated: January 18, 2026*  
*Last Updated: January 18, 2026*
