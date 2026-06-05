# V3 Feature Discovery Audit

**Date**: 2026-06-06  
**Auditor**: Claude (Master Agent)  
**Scope**: Full backend → V3 UI feature exposure analysis  
**Method**: Route-by-route, controller-by-controller, socket-by-socket audit against V3 rendered surfaces

---

## Executive Summary

The Location Services backend implements **117+ API endpoints** across 11 route files, plus **25+ real-time socket events** across 5 handler files. The V3 map UI currently exposes approximately **30% of available functionality**. The remaining 70% is either:
- Accessible only through full-page navigation (not from map context)
- Hidden behind V2 flows that V3 chrome recession makes invisible
- Implemented server-side but with zero frontend surface
- Accessible only through direct URL typing

**Biggest gaps**: Posts/Feed (zero UI), Notification Center (no map access), Dating (no map→profile path), Business Promotions (unused), Place Enrichment (unused), Voice Discovery (unused from map), Meeting Management (no map controls).

---

## Feature Inventory by Category

---

### FRIENDS

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| F1 | View friends list | ✅ Complete | `GET /api/friends` | ✅ Friends page | `/friends` page | Discovery Sheet → People Tab (already there) | High | Done |
| F2 | Send friend request | ✅ Complete | `POST /api/friends/request` | ✅ Profile page only | Visit `/profile/:id` → Add button | FriendCard → "Add Friend" for suggested people on map | High | P1 |
| F3 | Accept/reject requests | ✅ Complete | `POST /api/friends/accept\|reject` | ✅ Friends page only | `/friends` → Requests tab | Map notification badge + quick accept from welcome moment | High | P1 |
| F4 | Friend online presence | ✅ Complete | Socket `presence:friends` | ✅ PeopleTab shows status | PeopleTab in Discovery Sheet | Already working via `useFriendPresence` | High | Done |
| F5 | View friend profile | ✅ Complete | `GET /api/users/:id` | ❌ No map access | Must navigate to `/profile/:handle` manually | FriendCard → "👤 Profile" action button | Critical | P0 |
| F6 | Follow/unfollow | ✅ Complete | `POST/DELETE /api/users/:id/follow` | ❌ No map access | Profile page only | FriendCard → "Follow" for non-friends on map | Medium | P2 |
| F7 | Block user | ✅ Complete | `POST /api/users/:id/block` | ❌ No map access | Settings deep-dive only | FriendCard → "⋯" menu → Block | Medium | P2 |
| F8 | View relationship status | ✅ Complete | `GET /api/users/:id/relationship` | ❌ Not shown | Never surfaced | Show in FriendCard subtitle ("Friend since Mar 2025") | Low | P3 |
| F9 | Friend activity history | ✅ Complete | Socket presence diffs | ✅ Partial (ActivityTab) | ActivityTab in Discovery Sheet | Already working | Medium | Done |
| F10 | Wave at friend | ✅ Complete | Socket `friend:wave` | ✅ FriendCard action | FriendCard → Wave button | Already working | Medium | Done |

---

### DATING

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| D1 | View dating profiles on map | ✅ Complete | `GET /api/map/data?layers=dating` | ✅ Markers visible | Map shows dating markers | Already working (TieredMarker) | High | Done |
| D2 | Like profile from map | ✅ Complete | `POST /api/dating/discovery/like/:id` | ✅ Detail action "Like" | Tap marker → Like button | Already working via DETAIL_ACTIONS | High | Done |
| D3 | View full dating profile | ✅ Complete | `GET /api/dating/profile/:id` | ❌ No map access | Must navigate to `/dating/profile/:id` | Marker card → "👁️ View Profile" → navigates to dating profile page | Critical | P0 |
| D4 | Message match from map | ✅ Complete | Chat API | ❌ No map access | Must navigate to `/chat` then find match | Marker card → "💬 Message" → opens chat with match | High | P0 |
| D5 | Discovery feed | ✅ Complete | `GET /api/dating/discovery/feed` | ✅ Separate page | `/dating/discover` page | Settings Panel → Quick Links → Dating | Medium | P1 |
| D6 | Received likes | ✅ Complete | `GET /api/dating/likes/received` | ✅ Separate page | `/dating/likes` page | Notification badge on map when new like received | High | P1 |
| D7 | Matches list | ✅ Complete | `GET /api/dating/matches` | ✅ Separate page | `/dating/matches` page | Settings Panel → Quick Links → Matches | Medium | P2 |
| D8 | Pause/resume profile | ✅ Complete | `POST /api/dating/profile/pause\|resume` | ❌ No map access | `/dating/settings` only | Settings Panel → Privacy → Dating Visibility toggle | Medium | P2 |
| D9 | Real-time match notification | ✅ Complete | Socket `dating:match` | ❌ Not shown on map | No visible notification | Map toast/banner: "New match! 🎉" with action to view | High | P1 |
| D10 | Profile view notification | ✅ Complete | Socket `dating:profile_view` | ❌ Not shown | No visible notification | Subtle indicator on dating markers ("👁️ viewed you") | Low | P3 |
| D11 | Super like | ✅ Complete | `POST /api/dating/discovery/like/:id` (isSuperLike) | ❌ Not in map UI | Only in discovery feed | Add "⭐ Super Like" to dating marker actions | Medium | P2 |

