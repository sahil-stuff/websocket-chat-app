# V3 Real-Time Dependency Audit

**Date**: 2026-06-07  
**Depends on**: V3_SOCKET_CONNECTION_AUDIT.md, V3_SOCKET_REMEDIATION_PLAN.md  
**Purpose**: Map every feature's dependency on Socket.IO vs REST/polling for safe SocketProvider migration  

---

## Dependency Matrix

| Feature | Socket.IO | REST API | Polling | Local Cache | Socket-Only? |
|---------|:---------:|:--------:|:-------:|:-----------:|:------------:|
| Friend Presence | **PRIMARY** | Initial load | Fallback (30s) | Yes (Map) | No |
| Nearby Friend Counts | Derived | Initial load | Fallback (30s) | Yes | No |
| Marker Updates | Real-time push | **PRIMARY** (60s cache) | No | Yes (60s TTL) | No |
| Notifications | **PRIMARY** | Fetch on mount | No | Redux store | Partial |
| Chat | **PRIMARY** | Message history | No | Redux store | Yes (sending) |
| Voice Channels | **PRIMARY** | Channel list | No | No | Yes |
| Stories | No | **PRIMARY** | No | No | No |
| Dating Presence | **PRIMARY** | Profile fetch | No | No | Yes |
| Friend Requests | **PRIMARY** | Friends list | No | Redux | Partial |
| Community Activity | **PRIMARY** | Community fetch | No | No | Partial |
| Group Activity | **PRIMARY** | Group list/history | No | Redux store | Yes (sending) |

---

## Feature-by-Feature Analysis

---

### 1. Friend Presence

**Data Source**: Socket.IO (primary), REST API (initial), Polling (fallback)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /map/data?layers=friends` — loads initial friend positions on map mount |
| **Socket Events Listened** | `user:online`, `user:offline`, `user:status`, `location:update` |
| **Socket Events Emitted** | `presence:update`, `presence:heartbeat` (every 15s), `location:update` (every 10s) |
| **Polling** | `useRealTimeUpdates.js` — 30s interval fallback when socket disconnects, polls `/map/data?layers=friends` |
| **Local Cache** | `useOnlineStatus.js` — maintains `Map<userId, boolean>` in React state; `useMapData.js` — 60s TTL position cache |
| **Disconnect Behavior** | Falls back to 30s polling. Online dots freeze until next poll cycle. Heartbeat stops (server marks user offline after 30s grace). |
| **User-Visible Impact** | Friend dots show stale positions (up to 30s). User appears offline to others. Green dots may show false-offline briefly. |
| **Continues with stale data?** | Yes — last-known positions remain on map. Online indicators freeze but don't disappear. |
| **Components/Hooks** | `useOnlinePresence()`, `useUserOnlineStatus()`, `useMultipleUsersOnlineStatus()`, `useFriendPresence.js`, `NearbyUsersPill.jsx`, `FriendCard.jsx`, `AvatarMarker.jsx` |
| **Migration Risk** | **MEDIUM** — Heartbeat emission depends on socket existing. If SocketProvider delays connect, user appears offline for that window. Polling fallback covers gap. |

---

### 2. Nearby Friend Counts

**Data Source**: Derived from friend positions (Socket + REST)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /location/nearby-users?radius=10`, `GET /map/data?layers=friends` |
| **Socket Events Listened** | Same as Friend Presence — `location:update`, `user:online`, `user:offline` |
| **Socket Events Emitted** | None directly (computed from friend positions) |
| **Polling** | Inherits from `useRealTimeUpdates.js` 30s polling fallback |
| **Local Cache** | Computed in `useFriendPresence.js` — recalculates on every position update |
| **Disconnect Behavior** | Count freezes at last-known value. No new friends enter/exit "nearby" zone until polling kicks in. |
| **User-Visible Impact** | "3 friends nearby" badge shows stale number. May show 0 if initial load hasn't completed. |
| **Continues with stale data?** | Yes — displays last computed count. Degrades gracefully. |
| **Components/Hooks** | `useFriendPresence.js`, `NearbyUsersPill.jsx`, `NowTab.jsx` |
| **Migration Risk** | **LOW** — Pure computation over already-fetched data. No direct socket dependency. |

