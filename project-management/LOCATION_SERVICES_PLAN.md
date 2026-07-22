# Location Services — Full Audit & Implementation Plan

**Audit Date:** 2026-07-17  
**Scope:** Dating feature + Business Registration (Events, Meetings, Stories, Map Visibility)

---

## 📋 What Exists Today

### 1. Dating Feature
| Sub-Feature | Backend Service | Backend Route | Frontend Page | Status |
|---|---|---|---|---|
| Profile Create/Read/Update/Delete | ✅ `datingProfileService` | ✅ | ✅ `DatingProfileCreation.jsx` | ✅ Complete |
| Pause / Resume profile | ✅ service | ✅ route | ✅ settings | ✅ Complete |
| Discovery Feed (swipe deck) | ✅ `matchEngineService` | ✅ | ✅ `DiscoveryFeed.jsx` | ✅ Complete |
| Like / Super-Like | ✅ `swipeInteractionService` | ✅ | ✅ | ✅ Complete |
| Pass (dislike) | ✅ | ✅ | ✅ | ✅ Complete |
| Matches list | ✅ `matchEngineService` | ✅ | ✅ `Matches.jsx` | ✅ Complete |
| Unmatch | ✅ | ✅ | ✅ | ✅ Complete |
| Likes Received | ✅ (premium gate) | ✅ | ✅ `DatingLikes.jsx` | ✅ Complete |
| View other profile | ✅ + distance/compat | ✅ | ✅ `DatingProfileView.jsx` | ✅ Complete |
| Real-time: like/match/view events | ✅ `datingHandlers.js` | — | ✅ socketService | ✅ Complete |
| Location update | ✅ | ✅ | ✅ | ✅ Complete |
| Privacy settings | ✅ `datingPrivacyService` | ❌ **NO ROUTE** | ✅ `DatingProfileSettings.jsx` | ⚠️ Partial |
| Block / Unblock profile | ✅ `datingModerationService` | ❌ **NO ROUTE** | ✅ settings UI calls `/dating/profile/unblock/:id` (404) | ❌ Broken |
| Report profile | ✅ `datingModerationService` | ❌ **NO ROUTE** | ❌ No UI | ❌ Missing |
| Match messaging (chat) | ✅ `datingChatService` | ❌ **NO ROUTE** | ⚠️ Redirects to generic `/chat` | ⚠️ Partial |
| Super-like daily limit UI | ✅ backend enforces | — | ❌ No frontend counter | ⚠️ Partial |
| In-app dating notifications | ✅ WS events dispatched | — | ❌ Not wired in UI | ⚠️ Partial |

### 2. Business Registration
| Sub-Feature | Backend | Routes | Frontend | Status |
|---|---|---|---|---|
| Create / Read / Update / Delete | ✅ | ✅ | ✅ `BusinessDashboard.jsx` | ✅ Complete |
| Nearby discovery | ✅ geo query | ✅ | ✅ `BusinessDiscover.jsx` | ✅ Complete |
| Promotions (add/redeem) | ✅ | ✅ | ✅ `BusinessDetail.jsx` | ✅ Complete |
| Reviews / Ratings | ✅ | ✅ | ✅ | ✅ Complete |
| Check-ins | ✅ | ✅ | ✅ | ✅ Complete |
| Map visibility controls | ❌ no model field | ❌ | ❌ | ❌ Missing |
| Business Stories | ❌ Story model has no `business` ref | ❌ | ❌ | ❌ Missing |
| Business Events | ❌ Event model has no `business` ref | ❌ | ❌ | ❌ Missing |
| Business Meetings | ❌ no meeting-business link | ❌ | ❌ | ❌ Missing |

### 3. Events
| Sub-Feature | Backend | Routes | Frontend | Status |
|---|---|---|---|---|
| Create / Get / Update / Cancel | ✅ `eventController` | ✅ | ✅ `CreateEvent.jsx` | ✅ Complete |
| RSVP (going/interested/declined) | ✅ | ✅ | ✅ `EventDetail.jsx` | ✅ Complete |
| Check-in to event | ✅ | ✅ | ✅ | ✅ Complete |
| Nearby events discovery | ✅ | ✅ | ✅ `EventsDiscover.jsx` | ✅ Complete |
| Attendee list | ✅ | ✅ | ✅ | ✅ Complete |
| Real-time event updates | ❌ no WS handler | ❌ | ❌ | ❌ Missing |
| Link event to business | ❌ no `business` field on Event | ❌ | ❌ | ❌ Missing |

---

## 🐛 Bugs Found

### BUG-L01 — `/events/create` route is shadowed by `/:eventId` *(CRITICAL)*
**File:** `client/src/App.jsx` lines 486–496  
**Problem:** React Router v6 matches routes in declaration order. `/events/:eventId` is declared **before** `/events/create`, so navigating to `/events/create` renders `EventDetail.jsx` with `eventId = "create"` causing a failed API call.  
**Fix:** Move `/events/create` route **above** `/events/:eventId`.