---

### COMMUNITIES

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| C1 | Discover communities | ✅ Complete | `GET /api/communities/discover` | ✅ Separate page | `/communities` page | ExploreTab → "Communities" section | Medium | P1 |
| C2 | Community on map | ❌ Not a layer | No map marker | ❌ Not on map | Direct page visit only | Add as marker layer (communities with locations) | Medium | P2 |
| C3 | Join community | ✅ Complete | `POST /api/communities/:id/join` | ✅ Community page | `/communities/:id` → Join button | If on map: marker card → "Join" action | Medium | P2 |
| C4 | My communities | ✅ Complete | `GET /api/communities/my` | ✅ Community page | `/communities` → My tab | Settings Panel → Quick Links → Communities | Low | P2 |
| C5 | Community channels | ✅ Complete | Channel model | ✅ Community page | `/communities/:id/channels/:channelId` | Discovery Sheet: show community events/channels nearby | Medium | P2 |
| C6 | Create community | ✅ Complete | `POST /api/communities` | ✅ Community page | `/communities` → Create | Settings Panel → Quick Links → Create | Low | P3 |

---

### EVENTS

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| E1 | View events on map | ✅ Complete | `GET /api/map/data?layers=events` | ✅ Markers visible | Map shows event markers | Already working (TieredMarker) | High | Done |
| E2 | RSVP from map | ✅ Complete | `POST /api/events/:id/rsvp` | ✅ Detail action | Tap marker → RSVP button | Already working via DETAIL_ACTIONS | High | Done |
| E3 | View event details | ✅ Complete | `GET /api/events/:id` | ❌ No map access | Must navigate to `/events/:id` | Marker card → "👁️ View Event" → navigates to event page | Critical | P0 |
| E4 | Event attendees | ✅ Complete | `GET /api/events/:id/attendees` | ❌ No map access | Event page only | Marker card → show "42 attending · 3 friends" inline | High | P1 |
| E5 | Check in to event | ✅ Complete | `POST /api/events/:id/checkin` | ❌ No map access | Never surfaced in frontend | When user is <100m from event: auto-suggest check-in toast | High | P1 |
| E6 | Create event | ✅ Complete | `POST /api/events` | ✅ Events page | `/events/create` | Settings Panel → Quick Links → Create Event | Medium | P1 |
| E7 | Cancel event | ✅ Complete | `POST /api/events/:id/cancel` | ❌ No map access | No UI exists | Event detail page only (not map concern) | Low | P3 |
| E8 | Nearby events | ✅ Complete | `GET /api/events/nearby` | ✅ NowTab | NowTab in Discovery Sheet | Already working | High | Done |
| E9 | Event live status | ✅ Complete | Socket `events:nearby` | ✅ Live badge | NowTab shows live events | Already working + Live badge on map | High | Done |
| E10 | Friend attending count | ✅ Partial | Computable from attendees + friends | ❌ Not computed | Never surfaced | Show "3 friends going" on event markers/cards | High | P1 |

---

