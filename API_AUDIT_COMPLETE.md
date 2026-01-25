# Complete API Audit - Backend vs Frontend

**Generated:** 2026-01-22
**Backend Routes Found:** 113
**Frontend API Calls Found:** 43+

---

## ✅ AUDIT SUMMARY

### Backend APIs: **113 endpoints** across 12 route files
- ✅ Auth Routes: 10 endpoints
- ✅ User Routes: 14 endpoints  
- ✅ Friend Routes: 5 endpoints
- ✅ Chat Routes: 14 endpoints
- ✅ Message Routes: 13 endpoints
- ✅ Story Routes: 13 endpoints
- ✅ Post Routes: 9 endpoints
- ✅ Group Routes: 6 endpoints
- ✅ Community Routes: 9 endpoints
- ✅ Vlog Routes: 6 endpoints
- ✅ Location Routes: 11 endpoints
- ✅ Dashboard Routes: 3 endpoints

### Frontend API Calls: **43+ unique API calls**
- Spread across pages and components
- Some endpoints called from multiple places
- Missing calls to some backend endpoints

---

## 📊 DETAILED BACKEND ROUTES

### 1. AUTH ROUTES (`/api/auth`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| POST | `/register` | ⏳ | ✅ |
| POST | `/login` | ✅ TESTED | ✅ |
| POST | `/logout` | ⏳ | ✅ |
| POST | `/refresh` | ⏳ | ✅ |
| POST | `/password/reset-request` | ⏳ | ❌ MISSING |
| POST | `/password/reset` | ⏳ | ✅ (as reset-password/:token) |
| POST | `/password/change` | ⏳ | ❌ MISSING |
| GET | `/verify/:token` | ⏳ | ✅ (as verify-email/:token) |
| POST | `/verify/resend` | ⏳ | ❌ MISSING |
| GET | `/me` | ⏳ | ❌ MISSING |

### 2. USER ROUTES (`/api/users`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/search` | ⏳ | ✅ |
| GET | `/:identifier` | ⏳ | ✅ (as /profile/:handle) |
| PATCH | `/profile` | ⏳ | ✅ |
| PATCH | `/settings` | ⏳ | ✅ |
| POST | `/:userId/follow` | ⏳ | ✅ |
| DELETE | `/:userId/follow` | ⏳ | ✅ (as unfollow) |
| GET | `/:userId/followers` | ⏳ | ✅ |
| GET | `/:userId/following` | ⏳ | ✅ |
| POST | `/:userId/block` | ⏳ | ✅ |
| DELETE | `/:userId/block` | ⏳ | ✅ (as unblock) |
| GET | `/:userId/stats` | ⏳ | ✅ |
| POST | `/deactivate` | ⏳ | ✅ |
| DELETE | `/account` | ⏳ | ✅ |

### 3. FRIEND ROUTES (`/api/friends`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/` | ⏳ | ✅ |
| GET | `/requests` | ⏳ | ✅ |
| POST | `/request` | ⏳ | ✅ |
| POST | `/accept` | ⏳ | ✅ (as /accept/:requestId) |
| POST | `/reject` | ⏳ | ✅ (as /reject/:requestId) |

**MISSING IN DOCS:**
- DELETE `/friends/:friendId` (remove friend)

### 4. CHAT ROUTES (`/api/chats`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/` | ⏳ | ✅ |
| GET | `/search` | ⏳ | ❌ MISSING |
| GET | `/unread/count` | ⏳ | ❌ MISSING |
| POST | `/individual` | ⏳ | ❌ MISSING |
| POST | `/group` | ⏳ | ❌ MISSING |
| GET | `/:chatId` | ⏳ | ✅ (as /chats/:chatId/messages) |
| PATCH | `/:chatId` | ⏳ | ❌ MISSING |
| POST | `/:chatId/participants` | ⏳ | ❌ MISSING |
| DELETE | `/:chatId/participants/:userId` | ⏳ | ❌ MISSING |
| POST | `/:chatId/mute` | ⏳ | ❌ MISSING |
| DELETE | `/:chatId/mute` | ⏳ | ❌ MISSING |
| POST | `/:chatId/archive` | ⏳ | ❌ MISSING |
| POST | `/:chatId/read` | ⏳ | ✅ (as mark as read) |
| DELETE | `/:chatId` | ⏳ | ❌ MISSING |

