# Profile Social Features Fix - Requirements

## Overview
Fix critical issues with profile social features including real-time online status updates, clarify friends vs followers system, and ensure follow/unfollow functionality is properly displayed and working.

## Problem Statement
Users are experiencing three main issues:
1. Online status updates are slow or don't show at all even when users are logged in
2. Profile pages show friends count but followers count is 0, and there's confusion about the relationship between friends and followers
3. Follow/unfollow buttons are missing from profile pages

## User Stories

### 1. Real-Time Online Status
**As a** user  
**I want** to see accurate online status of other users in real-time  
**So that** I know who is currently available to chat with

**Acceptance Criteria:**
- 1.1 When a user logs in, their online status updates to "online" within 2 seconds for all other users viewing their profile
- 1.2 When a user logs out or closes the app, their online status updates to "offline" within 5 seconds
- 1.3 Online status indicator is visible on user profiles, chat lists, and friend lists
- 1.4 Online status persists correctly across page refreshes
- 1.5 Last seen timestamp is displayed when user is offline

### 2. Friends vs Followers System Clarity
**As a** user  
**I want** to understand the difference between friends and followers  
**So that** I can manage my social connections appropriately

**Acceptance Criteria:**
- 2.1 Profile displays three distinct counts: Friends, Followers, and Following
- 2.2 Friends count shows mutual connections (bidirectional friend relationships)
- 2.3 Followers count shows users who follow this profile
- 2.4 Following count shows users this profile follows
- 2.5 All counts update in real-time when relationships change
- 2.6 Clicking on each count navigates to a list of those users

### 3. Follow/Unfollow Functionality
**As a** user  
**I want** to follow or unfollow other users from their profile  
**So that** I can see their public content in my feed

**Acceptance Criteria:**
- 3.1 Profile pages show a "Follow" button for users I'm not following
- 3.2 Profile pages show an "Unfollow" button for users I am following
- 3.3 Clicking "Follow" immediately updates the button to "Unfollow" and increments follower count
- 3.4 Clicking "Unfollow" shows a confirmation dialog, then updates button and decrements count
- 3.5 Follow/unfollow actions trigger real-time updates for both users
- 3.6 Follow button is not shown on own profile
- 3.7 Follow status is correctly displayed even after page refresh

### 4. Friend Request System Integration
**As a** user  
**I want** the friend request system to work alongside the follow system  
**So that** I can have both casual followers and close friends

**Acceptance Criteria:**
- 4.1 Users can send friend requests to people they follow or don't follow
- 4.2 Accepting a friend request creates a mutual friend relationship
- 4.3 Friends automatically follow each other (bidirectional)
- 4.4 Unfriending removes the friend relationship but maintains follow status
- 4.5 Profile shows appropriate buttons based on relationship status:
  - Not connected: "Follow" and "Add Friend" buttons
  - Following only: "Unfollow" and "Add Friend" buttons
  - Friend request sent: "Follow/Unfollow" and "Cancel Request" buttons
  - Friend request received: "Follow/Unfollow" and "Accept/Decline" buttons
  - Friends: "Unfollow" and "Unfriend" buttons

## Technical Context

### Current System
- User model has both `friends` array and `followers`/`following` arrays
- Friend requests are managed through `FriendRequest` model
- Follow/unfollow routes exist at `/api/users/:userId/follow`
- WebSocket events are used for real-time updates
- Online status is tracked via `isOnline` boolean and `lastSeen` timestamp

### Data Model
```javascript
User {
  friends: [ObjectId],           // Mutual friend relationships
  followers: [ObjectId],         // Users following this user
  following: [ObjectId],         // Users this user follows
  followersCount: Number,        // Count of followers
  followingCount: Number,        // Count of following
  isOnline: Boolean,             // Current online status
  lastSeen: Date                 // Last activity timestamp
}
```

### Existing Endpoints
- `POST /api/users/:userId/follow` - Follow a user
- `DELETE /api/users/:userId/follow` - Unfollow a user
- `GET /api/users/:userId/followers` - Get followers list
- `GET /api/users/:userId/following` - Get following list
- `POST /api/friends/request` - Send friend request
- `POST /api/friends/accept/:requestId` - Accept friend request

### WebSocket Events
- `user:online` - User came online
- `user:offline` - User went offline
- `user:followed` - User was followed
- `user:unfollowed` - User was unfollowed
- `friend:request-sent` - Friend request sent
- `friend:request-accepted` - Friend request accepted

## Constraints
- Must maintain backward compatibility with existing friend system
- Must not break existing chat and notification features
- Real-time updates must work across multiple browser tabs
- Must handle edge cases (network disconnections, rapid status changes)
- Must be performant with large friend/follower lists

## Success Metrics
- Online status updates within 2 seconds of login/logout
- Zero confusion about friends vs followers in user feedback
- Follow/unfollow success rate > 99%
- Real-time update delivery rate > 95%
- Page load time impact < 100ms

## Out of Scope
- Follower/following feed implementation
- Privacy settings for followers
- Follower notifications
- Bulk follow/unfollow operations
- Follow suggestions algorithm
