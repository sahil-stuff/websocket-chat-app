# Profile Social Features Fix - Design

## Architecture Overview

This design addresses three critical issues:
1. Real-time online status updates
2. Friends vs Followers system clarity
3. Follow/unfollow button visibility and functionality

## System Components

### 1. Backend Components

#### WebSocket Handlers (`src/websocket/presenceHandlers.js`)
- Enhanced presence tracking with immediate broadcasts
- Heartbeat mechanism for connection monitoring
- Graceful disconnect handling

#### User Controller (`src/controllers/userController.js`)
- Follow/unfollow endpoints (already exist, verify functionality)
- Get relationship status endpoint (new)

#### User Service (`src/services/userService.js`)
- Relationship status calculation logic
- Follower/following count synchronization

### 2. Frontend Components

#### Profile Page (`client/src/pages/Profile.jsx`)
- Display all three counts: Friends, Followers, Following
- Show appropriate action buttons based on relationship status
- Real-time updates via WebSocket

#### Socket Service (`client/src/services/socketService.js`)
- Enhanced presence event handlers
- Follow/unfollow event handlers
- Automatic reconnection with status sync

#### API Service (`client/src/services/api.js`)
- Follow/unfollow API calls
- Get relationship status API call

## Data Flow

### Online Status Flow
```
User Login → WebSocket Connect → Emit 'user:online' → 
Broadcast to all connected users → Update UI in real-time
```

### Follow/Unfollow Flow
```
User clicks Follow → API call → Update database → 
Emit WebSocket event → Update both users' UI → 
Sync counts across all tabs
```

### Relationship Status Flow
```
Profile Load → Fetch user data + relationship status → 
Display appropriate buttons → Listen for real-time updates
```

## Implementation Details

### 1. Real-Time Online Status

#### Backend Changes
**File:** `src/websocket/presenceHandlers.js`
```javascript
// Enhanced presence tracking
- Add heartbeat mechanism (ping every 30s)
- Immediate broadcast on connect/disconnect
- Store socket-to-user mapping in Redis for scalability
- Handle multiple tabs per user
```

**File:** `src/websocket/index.js`
```javascript
// Connection lifecycle
- On connect: Set user online, broadcast to all
- On disconnect: Set user offline after 5s grace period
- On heartbeat: Update lastSeen timestamp
```

#### Frontend Changes
**File:** `client/src/services/socketService.js`
```javascript
// Enhanced socket listeners
- Listen for 'user:online' and 'user:offline' events
- Update local state immediately
- Dispatch custom events for components
- Auto-reconnect with exponential backoff
```

**File:** `client/src/pages/Profile.jsx`
```javascript
// Real-time status updates
- Subscribe to presence events for viewed user
- Update online indicator in real-time
- Show last seen when offline
```

### 2. Friends vs Followers Clarity

#### Backend Changes
**File:** `src/controllers/userController.js`
```javascript
// New endpoint: GET /api/users/:userId/relationship
// Returns:
{
  isFriend: boolean,
  isFollowing: boolean,
  isFollower: boolean,
  hasSentFriendRequest: boolean,
  hasReceivedFriendRequest: boolean,
  friendRequestId: string | null
}
```

**File:** `src/services/userService.js`
```javascript
// Relationship calculation logic
async getRelationshipStatus(currentUserId, targetUserId) {
  // Check friends array (mutual)
  // Check following/followers arrays
  // Check friend requests
  // Return comprehensive status
}
```

#### Frontend Changes
**File:** `client/src/pages/Profile.jsx`
```javascript
// Display three distinct counts
<div className="stats">
  <div>
    <span>{friends.length}</span>
    <span>Friends</span>
  </div>
  <div>
    <span>{followersCount}</span>
    <span>Followers</span>
  </div>
  <div>
    <span>{followingCount}</span>
    <span>Following</span>
  </div>
</div>
```

### 3. Follow/Unfollow Functionality

#### Backend Changes
**File:** `src/controllers/userController.js`
- Verify existing follow/unfollow endpoints work correctly
- Add WebSocket event emission after follow/unfollow

**File:** `src/websocket/index.js`
```javascript
// New events
- 'user:followed' → Notify target user
- 'user:unfollowed' → Notify target user
- 'follower:count-updated' → Update counts in real-time
```

#### Frontend Changes
**File:** `client/src/pages/Profile.jsx`
```javascript
// Dynamic button rendering based on relationship status
const renderActionButtons = () => {
  if (isOwn) return <EditProfileButton />
  
  const buttons = []
  
  // Follow/Unfollow button
  if (isFollowing) {
    buttons.push(<UnfollowButton />)
  } else {
    buttons.push(<FollowButton />)
  }
  
  // Friend request buttons
  if (isFriend) {
    buttons.push(<UnfriendButton />)
  } else if (hasSentFriendRequest) {
    buttons.push(<CancelRequestButton />)
  } else if (hasReceivedFriendRequest) {
    buttons.push(<AcceptButton />, <DeclineButton />)
  } else {
    buttons.push(<AddFriendButton />)
  }
  
  return buttons
}
```