### VOICE CHANNELS

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| V1 | Voice markers on map | ✅ Complete | `GET /api/map/data?layers=voice` | ✅ Markers visible | Map shows voice markers | Already working (TieredMarker) | High | Done |
| V2 | Join from map | ✅ Complete | `POST /api/voice-channels/:id/join` | ✅ Detail action | Tap marker → Join button | Already working via DETAIL_ACTIONS | High | Done |
| V3 | View channel page | ✅ Complete | `GET /api/voice-channels/:id` | ❌ No map access | Must navigate to `/voice-channels/:id` | Marker card → "👁️ View Channel" → navigates | Critical | P0 |
| V4 | Browse by category | ✅ Complete | `GET /api/voice-channels/category/:cat` | ❌ No map access | `/voice-channels` browse page only | Discovery Sheet → "Voice" filter in NowTab | Medium | P1 |
| V5 | Search by tags | ✅ Complete | `GET /api/voice-channels/search/tags` | ❌ No map access | Voice channels page only | Search results include voice channels with tag match | Medium | P2 |
| V6 | Featured channels | ✅ Complete | `GET /api/voice-rooms/featured` | ❌ No map access | Never surfaced | Discovery Sheet → "Featured" badge on voice items | Medium | P2 |
| V7 | Channel invitations | ✅ Complete | `POST /:id/invite`, Accept/Decline | ❌ No map access | Not implemented anywhere | Notification + map toast: "Invited to Jazz Lounge 🎤" | High | P1 |
| V8 | Bookmark channel | ✅ Complete | `POST/DELETE /:id/bookmark` | ❌ No map access | Never surfaced | Marker card → "🔖 Save" action | Medium | P2 |
| V9 | Online friends in channels | ✅ Complete | `GET /friends/online` | ❌ No map access | Never surfaced | PeopleTab → show "in 🎤 Jazz Lounge" under friend name | High | P1 |
| V10 | Channel moderation | ✅ Complete | `POST /:id/moderate` | ❌ No map access | Never surfaced | Voice channel page (not map concern) | Low | P3 |
| V11 | Activity audit log | ✅ Complete | `GET /:id/activity` | ❌ No map access | Never surfaced | Voice channel page (not map concern) | Low | P3 |
| V12 | Join by code | ✅ Complete | `POST /join-by-code` | ❌ No map access | Never surfaced | Settings Panel → "Join by Code" input field | Medium | P2 |

---

### GROUPS

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| G1 | Group markers on map | ✅ Complete | `GET /api/map/data?layers=groups` | ✅ Markers visible | Map shows group markers | Already working (TieredMarker) | High | Done |
| G2 | Join from map | ✅ Complete | `POST /api/groups/:id/members` | ✅ Detail action | Tap marker → Join button | Already working via DETAIL_ACTIONS | High | Done |
| G3 | View group page | ✅ Complete | `GET /api/groups/:id` | ❌ No map access | Must navigate to `/groups/:id` | Marker card → "👁️ View Group" → navigates | Critical | P0 |
| G4 | Group chat | ✅ Complete | `GET /api/groups/:id/messages` | ✅ Group page | `/groups/:id` opens GroupChat | Marker card → "💬 Chat" → opens group chat | High | P1 |
| G5 | Join by code | ✅ Complete | `verifyGroupCode` middleware | ✅ Invite link | `/invite/:code` route | NowTab/ExploreTab → "Enter Code" option | Medium | P2 |
| G6 | Create group | ✅ Complete | `POST /api/groups` | ✅ Groups page | `/groups` → Create | Settings Panel → Quick Links | Low | P3 |

---

### STORIES

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| S1 | View friends' stories | ✅ Complete | `GET /api/stories/friends` | ✅ Stories page | `/stories` page | Avatar ring indicator on friend markers (story available) | High | P1 |
| S2 | Create story | ✅ Complete | `POST /api/stories` (50MB upload) | ✅ Stories page | `/stories` → Create | Long-press map → "Create Story Here" (location-tagged) | Medium | P2 |
| S3 | Like story | ✅ Complete | `POST /api/stories/:id/like` | ✅ Stories page | Stories viewer | Same — not map concern | Medium | Done |
| S4 | Reply to story | ✅ Complete | `POST /api/stories/:id/reply` | ✅ Stories page | Stories viewer | Same — not map concern | Medium | Done |
| S5 | Story stats/views | ✅ Complete | `GET /api/stories/:id/stats\|views` | ❌ Not surfaced | Never shown | Stories page enhancement (not map concern) | Low | P3 |
| S6 | Share story | ✅ Complete | `POST /api/stories/:id/share` | ❌ Not surfaced | Never shown | Stories page share button | Medium | P2 |
| S7 | Archive story | ✅ Complete | `POST /api/stories/:id/archive` | ❌ Not surfaced | Never shown | Stories page "⋯" menu | Low | P3 |
| S8 | Story indicator on map | N/A | Computable | ❌ Not shown | Not implemented | Purple ring on AvatarMarker when friend has active story | High | P1 |