---

### 3. Marker Updates (Businesses, Events, Groups, etc.)

**Data Source**: REST API (primary), Socket.IO (real-time push)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /map/data` (unified), `GET /businesses/nearby`, `GET /events/nearby`, `GET /dating/map/nearby` — all called via `useMapData.js` with 60s cache |
| **Socket Events Listened** | `content:new`, `marker:created`, `marker:updated`, `event:updated` |
| **Socket Events Emitted** | None from map components |
| **Polling** | No dedicated polling — relies on 60s cache invalidation + user movement triggers refetch |
| **Local Cache** | `useMapData.js` — keyed by `lat,lng,radius,layers` with 60s TTL, max 10 entries. `markerPipeline.js` filters to 300 max visible. |
| **Disconnect Behavior** | Markers remain from last REST fetch. New markers created by other users won't appear until next cache-expiry refetch. No live-creation events. |
| **User-Visible Impact** | Map shows slightly stale data (up to 60s). New events/businesses created by others won't appear immediately. Minimal impact for most users. |
| **Continues with stale data?** | Yes — fully functional with cached markers. Only misses real-time creation events. |
| **Components/Hooks** | `useMapData.js`, `mapDataFetcher.js`, `useRealTimeUpdates.js`, `AdvancedMapV2.jsx`, `ServiceMarkerV2`, `TieredMarker`, `AvatarMarker`, `MapAccordion` |
| **Migration Risk** | **LOW** — REST API is primary. Socket only adds real-time push for new markers. Feature degrades gracefully. |

---

### 4. Notifications

**Data Source**: Socket.IO (primary for new), REST API (fetch history)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /notifications` (paginated fetch on panel open), `PUT /notifications/:id/read`, `DELETE /notifications/:id` |
| **Socket Events Listened** | `notification:new` → Redux `addNotification`, `notification:read` → Redux `markAsRead`, `notification:count:result` → Redux `updateUnreadCount` |
| **Socket Events Emitted** | `notification:read`, `notification:read-all`, `notification:delete`, `notification:count`, `notification:fetch` |
| **Polling** | None |
| **Local Cache** | Redux `notificationSlice` — persists notification list and unread count across route navigation |
| **Disconnect Behavior** | New notifications stop arriving in real-time. Unread badge count freezes. Opening panel still fetches via REST API. Marking as read works via REST (`api.put`). |
| **User-Visible Impact** | Bell badge count becomes stale. New messages/friend requests don't ring until panel is opened manually. Opening panel still works (REST fetch). |
| **Continues with stale data?** | Partially — reading works via REST, but real-time push of new notifications stops entirely. |
| **Components/Hooks** | `NotificationsPanel.jsx`, `NotificationBell.jsx`, `NotificationManager.jsx`, `NotificationItem.jsx`, Redux `notificationSlice` |
| **Migration Risk** | **LOW** — `notification:new` listener is registered in `socketService.setupEventListeners()` which runs once on connect. Migration just needs socket to be alive. No timing dependency. |

---

### 5. Chat

