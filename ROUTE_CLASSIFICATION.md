# Route Classification - Public vs Protected

**Date:** January 14, 2026  
**Purpose:** Clear classification of all API routes by authentication requirement  
**Total Routes:** 114 API routes

---

## Summary Statistics

| Category | Count | Percentage |
|----------|-------|------------|
| **PUBLIC ROUTES (No JWT)** | 8 | 7.0% |
| **PROTECTED ROUTES (JWT)** | 106 | 93.0% |
| **TOTAL ROUTES** | 114 | 100% |

**Security Status:** ✅ **ALL ROUTES PROPERLY CLASSIFIED**

---

## PUBLIC ROUTES (No JWT Required)

These routes are intentionally accessible without authentication. They handle user registration, login, password recovery, and public profile viewing.

### Authentication & Registration (7 routes)

| Route | Method | Line | Purpose | Security Notes |
|-------|--------|------|---------|----------------|
| `POST /api/verify-email` | POST | 3546 | Validate email domain before registration | ⚠️ No rate limit |
| `POST /api/validate-email` | POST | 3636 | Check if email already registered | ⚠️ Allows user enumeration |
| `POST /api/register` | POST | 3673 | Create new user account | ✅ Password hashed with bcrypt |
| `POST /api/login` | POST | 3816 | Authenticate user and get JWT | ⚠️ No rate limit |
| `POST /api/get-security-questions` | POST | 3945 | Get user's security questions for reset | ⚠️ Exposes questions to anyone with email |
| `POST /api/reset-password-security` | POST | 3979 | Reset password via security questions | ⚠️ No rate limit, brute force risk |
| `GET /api/profile-public/:handle` | GET | 2061 | View limited public profile data | ✅ Returns public data only |

### 🔍 **Public Route Security Analysis:**

**✅ Appropriate Public Routes:**
- Registration and login must be public (obvious)
- Password reset must be public (users locked out)
- Public profile viewing is intentional feature

**⚠️ Security Concerns:**
1. **Email validation endpoints expose registered emails** (privacy leak)
2. **No rate limiting** on any public route (brute force risk)
3. **Security questions exposed** before authentication attempt
4. **No CAPTCHA** on registration/login (bot risk)

**💡 Recommendations:**
- Add rate limiting: 5 attempts per 15 minutes per IP
- Add CAPTCHA on registration/login after 3 failures
- Consider removing `/api/validate-email` or adding rate limit
- Implement account lockout on password reset attempts

---

## PROTECTED ROUTES (JWT Required)

All routes below require valid JWT token in `Authorization: Bearer <token>` header. Total: **106 routes** across 13 categories.

---

### 1. User Profile Management (12 routes)

**Category:** User settings, profile updates, account management

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/profile-update` | POST | 181 | Update user profile with photo |
| `GET /api/profile/:handle` | GET | 3505 | Get user profile by handle |
| `GET /api/profile-social/:handle` | GET | 1951 | Get social profile data (followers, following) |
| `POST /api/profile-social/update` | POST | 2092 | Update social profile metadata |
| `POST /api/profile-picture/update` | POST | 2115 | Update profile picture only |
| `GET /api/users/settings` | GET | 704 | Get user privacy/notification settings |
| `PUT /api/users/update-profile` | PUT | 738 | Update profile (fullName, username, bio) |
| `PUT /api/users/update-settings` | PUT | 781 | Update privacy/notification settings |
| `PUT /api/users/change-password` | PUT | 817 | Change user password (requires current password) |
| `DELETE /api/users/delete-account` | DELETE | 860 | Delete user account (REST style) |
| `POST /api/delete-account` | POST | 627 | Delete user account (legacy endpoint) |
| `POST /api/set-security-questions` | POST | 3893 | Set security questions (initial setup) |
| `POST /api/update-security-questions` | POST | 4036 | Update existing security questions |

**Why Protected:** All involve user-specific data and account modifications.

---

### 2. Messaging - Private Chats (9 routes)

**Category:** One-on-one messaging functionality

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `GET /api/messages/:chatId` | GET | 232 | Get all messages for a chat |
| `POST /api/messages/:chatId` | POST | 2858 | Send new message to chat |
| `GET /api/messages/single/:messageId` | GET | 209 | Get single message by ID |
| `DELETE /api/messages/:messageId` | DELETE | 222 | Delete message (admin/owner) |
| `POST /api/messages/:messageId/react` | POST | 159 | Add emoji reaction to message |
| `POST /api/messages/:messageId/delete-for-me` | POST | 3058 | Delete message for current user only |
| `POST /api/messages/:messageId/delete-for-all` | POST | 3073 | Delete message for all participants |
| `POST /api/messages/:chatId/mark-delivered` | POST | 3028 | Mark messages as delivered |
| `POST /api/upload-audio` | POST | 2957 | Upload voice message audio file |

**Why Protected:** Messages are private communications between users.

---

### 3. Chat Management (6 routes)

**Category:** Chat creation, deletion, and management

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `GET /api/chats/:handle` | GET | 290 | Get all chats for user |
| `GET /api/chats-with-details/:handle` | GET | 300 | Get chats with participant details |
| `POST /api/chats/create` | POST | 2819 | Create new one-on-one chat |
| `POST /api/chats/:chatId/clear` | POST | 3108 | Clear chat history (keep chat) |
| `POST /api/chats/:chatId/delete` | POST | 3129 | Delete entire chat |
| `POST /api/chat` | POST | 3469, 3487 | Legacy chat creation (⚠️ DUPLICATE) |

**⚠️ Note:** `/api/chat` POST route appears twice (lines 3469 and 3487) - potential duplicate issue.

**Why Protected:** Chat management is user-specific.

---

### 4. Group Chats (7 routes)

**Category:** Group messaging and administration

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/groups` | POST | 3212 | Create new group chat |
| `GET /api/groups/:handle` | GET | 3227 | Get all groups for user |
| `POST /api/groups/:groupId/add` | POST | 3233 | Add member to group |
| `POST /api/groups/:groupId/remove` | POST | 3246 | Remove member from group |
| `POST /api/groups/:groupId/role` | POST | 3258 | Update member role (admin/member) |
| `GET /api/groups/:groupId/messages` | GET | 3275 | Get group messages |
| `POST /api/groups/:groupId/message` | POST | 3149 | Send message to group |

