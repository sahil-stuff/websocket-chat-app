# API Endpoint Complete Audit Report
**Date:** 19 January 2026  
**Purpose:** Identify all frontend API calls vs backend route availability

## Backend Routes (ACTUALLY EXIST)
Based on `/src/routes/index.js`:

✅ `/api/auth/*` - authRoutes  
✅ `/api/users/*` - userRoutes  
✅ `/api/chats/*` - chatRoutes  
✅ `/api/messages/*` - messageRoutes  
✅ `/api/stories/*` - storyRoutes  
✅ `/api/communities/*` - communityRoutes  
✅ `/api/location/*` - locationRoutes  
✅ `/api/posts/*` - postRoutes  
✅ `/api/friends/*` - friendRoutes  
✅ `/api/groups/*` - groupRoutes  

## Missing Backend Routes (404 ERRORS)

❌ `/api/online-users` - Called by frontend, NO backend route  
❌ `/api/voice-channels/*` - Entire voice feature missing  
❌ `/api/vlogs/*` - Entire vlog feature missing  
❌ `/api/upload*` - Upload endpoints missing  
❌ `/api/search` - Search endpoint missing  
❌ `/api/notifications` - Notifications endpoint missing  
❌ `/api/friend-request/*` - Friend request routes under wrong prefix  
❌ `/api/friend/*` - Friend operations under wrong prefix  
❌ `/api/restrict/*` - Restrict endpoints under wrong prefix  
❌ `/api/unrestrict/*` - Unrestrict endpoint under wrong prefix  
❌ `/api/restricted` - Restricted list under wrong prefix  
❌ `/api/blocking-status` - Blocking status under wrong prefix  

## Detailed Mismatches

### 1. Voice Channels (ENTIRE FEATURE MISSING)
**Frontend Calls:**
- `GET /api/voice-channels` - List all channels
- `POST /api/voice-channels` - Create channel
- `POST /api/voice-channels/:id/join` - Join channel
- `POST /api/voice-channels/:id/leave` - Leave channel
- `DELETE /api/voice-channels/:id` - Delete channel
- `GET /api/voice-channels/:id` - Get channel details

**Backend Status:** ❌ No `voice.routes.js`, no `voiceController.js`  
**Fix Required:** Create backend or remove from frontend

---

### 2. Vlogs (ENTIRE FEATURE MISSING)
**Frontend Calls:**
- `GET /api/vlogs/discover` - Discover vlogs
- `GET /api/vlogs/my-vlogs/:handle` - Get user vlogs
- `GET /api/vlogs/:id` - Get specific vlog
- `POST /api/vlogs` - Create vlog
- `PUT /api/vlogs/:id` - Update vlog
- `DELETE /api/vlogs/:id` - Delete vlog
- `POST /api/vlogs/:id/like` - Like vlog
- `GET /api/vlogs/:id/like-status` - Get like status
- `POST /api/vlogs/:id/comment` - Add comment
- `GET /api/vlogs/:id/comments` - Get comments
- `POST /api/vlogs/:id/view` - Track view
- `GET /api/vlogs/search` - Search vlogs
- `GET /api/vlogs/trending/hashtags` - Get trending hashtags
- `GET /api/vlogs/hashtag/:hashtag` - Get vlogs by hashtag
- `POST /api/vlogs/upload` - Upload video
- `POST /api/vlogs/upload/thumbnail` - Upload thumbnail
- `POST /api/vlogs/:id/report` - Report vlog
- `GET /api/vlogs/:id/analytics` - Get analytics
- `POST /api/vlogs/:id/save` - Save vlog
- `GET /api/vlogs/saved` - Get saved vlogs

**Backend Status:** ❌ No `vlog.routes.js`, no `vlogController.js`  
**Fix Required:** Create backend or remove from frontend

---

### 3. Online Users
**Frontend Calls:**
- `GET /api/online-users` (userService.js, Home.jsx)

**Backend Status:** ❌ Not in user.routes.js  
**Fix Required:** Add to user routes OR remove from frontend