### 5. MESSAGE ROUTES (`/api/messages`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/starred` | ⏳ | ❌ MISSING |
| GET | `/:chatId` | ⏳ | ✅ (as /chats/:chatId/messages) |
| GET | `/:chatId/search` | ⏳ | ❌ MISSING |
| GET | `/:chatId/media` | ⏳ | ❌ MISSING |
| POST | `/` | ⏳ | ✅ (as /chats/:chatId/messages) |
| PATCH | `/:messageId` | ⏳ | ❌ MISSING |
| DELETE | `/:messageId` | ⏳ | ✅ |
| POST | `/:messageId/react` | ⏳ | ❌ MISSING |
| DELETE | `/:messageId/react` | ⏳ | ❌ MISSING |
| POST | `/:messageId/read` | ⏳ | ❌ MISSING |
| POST | `/:messageId/pin` | ⏳ | ❌ MISSING |
| DELETE | `/:messageId/pin` | ⏳ | ❌ MISSING |
| POST | `/:messageId/star` | ⏳ | ❌ MISSING |

### 6. STORY ROUTES (`/api/stories`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/` | ⏳ | ✅ |
| GET | `/friends` | ⏳ | ❌ MISSING |
| GET | `/user/:userId` | ⏳ | ❌ MISSING |
| POST | `/` | ⏳ | ✅ |
| GET | `/:storyId` | ⏳ | ❌ MISSING |
| POST | `/:storyId/like` | ⏳ | ❌ MISSING |
| DELETE | `/:storyId/like` | ⏳ | ❌ MISSING |
| POST | `/:storyId/reply` | ⏳ | ❌ MISSING |
| POST | `/:storyId/share` | ⏳ | ❌ MISSING |
| POST | `/:storyId/archive` | ⏳ | ❌ MISSING |
| DELETE | `/:storyId` | ⏳ | ✅ |
| GET | `/:storyId/views` | ⏳ | ❌ MISSING |
| GET | `/:storyId/stats` | ⏳ | ❌ MISSING |

**MISSING IN DOCS:**
- POST `/:storyId/view` (documented but not in routes)

### 7. POST ROUTES (`/api/posts`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/feed` | ⏳ | ✅ |
| POST | `/` | ⏳ | ✅ |
| GET | `/:handle` | ⏳ | ✅ (as /user/:userId) |
| POST | `/:postId/like` | ⏳ | ✅ |
| POST | `/:postId/comments` | ⏳ | ✅ |
| GET | `/:postId/comments` | ⏳ | ❌ MISSING |
| DELETE | `/:postId/comments/:commentId` | ⏳ | ❌ MISSING |
| DELETE | `/:postId` | ⏳ | ✅ |
| PATCH | `/:postId/archive` | ⏳ | ❌ MISSING |
| PATCH | `/:postId/hide` | ⏳ | ❌ MISSING |

### 8. GROUP ROUTES (`/api/groups`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| POST | `/` | ⏳ | ✅ |
| GET | `/` | ⏳ | ✅ |
| GET | `/:groupId` | ⏳ | ✅ |
| POST | `/:groupId/members` | ⏳ | ❌ MISSING |
| DELETE | `/:groupId/members/:handle` | ⏳ | ❌ MISSING |
| GET | `/:groupId/messages` | ⏳ | ✅ |

**MISSING IN DOCS:**
- POST `/:groupId/join`
- POST `/:groupId/leave`
- POST `/:groupId/messages` (send message)

### 9. COMMUNITY ROUTES (`/api/communities`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/` | ⏳ | ✅ |
| GET | `/my` | ⏳ | ❌ MISSING |
| GET | `/discover` | ⏳ | ❌ MISSING |
| POST | `/` | ⏳ | ✅ |
| GET | `/:id` | ⏳ | ❌ MISSING |
| PATCH | `/:id` | ⏳ | ❌ MISSING |
| DELETE | `/:id` | ⏳ | ❌ MISSING |
| POST | `/:id/join` | ⏳ | ✅ |
| POST | `/:id/leave` | ⏳ | ❌ MISSING |

### 10. VLOG ROUTES (`/api/vlogs`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/discover` | ⏳ | ❌ MISSING |
| GET | `/:vlogId` | ⏳ | ❌ MISSING |
| GET | `/my-vlogs/:handle` | ⏳ | ❌ MISSING |
| POST | `/` | ⏳ | ❌ MISSING |
| POST | `/:vlogId/like` | ⏳ | ❌ MISSING |
| DELETE | `/:vlogId` | ⏳ | ❌ MISSING |

**NOTE:** Vlogs feature completely missing from documentation!