**Data Source**: Socket.IO (primary for real-time), REST API (history load)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /chats` (chat list), `GET /chats/:id/messages` (history), `POST /chats` (create chat) |
| **Socket Events Listened** | `chat:message`, `message:read`, `message:reaction`, `message:deleted`, `chat:typing`, `chat:joined`, `chat:left` |
| **Socket Events Emitted** | `chat:join`, `chat:leave`, `chat:typing`, `chat:message`, `message:read`, `message:react`, `message:delete` |
| **Polling** | None |
| **Local Cache** | Redux `messageSlice` (messages), Redux `chatSlice` (chat list, unread counts, typing indicators) |
| **Disconnect Behavior** | **Cannot send messages** (emit fails silently). Cannot receive messages. Typing indicators freeze. Read receipts stop. Chat list shows stale unread counts. |
| **User-Visible Impact** | **HIGH** — Chat is completely broken. Messages don't send or arrive. User sees no error (emit fails silently). Typing dots freeze or never appear. |
| **Continues with stale data?** | Partially — existing message history visible, but NO new messages arrive and sending appears to work but doesn't. |
| **Components/Hooks** | `ChatWindow.jsx`, `ChatList.jsx`, `MessageInput.jsx`, `useChatRoom()`, `useTypingIndicator()`, `useReadReceipts()`, Redux `messageSlice`, `chatSlice` |
| **Migration Risk** | **HIGH** — `useChatRoom()` has retry logic (up to 10 attempts) specifically because socket dies during navigation. If SocketProvider introduces any delay in connecting, chat:join fails. Critical path. |

---

### 6. Voice Channels

**Data Source**: Socket.IO (exclusive for real-time), REST API (channel list only)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /voice-channels` (list), `GET /voice-channels/:id` (detail), `POST /voice-channels` (create) |
| **Socket Events Listened** | `voice:joined`, `voice:user-joined`, `voice:user-left`, `voice:user-muted`, `voice:speaking-status`, `voice:screen-share-status`, `voice:offer`, `voice:answer`, `voice:ice-candidate`, `voice:hand-raised`, `voice:hand-lowered`, `voice:reaction`, `voice:chat-message`, `voice:video-status`, `voice-channel:created`, `voice-channel:updated`, `voice-channel:deleted`, `voice-channel:invitation-received`, `voice-channel:user-kicked`, `voice-channel:you-were-kicked`, `voice-channel:you-were-banned` |
| **Socket Events Emitted** | `voice-channel:join-room`, `voice-channel:leave-room`, `voice:join`, `voice:leave`, `voice:mute-status`, `voice:speaking-status`, `voice:screen-share-status`, `voice:offer`, `voice:answer`, `voice:ice-candidate`, `voice:hand-raise`, `voice:hand-lower`, `voice:reaction`, `voice:chat-message`, `voice:video-status`, `voice-channels:join-list`, `voice-channels:leave-list`, `channel:end` |
| **Polling** | None |
| **Local Cache** | None (real-time state only) |
| **Disconnect Behavior** | **Complete feature failure.** WebRTC signaling stops. User is disconnected from voice. Participant list freezes. Cannot rejoin without reconnection. |
| **User-Visible Impact** | **CRITICAL** — Audio/video cuts out. User appears to leave channel. Other participants see user disconnect. Cannot communicate. |
| **Continues with stale data?** | No — feature is entirely real-time. Channel list (REST) still loads but joining/participating requires socket. |
| **Components/Hooks** | `VoiceRoom.jsx`, `VoiceChannelRoom.jsx`, `useVoiceChannelSocket.js`, `useVoiceRoom.js`, `voiceChannelSocket.js`, `PreJoin.jsx` |
| **Migration Risk** | **HIGH** — `initializeVoiceChannelSocket()` runs via `setTimeout(500ms)` after main socket connects. Depends on socket being ready. Has reconnection handler (`socket:reconnected` event) for auto-rejoin. Migration must preserve timing. |

---

### 7. Stories

**Data Source**: REST API (exclusive)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /stories` (feed), `GET /stories/:handle` (user stories), `POST /stories` (create), `POST /stories/:id/view` (mark viewed), `GET /stories/:id/views` (view count), `POST /stories/:id/reply`, `POST /stories/delete` |
| **Socket Events Listened** | None |
| **Socket Events Emitted** | None |
| **Polling** | None |
| **Local Cache** | Component state only (useState in Stories.jsx) |
| **Disconnect Behavior** | **No impact** — feature is entirely REST-based. |
| **User-Visible Impact** | None. Stories load and function identically whether socket is connected or not. |
| **Continues with stale data?** | N/A — always fetches fresh from API on mount. |
| **Components/Hooks** | `Stories.jsx`, `StoryViewer.jsx`, `EnhancedStoryCreator.jsx`, `StoryRing.jsx`, `StoryHighlights.jsx`, `storyService.js` |
| **Migration Risk** | **NONE** — Zero socket dependency. |

---

### 8. Dating Presence

**Data Source**: Socket.IO (exclusive for real-time events)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /dating/map/nearby` (profiles), `GET /dating/profile/:id` (detail), `POST /dating/like`, `POST /dating/super-like`, `GET /dating/matches` |
| **Socket Events Listened** | `dating:like_received`, `dating:super_like_received`, `dating:match`, `dating:profile_view` |
| **Socket Events Emitted** | `discovery:join`, `discovery:leave`, `discovery:notify_match`, `discovery:notify_like`, `discovery:notify_unmatch` |
| **Polling** | None |
| **Local Cache** | None (events are ephemeral notifications) |
| **Disconnect Behavior** | Likes/matches/super-likes are NOT received in real-time. Profile views don't fire. Actions (liking) still work via REST API. Matches appear on next REST fetch. |
| **User-Visible Impact** | **MEDIUM** — User misses real-time "It's a Match!" notification. Likes still register (REST). Discovery feed still loads (REST). Delayed gratification only. |
| **Continues with stale data?** | Partially — swiping/liking works via REST. Only real-time notifications are lost. Matches appear on next page load. |
| **Components/Hooks** | `DiscoveryFeed.jsx`, `DatingLanding.jsx`, `DatingLikes.jsx`, `Matches.jsx` |
| **Migration Risk** | **LOW** — Dating events are fire-and-forget notifications. Missing one during a brief disconnect window is acceptable. |

