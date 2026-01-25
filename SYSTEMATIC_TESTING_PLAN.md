# Systematic Testing & Fixing Plan

## Current Status
- ✅ Backend server running on port 4000
- ✅ Frontend running on port 5173  
- ✅ MongoDB connected
- ✅ Login API working
- ❌ Avatar paths still have `public/` prefix in database
- ❌ Multiple console errors in frontend

## Critical Issues Found

### 1. Avatar Path Issue
**Problem:** Database has `public/avatars/women/woman11.jpg` but should be `avatars/women/woman11.jpg`
**Impact:** Avatars not loading correctly
**Fix Required:** Update all user records in database to remove `public/` prefix

### 2. Frontend Console Errors
**Problem:** Multiple errors visible in browser console
**Impact:** Features may not work correctly
**Fix Required:** Investigate and fix each error

---

## Phase 1: Fix Database Avatar Paths (PRIORITY 1)

### Task 1.1: Update Avatar Paths in Database
```bash
mongo websocket_chat --eval "
  db.users.updateMany(
    { avatar: /^public\// },
    [{ \$set: { avatar: { \$substr: ['\$avatar', 7, -1] } } }]
  )
"
```

### Task 1.2: Verify Avatar Paths
```bash
mongo websocket_chat --eval "
  db.users.find({}, {handle: 1, avatar: 1}).pretty()
"
```

### Task 1.3: Test Avatar Loading
- Login as hehe_beka
- Check profile page
- Verify avatar displays correctly
- Check other user profiles

---

## Phase 2: Fix Frontend Console Errors (PRIORITY 2)

### Task 2.1: Identify All Console Errors
- Open browser DevTools
- Navigate through all pages
- Document each error with:
  - Error message
  - File and line number
  - Page where it occurs
  - Steps to reproduce

### Task 2.2: Fix Each Error Systematically
- Group errors by type
- Fix highest impact errors first
- Test after each fix

---

## Phase 3: Test Core User Flows (PRIORITY 3)

### Flow 1: Authentication
- [ ] Register new user
- [ ] Login with valid credentials
- [ ] Login with invalid credentials (should fail)
- [ ] Logout
- [ ] Token refresh

### Flow 2: Profile Management
- [ ] View own profile
- [ ] View other user profile
- [ ] Edit profile
- [ ] Upload avatar
- [ ] Update bio

### Flow 3: Friend System
- [ ] Send friend request
- [ ] Receive friend request notification
- [ ] Accept friend request
- [ ] Reject friend request
- [ ] View friends list
- [ ] Remove friend
- [ ] Block user
- [ ] Unblock user

### Flow 4: Messaging
- [ ] View chat list
- [ ] Open existing chat
- [ ] Send text message
- [ ] Send image message
- [ ] Receive message (real-time)
- [ ] Typing indicator
- [ ] Read receipts
- [ ] Create new chat

### Flow 5: Stories
- [ ] View stories feed
- [ ] Create story with image
- [ ] Create story with video
- [ ] Add text to story
- [ ] Add stickers to story
- [ ] Add GIF to story
- [ ] Add drawing to story
- [ ] Add mention to story
- [ ] Add location to story
- [ ] View story
- [ ] Delete story

### Flow 6: Posts
- [ ] View feed
- [ ] Create text post
- [ ] Create post with image
- [ ] Like post
- [ ] Comment on post
- [ ] Delete post

### Flow 7: Groups
- [ ] View groups list
- [ ] Create group
- [ ] Join group
- [ ] Send group message
- [ ] Leave group

### Flow 8: Video Calls
- [ ] Initiate video call
- [ ] Receive call notification
- [ ] Answer call
- [ ] Video/audio streams working
- [ ] End call

### Flow 9: Online Users
- [ ] View online users list
- [ ] Real-time status updates
- [ ] Click user to view profile

---

## Phase 4: API Endpoint Testing (PRIORITY 4)

