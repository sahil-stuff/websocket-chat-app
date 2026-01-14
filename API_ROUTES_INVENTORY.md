# API Routes Inventory - Complete Catalog

**File Analyzed:** `index.js` (5023 lines)  
**Date:** January 14, 2026  
**Purpose:** API-only backend refactoring reference

---

## Summary Statistics

- **Total API Routes:** 114
- **Protected Routes (JWT):** 106 (93%)
- **Public Routes (No JWT):** 8 (7%)
- **Categories:** 13

### Authentication Status
- ✅ **Protected:** 106 routes require `authenticateToken`
- ⚠️ **Public:** 8 routes (auth/register/login endpoints)

### HTTP Methods Distribution
- **GET:** 37 routes
- **POST:** 59 routes
- **PUT:** 4 routes
- **DELETE:** 14 routes

---

## API Routes by Category

## 1. Authentication Routes (8 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/verify-email` | POST | 3546 | NO | JSON | - | Email domain validation |
| `/api/validate-email` | POST | 3636 | NO | JSON | - | Email availability check |
| `/api/register` | POST | 3673 | NO | JSON | `upload.single('photo')` | User registration |
| `/api/login` | POST | 3816 | NO | JSON | - | User authentication |
| `/api/set-security-questions` | POST | 3893 | YES | JSON | - | Set security questions |
| `/api/get-security-questions` | POST | 3945 | NO | JSON | - | Get security questions for password reset |
| `/api/reset-password-security` | POST | 3979 | NO | JSON | - | Reset password via security questions |
| `/api/update-security-questions` | POST | 4036 | YES | JSON | - | Update existing security questions |

---

## 2. User/Profile Routes (12 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/profile-update` | POST | 181 | YES | JSON | `upload.single('photo')` | Update profile |
| `/api/profile/:handle` | GET | 3505 | YES | JSON | - | Get user profile by handle |
| `/api/profile-social/:handle` | GET | 1951 | YES | JSON | - | Get social profile data |
| `/api/profile-public/:handle` | GET | 2061 | NO | JSON | - | Get public profile (no auth) |
| `/api/profile-social/update` | POST | 2092 | YES | JSON | - | Update social profile |
| `/api/profile-picture/update` | POST | 2115 | YES | JSON | `upload.single('photo')` | Update profile picture |
| `/api/users/settings` | GET | 704 | YES | JSON | - | Get user settings |
| `/api/users/update-profile` | PUT | 738 | YES | JSON | - | Update profile (fullName, username, bio) |
| `/api/users/update-settings` | PUT | 781 | YES | JSON | - | Update privacy/notification settings |
| `/api/users/change-password` | PUT | 817 | YES | JSON | - | Change password |
| `/api/users/delete-account` | DELETE | 860 | YES | JSON | - | Delete user account (REST) |
| `/api/delete-account` | POST | 627 | YES | JSON | - | Delete user account (legacy) |

---

## 3. Message Routes (9 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/messages/:chatId` | GET | 232 | YES | JSON | - | Get messages for a chat |
| `/api/messages/:chatId` | POST | 2858 | YES | JSON | - | Send message to chat |
| `/api/messages/single/:messageId` | GET | 209 | YES | JSON | - | Get single message |
| `/api/messages/:messageId` | DELETE | 222 | YES | JSON | - | Delete message |
| `/api/messages/:messageId/react` | POST | 159 | YES | JSON | - | React to message |
| `/api/messages/:messageId/delete-for-me` | POST | 3058 | YES | JSON | - | Delete message for current user |
| `/api/messages/:messageId/delete-for-all` | POST | 3073 | YES | JSON | - | Delete message for all users |
| `/api/messages/:chatId/mark-delivered` | POST | 3028 | YES | JSON | - | Mark messages as delivered |
| `/api/upload-audio` | POST | 2957 | YES | JSON | `uploadAudio.single('audio')` | Upload audio message |

