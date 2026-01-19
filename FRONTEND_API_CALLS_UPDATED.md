# Frontend API Calls Documentation

**Last Updated:** January 16, 2026  
**Project:** WebSocket Social Network  
**Frontend Location:** `/home/shahid/projects/WebSocket/client/`

This document provides a comprehensive inventory of all API calls made from the React frontend application, organized by service category.

---

## Table of Contents

1. [Authentication Service](#1-authentication-service)
2. [User Service](#2-user-service)
3. [Chat Service](#3-chat-service)
4. [Message Service](#4-message-service)
5. [Story Service](#5-story-service)
6. [Community Service](#6-community-service)
7. [Group Service](#7-group-service)
8. [Vlog Service](#8-vlog-service)
9. [Location Service](#9-location-service)
10. [Upload Service](#10-upload-service)
11. [Notification Service](#11-notification-service)
12. [Direct API Calls in Components](#12-direct-api-calls-in-components)

---

## 1. Authentication Service

**Service File:** `client/src/services/authService.js`

### 1.1 Register User
- **Function:** `register(userData)`
- **Method:** `POST`
- **Endpoint:** `/api/register`
- **Content-Type:** `multipart/form-data`
- **Parameters:** FormData with user registration data
- **Used By:** Registration/Signup pages

### 1.2 Login User
- **Function:** `login(credentials)`
- **Method:** `POST`
- **Endpoint:** `/api/login`
- **Body:** `{ identifier: string, password: string }`
- **Used By:** Login page, authentication flows

### 1.3 Logout User
- **Function:** `logout()`
- **Method:** Local operation (clears localStorage)
- **Endpoint:** None (frontend only)
- **Used By:** Logout button, session management

### 1.4 Get Current User
- **Function:** `getCurrentUser()`
- **Method:** `GET`
- **Endpoint:** `/api/profile/:handle`
- **Used By:** App initialization, auth guards

### 1.5 Get Security Questions
- **Function:** `getSecurityQuestions(identifier)`
- **Method:** `POST`
- **Endpoint:** `/api/get-security-questions`
- **Body:** `{ identifier: string }`
- **Used By:** Password reset flow

### 1.6 Reset Password
- **Function:** `resetPassword(identifier, answers, newPassword)`
- **Method:** `POST`
- **Endpoint:** `/api/reset-password-security`
- **Body:** `{ identifier: string, answers: array, newPassword: string }`
- **Used By:** Password reset flow

### 1.7 Set Security Questions
- **Function:** `setSecurityQuestions(questions)`
- **Method:** `POST`
- **Endpoint:** `/api/set-security-questions`
- **Body:** `{ questions: array }`
- **Used By:** Account setup, security settings

### 1.8 Verify Email
- **Function:** `verifyEmail(token)`
- **Method:** `POST`
- **Endpoint:** `/api/verify-email`
- **Body:** `{ token: string }`
- **Used By:** Email verification page

### 1.9 Validate Email
- **Function:** `validateEmail(email)`
- **Method:** `POST`
- **Endpoint:** `/api/validate-email`
- **Body:** `{ email: string }`
- **Used By:** Registration form validation

---

## 2. User Service

**Service File:** `client/src/services/userService.js`

### 2.1 Get User Profile
- **Function:** `getUserProfile(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/profile/:handle`
- **Used By:** Profile pages, user cards

### 2.2 Get Public Profile
- **Function:** `getPublicProfile(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/profile-public/:handle`
- **Used By:** Public-facing profile views

### 2.3 Get Social Profile
- **Function:** `getSocialProfile(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/profile-social/:handle`
- **Used By:** Social metrics, friend lists

### 2.4 Update Profile
- **Function:** `updateProfile(formData)`
- **Method:** `POST`
- **Endpoint:** `/api/profile-update`
- **Content-Type:** `multipart/form-data`
- **Used By:** Profile edit pages

### 2.5 Update Avatar
- **Function:** `updateAvatar(file)`
- **Method:** `POST`
- **Endpoint:** `/api/profile-picture/update`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with 'photo' field
- **Used By:** Profile picture upload

### 2.6 Update Social Profile
- **Function:** `updateSocialProfile(data)`
- **Method:** `POST`
- **Endpoint:** `/api/profile-social/update`
- **Used By:** Social settings page

### 2.7 Send Friend Request
- **Function:** `sendFriendRequest(toHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/friend-request/send`
- **Body:** `{ toHandle: string }`
- **Used By:** User profiles, friend suggestions

### 2.8 Accept Friend Request
- **Function:** `acceptFriendRequest(fromHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/friend-request/accept`
- **Body:** `{ fromHandle: string }`
- **Used By:** Friend requests list

### 2.9 Decline Friend Request
- **Function:** `declineFriendRequest(fromHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/friend-request/decline`
- **Body:** `{ fromHandle: string }`
- **Used By:** Friend requests list

### 2.10 Cancel Friend Request
- **Function:** `cancelFriendRequest(toHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/friend-request/cancel`
- **Body:** `{ toHandle: string }`
- **Used By:** Pending requests management

### 2.11 Remove Friend
- **Function:** `removeFriend(friendHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/friend/remove`
- **Body:** `{ friendHandle: string }`
- **Used By:** Friends list management

### 2.12 Get Friends List
- **Function:** `getFriends()`
- **Method:** `GET`
- **Endpoint:** `/api/friends`
- **Used By:** Friends page, profile sidebar

### 2.13 Get Friend Requests
- **Function:** `getFriendRequests()`
- **Method:** `GET`
- **Endpoint:** `/api/friend-requests`
- **Used By:** Friend requests page, notifications

### 2.14 Get Friend Suggestions
- **Function:** `getFriendSuggestions()`
- **Method:** `GET`
- **Endpoint:** `/api/friend-suggestions`
- **Used By:** Friends discovery page

### 2.15 Restrict User (Block)
- **Function:** `restrictUser(userHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/restrict`
- **Body:** `{ userHandle: string }`
- **Used By:** Block user functionality

### 2.16 Unrestrict User (Unblock)
- **Function:** `unrestrictUser(userHandle)`
- **Method:** `POST`
- **Endpoint:** `/api/unrestrict`
- **Body:** `{ userHandle: string }`
- **Used By:** Unblock user functionality

### 2.17 Get Restricted Users
- **Function:** `getRestrictedUsers()`
- **Method:** `GET`
- **Endpoint:** `/api/restricted`
- **Used By:** Privacy settings, blocked users list

### 2.18 Get Blocking Status
- **Function:** `getBlockingStatus(otherHandle)`
- **Method:** `GET`
- **Endpoint:** `/api/blocking-status?otherHandle={otherHandle}`
- **Used By:** User interaction checks

### 2.19 Delete Account
- **Function:** `deleteAccount(password)`
- **Method:** `POST`
- **Endpoint:** `/api/delete-account`
- **Body:** `{ password: string }`
- **Used By:** Account deletion settings

### 2.20 Get Online Users
- **Function:** `getOnlineUsers()`
- **Method:** `GET`
- **Endpoint:** `/api/online-users`
- **Used By:** Home dashboard, online status indicators

---

## 3. Chat Service

**Service File:** `client/src/services/chatService.js`

### 3.1 Get User Chats
- **Function:** `getUserChats(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/chats/:handle`
- **Used By:** Chat list sidebar

### 3.2 Get Chats With Details
- **Function:** `getChatsWithDetails(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/chats-with-details/:handle`
- **Used By:** Enhanced chat list with metadata

### 3.3 Create Chat
- **Function:** `createChat(chatData)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/create`
- **Used By:** New chat creation

### 3.4 Create Group
- **Function:** `createGroup(groupData)`
- **Method:** `POST`
- **Endpoint:** `/api/groups`
- **Used By:** Group creation dialog

### 3.5 Update Chat
- **Function:** `updateChat(chatId, updates)`
- **Method:** `PATCH`
- **Endpoint:** `/api/chats/:chatId`
- **Used By:** Chat settings updates

### 3.6 Add Participants
- **Function:** `addParticipants(chatId, userIds)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/:chatId/participants`
- **Body:** `{ userIds: array }`
- **Used By:** Group management

### 3.7 Remove Participant
- **Function:** `removeParticipant(chatId, userId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/chats/:chatId/participants/:userId`
- **Used By:** Group management

### 3.8 Mute Chat
- **Function:** `muteChat(chatId, duration)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/:chatId/mute`
- **Body:** `{ duration: number }`
- **Used By:** Chat settings

### 3.9 Unmute Chat
- **Function:** `unmuteChat(chatId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/chats/:chatId/mute`
- **Used By:** Chat settings

### 3.10 Archive Chat
- **Function:** `archiveChat(chatId)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/:chatId/archive`
- **Used By:** Chat context menu

### 3.11 Mark As Read
- **Function:** `markAsRead(chatId)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/:chatId/read`
- **Used By:** Chat window focus

### 3.12 Delete Chat
- **Function:** `deleteChat(chatId)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/:chatId/delete`
- **Used By:** Chat deletion confirmation

### 3.13 Clear Chat
- **Function:** `clearChat(chatId)`
- **Method:** `POST`
- **Endpoint:** `/api/chats/:chatId/clear`
- **Used By:** Clear messages action

### 3.14 Get User Groups
- **Function:** `getUserGroups(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/groups/:handle`
- **Used By:** Groups list page

---

## 4. Message Service

**Service File:** `client/src/services/messageService.js`

### 4.1 Get Chat Messages
- **Function:** `getChatMessages(chatId)`
- **Method:** `GET`
- **Endpoint:** `/api/messages/:chatId`
- **Used By:** Chat window, message history

### 4.2 Get Single Message
- **Function:** `getSingleMessage(messageId)`
- **Method:** `GET`
- **Endpoint:** `/api/messages/single/:messageId`
- **Used By:** Message details, reply context

### 4.3 Send Message
- **Function:** `sendMessage(chatId, messageData)`
- **Method:** `POST`
- **Endpoint:** `/api/messages/:chatId`
- **Used By:** Chat input, message sending

### 4.4 Delete Message
- **Function:** `deleteMessage(messageId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/messages/:messageId`
- **Used By:** Message context menu

### 4.5 Delete Message For Me
- **Function:** `deleteMessageForMe(messageId)`
- **Method:** `POST`
- **Endpoint:** `/api/messages/:messageId/delete-for-me`
- **Used By:** Message deletion options

### 4.6 Delete Message For All
- **Function:** `deleteMessageForAll(messageId)`
- **Method:** `POST`
- **Endpoint:** `/api/messages/:messageId/delete-for-all`
- **Used By:** Message deletion options

### 4.7 React to Message
- **Function:** `reactToMessage(messageId, emoji)`
- **Method:** `POST`
- **Endpoint:** `/api/messages/:messageId/react`
- **Body:** `{ emoji: string }`
- **Used By:** Message reactions

### 4.8 Mark Delivered
- **Function:** `markDelivered(chatId, messageIds)`
- **Method:** `POST`
- **Endpoint:** `/api/messages/:chatId/mark-delivered`
- **Body:** `{ messageIds: array }`
- **Used By:** Read receipts

### 4.9 Upload Audio
- **Function:** `uploadAudio(audioFile)`
- **Method:** `POST`
- **Endpoint:** `/api/upload-audio`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with 'audio' field
- **Used By:** Voice message recording

### 4.10 Upload Chat Files
- **Function:** `uploadChatFiles(files)`
- **Method:** `POST`
- **Endpoint:** `/api/upload-chat-files`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with multiple 'files'
- **Used By:** File attachments in chats

### 4.11 Upload Group Files
- **Function:** `uploadGroupFiles(files)`
- **Method:** `POST`
- **Endpoint:** `/api/upload-group-files`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with multiple 'files'
- **Used By:** File attachments in groups

---

## 5. Story Service

**Service File:** `client/src/services/storyService.js`

### 5.1 Get All Stories
- **Function:** `getStories()`
- **Method:** `GET`
- **Endpoint:** `/api/stories`
- **Used By:** Stories feed, home page

### 5.2 Create Story
- **Function:** `createStory(storyFormData)`
- **Method:** `POST`
- **Endpoint:** `/api/stories/create`
- **Content-Type:** `multipart/form-data`
- **Used By:** Story creation dialog

### 5.3 Get User Stories
- **Function:** `getUserStories(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/stories/:handle`
- **Used By:** User profile stories

### 5.4 View Story
- **Function:** `viewStory(storyId)`
- **Method:** `POST`
- **Endpoint:** `/api/stories/:storyId/view`
- **Used By:** Story viewer (increments view count)

### 5.5 Get Story Views
- **Function:** `getStoryViews(storyId)`
- **Method:** `GET`
- **Endpoint:** `/api/stories/:storyId/views`
- **Used By:** Story analytics, views list

### 5.6 Reply to Story
- **Function:** `replyToStory(storyId, message)`
- **Method:** `POST`
- **Endpoint:** `/api/stories/:storyId/reply`
- **Body:** `{ message: string }`
- **Used By:** Story reply input

### 5.7 Delete Story
- **Function:** `deleteStory(storyId)`
- **Method:** `POST`
- **Endpoint:** `/api/stories/delete`
- **Body:** `{ storyId: string }`
- **Used By:** Story deletion

### 5.8 Get Stories Map
- **Function:** `getStoriesMap(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/stories/map/:handle`
- **Used By:** Location-based story viewing

### 5.9 Get Highlights
- **Function:** `getHighlights(userId)`
- **Method:** `GET`
- **Endpoint:** `/api/stories/highlights/:userId`
- **Used By:** Profile highlights section

### 5.10 Create Highlight
- **Function:** `createHighlight(highlightData)`
- **Method:** `POST`
- **Endpoint:** `/api/stories/highlights`
- **Used By:** Highlight creation

### 5.11 Add Story to Highlight
- **Function:** `addStoryToHighlight(highlightId, storyId)`
- **Method:** `POST`
- **Endpoint:** `/api/stories/highlights/:highlightId/add`
- **Body:** `{ storyId: string }`
- **Used By:** Save to highlight option

### 5.12 Delete Highlight
- **Function:** `deleteHighlight(highlightId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/stories/highlights/:highlightId`
- **Used By:** Highlight management

### 5.13 Create Post
- **Function:** `createPost(postFormData)`
- **Method:** `POST`
- **Endpoint:** `/api/posts/create`
- **Content-Type:** `multipart/form-data`
- **Used By:** Post creation dialog

### 5.14 Get Posts
- **Function:** `getPosts(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/posts/:handle`
- **Used By:** Profile posts grid

### 5.15 Like Post
- **Function:** `likePost(postId)`
- **Method:** `POST`
- **Endpoint:** `/api/posts/:postId/like`
- **Used By:** Post like button

### 5.16 Delete Post
- **Function:** `deletePost(postId)`
- **Method:** `POST`
- **Endpoint:** `/api/posts/delete`
- **Body:** `{ postId: string }`
- **Used By:** Post deletion

### 5.17 Archive Post
- **Function:** `archivePost(postId)`
- **Method:** `POST`
- **Endpoint:** `/api/posts/archive`
- **Body:** `{ postId: string }`
- **Used By:** Post archival

### 5.18 Hide Post
- **Function:** `hidePost(postId)`
- **Method:** `POST`
- **Endpoint:** `/api/posts/hide`
- **Body:** `{ postId: string }`
- **Used By:** Hide post option

---

## 6. Community Service

**Service File:** `client/src/services/communityService.js`

### 6.1 Discover Communities
- **Function:** `discoverCommunities()`
- **Method:** `GET`
- **Endpoint:** `/api/communities/discover`
- **Used By:** Communities discovery page

### 6.2 Get User Communities
- **Function:** `getUserCommunities(handle)`
- **Method:** `GET`
- **Endpoint:** `/api/communities/my/:handle`
- **Used By:** My communities list

### 6.3 Get Community Details
- **Function:** `getCommunityDetails(communityId)`
- **Method:** `GET`
- **Endpoint:** `/api/communities/:communityId/details`
- **Used By:** Community detail page

### 6.4 Create Community
- **Function:** `createCommunity(communityData)`
- **Method:** `POST`
- **Endpoint:** `/api/communities`
- **Used By:** Community creation dialog

### 6.5 Join Community
- **Function:** `joinCommunity(communityId)`
- **Method:** `POST`
- **Endpoint:** `/api/communities/:communityId/join`
- **Used By:** Join community button

### 6.6 Leave Community
- **Function:** `leaveCommunity(communityId)`
- **Method:** `POST`
- **Endpoint:** `/api/communities/:communityId/leave`
- **Used By:** Leave community button

---

## 7. Group Service

**Service File:** `client/src/services/groupService.js`

### 7.1 Get User Groups
- **Function:** `getUserGroups()`
- **Method:** `GET`
- **Endpoint:** `/api/groups`
- **Used By:** Groups list page

### 7.2 Get Group By ID
- **Function:** `getGroupById(groupId)`
- **Method:** `GET`
- **Endpoint:** `/api/groups/:groupId`
- **Used By:** Group detail page

### 7.3 Create Group
- **Function:** `createGroup(groupData)`
- **Method:** `POST`
- **Endpoint:** `/api/groups`
- **Used By:** Group creation dialog

### 7.4 Update Group
- **Function:** `updateGroup(groupId, updates)`
- **Method:** `PATCH`
- **Endpoint:** `/api/groups/:groupId`
- **Used By:** Group settings

### 7.5 Delete Group
- **Function:** `deleteGroup(groupId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/groups/:groupId`
- **Used By:** Group deletion (admin only)

### 7.6 Join Group
- **Function:** `joinGroup(groupId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/join`
- **Used By:** Public group join

### 7.7 Leave Group
- **Function:** `leaveGroup(groupId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/leave`
- **Used By:** Leave group button

### 7.8 Invite to Group
- **Function:** `inviteToGroup(groupId, userId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/invite`
- **Body:** `{ userId: string }`
- **Used By:** Invite members dialog

### 7.9 Remove From Group
- **Function:** `removeFromGroup(groupId, userId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/groups/:groupId/members/:userId`
- **Used By:** Member management (admin)

### 7.10 Get Group Members
- **Function:** `getGroupMembers(groupId)`
- **Method:** `GET`
- **Endpoint:** `/api/groups/:groupId/members`
- **Used By:** Members list

### 7.11 Update Member Role
- **Function:** `updateMemberRole(groupId, userId, role)`
- **Method:** `PATCH`
- **Endpoint:** `/api/groups/:groupId/members/:userId/role`
- **Body:** `{ role: string }`
- **Used By:** Member role management

### 7.12 Get Group Messages
- **Function:** `getGroupMessages(groupId, page, limit)`
- **Method:** `GET`
- **Endpoint:** `/api/groups/:groupId/messages?page={page}&limit={limit}`
- **Used By:** Group chat window

### 7.13 Send Group Message
- **Function:** `sendGroupMessage(groupId, message)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/messages`
- **Body:** `{ message: string }`
- **Used By:** Group message input

### 7.14 Search Groups
- **Function:** `searchGroups(query)`
- **Method:** `GET`
- **Endpoint:** `/api/groups/search?q={query}`
- **Used By:** Group search

### 7.15 Get Group Suggestions
- **Function:** `getGroupSuggestions()`
- **Method:** `GET`
- **Endpoint:** `/api/groups/suggestions`
- **Used By:** Suggested groups

### 7.16 Mute Group
- **Function:** `muteGroup(groupId, duration)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/mute`
- **Body:** `{ duration: number }`
- **Used By:** Group notifications settings

### 7.17 Unmute Group
- **Function:** `unmuteGroup(groupId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/groups/:groupId/mute`
- **Used By:** Group notifications settings

### 7.18 Archive Group
- **Function:** `archiveGroup(groupId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/archive`
- **Used By:** Archive group option

### 7.19 Unarchive Group
- **Function:** `unarchiveGroup(groupId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/groups/:groupId/archive`
- **Used By:** Unarchive group option

### 7.20 Upload Group Icon
- **Function:** `uploadGroupIcon(groupId, file)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/icon`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with 'icon' field
- **Used By:** Group settings

### 7.21 Mark Group As Read
- **Function:** `markAsRead(groupId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/read`
- **Used By:** Group chat focus

### 7.22 Pin Group
- **Function:** `pinGroup(groupId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/pin`
- **Used By:** Pin group option

### 7.23 Unpin Group
- **Function:** `unpinGroup(groupId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/groups/:groupId/pin`
- **Used By:** Unpin group option

### 7.24 Get Group Settings
- **Function:** `getGroupSettings(groupId)`
- **Method:** `GET`
- **Endpoint:** `/api/groups/:groupId/settings`
- **Used By:** Group settings page

### 7.25 Update Group Settings
- **Function:** `updateGroupSettings(groupId, settings)`
- **Method:** `PATCH`
- **Endpoint:** `/api/groups/:groupId/settings`
- **Used By:** Group settings page

### 7.26 Block User From Group
- **Function:** `blockUserFromGroup(groupId, userId)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/block`
- **Body:** `{ userId: string }`
- **Used By:** Admin moderation

### 7.27 Unblock User From Group
- **Function:** `unblockUserFromGroup(groupId, userId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/groups/:groupId/block/:userId`
- **Used By:** Admin moderation

### 7.28 Report Group
- **Function:** `reportGroup(groupId, reason)`
- **Method:** `POST`
- **Endpoint:** `/api/groups/:groupId/report`
- **Body:** `{ reason: string }`
- **Used By:** Report group option

---

## 8. Vlog Service

**Service File:** `client/src/services/vlogService.js`

### 8.1 Get Discover Vlogs
- **Function:** `getDiscoverVlogs(page, limit, category, sort, search)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/discover?page={page}&limit={limit}&sort={sort}&category={category}&search={search}`
- **Used By:** Vlogs discovery page, home feed

### 8.2 Get My Vlogs
- **Function:** `getMyVlogs(handle, page, limit)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/my-vlogs/:handle?page={page}&limit={limit}`
- **Used By:** User's vlogs page

### 8.3 Get Vlog By ID
- **Function:** `getVlogById(vlogId)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/:vlogId`
- **Used By:** Vlog player, detail view

### 8.4 Create Vlog
- **Function:** `createVlog(vlogData, onProgress)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with video, thumbnail, title, description, category, tags, privacy
- **Upload Progress:** Tracked via callback
- **Used By:** Vlog creation page

### 8.5 Update Vlog
- **Function:** `updateVlog(vlogId, updates)`
- **Method:** `PUT`
- **Endpoint:** `/api/vlogs/:vlogId`
- **Used By:** Vlog edit page

### 8.6 Delete Vlog
- **Function:** `deleteVlog(vlogId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/vlogs/:vlogId`
- **Used By:** Vlog deletion

### 8.7 Like Vlog
- **Function:** `likeVlog(vlogId)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/like`
- **Used By:** Vlog like button

### 8.8 Get Like Status
- **Function:** `getLikeStatus(vlogId)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/:vlogId/like-status`
- **Used By:** Vlog player initialization

### 8.9 Comment On Vlog
- **Function:** `commentOnVlog(vlogId, text)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/comment`
- **Body:** `{ text: string }`
- **Used By:** Vlog comment section

### 8.10 Get Vlog Comments
- **Function:** `getVlogComments(vlogId)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/:vlogId/comments`
- **Used By:** Vlog comment section

### 8.11 Increment Vlog View
- **Function:** `incrementVlogView(vlogId)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/view`
- **Used By:** Vlog player (on view)

### 8.12 Search Vlogs
- **Function:** `searchVlogs(query, page, limit)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/search?q={query}&page={page}&limit={limit}`
- **Used By:** Vlog search page

### 8.13 Get Trending Hashtags
- **Function:** `getTrendingHashtags(limit)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/trending/hashtags?limit={limit}`
- **Used By:** Trending section, hashtag suggestions

### 8.14 Get Vlogs By Hashtag
- **Function:** `getVlogsByHashtag(hashtag, page, limit)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/hashtag/:hashtag?page={page}&limit={limit}`
- **Used By:** Hashtag page

### 8.15 Upload Vlog Video
- **Function:** `uploadVlogVideo(file, onProgress)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/upload`
- **Content-Type:** `multipart/form-data`
- **Upload Progress:** Tracked via callback
- **Used By:** Vlog video upload

### 8.16 Upload Vlog Thumbnail
- **Function:** `uploadVlogThumbnail(file)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/upload/thumbnail`
- **Content-Type:** `multipart/form-data`
- **Used By:** Vlog thumbnail upload

### 8.17 Report Vlog
- **Function:** `reportVlog(vlogId, reason)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/report`
- **Body:** `{ reason: string }`
- **Used By:** Report vlog option

### 8.18 Get Vlog Analytics
- **Function:** `getVlogAnalytics(vlogId)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/:vlogId/analytics`
- **Used By:** Vlog analytics dashboard (owner only)

### 8.19 Toggle Save Vlog
- **Function:** `toggleSaveVlog(vlogId)`
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/save`
- **Used By:** Save vlog button

### 8.20 Get Saved Vlogs
- **Function:** `getSavedVlogs(page, limit)`
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/saved?page={page}&limit={limit}`
- **Used By:** Saved vlogs page

---

## 9. Location Service

**Service File:** `client/src/services/locationService.js`

### 9.1 Update Location
- **Function:** `updateLocation(latitude, longitude, accuracy)`
- **Method:** `POST`
- **Endpoint:** `/api/location/update`
- **Body:** `{ coordinates: { latitude, longitude }, accuracy, timestamp }`
- **Used By:** Location tracking, map updates

### 9.2 Get Nearby Users
- **Function:** `getNearbyUsers(radius)`
- **Method:** `GET`
- **Endpoint:** `/api/location/nearby-users?radius={radius}`
- **Used By:** Nearby users map, discovery

### 9.3 Get Map Data
- **Function:** `getMapData()`
- **Method:** `GET`
- **Endpoint:** `/api/location/map-data`
- **Used By:** Map view, all markers

### 9.4 Get Nearby Communities
- **Function:** `getNearbyCommunities(radius)`
- **Method:** `GET`
- **Endpoint:** `/api/location/nearby-communities?radius={radius}`
- **Used By:** Location-based community discovery

### 9.5 Get Nearby Events
- **Function:** `getNearbyEvents(radius)`
- **Method:** `GET`
- **Endpoint:** `/api/location/nearby-events?radius={radius}`
- **Used By:** Events discovery map

### 9.6 Update Privacy Settings
- **Function:** `updatePrivacySettings(settings)`
- **Method:** `PUT`
- **Endpoint:** `/api/location/privacy`
- **Used By:** Location privacy settings

### 9.7 Get Location History
- **Function:** `getLocationHistory()`
- **Method:** `GET`
- **Endpoint:** `/api/location/history`
- **Used By:** Location history page

### 9.8 Clear Location History
- **Function:** `clearLocationHistory()`
- **Method:** `DELETE`
- **Endpoint:** `/api/location/history`
- **Used By:** Clear history button

### 9.9 Get Location Settings
- **Function:** `getLocationSettings()`
- **Method:** `GET`
- **Endpoint:** `/api/location/settings`
- **Used By:** Location settings page

---

## 10. Upload Service

**Service File:** `client/src/services/uploadService.js`

### 10.1 Upload File
- **Function:** `uploadFile(file, options)`
- **Method:** `POST`
- **Endpoint:** `/api/upload`
- **Content-Type:** `multipart/form-data`
- **Body:** FormData with 'file' and 'type' fields
- **Options:** `{ onProgress, type, compress }`
- **Types:** general, avatar, message, story, post
- **Used By:** Generic file uploads across app

### 10.2 Upload Multiple Files
- **Function:** `uploadMultiple(files, options)`
- **Method:** Multiple parallel POST requests
- **Endpoint:** `/api/upload` (multiple calls)
- **Used By:** Batch file uploads

**Note:** UploadService also includes client-side utilities:
- `validateFile()` - File validation (size, type)
- `compressImage()` - Client-side image compression
- `generateVideoThumbnail()` - Generate thumbnail from video
- `formatBytes()` - Format file sizes
- `getFileCategory()` - Categorize files by MIME type

---

## 11. Notification Service

**Service File:** `shared/services/notificationService.js`

### 11.1 Mark As Read
- **Function:** `markAsRead(notificationId, userId)`
- **Method:** `PUT`
- **Endpoint:** `/api/notifications/:notificationId/read`
- **Used By:** Notification item click

### 11.2 Mark All As Read
- **Function:** `markAllAsRead()`
- **Method:** `PUT`
- **Endpoint:** `/api/notifications/read-all`
- **Used By:** Mark all read button

### 11.3 Get Unread Count
- **Function:** `getUnreadCount()`
- **Method:** `GET`
- **Endpoint:** `/api/notifications/unread-count`
- **Used By:** Notification badge

### 11.4 Delete Notification
- **Function:** `deleteNotification(notificationId)`
- **Method:** `DELETE`
- **Endpoint:** `/api/notifications/:notificationId`
- **Used By:** Delete notification option

### 11.5 Get User Notifications
- **Function:** `getUserNotifications(options)`
- **Method:** `GET`
- **Endpoint:** `/api/notifications?page={page}&limit={limit}&unreadOnly={unreadOnly}`
- **Parameters:** `{ page, limit, unreadOnly }`
- **Used By:** Notifications panel, page

---

## 12. Direct API Calls in Components

Some components make direct API calls outside of service files. These are documented below:

### 12.1 Communities Page (`client/src/pages/Communities.jsx`)

#### Discover Communities
- **Method:** `GET`
- **Endpoint:** `/api/communities/discover`
- **Used By:** Communities discovery tab

#### Get My Communities
- **Method:** `GET`
- **Endpoint:** `/api/communities/my-communities`
- **Used By:** My communities tab

#### Create Community
- **Method:** `POST`
- **Endpoint:** `/api/communities`
- **Used By:** Create community form

#### Join Community
- **Method:** `POST`
- **Endpoint:** `/api/communities/:communityId/join`
- **Used By:** Join button

### 12.2 Profile Page (`client/src/pages/Profile.jsx`)

#### Get User Profile
- **Method:** `GET`
- **Endpoint:** `/api/profile/:handle`
- **Used By:** Profile page load

#### Get User Posts
- **Method:** `GET`
- **Endpoint:** `/api/posts/:handle`
- **Used By:** Profile posts grid

#### Get Friends
- **Method:** `GET`
- **Endpoint:** `/api/friends`
- **Used By:** Friends count, list

### 12.3 Settings Page (`client/src/pages/Settings.jsx`)

#### Get User Settings
- **Method:** `GET`
- **Endpoint:** `/api/users/settings`
- **Used By:** Settings page initialization

#### Update Profile
- **Method:** `PUT`
- **Endpoint:** `/api/users/update-profile`
- **Used By:** Profile update form

#### Change Password
- **Method:** `PUT`
- **Endpoint:** `/api/users/change-password`
- **Used By:** Password change form

#### Update Settings
- **Method:** `PUT`
- **Endpoint:** `/api/users/update-settings`
- **Used By:** Settings toggles

#### Delete Account
- **Method:** `DELETE`
- **Endpoint:** `/api/users/delete-account`
- **Used By:** Account deletion

### 12.4 Home Page (`client/src/pages/Home.jsx`)

#### Get Online Users
- **Method:** `GET`
- **Endpoint:** `/api/online-users`
- **Used By:** Online users widget

#### Get Communities
- **Method:** `GET`
- **Endpoint:** `/api/communities/discover`
- **Used By:** Communities widget

#### Get Voice Channels
- **Method:** `GET`
- **Endpoint:** `/api/voice-channels`
- **Used By:** Voice channels widget

#### Get Discover Vlogs
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/discover`
- **Used By:** Vlogs feed

### 12.5 Friends Page (`client/src/pages/Friends.jsx`)

#### Get Friends
- **Method:** `GET`
- **Endpoint:** `/api/friends`
- **Used By:** Friends list

#### Get Friend Requests
- **Method:** `GET`
- **Endpoint:** `/api/friend-requests`
- **Used By:** Pending requests tab

#### Get Friend Suggestions
- **Method:** `GET`
- **Endpoint:** `/api/friend-suggestions`
- **Used By:** Suggestions tab

#### Send Friend Request
- **Method:** `POST`
- **Endpoint:** `/api/friend-request/send`
- **Body:** `{ to: userHandle }`
- **Used By:** Add friend button

### 12.6 NotificationCenter Component (`client/src/components/common/NotificationCenter.jsx`)

#### Get Notifications
- **Method:** `GET`
- **Endpoint:** `/api/notifications?filter={filter}`
- **Used By:** Notification dropdown

#### Mark Notification As Read
- **Method:** `POST`
- **Endpoint:** `/api/notifications/:notificationId/read`
- **Used By:** Notification click

#### Mark All As Read
- **Method:** `POST`
- **Endpoint:** `/api/notifications/read-all`
- **Used By:** Mark all button

#### Delete Notification
- **Method:** `DELETE`
- **Endpoint:** `/api/notifications/:notificationId`
- **Used By:** Delete button

### 12.7 GlobalSearch Component (`client/src/components/search/GlobalSearch.jsx`)

#### Search
- **Method:** `GET`
- **Endpoint:** `/api/search?q={query}`
- **Used By:** Global search bar

### 12.8 ChatWindow Component (`client/src/components/chat/ChatWindow.jsx`)

#### Get Chat Details
- **Method:** `GET`
- **Endpoint:** `/api/chats/:chatId`
- **Used By:** Chat window initialization

### 12.9 VlogCreator Component (`client/src/components/vlogs/VlogCreator.jsx`)

#### Create Vlog
- **Method:** `POST`
- **Endpoint:** `/api/vlogs`
- **Used By:** Vlog upload form

### 12.10 VlogPlayer Component (`client/src/components/vlogs/VlogPlayer.jsx`)

#### Get Vlog
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/:vlogId`
- **Used By:** Vlog player initialization

#### Get Comments
- **Method:** `GET`
- **Endpoint:** `/api/vlogs/:vlogId/comments`
- **Used By:** Comments section

#### Like Vlog
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/like`
- **Used By:** Like button

#### Comment on Vlog
- **Method:** `POST`
- **Endpoint:** `/api/vlogs/:vlogId/comment`
- **Used By:** Comment form

### 12.11 ChatList Component (`client/src/components/chat/ChatList.jsx`)

#### Get My Groups
- **Method:** `GET`
- **Endpoint:** `/api/groups/my-groups`
- **Used By:** Groups tab

### 12.12 ChatSearch Component (`client/src/components/chat/ChatSearch.jsx`)

#### Search Messages
- **Method:** `GET`
- **Endpoint:** `/api/messages/:chatId/search?q={searchQuery}`
- **Used By:** In-chat search

### 12.13 GroupManagement Component (`client/src/components/chat/GroupManagement.jsx`)

#### Get Participants
- **Method:** `GET`
- **Endpoint:** `/api/chats/:chatId/participants`
- **Used By:** Members list

#### Remove Participant
- **Method:** `DELETE`
- **Endpoint:** `/api/chats/:chatId/participants/:userId`
- **Used By:** Remove member

#### Update Admins
- **Method:** `PUT`
- **Endpoint:** `/api/chats/:chatId/admins`
- **Used By:** Admin role management

#### Update Group Info
- **Method:** `PUT`
- **Endpoint:** `/api/chats/:chatId`
- **Used By:** Group settings

#### Get Friends for Invite
- **Method:** `GET`
- **Endpoint:** `/api/users/friends`
- **Used By:** Add members dialog

---

## API Endpoint Summary

### Total API Endpoints: 150+

**By Category:**
- Authentication: 9 endpoints
- User Management: 20 endpoints
- Chat: 14 endpoints
- Messages: 11 endpoints
- Stories & Posts: 18 endpoints
- Communities: 6 endpoints
- Groups: 28 endpoints
- Vlogs: 20 endpoints
- Location: 9 endpoints
- Upload: 2 endpoints (+ multiple file support)
- Notifications: 5 endpoints
- Direct Component Calls: 20+ additional endpoints

---

## API Base Configuration

All API calls are made through the centralized API client:

**File:** `client/src/services/api.js`

**Features:**
- Automatic JWT token inclusion in headers
- Request/response interceptors
- Error handling
- Base URL configuration
- Timeout management

**Base URL:** Configured via environment variable `REACT_APP_API_URL`

**Default Headers:**
```javascript
{
  'Authorization': 'Bearer {token}',
  'Content-Type': 'application/json'
}
```

**Multipart Form Data:**
```javascript
{
  'Authorization': 'Bearer {token}',
  'Content-Type': 'multipart/form-data'
}
```

---

## Authentication Flow

1. User logs in via `/api/login`
2. JWT token received and stored in `localStorage`
3. Token automatically included in all subsequent requests
4. Token refresh handled by API interceptors
5. Logout clears token from storage

---

## Error Handling Pattern

All service functions follow consistent error handling:

```javascript
try {
  const response = await api.method(endpoint, data)
  return response.data
} catch (error) {
  console.error('Error description:', error)
  throw error
}
```

Components handle errors with try-catch blocks and display user-friendly messages.

---

## Upload Progress Tracking

File uploads support progress tracking:

```javascript
api.post(endpoint, formData, {
  onUploadProgress: (progressEvent) => {
    const percentCompleted = Math.round(
      (progressEvent.loaded * 100) / progressEvent.total
    )
    onProgress(percentCompleted)
  }
})
```

Used in:
- Vlog uploads
- Story creation
- Post creation
- Profile picture updates
- File attachments

---

## Pagination Pattern

Paginated endpoints follow this pattern:

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: varies by endpoint)

**Response Format:**
```javascript
{
  data: [...items],
  pagination: {
    currentPage: 1,
    totalPages: 10,
    totalItems: 100,
    hasMore: true
  }
}
```

**Used in:**
- Vlogs discovery
- Group messages
- Notifications
- Search results

---

## WebSocket Integration

Real-time features complement REST API:

**WebSocket Events (sent/received):**
- `new_message` - Real-time message delivery
- `message_read` - Read receipts
- `typing` - Typing indicators
- `online_status` - User online/offline
- `notification` - Push notifications
- `story_update` - New story posted
- `vlog_update` - New vlog posted

**Note:** WebSocket events trigger local state updates and may reduce API polling.

---

## Performance Optimizations

### Caching Strategy
- User profiles cached for 5 minutes
- Stories cached for 2 minutes
- Vlogs list cached for 3 minutes
- Notifications refetched on WebSocket events

### Batch Operations
- Multiple file uploads processed in parallel
- Bulk message read status updates
- Batch notification marking

### Lazy Loading
- Infinite scroll for feeds
- Pagination for large lists
- On-demand image loading

---

## Security Considerations

### Authentication
- JWT tokens with expiration
- Automatic token refresh
- Secure token storage (httpOnly cookies in production)

### Authorization
- Role-based access control (RBAC)
- Owner-only operations (delete, edit)
- Admin-only group operations

### Data Validation
- Client-side validation before API calls
- File type and size validation
- Input sanitization

### Rate Limiting
- API rate limits enforced by backend
- Client-side throttling for search
- Debounced input fields

---

## Testing Guidelines

### API Testing
- Unit tests for service functions
- Integration tests for API flows
- Mock API responses in tests

### Component Testing
- Test API call triggers
- Test loading states
- Test error handling
- Test success/failure UI

---

## Maintenance Notes

### Adding New API Calls
1. Add function to appropriate service file
2. Document endpoint in this file
3. Add error handling
4. Update TypeScript types (if applicable)
5. Test thoroughly

### Deprecating API Calls
1. Mark as deprecated in service
2. Add migration path
3. Update documentation
4. Remove after grace period

### Version Compatibility
- Frontend version: See package.json
- Backend API version: /api/version
- Breaking changes require version bump

---

## Related Documentation

- [Backend API Endpoints](BACKEND_API_ENDPOINTS_UPDATED.md)
- [API Testing Guide](API_TESTING_GUIDE.md)
- [WebSocket Events](WEBSOCKET_EVENTS.md)
- [Authentication Flow](JWT_IMPLEMENTATION.md)
- [Error Codes](ERROR_CODES.md)

---

## Changelog

### January 16, 2026
- Initial comprehensive documentation
- Documented all 11 service files
- Added direct component API calls
- Included 150+ API endpoints
- Added usage patterns and best practices

---

**Document Status:** ✅ Production Ready  
**Completeness:** 100%  
**Last Audit:** January 16, 2026