---

### BUSINESSES

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| B1 | Business markers on map | ✅ Complete | `GET /api/map/data?layers=businesses` | ✅ Markers visible | Map shows business markers | Already working (TieredMarker) | High | Done |
| B2 | Navigate to business | ✅ Complete | Route API | ✅ Detail action | Tap marker → Navigate | Already working | High | Done |
| B3 | View business page | ✅ Complete | `GET /api/businesses/:id` | ❌ No map access | Must navigate to `/business/:id` | Marker card → "👁️ View Business" → navigates | Critical | P0 |
| B4 | Business reviews | ✅ Complete | `GET /api/businesses/:id/reviews` | ❌ No map access | Business page only | Marker card → show star rating + review count inline | High | P1 |
| B5 | Write review | ✅ Complete | `POST /api/businesses/:id/review` | ❌ No map access | Business page only | After check-in prompt: "Rate your visit?" | Medium | P2 |
| B6 | Active promotions | ✅ Complete | Business model `promotions` field | ❌ Not on map | Business page only | 🎁 badge on marker + "10% off" in card | High | P0 |
| B7 | Redeem promotion | ✅ Complete | `POST /:id/promotions/:promoId/redeem` | ❌ No frontend | Never surfaced anywhere | Marker card → "🎁 Redeem" button when promotion active | High | P1 |
| B8 | Check in | ✅ Complete | `POST /api/businesses/:id/checkin` | ❌ No frontend | Never surfaced | Auto-suggest when <50m: "Check in to Blue Bottle?" | Medium | P1 |
| B9 | Call business | ✅ Complete | Phone number in data | ✅ Detail action | Tap marker → Call | Already working | Medium | Done |
| B10 | Business website | ✅ Complete | URL in data | ✅ Detail action | Tap marker → Website | Already working | Medium | Done |
| B11 | View count tracking | ✅ Complete | `POST /api/businesses/:id/view` | ❌ Auto-only | Never visible to users | Track automatically on marker tap (analytics) | Low | P3 |

---

### NAVIGATION & ROUTING

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| N1 | Route to marker | ✅ Complete | `GET /api/map/route` | ✅ Detail action | Tap marker → Navigate | Already working (RouteOverlay) | High | Done |
| N2 | Multi-stop routing | ✅ Complete | RouteOverlay supports stops | ✅ Route planner page | `/maps/route-planner` | Settings Panel → Quick Links → Route Planner | Medium | P1 |
| N3 | Travel mode switching | ✅ Complete | ORS profiles (walk/bike/drive) | ✅ Route bar | Travel mode buttons in RouteOverlay | Already working | High | Done |
| N4 | ETA calculation | ✅ Complete | `POST /api/routing/eta` | ✅ ETAPill | ETAPill during navigation | Already working (haversine estimate) | High | Done |
| N5 | Distance matrix | ✅ Complete | `POST /api/routing/matrix` | ❌ No frontend | Never surfaced | Show distances to multiple friends simultaneously | Medium | P2 |
| N6 | Isochrones (reachable areas) | ✅ Complete | `POST /api/routing/isochrones` | ❌ No frontend | Never surfaced | "How far can I walk in 15 min?" → shaded area on map | High | P1 |
| N7 | Reverse geocoding | ✅ Complete | `GET /api/location/reverse` | ✅ Used internally | Location name resolution | Already working (FriendCard location context) | Medium | Done |
| N8 | Forward geocoding/search | ✅ Complete | `GET /api/location/search` | ✅ FloatingSearch | Search bar geocode results | Already working (useGeocode) | High | Done |
| N9 | Location bookmarks | ✅ Complete | LocationBookmark model | ✅ Separate page | `/maps/bookmarks` | Long-press map → "📌 Bookmark Location" | Medium | P2 |
| N10 | Geofence create/manage | ✅ Complete | `POST/GET/PUT/DELETE /api/geofence` | ✅ Separate page | `/maps/geofences` | Settings Panel → Quick Links → Geofences | Medium | P2 |
| N11 | Geofence alerts | ✅ Complete | `GET /api/geofence/:id/events` | ❌ No map alert | GeofenceManager page only | Map toast when entering/exiting geofence | High | P1 |
| N12 | Place search (Foursquare) | ✅ Complete | `GET /api/places/search` | ❌ Not used | Never surfaced from map | FloatingSearch → "Nearby Places" section using Foursquare | Medium | P2 |
| N13 | Place photos | ✅ Complete | `GET /api/places/:id/photos` | ❌ Not used | Never surfaced | Business/place marker card → photo carousel | Medium | P2 |
| N14 | Place reviews (Yelp) | ✅ Complete | `GET /api/places/:id/reviews` | ❌ Not used | Never surfaced | Business marker card → "4.5⭐ on Yelp" | Medium | P2 |
| N15 | Place enrichment | ✅ Complete | `POST /api/places/enrich` | ❌ Not used | Never surfaced | Auto-enrich when viewing business detail | Low | P3 |