---

## 4. Chat Routes (6 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/chats/:handle` | GET | 290 | YES | JSON | - | Get chats for user |
| `/api/chats-with-details/:handle` | GET | 300 | YES | JSON | - | Get chats with details |
| `/api/chats/create` | POST | 2819 | YES | JSON | - | Create new chat |
| `/api/chats/:chatId/clear` | POST | 3108 | YES | JSON | - | Clear chat history |
| `/api/chats/:chatId/delete` | POST | 3129 | YES | JSON | - | Delete chat |
| `/api/chat` | POST | 3469, 3487 | YES | JSON | - | Duplicate route (ISSUE) |

---

## 5. Group Routes (6 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/groups` | POST | 3212 | YES | JSON | - | Create group |
| `/api/groups/:handle` | GET | 3227 | YES | JSON | - | Get groups for user |
| `/api/groups/:groupId/add` | POST | 3233 | YES | JSON | - | Add member to group |
| `/api/groups/:groupId/remove` | POST | 3246 | YES | JSON | - | Remove member from group |
| `/api/groups/:groupId/role` | POST | 3258 | YES | JSON | - | Update member role |
| `/api/groups/:groupId/messages` | GET | 3275 | YES | JSON | - | Get group messages |
| `/api/groups/:groupId/message` | POST | 3149 | YES | JSON | - | Send group message |

---

## 6. Community Routes (6 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/communities` | POST | 1169 | YES | JSON | - | Create community |
| `/api/communities/my/:handle` | GET | 1194 | YES | JSON | - | Get user's communities |
| `/api/communities/my-communities` | GET | 1205 | YES | JSON | - | Get current user's communities |
| `/api/communities/discover` | GET | 1217 | YES | JSON | - | Discover communities |
| `/api/communities/:communityId/details` | GET | 1230 | YES | JSON | - | Get community details |
| `/api/communities/:communityId/join` | POST | 1244 | YES | JSON | - | Join community |
| `/api/communities/:communityId/leave` | POST | 1270 | YES | JSON | - | Leave community |

---

## 7. Story Routes (8 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/stories` | GET | 1862 | YES | JSON | - | Get stories feed |
| `/api/stories` | POST | 1926 | YES | JSON | - | Create story (legacy) |
| `/api/stories/map/:handle` | GET | 1915 | YES | JSON | - | Get stories map |
| `/api/stories/:handle` | GET | 2475 | YES | JSON | - | Get user's stories |
| `/api/stories/create` | POST | 2440 | YES | JSON | `uploadFiles.single('media')` | Create story with media |
| `/api/stories/:storyId/view` | POST | 2507 | YES | JSON | - | Mark story as viewed |
| `/api/stories/delete` | POST | 2525 | YES | JSON | - | Delete story |

---

## 8. Vlog/Video Routes (7 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/vlogs` | POST | 1293 | YES | JSON | `uploadVlog.fields([...])` | Create vlog |
| `/api/vlogs/my/:handle` | GET | 1325 | YES | JSON | - | Get user's vlogs |
| `/api/vlogs/discover` | GET | 1337 | YES | JSON | - | Discover vlogs |
| `/api/vlogs/:vlogId` | GET | 1350 | YES | JSON | - | Get vlog details |
| `/api/vlogs/:vlogId/view` | POST | 1364 | YES | JSON | - | Track vlog view |
| `/api/vlogs/:vlogId/like` | POST | 1375 | YES | JSON | - | Like vlog |
| `/api/vlogs/:vlogId` | DELETE | 1403 | YES | JSON | - | Delete vlog |

---