---

### 9. Friend Requests

**Data Source**: Socket.IO (real-time notification), REST API (accept/reject/list)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /friends` (friend list), `POST /friends/request` (send), `POST /friends/accept` (accept), `POST /friends/reject` (reject), `POST /friends/unfriend` |
| **Socket Events Listened** | `friend:request-received`, `friend:request-accepted`, `friend:removed` |
| **Socket Events Emitted** | None from frontend (backend emits on API action) |
| **Polling** | None |
| **Local Cache** | Component state in `Friends.jsx`, Redux auth state for friend list |
| **Disconnect Behavior** | Incoming friend requests don't appear in real-time. Accept/reject still work (REST API calls). Friend list still loads on page visit. |
| **User-Visible Impact** | **LOW** — User doesn't see instant "New friend request!" toast. Request still appears when they visit Friends page (REST fetch). All actions work. |
| **Continues with stale data?** | Yes — friend list from last fetch remains. New requests appear on next page visit. |
| **Components/Hooks** | `Friends.jsx`, `UserProfile.jsx`, `NotificationItem.jsx` |
| **Migration Risk** | **LOW** — CustomEvent listeners in Friends.jsx just trigger UI refresh. Missing an event means stale list until manual refresh. |

---

### 10. Community Activity

**Data Source**: Socket.IO (real-time), REST API (initial data)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /communities`, `GET /communities/:id`, `GET /communities/:id/channels`, channel message history |
| **Socket Events Listened** | Uses group infrastructure: `group:message:new`, `group:member:added`, `group:member:removed`, `group:member:online`, `group:member:offline`, `group:typing`, `group:updated` |
| **Socket Events Emitted** | `group:join`, `group:leave`, `group:message:send`, `group:typing:start`, `group:typing:stop` |
| **Polling** | None |
| **Local Cache** | Redux messageSlice for channel messages |
| **Disconnect Behavior** | Cannot send messages in community channels. Cannot receive new messages. Member online status freezes. Community channel list still loads (REST). |
| **User-Visible Impact** | **MEDIUM** — Real-time messaging in community channels stops. Reading history works. Posting fails silently. |
| **Continues with stale data?** | Partially — community info and old messages visible, but real-time chat stops. |
| **Components/Hooks** | `CommunityDetail.jsx`, `CommunityChannel.jsx`, `Communities.jsx` |
| **Migration Risk** | **MEDIUM** — Same pattern as chat. Needs socket for room joining and message send. Less critical than 1:1 chat since community browsing (REST) still works. |

---

### 11. Group Activity

**Data Source**: Socket.IO (primary for real-time), REST API (history/management)

