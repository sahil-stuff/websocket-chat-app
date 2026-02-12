# Profile Social Features Fix - Tasks

## Task Breakdown

### Phase 1: Backend - Real-Time Presence (Priority: HIGH)

#### Task 1.1: Enhance Presence Handlers
**File:** `src/websocket/presenceHandlers.js`
- [ ] Add immediate broadcast on user connect
- [ ] Add 5-second grace period on disconnect
- [ ] Implement heartbeat mechanism (ping every 30s)
- [ ] Handle multiple tabs per user
- [ ] Add logging for debugging

**Estimated Time:** 1 hour

#### Task 1.2: Update WebSocket Index
**File:** `src/websocket/index.js`
- [ ] Register enhanced presence handlers
- [ ] Add connection lifecycle management
- [ ] Emit presence events on connect/disconnect
- [ ] Add error handling for presence updates

**Estimated Time:** 30 minutes

### Phase 2: Backend - Relationship Status (Priority: HIGH)

#### Task 2.1: Add Relationship Status Endpoint
**File:** `src/controllers/userController.js`
- [ ] Create `getRelationshipStatus` controller method
- [ ] Return comprehensive relationship data
- [ ] Handle edge cases (blocked users, self-check)
- [ ] Add proper error handling

**Estimated Time:** 45 minutes