---

### 4. Upload Endpoints
**Frontend Calls:**
- `POST /api/upload` - Generic file upload
- `POST /api/upload-audio` - Audio upload
- `POST /api/upload-chat-files` - Chat files
- `POST /api/upload-group-files` - Group files

**Backend Status:** ❌ No upload routes registered in index.js  
**Fix Required:** Add upload routes OR use existing routes

---

### 5. Search
**Frontend Calls:**
- `GET /api/search?q=query` (GlobalSearch.jsx)

**Backend Status:** ❌ No search route registered  
**Fix Required:** Add search route OR use `/api/users/search`

---

### 6. Notifications
**Frontend Calls:**
- `GET /api/notifications` (notificationSlice.js)

**Backend Status:** ❌ No notification routes registered  
**Fix Required:** Add notification routes OR mock in frontend

---

### 7. Friend Operations (WRONG PREFIX)
**Frontend Calls:**
- `POST /api/friend-request/send` - Should be `/api/friends/request`
- `POST /api/friend-request/accept` - Should be `/api/friends/accept`
- `POST /api/friend-request/decline` - Should be `/api/friends/decline`
- `POST /api/friend-request/cancel` - Should be `/api/friends/cancel`
- `POST /api/friend/remove` - Should be `/api/friends/remove`
- `GET /api/friends` - ✅ CORRECT
- `GET /api/friend-requests` - Should be `/api/friends/requests`
- `GET /api/friend-suggestions` - Should be `/api/friends/suggestions`

**Backend Status:** ⚠️ Routes exist at `/api/friends/*` but frontend calls wrong paths  
**Fix Required:** Update frontend to use `/api/friends/*` prefix

---

### 8. Restrict/Block Operations (WRONG PREFIX)
**Frontend Calls:**
- `POST /api/restrict` - Should be `/api/users/restrict` or `/api/friends/restrict`
- `POST /api/unrestrict` - Should be `/api/users/unrestrict`
- `GET /api/restricted` - Should be `/api/users/restricted`
- `GET /api/blocking-status` - Should be `/api/users/blocking-status`

**Backend Status:** ⚠️ May exist under `/api/users/*` but frontend calls wrong paths  
**Fix Required:** Verify backend routes, update frontend paths

---

### 9. Auth Security Questions (MISSING PREFIX)
**Frontend Calls:**
- `POST /api/get-security-questions` - Should be `/api/auth/security-questions`
- `POST /api/reset-password-security` - Should be `/api/auth/password/reset-security`
- `POST /api/set-security-questions` - Should be `/api/auth/security-questions`
- `POST /api/verify-email` - Should be `/api/auth/email/verify`
- `POST /api/validate-email` - Should be `/api/auth/email/validate`

**Backend Status:** ⚠️ May exist under `/api/auth/*` but frontend calls wrong paths  
**Fix Required:** Verify backend routes, update frontend paths

---

## Summary Statistics
- **Total Frontend API Calls:** 175+
- **Backend Route Groups:** 10
- **Missing Features:** 3 (Voice, Vlogs, Notifications)
- **Wrong Prefix:** 15+ endpoints
- **Critical 404s:** 20+

## Recommended Actions

### IMMEDIATE (Stop 404s)
1. ✅ **Remove Home.jsx calls** to voice-channels, vlogs, online-users
2. **Fix friend operations** - Update all friend-request/* to friends/*
3. **Fix auth operations** - Update security question paths
4. **Fix restrict operations** - Update to proper prefix

### MEDIUM TERM (Missing Features)
5. **Create voice.routes.js** + voiceController OR remove Voice pages
6. **Create vlog.routes.js** + vlogController OR remove Vlog pages  
7. **Create notification.routes.js** OR mock notifications
8. **Add upload routes** OR consolidate with existing routes
9. **Add search route** OR use existing user search

### LONG TERM (Architecture)
10. **Backend API documentation** - Document all actual endpoints
11. **Frontend service layer audit** - Ensure all services match backend
12. **Integration tests** - Prevent future mismatches