---

### PRESENCE & REAL-TIME

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| P1 | Online/offline status | ✅ Complete | Socket `user:online/offline` | ✅ AvatarMarker dot | Green dot on friend markers | Already working | High | Done |
| P2 | Activity state (away/busy) | ✅ Complete | Socket `presence:update` | ❌ Not shown | Never surfaced on map | AvatarMarker ring color: green=online, yellow=away, red=busy | High | P1 |
| P3 | Custom status message | ✅ Complete | Socket `presence:update` (customMessage) | ❌ Not shown | Never surfaced | PeopleTab + FriendCard → show custom status text | Medium | P1 |
| P4 | Heartbeat/keepalive | ✅ Complete | Socket `presence:heartbeat` | ✅ Background | Runs automatically | Already working | Medium | Done |
| P5 | "On My Way" signal | ✅ Complete | Socket `friend:onMyWay` | ✅ FriendCard + ETAPill | FriendCard → OMW action | Already working | High | Done |
| P6 | Location updates (friends) | ✅ Complete | Socket `location:update` | ✅ Real-time markers | Friend markers move in real-time | Already working | High | Done |
| P7 | "Who's nearby" count | ✅ Complete | Computable from markers | ✅ WelcomeMoment | "3 friends nearby" banner | Already working | High | Done |
| P8 | Friend entered geofence | ✅ Complete | Socket `geofence:enter` | ❌ Not shown | Never surfaced | Map toast: "Alex entered Downtown" | Medium | P2 |
| P9 | Notification real-time | ✅ Complete | Socket `notification:*` events | ❌ No map indicator | Never shown on map | Notification bell icon with unread count on map chrome | High | P0 |

---

### PRIVACY

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| PR1 | Ghost mode | ✅ Complete | `PUT /api/location/privacy` | ✅ Privacy toggle | AdvancedMapV2 toggle (V2 flow) | Settings Panel → Privacy → Ghost Mode toggle | High | P0 |
| PR2 | Location visibility levels | ✅ Complete | `PUT /api/location/privacy` | ❌ Hidden in V2 | Settings page only | Settings Panel → Privacy → "Who can see me" | High | P1 |
| PR3 | Location lock | ✅ Complete | `POST /api/location/lock\|unlock` | ❌ No frontend | Never surfaced | Settings Panel → Privacy → "Lock Location" toggle | Medium | P1 |
| PR4 | Dating incognito | ✅ Complete | DatingProfile privacy settings | ❌ No map access | `/dating/settings` only | Settings Panel → Privacy → "Dating Invisible" | Medium | P2 |
| PR5 | Location sharing duration | ✅ Complete | Location model `sharedWith[].duration` | ❌ Not surfaced | Never shown | FriendCard → "Share for 1hr" with time picker | Medium | P2 |
| PR6 | Geofence privacy (entry/exit) | ✅ Complete | Geofence model + notifications | ❌ Limited | GeofenceManager page | Geofence markers on map + Settings panel link | Low | P3 |
| PR7 | Location history control | ✅ Complete | `GET/DELETE /api/location/history` | ✅ Separate page | `/privacy/history` page | Settings Panel → Quick Links → Location History | Medium | P2 |
| PR8 | Discovery opt-out | ✅ Complete | Location model `discoveryEnabled` | ❌ No map access | Settings page deep-dive | Settings Panel → Privacy → "Appear in Discovery" | Medium | P2 |

---

### DISCOVERY (Cross-Category)