#### Task 2.2: Add Relationship Service Logic
**File:** `src/services/userService.js` (create if doesn't exist)
- [ ] Create `getRelationshipStatus` service method
- [ ] Check friends array (mutual)
- [ ] Check followers/following arrays
- [ ] Check friend requests (sent/received)
- [ ] Return structured relationship object

**Estimated Time:** 1 hour

#### Task 2.3: Add Relationship Route
**File:** `src/routes/user.routes.js`
- [ ] Add GET `/api/users/:userId/relationship` route
- [ ] Add authentication middleware
- [ ] Add validation middleware
- [ ] Wire to controller

**Estimated Time:** 15 minutes

### Phase 3: Backend - Follow/Unfollow Events (Priority: HIGH)

#### Task 3.1: Enhance Follow/Unfollow Controllers
**File:** `src/controllers/userController.js`
- [ ] Add WebSocket event emission after follow
- [ ] Add WebSocket event emission after unfollow
- [ ] Update follower counts in real-time
- [ ] Add optimistic locking for race conditions

**Estimated Time:** 30 minutes

#### Task 3.2: Add Follow/Unfollow WebSocket Events
**File:** `src/websocket/index.js`
- [ ] Register 'user:followed' event handler
- [ ] Register 'user:unfollowed' event handler
- [ ] Broadcast to both users (follower and followed)
- [ ] Update counts in real-time

**Estimated Time:** 30 minutes

### Phase 4: Frontend - Profile Page Updates (Priority: HIGH)

#### Task 4.1: Update Profile Stats Display
**File:** `client/src/pages/Profile.jsx`
- [ ] Display Friends count (from friends.length)
- [ ] Display Followers count (from followersCount)
- [ ] Display Following count (from followingCount)
- [ ] Make counts clickable to view lists
- [ ] Add loading states

**Estimated Time:** 30 minutes

#### Task 4.2: Add Relationship Status Fetching
**File:** `client/src/pages/Profile.jsx`
- [ ] Fetch relationship status on profile load
- [ ] Store in component state
- [ ] Handle loading and error states
- [ ] Refetch on relationship changes

**Estimated Time:** 30 minutes

#### Task 4.3: Implement Dynamic Action Buttons
**File:** `client/src/pages/Profile.jsx`
- [ ] Create `renderActionButtons` function
- [ ] Show Follow/Unfollow button based on status
- [ ] Show Friend request buttons based on status
- [ ] Hide buttons on own profile
- [ ] Add proper styling and icons

**Estimated Time:** 1 hour

#### Task 4.4: Add Follow/Unfollow Handlers
**File:** `client/src/pages/Profile.jsx`
- [ ] Create `handleFollow` function
- [ ] Create `handleUnfollow` function with confirmation
- [ ] Implement optimistic UI updates
- [ ] Handle errors with rollback
- [ ] Show toast notifications

**Estimated Time:** 45 minutes

### Phase 5: Frontend - Real-Time Updates (Priority: HIGH)

#### Task 5.1: Enhance Socket Service
**File:** `client/src/services/socketService.js`
- [ ] Add listener for 'user:online' event
- [ ] Add listener for 'user:offline' event
- [ ] Add listener for 'user:followed' event
- [ ] Add listener for 'user:unfollowed' event
- [ ] Dispatch custom events for components
- [ ] Add auto-reconnect logic

**Estimated Time:** 1 hour

#### Task 5.2: Add Real-Time Listeners to Profile
**File:** `client/src/pages/Profile.jsx`
- [ ] Subscribe to presence events for viewed user
- [ ] Subscribe to follow/unfollow events
- [ ] Update online status in real-time
- [ ] Update follower counts in real-time
- [ ] Update button states in real-time
- [ ] Cleanup listeners on unmount

**Estimated Time:** 45 minutes

#### Task 5.3: Add Online Status Indicator
**File:** `client/src/pages/Profile.jsx`
- [ ] Add online indicator (green dot)
- [ ] Add offline indicator (gray dot)
- [ ] Show "Last seen" timestamp when offline
- [ ] Add pulsing animation on status change
- [ ] Position indicator near avatar

**Estimated Time:** 30 minutes

### Phase 6: Frontend - API Service (Priority: MEDIUM)

#### Task 6.1: Add Follow/Unfollow API Methods
**File:** `client/src/services/api.js`
- [ ] Add `followUser(userId)` method
- [ ] Add `unfollowUser(userId)` method
- [ ] Add `getRelationshipStatus(userId)` method
- [ ] Add proper error handling
- [ ] Add request cancellation support

**Estimated Time:** 30 minutes

### Phase 7: Testing (Priority: HIGH)

#### Task 7.1: Backend Testing
- [ ] Test presence handlers with multiple connections
- [ ] Test relationship status endpoint with all scenarios
- [ ] Test follow/unfollow with WebSocket events
- [ ] Test edge cases (self-follow, blocked users)
- [ ] Verify no memory leaks in WebSocket handlers

**Estimated Time:** 1 hour

#### Task 7.2: Frontend Testing
- [ ] Test profile page with different relationship states
- [ ] Test follow/unfollow flow with 2 users
- [ ] Test real-time updates across multiple tabs
- [ ] Test optimistic UI updates and rollback
- [ ] Test error handling and toast notifications

**Estimated Time:** 1.5 hours

#### Task 7.3: Integration Testing
- [ ] Test complete flow: login → view profile → follow → see updates
- [ ] Test with 2 users in separate browsers
- [ ] Test online status updates in real-time
- [ ] Test follower counts update correctly
- [ ] Test button states transition correctly

**Estimated Time:** 1 hour

### Phase 8: Polish & Documentation (Priority: MEDIUM)

#### Task 8.1: UI Polish
- [ ] Add loading skeletons for profile stats
- [ ] Add smooth transitions for button state changes
- [ ] Add hover effects and tooltips
- [ ] Ensure responsive design on mobile
- [ ] Add accessibility attributes (ARIA labels)

**Estimated Time:** 1 hour

#### Task 8.2: Documentation
- [ ] Update API documentation with new endpoint
- [ ] Document WebSocket events
- [ ] Add code comments for complex logic
- [ ] Create completion report
- [ ] Update user guide if needed

**Estimated Time:** 30 minutes

## Task Dependencies

```
Phase 1 (Presence) → Phase 5.1 (Socket Service) → Phase 5.2 (Profile Listeners)
Phase 2 (Relationship) → Phase 4.2 (Fetch Status) → Phase 4.3 (Action Buttons)
Phase 3 (Follow Events) → Phase 5.1 (Socket Service) → Phase 5.2 (Profile Listeners)
Phase 4 (Profile Updates) → Phase 7.2 (Frontend Testing)
Phase 6 (API Service) → Phase 4.4 (Follow Handlers)
All Phases → Phase 7.3 (Integration Testing) → Phase 8 (Polish)
```

## Total Estimated Time
- Backend: 3.5 hours
- Frontend: 5.5 hours
- Testing: 3.5 hours
- Polish: 1.5 hours
- **Total: ~14 hours**

## Priority Order
1. Phase 1: Backend - Real-Time Presence
2. Phase 2: Backend - Relationship Status
3. Phase 3: Backend - Follow/Unfollow Events
4. Phase 4: Frontend - Profile Page Updates
5. Phase 5: Frontend - Real-Time Updates
6. Phase 6: Frontend - API Service
7. Phase 7: Testing
8. Phase 8: Polish & Documentation

## Success Checklist
- [ ] Backend server starts without errors
- [ ] Frontend builds without errors
- [ ] Online status updates within 2 seconds
- [ ] All three counts display correctly
- [ ] Follow/unfollow buttons visible and working
- [ ] Real-time updates work with 2 users
- [ ] No console errors
- [ ] All tests pass
- [ ] User testing completed successfully