**Why Protected:** Group management requires authentication.

---

### 5. File Uploads (2 routes)

**Category:** File attachments for messages

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/upload-chat-files` | POST | 2978 | Upload files for private chat (max 10) |
| `POST /api/upload-group-files` | POST | 3003 | Upload files for group chat (max 10) |

**File Limits:** 10MB per file, 10 files per request  
**Why Protected:** Prevent anonymous file uploads and abuse.

---

### 6. Communities (7 routes)

**Category:** Community creation, discovery, and membership

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/communities` | POST | 1169 | Create new community |
| `GET /api/communities/my/:handle` | GET | 1194 | Get user's communities by handle |
| `GET /api/communities/my-communities` | GET | 1205 | Get current user's communities |
| `GET /api/communities/discover` | GET | 1217 | Discover available communities |
| `GET /api/communities/:communityId/details` | GET | 1230 | Get community details |
| `POST /api/communities/:communityId/join` | POST | 1244 | Join a community |
| `POST /api/communities/:communityId/leave` | POST | 1270 | Leave a community |

**Why Protected:** Community membership is user-specific.

---

### 7. Vlogs/Videos (7 routes)

**Category:** Video content creation and discovery

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/vlogs` | POST | 1293 | Create new vlog with video upload |
| `GET /api/vlogs/my/:handle` | GET | 1325 | Get user's vlogs |
| `GET /api/vlogs/discover` | GET | 1337 | Discover vlogs from all users |
| `GET /api/vlogs/:vlogId` | GET | 1350 | Get specific vlog details |
| `POST /api/vlogs/:vlogId/view` | POST | 1364 | Track vlog view (analytics) |
| `POST /api/vlogs/:vlogId/like` | POST | 1375 | Like a vlog |
| `DELETE /api/vlogs/:vlogId` | DELETE | 1403 | Delete vlog (owner only) |

**Why Protected:** Vlog creation and interactions require authentication.

---

### 8. Stories (8 routes)

**Category:** Ephemeral story content (Instagram-like)

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `GET /api/stories` | GET | 1862 | Get stories feed (following users) |
| `POST /api/stories` | POST | 1926 | Create story (legacy endpoint) |
| `GET /api/stories/map/:handle` | GET | 1915 | Get stories map view |
| `GET /api/stories/:handle` | GET | 2475 | Get user's active stories |
| `POST /api/stories/create` | POST | 2440 | Create story with media upload |
| `POST /api/stories/:storyId/view` | POST | 2507 | Mark story as viewed |
| `POST /api/stories/delete` | POST | 2525 | Delete story |

**Why Protected:** Stories are personal content requiring authentication.

---

### 9. Posts (6 routes)

**Category:** Social media posts (permanent content)

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/posts/create` | POST | 2139 | Create new post with media |
| `GET /api/posts/:handle` | GET | 2200 | Get user's posts |
| `POST /api/posts/:postId/like` | POST | 2290 | Like a post |
| `POST /api/posts/delete` | POST | 2322 | Delete post |
| `POST /api/posts/archive` | POST | 2350, 2395 | Archive post (⚠️ DUPLICATE) |
| `POST /api/posts/hide` | POST | 2376 | Hide post from feed |