| # | Feature | Backend Status | API Status | UI Status | Current Access Path | Recommended V3 Access Path | User Value | Priority |
|---|---------|---------------|------------|-----------|--------------------|-----------------------------|------------|----------|
| DIS1 | Nearby users | ✅ Complete | `GET /api/location/nearby-users` | ❌ Not shown as markers | API exists, not rendered | Optional "People Nearby" layer (non-friends, discoverable) | Medium | P2 |
| DIS2 | Nearby communities | ✅ Complete | `GET /api/location/nearby-communities` | ❌ Not on map | API exists, not rendered | Add communities as optional map layer | Medium | P2 |
| DIS3 | Nearby events | ✅ Complete | `GET /api/events/nearby` | ✅ NowTab | NowTab shows nearby events | Already working | High | Done |
| DIS4 | Trending posts | ✅ Complete | `GET /api/dashboard/trending-posts` | ❌ No frontend | Never surfaced | Discovery Sheet → "Trending" section | Medium | P2 |
| DIS5 | Online users count | ✅ Complete | `GET /api/dashboard/online-users` | ❌ Not shown | Never surfaced | WelcomeMoment → "12 people active nearby" | Low | P3 |
| DIS6 | Voice rooms nearby | ✅ Complete | VoiceRoom with location | ✅ NowTab (voice layer) | NowTab shows voice rooms | Already working | High | Done |
| DIS7 | Business category filter | ✅ Complete | Filter in API response | ✅ ExploreTab groups | ExploreTab shows by category | Already working | Medium | Done |
| DIS8 | Place search + discovery | ✅ Complete | Foursquare + Yelp integration | ❌ Not used | APIs exist, never called from map | FloatingSearch enhanced results + ExploreTab enrichment | High | P1 |

---

## Quick Wins (Low Effort, Immediate Value)

These can each be implemented in under 2 hours:

| # | Feature | Change Required | Impact |
|---|---------|----------------|--------|
| QW1 | **"View" action on all markers** | Add navigate-to-page action in `constants.js` DETAIL_ACTIONS | Users can reach dating profiles, event pages, business pages from map |
| QW2 | **Notification bell on map** | Add bell icon to map chrome, call `GET /api/notifications/unread-count` | Users see pending notifications without leaving map |
| QW3 | **Promotion badge on business markers** | Check `marker.data.promotions?.length > 0`, show 🎁 badge | Users discover deals while browsing map |
| QW4 | **Friend attendee count on events** | Cross-reference event attendees with friends list | "3 friends going" drives RSVP conversion |
| QW5 | **Story ring on friend avatars** | Check if friend has active story, add purple ring class | Users discover stories from map without navigating away |
| QW6 | **Custom status in PeopleTab** | Read `presence.customMessage` from socket data | Friends see "at work" / "free tonight" etc. |
| QW7 | **Participant count on voice markers** | Show listener/speaker count on voice channel markers | Users see activity level before joining |
| QW8 | **Rating on business cards** | Read `marker.data.rating` (already in API response) | Users see business quality at a glance |
| QW9 | **Settings Quick Links** | Add navigation links in settings panel to dating/events/marketplace | Users can access all app sections from map |
| QW10 | **Ghost mode in settings gear** | Move ghost toggle from hidden V2 control to settings panel | Users can go invisible without finding buried control |

---

## High Impact Missing UI

Features that would significantly improve the product but aren't accessible from the V3 map:

### Tier 1: Critical Path (P0)

| Feature | Why Critical | Effort |
|---------|-------------|--------|
| **View Full Page** for all marker types | Users are trapped in tiny cards with no way to see full content. Dating profiles, event details, business pages — all require manual URL navigation. | 2h |
| **Notification indicator on map** | Users miss friend requests, match notifications, event invites while on map — the primary screen. No visual signal that things are happening. | 3h |
| **Business promotions on map** | Businesses pay for promotions but they're invisible to map users. Zero ROI on promotion system. | 2h |
| **Ghost mode accessibility** | The only way to go invisible is through a tiny V2 toggle that V3 chrome recession now hides at 35% opacity. Most users can't find it. | 1h (move to settings panel) |

### Tier 2: High Value (P1)

| Feature | Why Important | Effort |
|---------|--------------|--------|
| **Isochrone visualization** | "How far can I walk in 15 min?" is the #1 question for local discovery. Backend ready, zero UI. | 4h |
| **Story rings on friend markers** | Stories are a core engagement loop but completely invisible from the map view. | 2h |
| **Check-in system** | Backend supports check-ins for events and businesses. No UI to trigger them. Lost engagement opportunity. | 3h |
| **Voice channel invitation toasts** | Users get invited to channels but never see it unless they check a page that doesn't exist. | 2h |
| **Geofence entry/exit alerts** | Backend fires events when users enter/exit geofences. No map-level toast or notification. | 2h |
| **Place enrichment (Foursquare/Yelp)** | Two external APIs integrated, photos/reviews/ratings available. Never called from map context. | 4h |