### BUG-L02 — `/business/dashboard` route is shadowed by `/:businessId` *(HIGH)*
**File:** `client/src/App.jsx` lines 467–477  
**Problem:** Same issue. `/business/:businessId` is declared before `/business/dashboard`, so the dashboard is unreachable via direct navigation. "dashboard" is treated as a `businessId`.  
**Fix:** Move `/business/dashboard` route above `/business/:businessId`.

### BUG-L03 — Block/Unblock calls a non-existent API endpoint *(HIGH)*
**File:** `DatingProfileSettings.jsx` line 245  
**Problem:** The UI calls `POST /dating/profile/unblock/:profileId` but no such route exists in `dating.routes.js`. Returns 404. The full block/unblock/report service (`datingModerationService`) exists but is **never registered as a route**.  
**Fix:** Add block, unblock, and report routes to `dating.routes.js` + a new controller.

### BUG-L04 — Privacy settings update calls a non-existent API endpoint *(HIGH)*
**Problem:** `DatingProfileSettings.jsx` has a privacy tab that POSTs to settings, but the `datingPrivacyService` is never exposed as a route. Settings changes silently fail.  
**Fix:** Add `PUT /dating/profile/privacy` route.

### BUG-L05 — Match messaging redirects to wrong chat type *(MEDIUM)*
**File:** `Matches.jsx` line 229  
**Problem:** The "Message" button navigates to `/chat?user=<mainProfileId>` — the generic friend chat. This doesn't use dating context, doesn't apply dating privacy (e.g., only matched users can message), and bypasses `datingChatService`. The service for creating a dedicated dating chat exists but is never called.  
**Fix:** Wire match messaging to properly use the dating chat service or at minimum verify a match exists before opening the chat.

---

## 📐 Implementation Plan

### Phase 1 — Route & Bug Fixes (1–2 days) ⚡ Quick Wins

#### P1-A: Fix route ordering bugs (30 min)
**File:** `client/src/App.jsx`
```diff
- <Route path="/events/:eventId" ... />
- <Route path="/events/create" ... />
+ <Route path="/events/create" ... />
+ <Route path="/events/:eventId" ... />

- <Route path="/business/:businessId" ... />
- <Route path="/business/dashboard" ... />
+ <Route path="/business/dashboard" ... />
+ <Route path="/business/:businessId" ... />
```

#### P1-B: Add missing dating moderation & privacy routes (2–3 hrs)
**File:** `src/routes/dating.routes.js`  
Add these routes:
```js
// Privacy
router.put('/profile/privacy', datingProfileController.updatePrivacySettings)

// Moderation
router.post('/profile/block/:profileId', datingModerationController.blockProfile)
router.post('/profile/unblock/:profileId', datingModerationController.unblockProfile)
router.post('/profile/report/:profileId', datingModerationController.reportProfile)
```
**New file:** `src/controllers/datingModerationController.js`  
Delegates to existing `datingModerationService` and `datingPrivacyService`.

#### P1-C: Wire dating notifications in socketService (1 hr)
**File:** `client/src/services/socketService.js`  
The backend emits `dating:like_received`, `dating:match`, `dating:profile_view` but these are already being handled (already registered in socketService per audit). Verify the `group:call`-style pattern is used here too — events should dispatch to `window` for UI consumption.

---

### Phase 2 — Match Messaging (1 day)

#### P2-A: Dedicated dating chat flow
**Option A (Simpler):** Verify match exists before opening general chat — add a guard in `Matches.jsx`.  
**Option B (Full):** Add route `GET /dating/matches/:matchId/chat` that creates/retrieves a dedicated chat using `datingChatService`, then redirects to `/chat/:chatId`.

**Recommended:** Option B — expose the `datingChatService.createDatingChat()` already written.

**New route:**
```js
router.post('/matches/:matchId/chat', discoveryController.createMatchChat)
```

**Frontend change** in `Matches.jsx`:
```js
// Instead of navigate(`/chat?user=...`)
const res = await api.post(`/dating/matches/${match._id}/chat`)
navigate(`/chat/${res.data.chatId}`)
```

---

### Phase 3 — Business Stories (2 days)

#### P3-A: Link Business → Story model
**File:** `src/models/Story.js` — add optional field:
```js
business: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Business',
  index: true
}
```

#### P3-B: Backend routes for business stories
**File:** `src/routes/business.routes.js`  
```js
router.post('/:id/stories', authenticate, storyController.createStory)      // create
router.get('/:id/stories', optionalAuth, storyController.getBusinessStories)  // list active
```