| Aspect | Detail |
|--------|--------|
| **REST API** | `GET /groups`, `GET /groups/:id`, `GET /groups/:id/messages`, `POST /groups` (create), `POST /groups/:id/join` |
| **Socket Events Listened** | `group:message:new`, `group:message:edited`, `group:message:deleted`, `group:message:reaction`, `group:message:mention`, `group:message:mention-all`, `group:member:added`, `group:member:removed`, `group:member:role-changed`, `group:member:online`, `group:member:offline`, `group:typing`, `group:message:read-receipt`, `group:updated`, `group:ended`, `group:call:user-joined`, `group:call:user-left`, `group:call:ended` |
| **Socket Events Emitted** | `group:join`, `group:leave`, `group:message:send`, `group:typing:start`, `group:typing:stop`, `group:message:read`, `group:message:edit`, `group:message:delete`, `group:message:react`, `group:message:unreact`, `group:call:join`, `group:call:leave`, `group:call:end`, `group:end` |
| **Polling** | None |
| **Local Cache** | Redux `messageSlice` (group messages), Redux `chatSlice` (group chat entries) |
| **Disconnect Behavior** | **Cannot send group messages.** Cannot receive new messages. Typing indicators freeze. Reactions/edits don't propagate. Group calls disconnect. |
| **User-Visible Impact** | **HIGH** — Group messaging completely breaks. Group calls drop. Member status freezes. Group management (via REST) still works. |
| **Continues with stale data?** | Partially — old messages visible, group info loads, but all real-time features stop. |
| **Components/Hooks** | `GroupChat.jsx`, `Groups.jsx`, `GroupChat.old.jsx`, Redux `messageSlice`, `chatSlice` |
| **Migration Risk** | **HIGH** — Identical pattern to Chat. Room joining + message sending depends on live socket. `group:join` must succeed for any real-time features. |

---

## Classification Summary

### Features FULLY Dependent on Socket (cannot function without it)

| Feature | Impact When Socket Dies | Recovery |
|---------|------------------------|----------|
| **Voice Channels** | Audio/video drops, WebRTC signaling stops | Must rejoin after reconnect |
| **Chat (sending)** | Messages don't send, no delivery confirmation | Queued sends need socket |
| **Group Activity (sending)** | Group messages don't send | Same as chat |

### Features PARTIALLY Dependent on Socket (degraded but functional)

| Feature | What Works Without Socket | What Breaks |
|---------|--------------------------|-------------|
| **Friend Presence** | Last-known positions display; 30s polling fallback | Real-time movement, immediate online/offline |
| **Notifications** | REST fetch on panel open, read/delete via REST | Real-time push of new notifications |
| **Chat (receiving)** | Message history loads via REST | Live messages don't arrive |
| **Dating Presence** | Swiping works, profiles load | Real-time match/like notifications |
| **Friend Requests** | Send/accept/reject via REST | Instant notification of incoming requests |
| **Community Activity** | Community info loads, history visible | Live messaging in channels |
| **Nearby Friend Counts** | Last-computed count displays | Real-time count changes |

### Features UNAFFECTED by Socket Outages

| Feature | Data Source | Notes |
|---------|-------------|-------|
| **Stories** | 100% REST API | Zero socket events |
| **Marker Updates** | REST API primary (60s cache) | Socket only for live-creation push; map fully usable without it |

---

## Event Flow Diagram (Socket Lifecycle Impact)