**File:** `client/src/services/api.js`
```javascript
// Follow/unfollow API methods
export const followUser = (userId) => api.post(`/users/${userId}/follow`)
export const unfollowUser = (userId) => api.delete(`/users/${userId}/follow`)
export const getRelationshipStatus = (userId) => api.get(`/users/${userId}/relationship`)
```

## UI/UX Design

### Profile Header Layout
```
┌─────────────────────────────────────────────────┐
│  [Avatar]  Name                                 │
│            @handle                              │
│            Posts: 42 | Friends: 15 |            │
│            Followers: 120 | Following: 89       │
│            [●] Online / Last seen: 2h ago       │
│                                                 │
│            [Follow] [Add Friend] [Message]      │
└─────────────────────────────────────────────────┘
```

### Button States
- **Not Connected:** "Follow" (blue) + "Add Friend" (outline)
- **Following:** "Unfollow" (outline) + "Add Friend" (outline)
- **Friend Request Sent:** "Unfollow" + "Cancel Request" (red outline)
- **Friend Request Received:** "Unfollow" + "Accept" (green) + "Decline" (red outline)
- **Friends:** "Unfollow" + "Unfriend" (red outline) + "Message" (blue)

### Online Status Indicator
- Green dot (●) when online
- Gray dot (●) with "Last seen: X ago" when offline
- Pulsing animation on status change

## WebSocket Events

### Emitted Events
```javascript
// Server → Client
'user:online' → { userId, timestamp }
'user:offline' → { userId, lastSeen }
'user:followed' → { followerId, followedId, followersCount }
'user:unfollowed' → { followerId, followedId, followersCount }
'friend:request-accepted' → { userId, friendId, friendsCount }
```

### Listened Events
```javascript
// Client → Server
'presence:heartbeat' → { userId, timestamp }
'presence:subscribe' → { userId } // Subscribe to user's presence
'presence:unsubscribe' → { userId } // Unsubscribe from user's presence
```

## Database Schema

### User Model (No changes needed)
```javascript
{
  friends: [ObjectId],           // Mutual relationships
  followers: [ObjectId],         // One-way followers
  following: [ObjectId],         // One-way following
  followersCount: Number,        // Cached count
  followingCount: Number,        // Cached count
  isOnline: Boolean,             // Current status
  lastSeen: Date                 // Last activity
}
```

## Error Handling

### Backend
- Handle duplicate follow attempts → Return 400 with message
- Handle self-follow attempts → Return 400 with message
- Handle blocked users → Return 403 with message
- Handle network errors → Retry with exponential backoff

### Frontend
- Show toast notifications for all actions
- Optimistic UI updates with rollback on error
- Graceful degradation if WebSocket disconnects
- Retry failed API calls automatically

## Performance Considerations

### Backend
- Use Redis for online user tracking (scalable)
- Batch WebSocket broadcasts for efficiency
- Index followers/following arrays for fast queries
- Cache relationship status for 5 minutes

### Frontend
- Debounce rapid follow/unfollow clicks (500ms)
- Lazy load follower/following lists
- Use virtual scrolling for large lists
- Memoize relationship status calculations

## Testing Strategy

### Backend Tests
- Unit tests for relationship status calculation
- Integration tests for follow/unfollow flow
- WebSocket event emission tests
- Load tests for presence broadcasting

### Frontend Tests
- Component tests for button rendering
- Integration tests for follow/unfollow flow
- Real-time update tests with multiple users
- Edge case tests (network errors, rapid clicks)

### Manual Testing
- Test with 2 users in separate browsers
- Verify real-time updates work
- Test all relationship state transitions
- Verify counts update correctly

## Rollout Plan

### Phase 1: Backend Fixes
1. Enhance presence handlers
2. Add relationship status endpoint
3. Verify follow/unfollow endpoints
4. Add WebSocket event emissions

### Phase 2: Frontend Updates
1. Update Profile page with new counts
2. Add follow/unfollow buttons
3. Implement real-time listeners
4. Add optimistic UI updates

### Phase 3: Testing & Polish
1. Manual testing with 2 users
2. Fix any bugs found
3. Performance optimization
4. Documentation updates

## Success Criteria

- ✅ Online status updates within 2 seconds
- ✅ All three counts (Friends, Followers, Following) display correctly
- ✅ Follow/unfollow buttons visible and functional
- ✅ Real-time updates work across multiple tabs
- ✅ No console errors
- ✅ Optimistic UI updates feel instant
- ✅ Graceful error handling
