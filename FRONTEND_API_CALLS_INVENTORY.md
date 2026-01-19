# Frontend API Calls Complete Inventory

This document contains a **COMPLETE** list of all API calls made from the React frontend to the backend API.

**Generated:** January 16, 2026

---

## Table of Contents

1. [Authentication & User Management](#authentication--user-management)
2. [User Profile & Social](#user-profile--social)
3. [Chat & Messaging](#chat--messaging)
4. [Stories & Posts](#stories--posts)
5. [Communities](#communities)
6. [Groups](#groups)
7. [Vlogs](#vlogs)
8. [Location Services](#location-services)
9. [Voice Channels](#voice-channels)
10. [Notifications](#notifications)
11. [File Upload](#file-upload)
12. [Search](#search)
13. [Direct API Calls (axios/fetch)](#direct-api-calls)

---

## Authentication & User Management

### authService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| POST | `/register` | authService.js | Register new user | FormData: username, email, password, photo, etc. | Registration page |
| POST | `/login` | authService.js | User login | { identifier: email/username, password } | Login page |
| GET | `/profile/:handle` | authService.js | Get current user profile | handle from localStorage | Auth verification |
| POST | `/get-security-questions` | authService.js | Get security questions for password reset | { identifier } | Reset Password page |
| POST | `/reset-password-security` | authService.js | Reset password using security answers | { identifier, answers, newPassword } | Reset Password page |
| POST | `/set-security-questions` | authService.js | Set security questions | { questions: [{question, answer}] } | Settings page |
| POST | `/verify-email` | authService.js | Verify email with token | { token } | Email verification |
| POST | `/validate-email` | authService.js | Validate email format/availability | { email } | Registration form |

---

## User Profile & Social

### userService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/profile/:handle` | userService.js | Get user profile by handle | handle param | Profile page, various components |
| GET | `/profile-public/:handle` | userService.js | Get public profile info | handle param | Public profile view |
| GET | `/profile-social/:handle` | userService.js | Get social profile data | handle param | Social profile page |
| POST | `/profile-update` | userService.js | Update user profile | FormData: name, bio, location, etc. | ProfileEdit page |
| POST | `/profile-picture/update` | userService.js | Update profile picture | FormData: photo file | ProfileEdit, Avatar upload |
| POST | `/profile-social/update` | userService.js | Update social profile | JSON data | Social profile settings |
| POST | `/friend-request/send` | userService.js | Send friend request | { toHandle } | Profile page, Friends page |
| POST | `/friend-request/accept` | userService.js | Accept friend request | { fromHandle } | Friends page |
| POST | `/friend-request/decline` | userService.js | Decline friend request | { fromHandle } | Friends page |
| POST | `/friend-request/cancel` | userService.js | Cancel sent friend request | { toHandle } | Friends page |
| POST | `/friend/remove` | userService.js | Remove friend | { friendHandle } | Friends page |
| GET | `/friends` | userService.js | Get friends list | - | Friends page, Profile |
| GET | `/friend-requests` | userService.js | Get pending friend requests | - | Friends page |
| GET | `/friend-suggestions` | userService.js | Get friend suggestions | - | Friends page |
| POST | `/restrict` | userService.js | Block/restrict user | { userHandle } | Profile, Settings |
| POST | `/unrestrict` | userService.js | Unblock/unrestrict user | { userHandle } | Settings |
| GET | `/restricted` | userService.js | Get list of blocked users | - | Settings |
| GET | `/blocking-status` | userService.js | Check blocking status with user | query: otherHandle | Profile, Chat |
| POST | `/delete-account` | userService.js | Delete user account | { password } | Settings |
| GET | `/online-users` | userService.js | Get online users list | - | Home page, Chat |

---

## Chat & Messaging

### chatService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/chats/:handle` | chatService.js | Get user's chats | handle param | Chat page |
| GET | `/chats-with-details/:handle` | chatService.js | Get chats with full details | handle param | Chat sidebar |
| POST | `/chats/create` | chatService.js | Create new chat | { participants, type, name?, isGroup? } | Chat creation |
| POST | `/groups` | chatService.js | Create new group chat | { name, participants, description, photo } | Group creation |
| PATCH | `/chats/:chatId` | chatService.js | Update chat settings | chatId param, updates object | Chat settings |
| POST | `/chats/:chatId/participants` | chatService.js | Add participants to chat | { userIds: [] } | Group management |
| DELETE | `/chats/:chatId/participants/:userId` | chatService.js | Remove participant from chat | chatId, userId params | Group management |
| POST | `/chats/:chatId/mute` | chatService.js | Mute chat notifications | { duration } | Chat settings |
| DELETE | `/chats/:chatId/mute` | chatService.js | Unmute chat notifications | chatId param | Chat settings |
| POST | `/chats/:chatId/archive` | chatService.js | Archive chat | chatId param | Chat actions |
| POST | `/chats/:chatId/read` | chatService.js | Mark chat as read | chatId param | Chat window |
| POST | `/chats/:chatId/delete` | chatService.js | Delete chat | chatId param | Chat actions |
| POST | `/chats/:chatId/clear` | chatService.js | Clear chat history | chatId param | Chat actions |
| GET | `/groups/:handle` | chatService.js | Get user's groups | handle param | Groups page |

### messageService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/messages/:chatId` | messageService.js | Get chat messages | chatId param | ChatWindow |
| GET | `/messages/single/:messageId` | messageService.js | Get single message details | messageId param | Message actions |
| POST | `/messages/:chatId` | messageService.js | Send message to chat | { content, type?, attachments?, replyTo? } | MessageInput |
| DELETE | `/messages/:messageId` | messageService.js | Delete message | messageId param | Message actions |
| POST | `/messages/:messageId/delete-for-me` | messageService.js | Delete message for me only | messageId param | Message context menu |
| POST | `/messages/:messageId/delete-for-all` | messageService.js | Delete message for everyone | messageId param | Message context menu |
| POST | `/messages/:messageId/react` | messageService.js | React to message with emoji | { emoji } | Message reactions |
| POST | `/messages/:chatId/mark-delivered` | messageService.js | Mark messages as delivered | { messageIds: [] } | Message delivery |
| POST | `/upload-audio` | messageService.js | Upload audio message | FormData: audio file | VoiceRecorder |
| POST | `/upload-chat-files` | messageService.js | Upload chat attachments | FormData: files[] | MessageInput |
| POST | `/upload-group-files` | messageService.js | Upload group attachments | FormData: files[] | Group chat |

---

## Stories & Posts

### storyService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/stories` | storyService.js | Get all stories feed | - | Stories page |
| POST | `/stories/create` | storyService.js | Create new story | FormData: media, caption, duration, location, effects | StoryCreator |
| GET | `/stories/:handle` | storyService.js | Get user's stories | handle param | Profile stories |
| POST | `/stories/:storyId/view` | storyService.js | Mark story as viewed | storyId param | StoryViewer |
| GET | `/stories/:storyId/views` | storyService.js | Get story viewers list | storyId param | Story analytics |
| POST | `/stories/:storyId/reply` | storyService.js | Reply to story | { message } | StoryViewer |
| POST | `/stories/delete` | storyService.js | Delete story | { storyId } | Story actions |
| GET | `/stories/map/:handle` | storyService.js | Get stories map data | handle param | Location stories |
| GET | `/stories/highlights/:userId` | storyService.js | Get user's story highlights | userId param | Profile |
| POST | `/stories/highlights` | storyService.js | Create story highlight | { name, coverImage, stories[] } | Highlights management |
| POST | `/stories/highlights/:highlightId/add` | storyService.js | Add story to highlight | { storyId } | Highlights |
| DELETE | `/stories/highlights/:highlightId` | storyService.js | Delete highlight | highlightId param | Highlights |
| POST | `/posts/create` | storyService.js | Create new post | FormData: media[], caption, location, tags | PostCreator |
| GET | `/posts/:handle` | storyService.js | Get user's posts | handle param | Profile posts |
| POST | `/posts/:postId/like` | storyService.js | Like/unlike post | postId param | Post actions |
| POST | `/posts/delete` | storyService.js | Delete post | { postId } | Post actions |
| POST | `/posts/archive` | storyService.js | Archive post | { postId } | Post actions |
| POST | `/posts/hide` | storyService.js | Hide post | { postId } | Post actions |

---

## Communities

### communityService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/communities/discover` | communityService.js | Get discover communities feed | - | Communities page |
| GET | `/communities/my/:handle` | communityService.js | Get user's joined communities | handle param | Communities page |
| GET | `/communities/:communityId/details` | communityService.js | Get community details | communityId param | CommunityDetail page |
| POST | `/communities` | communityService.js | Create new community | { name, description, category, privacy, rules } | Create community |
| POST | `/communities/:communityId/join` | communityService.js | Join community | communityId param | Community actions |
| POST | `/communities/:communityId/leave` | communityService.js | Leave community | communityId param | Community actions |

**Note:** Channel-related methods are called directly but not in communityService:
- `getChannelById(communityId, channelId)` - used in CommunityChannel.jsx (not implemented in service)
- `getChannelMessages(communityId, channelId)` - used in CommunityChannel.jsx (not implemented in service)
- `sendChannelMessage(communityId, channelId, message)` - used in CommunityChannel.jsx (not implemented in service)

---

## Groups

### groupService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/groups` | groupService.js | Get user's groups | - | Groups page |
| GET | `/groups/:groupId` | groupService.js | Get group details by ID | groupId param | Group page |
| POST | `/groups` | groupService.js | Create new group | { name, description, type, privacy } | Create group |
| PATCH | `/groups/:groupId` | groupService.js | Update group info | groupId param, updates object | Group settings |
| DELETE | `/groups/:groupId` | groupService.js | Delete group | groupId param | Group admin |
| POST | `/groups/:groupId/join` | groupService.js | Join public group | groupId param | Group actions |
| POST | `/groups/:groupId/leave` | groupService.js | Leave group | groupId param | Group actions |
| POST | `/groups/:groupId/invite` | groupService.js | Invite user to group | { userId } | Group invite |
| DELETE | `/groups/:groupId/members/:userId` | groupService.js | Remove member from group | groupId, userId params | Group management |
| GET | `/groups/:groupId/members` | groupService.js | Get group members list | groupId param | Group members |
| PATCH | `/groups/:groupId/members/:userId/role` | groupService.js | Update member role | { role } | Group admin |
| GET | `/groups/:groupId/messages` | groupService.js | Get group messages | query: page, limit | Group chat |
| POST | `/groups/:groupId/messages` | groupService.js | Send message to group | { message } | Group chat |
| GET | `/groups/search` | groupService.js | Search public groups | query: q | Group search |
| GET | `/groups/suggestions` | groupService.js | Get suggested groups | - | Groups page |
| POST | `/groups/:groupId/mute` | groupService.js | Mute group notifications | { duration } | Group settings |
| DELETE | `/groups/:groupId/mute` | groupService.js | Unmute group notifications | groupId param | Group settings |
| POST | `/groups/:groupId/archive` | groupService.js | Archive group | groupId param | Group actions |
| DELETE | `/groups/:groupId/archive` | groupService.js | Unarchive group | groupId param | Group actions |
| POST | `/groups/:groupId/icon` | groupService.js | Upload group icon/avatar | FormData: icon file | Group settings |
| POST | `/groups/:groupId/read` | groupService.js | Mark group as read | groupId param | Group chat |
| POST | `/groups/:groupId/pin` | groupService.js | Pin group | groupId param | Group actions |
| DELETE | `/groups/:groupId/pin` | groupService.js | Unpin group | groupId param | Group actions |
| GET | `/groups/:groupId/settings` | groupService.js | Get group settings | groupId param | Group settings |
| PATCH | `/groups/:groupId/settings` | groupService.js | Update group settings | settings object | Group settings |
| POST | `/groups/:groupId/block` | groupService.js | Block user from group | { userId } | Group admin |
| DELETE | `/groups/:groupId/block/:userId` | groupService.js | Unblock user from group | groupId, userId params | Group admin |
| POST | `/groups/:groupId/report` | groupService.js | Report group | { reason } | Group actions |

---

## Vlogs

### vlogService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/vlogs/discover` | vlogService.js | Get discover vlogs feed | query: page, limit, category, sort, search | Vlogging page |
| GET | `/vlogs/my-vlogs/:handle` | vlogService.js | Get user's vlogs | handle param, query: page, limit | My Vlogs page |
| GET | `/vlogs/:vlogId` | vlogService.js | Get single vlog by ID | vlogId param | VlogPlayer |
| POST | `/vlogs` | vlogService.js | Create new vlog | FormData: video, thumbnail, title, description, category, tags, privacy | VlogCreator |
| PUT | `/vlogs/:vlogId` | vlogService.js | Update vlog information | vlogId param, updates object | Vlog edit |
| DELETE | `/vlogs/:vlogId` | vlogService.js | Delete vlog | vlogId param | Vlog actions |
| POST | `/vlogs/:vlogId/like` | vlogService.js | Like/unlike vlog | vlogId param | VlogPlayer |
| GET | `/vlogs/:vlogId/like-status` | vlogService.js | Get like status for vlog | vlogId param | VlogPlayer |
| POST | `/vlogs/:vlogId/comment` | vlogService.js | Add comment to vlog | { text } | VlogPlayer |
| GET | `/vlogs/:vlogId/comments` | vlogService.js | Get vlog comments | vlogId param | VlogPlayer |
| POST | `/vlogs/:vlogId/view` | vlogService.js | Increment vlog view count | vlogId param | VlogPlayer |
| GET | `/vlogs/search` | vlogService.js | Search vlogs | query: q, page, limit | Search |
| GET | `/vlogs/trending/hashtags` | vlogService.js | Get trending hashtags | query: limit | Trending |
| GET | `/vlogs/hashtag/:hashtag` | vlogService.js | Get vlogs by hashtag | hashtag param, query: page, limit | Hashtag page |
| POST | `/vlogs/upload` | vlogService.js | Upload vlog video | FormData: video file | VlogCreator |
| POST | `/vlogs/upload/thumbnail` | vlogService.js | Upload vlog thumbnail | FormData: thumbnail file | VlogCreator |
| POST | `/vlogs/:vlogId/report` | vlogService.js | Report vlog | { reason } | Vlog actions |
| GET | `/vlogs/:vlogId/analytics` | vlogService.js | Get vlog analytics (owner) | vlogId param | Vlog analytics |
| POST | `/vlogs/:vlogId/save` | vlogService.js | Toggle save vlog | vlogId param | Vlog actions |
| GET | `/vlogs/saved` | vlogService.js | Get saved vlogs | query: page, limit | Saved vlogs |

---

## Location Services

### locationService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| POST | `/api/location/update` | locationService.js | Update user's location | { coordinates: {latitude, longitude}, accuracy, timestamp } | Location page |
| GET | `/api/location/nearby-users` | locationService.js | Get nearby users | query: radius | Location page |
| GET | `/api/location/map-data` | locationService.js | Get map data (all markers) | - | Map component |
| GET | `/api/location/nearby-communities` | locationService.js | Get nearby communities | query: radius | Location page |
| GET | `/api/location/nearby-events` | locationService.js | Get nearby events | query: radius | Location page |
| PUT | `/api/location/privacy` | locationService.js | Update location privacy settings | settings object | LocationPrivacy |
| GET | `/api/location/history` | locationService.js | Get location history | - | Location settings |
| DELETE | `/api/location/history` | locationService.js | Clear location history | - | Location settings |
| GET | `/api/location/settings` | locationService.js | Get location settings | - | Location settings |

---

## Voice Channels

### VoiceChannels.jsx (Direct API calls)

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/voice-channels` | VoiceChannels.jsx | Get all voice channels | - | VoiceChannels page |
| POST | `/voice-channels/:channelId/join` | VoiceChannels.jsx | Join voice channel | { handle } | VoiceChannels page |
| POST | `/voice-channels/:channelId/leave` | VoiceChannels.jsx | Leave voice channel | { handle } | VoiceChannels page |
| DELETE | `/voice-channels/:channelId` | VoiceChannels.jsx | Delete voice channel | { handle } in body | VoiceChannels page |
| POST | `/voice-channels` | VoiceChannels.jsx | Create voice channel | { name, description, maxParticipants, isPublic, category, creator } | VoiceChannels page |

### VoiceRoom.jsx (Direct fetch calls)

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/api/voice-channels/:channelId` | VoiceRoom.jsx | Get voice channel details | channelId param | VoiceRoom page |

---

## Notifications

### notificationService.js (Shared)

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| PUT | `/notifications/:notificationId/read` | notificationService.js | Mark notification as read | notificationId param | NotificationCenter |
| PUT | `/notifications/read-all` | notificationService.js | Mark all notifications as read | - | NotificationCenter |
| GET | `/notifications/unread-count` | notificationService.js | Get unread count | - | Header |
| DELETE | `/notifications/:notificationId` | notificationService.js | Delete notification | notificationId param | NotificationCenter |
| GET | `/notifications` | notificationService.js | Get user notifications | query: page, limit, unreadOnly | NotificationCenter |

### NotificationCenter.jsx (Direct fetch calls)

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/api/notifications` | NotificationCenter.jsx | Get notifications | query: filter | NotificationCenter |
| PATCH | `/api/notifications/:notificationId/read` | NotificationCenter.jsx | Mark notification as read | notificationId param | NotificationCenter |
| PATCH | `/api/notifications/read-all` | NotificationCenter.jsx | Mark all as read | - | NotificationCenter |
| DELETE | `/api/notifications/:notificationId` | NotificationCenter.jsx | Delete notification | notificationId param | NotificationCenter |

---

## File Upload

### uploadService.js

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| POST | `/upload` | uploadService.js | Upload single file | FormData: file, type | ProfileEdit, various |

**Note:** uploadService.js is a utility class with client-side image compression and validation. The actual upload endpoint is `/upload`.

---

## Search

### GlobalSearch.jsx (Direct axios calls)

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/api/search` | GlobalSearch.jsx | Global search | query: q | GlobalSearch component |

### ChatSearch.jsx (Direct fetch calls)

| Method | Endpoint | Service File | Purpose | Parameters/Body | Used By |
|--------|----------|--------------|---------|-----------------|---------|
| GET | `/api/messages/:chatId/search` | ChatSearch.jsx | Search messages in chat | query: q | ChatSearch component |

---

## Direct API Calls (axios/fetch)

These are API calls made directly using axios or fetch without going through service files:

### Settings.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/users/settings` | Get user settings | - |
| PUT | `/api/users/update-profile` | Update user profile | { name, email, bio, location } |
| PUT | `/api/users/change-password` | Change password | { currentPassword, newPassword } |
| PUT | `/api/users/update-settings` | Update notification settings | { notifications: {...} } |
| PUT | `/api/users/update-settings` | Update privacy settings | { privacy: {...} } |
| DELETE | `/api/users/delete-account` | Delete account | - |

### Profile.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/profile/:handle` | Get profile data | handle param |
| GET | `/api/posts/:handle` | Get user posts | handle param |
| GET | `/api/friends` | Get friends list | - |

### SocialProfile.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/profile/:handle` | Get profile data | handle param |
| GET | `/api/posts/:handle` | Get user posts | handle param |
| GET | `/api/friends` | Get friends list | - |

### Home.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/online-users` | Get online users | - |
| GET | `/api/communities/discover` | Get discover communities | - |
| GET | `/api/voice-channels` | Get voice channels | - |
| GET | `/api/vlogs/discover` | Get discover vlogs | - |

### Communities.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/communities/discover` | Get discover communities | - |
| GET | `/api/communities/my-communities` | Get my communities | - |
| POST | `/api/communities` | Create community | community data |
| POST | `/api/communities/:communityId/join` | Join community | communityId param |

### Friends.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/friends` | Get friends list | - |
| GET | `/api/friend-requests` | Get friend requests | - |
| GET | `/api/friend-suggestions` | Get friend suggestions | - |
| POST | `/api/friend-request/send` | Send friend request | { to: userHandle } |
| POST | `/api/friend-request/accept` | Accept friend request | { from: fromHandle } |
| POST | `/api/friend-request/decline` | Decline friend request | { from: fromHandle } |
| POST | `/api/friend/remove` | Remove friend | { friend: friendHandle } |

### ChatWindow.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/chats/:chatId` | Get chat details | chatId param |

### ChatList.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/groups/my-groups` | Get my groups | - |

### GroupManagement.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/chats/:chatId/participants` | Get chat participants | chatId param |
| DELETE | `/api/chats/:chatId/participants/:userId` | Remove participant | chatId, userId params |
| POST | `/api/chats/:chatId/admins` | Add admin | { userId } |
| PATCH | `/api/chats/:chatId` | Update chat | updates object |
| GET | `/api/users/friends` | Get friends list | - |

### VlogCreator.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| POST | `/api/vlogs` | Create vlog | FormData: video, title, description, etc. |

### VlogPlayer.jsx

| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/api/vlogs/:vlogId/comments` | Get vlog comments | vlogId param |
| GET | `/api/vlogs/:vlogId/like-status` | Get like status | vlogId param |
| POST | `/api/vlogs/:vlogId/view` | Increment view count | vlogId param |
| POST | `/api/vlogs/:vlogId/like` | Like vlog | vlogId param |
| POST | `/api/vlogs/:vlogId/comment` | Add comment | { text } |

---

## Summary Statistics

- **Total API Endpoints:** 150+
- **Service Files:** 13 (api.js, authService, userService, chatService, messageService, storyService, communityService, groupService, vlogService, locationService, notificationService, uploadService, socketService)
- **Direct API Calls (not in services):** ~40 endpoints
- **HTTP Methods Used:** GET, POST, PUT, PATCH, DELETE
- **Primary Features:**
  - Authentication & User Management
  - Social Features (Friends, Profile)
  - Messaging (Chat, Groups, Direct Messages)
  - Content (Stories, Posts, Vlogs)
  - Communities & Groups
  - Location Services
  - Voice Channels
  - Notifications
  - File Uploads
  - Search

---

## Missing Service Implementations

These API calls are made directly from components but should ideally be in service files:

1. **Community Channel methods** in `communityService.js`:
   - `getChannelById(communityId, channelId)`
   - `getChannelMessages(communityId, channelId)`
   - `sendChannelMessage(communityId, channelId, message)`

2. **Voice Channel service** - should be created as `voiceChannelService.js` with methods from VoiceChannels.jsx

3. **Settings endpoints** - should be in `userService.js`:
   - Get/update user settings
   - Change password
   - Update notification/privacy settings

4. **Search endpoints** - should be in a `searchService.js`:
   - Global search
   - Message search

---

## Notes

- All service files use the centralized `api` instance from `api.js`
- API base URL is configured via `VITE_API_URL` environment variable (default: `http://localhost:4000/api`)
- Authentication uses JWT tokens stored in localStorage
- All authenticated requests include `Authorization: Bearer <token>` header
- The api instance has interceptors for:
  - Adding auth token to requests
  - Handling 401 Unauthorized errors (auto-logout)
  - Returning `response.data` directly

- Services are shared between client and other platforms via `/shared/services/` directory
- `socketService` is platform-specific and remains in `client/src/services/`

---

**Document Generated:** January 16, 2026  
**Last Updated:** January 16, 2026