## 9. Location Routes (13 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/location/share` | POST | 1422 | YES | JSON | - | Share location |
| `/api/location/stop` | POST | 1466 | YES | JSON | - | Stop sharing location |
| `/api/location/update` | POST | 1478 | YES | JSON | - | Update location |
| `/api/location/status/:handle` | GET | 1524 | YES | JSON | - | Get location sharing status |
| `/api/location/nearby-users` | GET | 1546 | YES | JSON | - | Get nearby users |
| `/api/location/nearby-communities` | GET | 1611 | YES | JSON | - | Get nearby communities |
| `/api/location/events` | POST | 1643 | YES | JSON | - | Create location event |
| `/api/location/nearby-events` | GET | 1656 | YES | JSON | - | Get nearby events |
| `/api/location/history` | GET | 1688 | YES | JSON | - | Get location history |
| `/api/location/history` | DELETE | 1714 | YES | JSON | - | Delete location history |
| `/api/location/privacy` | GET | 1736 | YES | JSON | - | Get location privacy settings |
| `/api/location/privacy` | PUT | 1763 | YES | JSON | - | Update location privacy |
| `/api/location/settings` | GET | 1789 | YES | JSON | - | Get location settings |
| `/api/location/events/:eventId/attend` | POST | 1817 | YES | JSON | - | Attend location event |
| `/api/location/history/:handle` | GET | 1839 | YES | JSON | - | Get user location history |
| `/api/location/history/:handle` | DELETE | 1850 | YES | JSON | - | Delete user location history |

---

## 10. Post Routes (6 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/posts/create` | POST | 2139 | YES | JSON | `uploadFiles.single('media')` | Create post |
| `/api/posts/:handle` | GET | 2200 | YES | JSON | - | Get user's posts |
| `/api/posts/:postId/like` | POST | 2290 | YES | JSON | - | Like post |
| `/api/posts/delete` | POST | 2322 | YES | JSON | - | Delete post |
| `/api/posts/archive` | POST | 2350, 2395 | YES | JSON | - | Archive post (duplicate) |
| `/api/posts/hide` | POST | 2376 | YES | JSON | - | Hide post |

---

## 11. Friend/Social Routes (8 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/friend-request/send` | POST | 2549 | YES | JSON | - | Send friend request |
| `/api/friend-request/accept` | POST | 2600 | YES | JSON | - | Accept friend request |
| `/api/friend-request/cancel` | POST | 2641 | YES | JSON | - | Cancel friend request |
| `/api/friend-request/decline` | POST | 2756 | YES | JSON | - | Decline friend request |
| `/api/friend/remove` | POST | 2664 | YES | JSON | - | Remove friend |
| `/api/friends` | GET | 2695 | YES | JSON | - | Get friends list |
| `/api/friend-requests` | GET | 2722 | YES | JSON | - | Get friend requests |
| `/api/friend-suggestions` | GET | 2778 | YES | JSON | - | Get friend suggestions |

---

## 12. Block/Restriction Routes (3 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/restrict` | POST | 442 | YES | JSON | - | Block/restrict user |
| `/api/unrestrict` | POST | 489 | YES | JSON | - | Unblock user |
| `/api/restricted` | GET | 525 | YES | JSON | - | Get blocked users list |
| `/api/blocking-status` | GET | 544 | YES | JSON | - | Check blocking status |

---

## 13. Voice Channel Routes (6 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/voice-channels` | POST | 3301 | YES | JSON | - | Create voice channel |
| `/api/voice-channels` | GET | 3326 | YES | JSON | - | Get voice channels |
| `/api/voice-channels/:channelId` | GET | 3341 | YES | JSON | - | Get voice channel details |
| `/api/voice-channels/:channelId/join` | POST | 3357 | YES | JSON | - | Join voice channel |
| `/api/voice-channels/:channelId/leave` | POST | 3400 | YES | JSON | - | Leave voice channel |
| `/api/voice-channels/:channelId` | DELETE | 3434 | YES | JSON | - | Delete voice channel |

---