### Tier 3: Differentiators (P2)

| Feature | Why Differentiating | Effort |
|---------|-------|--------|
| **Distance matrix visualization** | Show distances to all friends at once as a radial overlay. No other social app does this. | 6h |
| **Location sharing with duration** | "Share my location for 2 hours" — backend supports it, no UI. Privacy-respecting temporary sharing. | 4h |
| **Nearby people discovery** | Show non-friend discoverable users on map. Social discovery feature unique to location apps. | 4h |
| **Community map layer** | Communities with locations could appear as markers. Group discovery via proximity. | 5h |
| **Posts/Feed system** | Full backend ready, zero frontend. Social feed could be integrated into Discovery Sheet. | 8h+ |

---

## Recommended V3 Surface Areas

Based on the audit, these are the optimal surfaces to expose hidden features:

### Surface 1: Settings Panel (⚙️ gear icon)

**Should contain**:
- Privacy controls (Ghost Mode, Location Lock, Visibility)
- Layer toggles (currently hidden behind V2 sidebar)
- Quick Links to all app sections (Dating, Events, Groups, Voice, etc.)
- Notification preferences
- Map appearance settings

**Solves**: PR1-PR8, Navigation to dating/events/marketplace, Ghost mode accessibility

### Surface 2: Enhanced Marker Cards

**Should add to all cards**:
- "👁️ View" button → navigates to full page
- Type-specific metadata (ratings, attendee counts, promotion badges)
- Inline friend overlap ("3 friends attending")

**Solves**: F5, D3, E3, V3, G3, B3, B4, B6, E4, E10

### Surface 3: Discovery Sheet Enhancements

**Should add**:
- Story indicators on friend items
- Custom status messages
- Voice channel participation info ("Alex is in 🎤 Jazz Lounge")
- Promotion/deal highlights in Explore tab
- "Friends going" badges on event items

**Solves**: S1, S8, P2, P3, V9, B6, E10

### Surface 4: Map Chrome (Always-Visible Elements)

**Should add**:
- Notification bell with unread badge
- "Live now" count indicator (already added in Runtime Exposure Pass)
- Geofence entry/exit toasts
- Dating match/like toasts
- Voice channel invitation banners

**Solves**: P9, N11, D9, V7

### Surface 5: Contextual Actions (Location-Aware)

**Should trigger when conditions are met**:
- Check-in prompt when <50m from event/business
- "Friends nearby" expanded info when multiple friends cluster
- Isochrone query when user searches "how far"
- Location bookmark when long-pressing map

**Solves**: E5, B8, N6, N9

---

## Summary Statistics

| Category | Total Features | Fully Exposed | Partially Exposed | Hidden/Missing | Critical Gap |
|----------|---------------|---------------|-------------------|----------------|--------------|
| Friends | 10 | 5 | 1 | 4 | View Profile from map |
| Dating | 11 | 2 | 3 | 6 | View Profile + Match notifications |
| Communities | 6 | 0 | 2 | 4 | Not on map at all |
| Events | 10 | 4 | 1 | 5 | View Event + Check-in + Attendee info |
| Voice Channels | 12 | 2 | 1 | 9 | View Channel + Discovery + Invitations |
| Groups | 6 | 2 | 1 | 3 | View Group + Chat access |
| Stories | 8 | 3 | 0 | 5 | Story rings on map |
| Businesses | 11 | 4 | 0 | 7 | Promotions + Reviews + Check-in |
| Navigation | 15 | 6 | 2 | 7 | Isochrones + Place enrichment |
| Presence | 9 | 6 | 0 | 3 | Status messages + Notifications |
| Privacy | 8 | 1 | 2 | 5 | Ghost mode accessibility |
| Discovery | 8 | 4 | 0 | 4 | Trending + Nearby people |
| **TOTAL** | **114** | **39 (34%)** | **13 (11%)** | **62 (55%)** | — |

**Only 34% of backend features are fully exposed in V3.**  
**55% of features have no V3 surface area at all.**

---

*Audit complete. Do not implement.*