### 11. LOCATION ROUTES (`/api/location`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| POST | `/update` | ⏳ | ❌ MISSING |
| GET | `/nearby-users` | ⏳ | ❌ MISSING |
| GET | `/map-data` | ⏳ | ❌ MISSING |
| GET | `/nearby-communities` | ⏳ | ❌ MISSING |
| GET | `/nearby-events` | ⏳ | ❌ MISSING |
| PUT | `/privacy` | ⏳ | ❌ MISSING |
| GET | `/history` | ⏳ | ❌ MISSING |
| DELETE | `/history` | ⏳ | ❌ MISSING |
| GET | `/settings` | ⏳ | ❌ MISSING |
| GET | `/reverse` | ⏳ | ✅ (as reverse-geocode) |
| GET | `/search` | ⏳ | ✅ |

### 12. DASHBOARD ROUTES (`/api`)
| Method | Endpoint | Status | In Docs? |
|--------|----------|--------|----------|
| GET | `/online-users` | ⏳ | ✅ |
| GET | `/voice-channels` | ⏳ | ❌ MISSING |
| GET | `/trending-posts` | ⏳ | ❌ MISSING |

---

## 🔍 MISSING FROM DOCUMENTATION

### Backend Endpoints NOT in Docs (40+ endpoints):
1. **Auth:** `/password/change`, `/verify/resend`, `/me`
2. **Chat:** `/search`, `/unread/count`, `/individual`, `/group`, `/:chatId` (PATCH), `/participants`, `/mute`, `/archive`
3. **Message:** All reaction, pin, star, search, media endpoints (13 endpoints)
4. **Story:** `/friends`, `/user/:userId`, likes, replies, shares, views, stats (8 endpoints)
5. **Post:** Get comments, delete comment, archive, hide (4 endpoints)
6. **Group:** Add/remove members (2 endpoints)
7. **Community:** `/my`, `/discover`, CRUD operations (6 endpoints)
8. **Vlog:** ALL endpoints (6 endpoints)
9. **Location:** Most endpoints except reverse and search (9 endpoints)
10. **Dashboard:** `/voice-channels`, `/trending-posts`

### Frontend Features NOT Calling Backend:
1. Video calls (WebSocket only)
2. Voice channels
3. Some story interactions (likes, replies)
4. Message reactions
5. Message pinning/starring
6. Vlog features (partially implemented)

---

## ✅ TESTING STATUS

### Tested: 1 endpoint
- ✅ POST `/api/auth/login` - Working

### Not Tested: 112 endpoints
- ⏳ All other endpoints pending testing

---

## 📝 RECOMMENDATIONS

### 1. Update Documentation (HIGH PRIORITY)
- Add all 40+ missing endpoints to `BACKEND_API_ENDPOINTS_COMPLETE.md`
- Add Vlog section (completely missing)
- Add advanced message features (reactions, pins, stars)
- Add advanced story features (likes, replies, views)
- Add location features
- Add dashboard features

### 2. Update Frontend Documentation (MEDIUM PRIORITY)
- Document vlog features in `FRONTEND_API_CALLS_COMPLETE.md`
- Document voice channel features
- Document advanced messaging features
- Document location-based features

### 3. Testing Priority (HIGH PRIORITY)
**Phase 1 - Critical:**
- Auth endpoints (10)
- User profile endpoints (14)
- Friend endpoints (5)
- Basic chat/message (5)

**Phase 2 - Important:**
- Stories (13)
- Posts (9)
- Groups (6)

**Phase 3 - Advanced:**
- Vlogs (6)
- Location (11)
- Advanced messaging (13)
- Communities (9)

### 4. Frontend Integration (MEDIUM PRIORITY)
- Implement missing API calls in frontend
- Add vlog player/creator integration
- Add voice channel UI
- Add advanced message features UI

---

## 📊 STATISTICS

- **Total Backend Endpoints:** 113
- **Documented in BACKEND_API_ENDPOINTS_COMPLETE.md:** ~60 (53%)
- **Missing from Documentation:** ~53 (47%)
- **Tested:** 1 (0.9%)
- **Not Tested:** 112 (99.1%)

---

## ✨ CONCLUSION

**The documentation files are INCOMPLETE.** They cover about 53% of actual backend endpoints. Major missing areas:

1. ❌ **Vlog feature** - Completely undocumented (6 endpoints)
2. ❌ **Advanced messaging** - Reactions, pins, stars (13 endpoints)
3. ❌ **Location features** - Most endpoints missing (9 endpoints)
4. ❌ **Advanced story features** - Likes, replies, views (8 endpoints)
5. ❌ **Community management** - CRUD operations (6 endpoints)

**Testing is at 0.9%** - Only login has been tested.

**NEXT STEPS:**
1. Update documentation with all 113 endpoints
2. Create comprehensive testing plan
3. Test systematically starting with critical endpoints
4. Fix issues as they're discovered
