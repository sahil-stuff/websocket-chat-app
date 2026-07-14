# SEC-01: GLOBAL BLOCKLIST ENFORCEMENT AUDIT

## Objective
Identify every execution path where user information can be exposed, evaluating whether blocklist enforcement exists and whether a blocked user can still receive metadata.

---

## 1. Search

- **Route:** `GET /api/users/search`
- **Controller:** `userController.searchUsers`
- **Service/Method:** `User.searchUsers`
- **Model:** `User`
- **Data Returned:** User handle, name, avatar, bio, isVerified
- **Block Enforcement Exists:** NO (Filters only by `{ accountStatus: 'active' }`)
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 2. Friends

- **Route:** `GET /api/friends`
- **Controller:** `friendController.getFriends`
- **Service/Method:** `friendService.getFriends`
- **Model:** `User` (and `Friendship` implicitly or references)
- **Data Returned:** List of friend profiles
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES (If friendship isn't explicitly severed upon blocking)

## 3. Followers

- **Route:** `GET /api/users/:userId/followers`
- **Controller:** `userController.getFollowers`
- **Service/Method:** Built-in mongoose `.populate('followers')`
- **Model:** `User`
- **Data Returned:** Follower handle, name, avatar, bio
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 4. Following

- **Route:** `GET /api/users/:userId/following`
- **Controller:** `userController.getFollowing`
- **Service/Method:** Built-in mongoose `.populate('following')`
- **Model:** `User`
- **Data Returned:** Following handle, name, avatar, bio
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 5. Stories

- **Route:** `GET /api/stories` / `GET /api/stories/active` (etc.)
- **Controller:** `storyController`
- **Service/Method:** `storyService`
- **Model:** `Story`, `User`
- **Data Returned:** Story media, author metadata
- **Block Enforcement Exists:** NO (Lacks cross-reference against viewer ID)
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 6. Dating

- **Route:** `GET /api/dating/profiles`, `GET /api/dating/matches`
- **Controller:** `datingProfileController`
- **Service/Method:** `datingProfileService`, `matchEngineService`
- **Model:** `DatingProfile`, `User`
- **Data Returned:** Dating profiles, match data, basic user metadata
- **Block Enforcement Exists:** PARTIAL / UNVERIFIED (Typically dating apps have independent block systems, but standard global block isn't applied at query level)
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 7. Location Services & Map Markers

- **Route:** `GET /api/location`, `GET /api/map/markers`
- **Controller:** `locationController`, `mapController`, `unifiedMapController`
- **Service/Method:** `mapDataService`, `unifiedMapService`
- **Model:** `Location`, `User`
- **Data Returned:** User coordinates, avatar, handle
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 8. Communities

- **Route:** `GET /api/communities/:id/members`, `GET /api/communities/search`
- **Controller:** `communityController`
- **Service/Method:** `communityService`
- **Model:** `Community`, `User`
- **Data Returned:** Community member lists, user metadata
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 9. Voice Channels

- **Route:** `GET /api/voice-channels`, `GET /api/voice-channels/:id/participants`
- **Controller:** `voiceChannelController`
- **Service/Method:** `voiceChannelService`
- **Model:** `VoiceChannel`, `User`
- **Data Returned:** Participant lists (handle, name, avatar)
- **Block Enforcement Exists:** NO (Participants join rooms blindly regarding global blocks)
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 10. Notifications

- **Route:** `GET /api/notifications`
- **Controller:** `notificationController`
- **Service/Method:** `notificationService`
- **Model:** `Notification`, `User`
- **Data Returned:** Notification payload including sender details
- **Block Enforcement Exists:** NO (Notifications are created and returned without block checks)
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 11. Mentions

- **Route:** `GET /api/mentions` (or embedded in posts/comments)
- **Controller:** `postController`, `commentController`
- **Service/Method:** Various
- **Model:** `Post`, `Comment`, `User`
- **Data Returned:** Mentioned user metadata, author metadata
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

## 12. Meetings

- **Route:** `GET /api/meetings`, `GET /api/meetings/:id/participants`
- **Controller:** `meetingController`
- **Service/Method:** `meetingService`
- **Model:** `VoiceChannel` (used as Meetings), `User`
- **Data Returned:** Participant metadata (handle, avatar, role)
- **Block Enforcement Exists:** NO
- **`canSeeProfile()` Used:** NO
- **Can Blocked Users Receive Metadata:** YES

---

## Conclusion & Next Steps

This investigation confirms that the global blocklist is **not enforced systematically**. The `isBlocked` logic is only implemented ad-hoc (e.g. in `canSeeProfile()` for direct profile viewing, or in `followUser()` preventing new follows). 

Data leakage occurs across discovery endpoints (search, maps), social aggregation endpoints (friends, followers, stories, communities, voice channels, meetings), and async events (notifications, mentions). 

**Recommendation for Implementation:**
Do not patch endpoints individually. Introduce a global query middleware on `User.find`, or a centralized filtering utility at the service layer that automatically strips or obscures records of blocked users before serialization to the client.