#### P3-C: Frontend — Business Stories UI
**File:** `client/src/pages/business/BusinessDashboard.jsx`  
Add story creation tab: photo/video picker + caption + 24h expiry — reuse the existing story creation form logic from `Stories.jsx`.

**File:** `client/src/pages/business/BusinessDetail.jsx`  
Add a Stories carousel at the top of the business detail page.

---

### Phase 4 — Business Events (1 day)

#### P4-A: Link Event → Business model
**File:** `src/models/Event.js` — add optional field:
```js
business: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Business',
  index: true
}
```

#### P4-B: Business event routes
**File:** `src/routes/business.routes.js`
```js
router.post('/:id/events', authenticate, eventController.createEvent)       // create linked event
router.get('/:id/events', optionalAuth, eventController.getBusinessEvents)   // list business events
```

#### P4-C: Frontend — Events tab in Business Dashboard
Add an "Events" tab in `BusinessDashboard.jsx` to create and list events linked to the business. Reuse `CreateEvent.jsx` form with `businessId` pre-filled.

---

### Phase 5 — Map Visibility Controls (1 day)

#### P5-A: Add visibility field to Business model
**File:** `src/models/Business.js`
```js
mapVisibility: {
  showOnMap: { type: Boolean, default: true },
  visibleTo: { type: String, enum: ['everyone', 'logged_in', 'followers'], default: 'everyone' },
  hiddenUntil: { type: Date }
}
```

#### P5-B: Respect visibility in `businessService.getNearbyBusinesses()`
Filter out businesses where `showOnMap === false` or `hiddenUntil > now`.

#### P5-C: Frontend — Visibility Settings panel
Add a "Map Settings" section in `BusinessDashboard.jsx` with toggles:
- Show on map (on/off)
- Visible to (dropdown: Everyone / Logged-in Users)
- Temporarily hide (date picker)

---

### Phase 6 — Business Meetings (2 days)

#### P6-A: Link Meeting → Business
**File:** `src/controllers/meetingController.js`  
Allow `businessId` to be passed when creating a meeting — sets the business as the "host context".

#### P6-B: Business Meetings routes
**File:** `src/routes/business.routes.js`
```js
router.post('/:id/meetings', authenticate, meetingController.createMeeting)
router.get('/:id/meetings', optionalAuth, meetingController.getBusinessMeetings)
```

#### P6-C: Frontend — Meetings tab in Business Dashboard
Add a "Meetings / Webinars" tab using the existing `MeetingsLanding` components but scoped to the business.

---

### Phase 7 — Super-Like Daily Limit UI (0.5 days)

**File:** `client/src/pages/discovery/DiscoveryFeed.jsx`  
The backend enforces the daily super-like limit but doesn't return the remaining count in the swipe response.

**Backend change:** Add `superLikesRemaining` to the `likeProfile` response.  
**Frontend change:** Show a badge "⭐ 3 left today" on the super-like button and disable it at 0.

---

## 📊 Priority Summary

| Priority | Item | Effort | Files |
|---|---|---|---|
| 🔴 Critical | BUG-L01: `/events/create` shadowed | 15 min | `App.jsx` |
| 🔴 Critical | BUG-L02: `/business/dashboard` shadowed | 15 min | `App.jsx` |
| 🔴 High | BUG-L03: Block/unblock broken (404) | 3 hrs | `dating.routes.js` + new controller |
| 🔴 High | BUG-L04: Privacy settings broken (404) | 1 hr | `dating.routes.js` + controller |
| 🟡 Medium | BUG-L05: Match messaging bypasses dating context | 2 hrs | `Matches.jsx` + route |
| 🟡 Medium | Phase 3: Business Stories | 2 days | `Story.js`, `business.routes.js`, `BusinessDashboard.jsx`, `BusinessDetail.jsx` |
| 🟡 Medium | Phase 4: Business Events | 1 day | `Event.js`, `business.routes.js`, `BusinessDashboard.jsx` |
| 🟡 Medium | Phase 5: Map Visibility Controls | 1 day | `Business.js`, `businessService.js`, `BusinessDashboard.jsx` |
| 🟢 Low | Phase 6: Business Meetings | 2 days | `meetingController.js`, `business.routes.js`, `BusinessDashboard.jsx` |
| 🟢 Low | Phase 7: Super-Like UI counter | 0.5 days | `DiscoveryFeed.jsx`, `discoveryController.js` |

**Total estimated effort: ~10–11 days of focused work.**

> [!IMPORTANT]
> Start with Phase 1 (route fixes + missing dating routes). These are broken features that already have backend services written — they just need to be exposed. Zero new business logic needed.

> [!NOTE]
> Business Stories (Phase 3) and Business Events (Phase 4) are the highest-value new features. They only need model field additions + new routes + UI tabs — the core story and event infrastructure already exists.