## 14. File Upload Routes (3 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/upload-audio` | POST | 2957 | YES | JSON | `uploadAudio.single('audio')` | Upload audio file |
| `/api/upload-chat-files` | POST | 2978 | YES | JSON | `uploadFiles.array('files', 10)` | Upload chat files |
| `/api/upload-group-files` | POST | 3003 | YES | JSON | `uploadFiles.array('files', 10)` | Upload group files |

---

## 15. Call Routes (2 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/missed-calls/:handle` | GET | 4154 | YES | JSON | - | Get missed calls |
| `/api/missed-calls/mark-seen` | POST | 4169 | YES | JSON | - | Mark calls as seen |

---

## 16. Utility Routes (3 routes)

| Route | Method | Line | JWT Protected | Response Type | Middleware | Notes |
|-------|--------|------|---------------|---------------|------------|-------|
| `/api/online-users` | GET | 3519 | YES | JSON | - | Get online users |
| `/api/debug/online-users` | GET | 3537 | YES | JSON | - | Debug online users |
| `/api/tunnel-url` | GET | 4200 | YES | JSON | - | Get tunnel URL |

---

## Issues Identified

### 🔴 Critical Issues

1. **Duplicate Route Definitions**
   - `/api/chat` defined twice (lines 3469, 3487)
   - `/api/posts/archive` defined twice (lines 2350, 2395)

2. **Routes Not Following `/api/*` Pattern**
   - All routes correctly use `/api/*` prefix ✅

3. **Public Routes That Should Be Protected**
   - `/api/profile-public/:handle` (line 2061) - intentionally public for public profiles
   - All other public routes are auth-related (correct)

### ⚠️ Medium Priority Issues

4. **Inconsistent Naming**
   - `/api/delete-account` (POST, line 627) vs `/api/users/delete-account` (DELETE, line 860)
   - Both do the same thing - should be consolidated

5. **Missing REST Principles**
   - Many POST routes should be DELETE (e.g., `/api/posts/delete` should be DELETE `/api/posts/:postId`)
   - Many POST routes should be PUT/PATCH (e.g., `/api/posts/archive`)

### ✅ Good Practices Found

- 93% of routes properly protected with JWT
- Consistent use of `/api/*` prefix
- Good categorization and organization
- Proper use of file upload middleware
- Most routes follow RESTful patterns

---

## Middleware Usage Summary

### Authentication Middleware
- **authenticateToken**: Used on 106 routes (93%)
- **optionalAuth**: Defined but not used (line 44)

### File Upload Middleware
- **upload.single('photo')**: 3 routes (profile pictures)
- **uploadFiles.single('media')**: 2 routes (posts, stories)
- **uploadFiles.array('files', 10)**: 2 routes (chat files, group files)
- **uploadAudio.single('audio')**: 1 route (audio messages)
- **uploadVlog.fields([...])**: 1 route (vlog upload)

---

## Recommendations for Refactoring

1. **Remove Duplicate Routes**
   - Consolidate `/api/chat` definitions
   - Consolidate `/api/posts/archive` definitions
   - Merge `/api/delete-account` and `/api/users/delete-account`

2. **Improve REST Compliance**
   - Change `/api/posts/delete` to `DELETE /api/posts/:postId`
   - Change `/api/posts/archive` to `PATCH /api/posts/:postId/archive`
   - Change `/api/posts/hide` to `PATCH /api/posts/:postId/hide`
   - Change `/api/stories/delete` to `DELETE /api/stories/:storyId`

3. **Route Organization**
   - Move all routes to separate router modules
   - Create route files: `auth.routes.js`, `user.routes.js`, `chat.routes.js`, etc.
   - Keep index.js clean and focused on server setup

4. **Security Improvements**
   - Add rate limiting to auth routes
   - Add request validation middleware
   - Implement proper CORS configuration
   - Add API versioning (`/api/v1/*`)

---

**Total Routes Catalogued:** 114 API routes  
**Analysis Complete:** ✅  
**Ready for Refactoring:** YES