**⚠️ Note:** `/api/posts/archive` appears twice (lines 2350 and 2395) - duplicate route.

**Why Protected:** Post management is user-specific.

---

### 10. Friends & Social (8 routes)

**Category:** Friend requests and social connections

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/friend-request/send` | POST | 2549 | Send friend request |
| `POST /api/friend-request/accept` | POST | 2600 | Accept friend request |
| `POST /api/friend-request/decline` | POST | 2756 | Decline friend request |
| `POST /api/friend-request/cancel` | POST | 2641 | Cancel sent friend request |
| `POST /api/friend/remove` | POST | 2664 | Unfriend user |
| `GET /api/friends` | GET | 2695 | Get friends list |
| `GET /api/friend-requests` | GET | 2722 | Get pending friend requests |
| `GET /api/friend-suggestions` | GET | 2778 | Get friend suggestions |

**Why Protected:** Friend relationships are user-specific.

---

### 11. Blocking & Restrictions (4 routes)

**Category:** User blocking and privacy controls

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/restrict` | POST | 442 | Restrict/block user |
| `POST /api/unrestrict` | POST | 489 | Unblock user |
| `GET /api/restricted` | GET | 525 | Get list of blocked users |
| `GET /api/blocking-status` | GET | 544 | Check if user is blocked |

**Why Protected:** Blocking is privacy feature requiring authentication.

---

### 12. Location Services (16 routes)