```
┌─────────────────────────────────────────────────────────────────────┐
│                     SOCKET CONNECTED STATE                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  IMMEDIATE (latency < 100ms):                                        │
│    • Chat messages (send + receive)                                   │
│    • Group messages (send + receive)                                  │
│    • Voice WebRTC signaling                                           │
│    • Typing indicators                                                │
│    • Read receipts                                                    │
│    • Call offer/answer/ICE                                            │
│                                                                       │
│  NEAR-REAL-TIME (100ms - 10s):                                       │
│    • Friend location broadcasts (every 10s)                           │
│    • Presence heartbeat (every 15s)                                   │
│    • Online/offline status                                            │
│    • Dating match notifications                                       │
│    • Friend request notifications                                     │
│    • Notification:new push                                            │
│                                                                       │
│  PASSIVE LISTENERS (fire when triggered by others):                  │
│    • content:new, marker:created, marker:updated                     │
│    • voice-channel:created, voice-channel:updated                    │
│    • event:updated, business:updated                                  │
│    • group:member:added/removed/role-changed                         │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    SOCKET DISCONNECTED STATE                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  FULLY BROKEN:                                                        │
│    ✗ Voice channels (WebRTC signaling dead)                          │
│    ✗ Sending chat/group messages (emit fails)                        │
│    ✗ Receiving chat/group messages (no listener)                     │
│    ✗ Call initiation/acceptance                                       │
│    ✗ Typing indicators                                               │
│                                                                       │
│  DEGRADED (fallback active):                                          │
│    △ Friend positions (30s polling)                                   │
│    △ Online status (freezes, no heartbeat)                           │
│    △ Notifications (REST fetch works on open)                        │
│                                                                       │
│  UNAFFECTED:                                                          │
│    ✓ Stories (100% REST)                                              │
│    ✓ Marker display (cached data)                                    │
│    ✓ Map interaction (pan/zoom/select)                               │
│    ✓ Profile viewing (REST)                                           │
│    ✓ Dating swiping (REST)                                           │
│    ✓ Friend list viewing (REST)                                      │
│    ✓ Group/community browsing (REST)                                 │
│    ✓ Notification reading/deleting (REST)                            │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Recommended Migration Order

Based on risk level and dependency coupling:

### Phase 1: Zero-Risk (no socket interaction)

| Order | Feature | Reason |
|-------|---------|--------|
| 1 | Stories | Zero socket dependency. Validate that MainLayout disconnect removal doesn't break REST calls. |
| 2 | Marker Updates | REST-primary. Only passive socket listeners. |

### Phase 2: Low-Risk (socket-enhanced but not socket-dependent)

| Order | Feature | Reason |
|-------|---------|--------|
| 3 | Friend Requests | CustomEvent listeners only. REST actions unaffected. |
| 4 | Dating Presence | Fire-and-forget notifications. REST core works. |
| 5 | Notifications | Redux listener in socketService. No timing sensitivity. |
| 6 | Nearby Friend Counts | Pure computation over already-fetched data. |

### Phase 3: Medium-Risk (has fallback but core needs socket)

| Order | Feature | Reason |
|-------|---------|--------|
| 7 | Friend Presence | Has 30s polling fallback. Test that heartbeat resumes correctly after provider connect. |
| 8 | Community Activity | Same pattern as groups but lower usage frequency. |

### Phase 4: High-Risk (core functionality breaks without socket)

| Order | Feature | Reason |
|-------|---------|--------|
| 9 | Group Activity | Room joining + message sending. Test `group:join` succeeds immediately after SocketProvider connects. |
| 10 | Chat | Most critical feature. `useChatRoom` retry must work. Test socket is ready before Chat.jsx mounts. |
| 11 | Voice Channels | Most sensitive to timing. `initializeVoiceChannelSocket()` depends on socket existing. WebRTC signaling has zero tolerance for gaps. Test auto-rejoin on `socket:reconnected`. |

---

## Migration Validation Checkpoints

For each phase, verify:

| Checkpoint | Test |
|------------|------|
| Socket stable | Navigate 5 routes, check socket.id unchanged |
| Events fire | Trigger each event type, verify UI updates |
| Reconnect works | Kill server, restart, verify auto-rejoin |
| No regressions | All features in previous phases still work |
| No console errors | Zero WebSocket errors in browser console |
| Timing OK | Features that depend on socket-ready state succeed on first attempt |

---

## Key Risk During Migration

The single highest-risk moment is the **gap between component mount and socket ready**:

```
BEFORE (broken but predictable):
  MainLayout mounts → connect() → socket ready in ~200ms → listeners register

AFTER (SocketProvider):
  App mounts → SocketProvider mounts → connect() → socket ready in ~200ms
  Meanwhile: Chat/Voice components may mount before socket is ready
```

**Mitigation**: SocketProvider must expose `connected` state. High-risk components (Chat, Voice, Groups) must gate their room-joining logic on `connected === true` rather than polling with retries.

```javascript
// Components should check:
const { connected } = useSocketContext()

useEffect(() => {
  if (connected && chatId) {
    socketService.joinChat(chatId)  // Only when socket is confirmed ready
  }
}, [connected, chatId])
```

This replaces the current retry-loop pattern in `useChatRoom()` with a reactive pattern.