### Authentication Endpoints
- [ ] POST /api/auth/register
- [ ] POST /api/auth/login
- [ ] POST /api/auth/logout
- [ ] POST /api/auth/refresh
- [ ] GET /api/auth/verify-email/:token
- [ ] POST /api/auth/forgot-password
- [ ] POST /api/auth/reset-password/:token

### User Endpoints
- [ ] GET /api/users/profile/:handle
- [ ] PATCH /api/users/profile
- [ ] GET /api/users/search
- [ ] GET /api/users/online
- [ ] GET /api/users/:userId/stats
- [ ] PATCH /api/users/settings

### Friend Endpoints
- [ ] POST /api/friends/request
- [ ] POST /api/friends/accept/:requestId
- [ ] POST /api/friends/reject/:requestId
- [ ] GET /api/friends/requests
- [ ] GET /api/friends
- [ ] DELETE /api/friends/:friendId
- [ ] POST /api/users/:userId/block
- [ ] DELETE /api/users/:userId/block

### Messaging Endpoints
- [ ] GET /api/chats
- [ ] GET /api/chats/:chatId/messages
- [ ] POST /api/chats/:chatId/messages
- [ ] POST /api/chats
- [ ] POST /api/chats/:chatId/read
- [ ] DELETE /api/chats/:chatId/messages/:messageId

### Story Endpoints
- [ ] GET /api/stories
- [ ] POST /api/stories
- [ ] POST /api/stories/:storyId/view
- [ ] DELETE /api/stories/:storyId
- [ ] GET /api/stories/:storyId/viewers

### Post Endpoints
- [ ] GET /api/posts/feed
- [ ] GET /api/posts/user/:userId
- [ ] POST /api/posts
- [ ] POST /api/posts/:postId/like
- [ ] POST /api/posts/:postId/comments
- [ ] DELETE /api/posts/:postId

### Group Endpoints
- [ ] GET /api/groups
- [ ] POST /api/groups
- [ ] GET /api/groups/:groupId
- [ ] POST /api/groups/:groupId/join
- [ ] POST /api/groups/:groupId/leave
- [ ] GET /api/groups/:groupId/messages
- [ ] POST /api/groups/:groupId/messages

### Call Endpoints
- [ ] POST /api/calls/initiate
- [ ] POST /api/calls/:callId/answer
- [ ] POST /api/calls/:callId/end
- [ ] GET /api/calls/history

### Upload Endpoints
- [ ] POST /api/upload/avatar
- [ ] POST /api/upload/media

### Location Endpoints
- [ ] GET /api/location/reverse-geocode
- [ ] GET /api/location/search

---

## Testing Methodology

### For Each Feature:
1. **Test Backend API First**
   - Use curl or test script
   - Verify response structure
   - Check error handling
   - Document any issues

2. **Test Frontend Integration**
   - Login to application
   - Navigate to feature
   - Test user interaction
   - Check console for errors
   - Verify data displays correctly

3. **Test Real-time Features**
   - Open two browser windows
   - Login as different users
   - Test WebSocket events
   - Verify real-time updates

4. **Document Results**
   - Update status in tracking files
   - Note any bugs found
   - Create fix tasks for issues

---

## Success Criteria

### Phase 1 Complete When:
- All avatar paths updated in database
- Avatars loading correctly on all pages
- No `public/` prefix in any avatar URLs

### Phase 2 Complete When:
- No console errors on any page
- All warnings addressed or documented
- Clean browser console

### Phase 3 Complete When:
- All core user flows working end-to-end
- No blocking issues
- Smooth user experience

### Phase 4 Complete When:
- All API endpoints tested
- Response formats documented
- Error cases handled properly

---

## Next Steps

1. **IMMEDIATE:** Fix avatar database paths
2. **NEXT:** Document all console errors
3. **THEN:** Test authentication flow completely
4. **FINALLY:** Systematic testing of all features

---

## Progress Tracking

Update this section as tasks are completed:

- [ ] Phase 1: Database Fixes
- [ ] Phase 2: Console Errors
- [ ] Phase 3: Core Flows
- [ ] Phase 4: API Testing

**Last Updated:** 2026-01-22 10:20 UTC