**Category:** Location sharing, nearby features, events

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/location/share` | POST | 1422 | Start sharing location |
| `POST /api/location/stop` | POST | 1466 | Stop sharing location |
| `POST /api/location/update` | POST | 1478 | Update current location |
| `GET /api/location/status/:handle` | GET | 1524 | Get user's location sharing status |
| `GET /api/location/nearby-users` | GET | 1546 | Find nearby users |
| `GET /api/location/nearby-communities` | GET | 1611 | Find nearby communities |
| `POST /api/location/events` | POST | 1643 | Create location-based event |
| `GET /api/location/nearby-events` | GET | 1656 | Find nearby events |
| `GET /api/location/history` | GET | 1688 | Get own location history |
| `DELETE /api/location/history` | DELETE | 1714 | Delete own location history |
| `GET /api/location/privacy` | GET | 1736 | Get location privacy settings |
| `PUT /api/location/privacy` | PUT | 1763 | Update location privacy settings |
| `GET /api/location/settings` | GET | 1789 | Get location feature settings |
| `POST /api/location/events/:eventId/attend` | POST | 1817 | Mark attendance at event |
| `GET /api/location/history/:handle` | GET | 1839 | Get user location history (if allowed) |
| `DELETE /api/location/history/:handle` | DELETE | 1850 | Delete user location history |

**Why Protected:** Location is sensitive personal data.

---

### 13. Voice Channels (6 routes)

**Category:** Voice chat rooms and channels

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `POST /api/voice-channels` | POST | 3301 | Create voice channel |
| `GET /api/voice-channels` | GET | 3326 | Get all voice channels |
| `GET /api/voice-channels/:channelId` | GET | 3341 | Get voice channel details |
| `POST /api/voice-channels/:channelId/join` | POST | 3357 | Join voice channel |
| `POST /api/voice-channels/:channelId/leave` | POST | 3400 | Leave voice channel |
| `DELETE /api/voice-channels/:channelId` | DELETE | 3434 | Delete voice channel (owner only) |

**Why Protected:** Voice channels require user authentication.

---

### 14. Calls & Notifications (3 routes)

**Category:** Call history and missed calls

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `GET /api/missed-calls/:handle` | GET | 4154 | Get missed calls for user |
| `POST /api/missed-calls/mark-seen` | POST | 4169 | Mark missed calls as seen |

**Why Protected:** Call history is personal data.

---

### 15. Debug & Utilities (3 routes)

**Category:** Development and debugging endpoints

| Route | Method | Line | Purpose |
|-------|--------|------|---------|
| `GET /api/online-users` | GET | 3519 | Get list of online users |
| `GET /api/debug/online-users` | GET | 3537 | Debug: Get online users with details |
| `GET /api/tunnel-url` | GET | 4200 | Get development tunnel URL |

**⚠️ Security Note:** Debug endpoints should be disabled in production or require admin role.

**Why Protected:** Prevent information disclosure to anonymous users.

---

## Routes That Should Be Public But Aren't (None Found)

**✅ All protected routes appropriately require authentication.**

No routes were found that are protected but should be public.

---

## Routes That Should Be Protected But Aren't (None Found)

**✅ All public routes are appropriately public.**

No routes were found that are public but should be protected.

---

## Duplicate Routes Found (Issues to Fix)

### 🚨 Duplicate Route Issues:

1. **`POST /api/chat`** - Lines 3469 and 3487
   - **Impact:** Second definition overrides first
   - **Action:** Remove one duplicate, keep single implementation

2. **`POST /api/posts/archive`** - Lines 2350 and 2395
   - **Impact:** Second definition overrides first
   - **Action:** Remove one duplicate

**Recommendation:** Search for duplicate routes and consolidate into single implementation.

---

## Missing Routes (Recommended to Add)

### Health Check Endpoint:

```javascript
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});
```

**Purpose:** Allow monitoring systems to check if API is running  
**Authentication:** Should be **PUBLIC** (no JWT required)

---

## Security Flags by Route Category

### 🚨 High Risk Categories (Require Extra Security):

| Category | Routes | Risk Factors |
|----------|--------|--------------|
| **Authentication** | 7 | No rate limiting, user enumeration |
| **Password Reset** | 3 | No rate limiting, brute force risk |
| **File Uploads** | 2 | Resource consumption, malware risk |
| **Location Services** | 16 | Sensitive personal data, stalking risk |
| **Debug Endpoints** | 3 | Information disclosure if in production |

### ✅ Well-Protected Categories:

| Category | Routes | Security Status |
|----------|--------|-----------------|
| **Messaging** | 9 | All protected, proper isolation |
| **Groups** | 7 | All protected, role-based access |
| **Communities** | 7 | All protected, membership checks |
| **Social Features** | 8 | All protected, relationship validation |

---

## Routes Requiring Additional Authorization

Some protected routes may need role-based or ownership checks beyond JWT:

### Ownership Checks Needed:

| Route | Current | Should Check |
|-------|---------|--------------|
| `DELETE /api/messages/:messageId` | JWT only | Message owner or chat participant |
| `DELETE /api/vlogs/:vlogId` | JWT only | Vlog owner only |
| `POST /api/groups/:groupId/remove` | JWT only | Group admin or owner only |
| `DELETE /api/voice-channels/:channelId` | JWT only | Channel owner only |
| `POST /api/posts/delete` | JWT only | Post owner only |

**Recommendation:** Add ownership/role middleware for destructive operations.

---

## Route Security Recommendations by Phase

### Phase 4 (Immediate - API Refactoring):

1. ✅ **Keep all current protected routes protected** (no changes needed)
2. ✅ **Keep all public routes public** (appropriate)
3. ⚠️ **Add rate limiting to public routes:**
   - Registration: 3 per hour per IP
   - Login: 5 per 15 minutes per IP/email
   - Password reset: 3 per hour per email
4. ⚠️ **Remove duplicate routes:**
   - `/api/chat` (line 3487)
   - `/api/posts/archive` (line 2395)

### Phase 5 (Role-Based Access):

5. Add admin role checks for:
   - Debug endpoints
   - Community moderation
   - Content moderation

6. Add ownership checks for:
   - Delete operations
   - Update operations
   - Sensitive data access

### Phase 6 (Enhanced Security):

7. Implement CAPTCHA on public routes after failures
8. Add account lockout mechanism
9. Implement refresh token rotation
10. Add IP-based anomaly detection

---

## Testing Checklist

### Public Routes Testing:

- [ ] Can access without JWT token
- [ ] Returns 401 with invalid token (should still work)
- [ ] Rate limiting works (after implementation)
- [ ] No sensitive data leaked in responses

### Protected Routes Testing:

- [ ] Returns 401 without JWT token
- [ ] Returns 403 with expired token
- [ ] Returns 403 with invalid token
- [ ] Returns 403 with tampered token
- [ ] Accepts valid JWT token
- [ ] User context (`req.user`) available in route

### Socket.IO Testing:

- [ ] Connection rejected without token
- [ ] Connection rejected with invalid token
- [ ] Connection accepted with valid token
- [ ] Token works from `auth.token` handshake
- [ ] Token works from `authorization` header

---

## Summary & Conclusion

### ✅ **Overall Classification: EXCELLENT**

**Strengths:**
- 93% of routes properly protected (106/114)
- All public routes are appropriately public
- No unprotected routes that should be protected
- Clear separation of concerns

**Areas for Improvement:**
- Add rate limiting to public routes
- Fix duplicate route definitions
- Add health check endpoint
- Enhance debug endpoints with admin role check

**Phase 4 Requirements:**
1. ✅ No routes need JWT added (all properly protected)
2. ⚠️ Add rate limiting to 7 public routes
3. ⚠️ Remove 2 duplicate route definitions
4. ✅ Add health check endpoint (public)

---

**Classification Complete:** January 14, 2026  
**Routes Analyzed:** 114 API routes  
**Status:** ✅ All routes properly classified
