# V3 Product Surface Roadmap

**Date**: 2026-06-06  
**Source Documents**: V3_FEATURE_DISCOVERY_AUDIT.md, BACKEND_UI_GAPS.md, MAP_SETTINGS_PANEL_PLAN.md, V3_DESIGN_IMPROVEMENTS_PLAN.md  
**Objective**: Rank all missing UI exposure opportunities and recommend top 10 improvements  
**Constraint**: No backend work. Frontend-only changes using existing APIs.

---

## Scoring Framework

Each opportunity scored 1–5 on four axes:

| Axis | Weight | 1 (Low) | 5 (High) |
|------|--------|---------|----------|
| **User Value** | 35% | Niche/power-user | Core loop, all users, every session |
| **Effort** (inverse) | 25% | 8h+ complex | <1h trivial change |
| **Visibility Impact** | 25% | Background/analytics | Immediately visible, primary screen |
| **Dependency Risk** | 15% | Needs new hook/state/component tree | Zero deps, additive change |

**Score = (UserValue × 0.35) + (InverseEffort × 0.25) + (Visibility × 0.25) + (LowRisk × 0.15)**

---

## P0 — Ship Immediately (Score ≥ 4.0)

These are blocking the product from feeling complete. All are <3h effort, zero backend work.

| # | Story | Description | User Value | Effort | Visibility | Risk | Score | Est. Hours |
|---|-------|-------------|-----------|--------|-----------|------|-------|-----------|
| 1 | **V3-008A: View Page Actions** | Add "👁️ View" action to ALL marker types in `constants.js` DETAIL_ACTIONS. Navigates to `/dating/profile/:id`, `/events/:id`, `/business/:id`, `/groups/:id`, `/voice-channels/:id`. | 5 | 5 | 5 | 5 | **5.00** | 1h |
| 2 | **V3-008B: Notification Bell** | Add notification bell icon to map chrome. Poll `GET /api/notifications/unread-count`. Show red badge. Tap opens `/notifications` or dropdown. | 5 | 4 | 5 | 4 | **4.65** | 2h |
| 3 | **V3-008C: Settings Panel — Quick Links** | Make ⚙️ gear open a panel with Quick Links section (Dating, Events, Groups, Voice, Marketplace, Stories, Settings). Navigation-only, no logic. | 5 | 4 | 5 | 4 | **4.65** | 2h |
| 4 | **V3-008D: Ghost Mode in Settings** | Move ghost mode toggle from invisible V2 chrome (35% opacity) into the settings panel Privacy section. Same API call (`PUT /api/location/privacy`). | 5 | 5 | 4 | 5 | **4.75** | 1h |
| 5 | **V3-008E: Business Promotion Badges** | Check `marker.data.promotions?.length > 0` in TieredMarker. Render 🎁 badge div. Show "Active deal" in marker card. | 4 | 5 | 5 | 5 | **4.60** | 1.5h |
| 6 | **V3-008F: Rating in Business Cards** | Read `marker.data.rating` (already in API response). Show "⭐ 4.7 (238)" in ImmersiveBottomSheet for business markers. | 4 | 5 | 4 | 5 | **4.40** | 1h |
| 7 | **V3-008G: Live Marker Pulse** | Add CSS `v3-marker-live` class when `data?.data?.isLive || data?.data?.status?.isLive`. Pulsing red ring animation differentiates live from static. | 4 | 5 | 5 | 5 | **4.60** | 1h |
| 8 | **V3-008H: Participant Count on Voice Markers** | Show participant count badge on voice channel markers. Data at `marker.data.participants?.length` or `marker.data.listenerCount`. | 4 | 5 | 4 | 5 | **4.40** | 1h |

**P0 Total Effort**: ~10.5 hours  
**P0 Expected Impact**: Map goes from "browse-only dead end" to "connected navigation hub"

---

## P1 — Ship This Sprint (Score 3.5–3.9)

High value, moderate effort. Each makes a specific user journey meaningfully better.

| # | Story | Description | User Value | Effort | Visibility | Risk | Score | Est. Hours |
|---|-------|-------------|-----------|--------|-----------|------|-------|-----------|
| 9 | **V3-009A: Story Rings on Avatars** | Check if friend has active story (`GET /api/stories/friends`). Add purple/gradient ring class to AvatarMarker. Tap ring → navigate to story. | 4 | 4 | 5 | 3 | **4.10** | 2.5h |
| 10 | **V3-009B: Custom Status in PeopleTab** | Read `presence.customMessage` from socket state. Show below friend name in PeopleTab: "🎵 Listening to music" / "💼 At work". | 4 | 4 | 4 | 4 | **4.00** | 2h |
| 11 | **V3-009C: Friend Count on Event Cards** | Cross-reference event `attendees` array with user's friend list. Show "3 friends going" badge in NowTab event items. | 5 | 3 | 4 | 3 | **3.95** | 3h |
| 12 | **V3-009D: Settings Panel — Layers** | Add layer toggle section to settings panel. Toggle visibility of each marker layer (events, businesses, groups, dating, etc.). Replaces hidden V2 sidebar. | 4 | 3 | 4 | 4 | **3.75** | 3h |
| 13 | **V3-009E: Settings Panel — Privacy** | Add Privacy section: Ghost Mode, Location Visibility (Everyone/Friends/Nobody), Location Lock toggle. Uses existing `PUT /api/location/privacy` + `POST /api/location/lock`. | 5 | 3 | 3 | 4 | **3.85** | 3h |
| 14 | **V3-009F: Geofence Alert Toasts** | Listen to socket `geofence:enter` / `geofence:exit`. Show map toast: "Entered: Downtown District" with optional promotion message. | 4 | 4 | 4 | 3 | **3.85** | 2h |
| 15 | **V3-009G: Dating Match Toast** | Listen to socket `dating:match`. Show celebration toast: "New match! 🎉 Sarah" with "View" and "Message" actions. | 4 | 4 | 4 | 3 | **3.85** | 2h |
| 16 | **V3-009H: Voice Channel Invitation Banner** | Listen to socket events for channel invitations. Show banner: "Alex invited you to 🎤 Jazz Lounge" with Accept/Decline. | 4 | 4 | 4 | 3 | **3.85** | 2h |
| 17 | **V3-009I: Presence State Colors** | Map `presence.status` (online/away/busy) to AvatarMarker ring color: green/yellow/red. Already receiving data via `presence:update` socket. | 3 | 5 | 4 | 5 | **3.90** | 1h |
| 18 | **V3-009J: Check-in Prompt** | When user location is <100m from an event/business marker, show contextual toast: "Check in to Blue Bottle Coffee?" Calls existing `POST /api/businesses/:id/checkin`. | 4 | 3 | 4 | 3 | **3.60** | 3h |
| 19 | **V3-009K: Isochrone Layer** | Add "Reachable in X min" button to map controls. Calls `POST /api/routing/isochrones`. Renders polygon overlay on map. | 5 | 2 | 5 | 2 | **3.65** | 5h |
| 20 | **V3-009L: Promotion Redeem Action** | When business has active promotion, add "🎁 Redeem" to DETAIL_ACTIONS. Calls `POST /api/businesses/:id/promotions/:promoId/redeem`. Shows confirmation. | 4 | 4 | 3 | 4 | **3.75** | 2h |

**P1 Total Effort**: ~30.5 hours  
**P1 Expected Impact**: Social engagement loop closes (stories, status, notifications surface on map)

---

## P2 — Ship Next Sprint (Score 3.0–3.4)

Differentiating features. Higher effort or narrower user segment. Still zero backend work.

| # | Story | Description | User Value | Effort | Visibility | Risk | Score | Est. Hours |
|---|-------|-------------|-----------|--------|-----------|------|-------|-----------|
| 21 | **V3-010A: Type-Specific Card Templates** | Replace generic ImmersiveBottomSheet with specialized templates: EventCard (attendees + time), BusinessCard (rating + hours + promo), DatingCard (interests + compatibility), VoiceCard (listeners + category). | 5 | 2 | 5 | 2 | **3.55** | 6h |
| 22 | **V3-010B: Discovery Sheet Thumbnails** | Add 48×48 thumbnail (event image, business photo, avatar, or gradient) to all Discovery Sheet list items. Read from `marker.data.image` or `marker.data.photo`. | 4 | 3 | 4 | 3 | **3.55** | 3h |
| 23 | **V3-010C: Place Enrichment (Foursquare/Yelp)** | When viewing business detail card, call `GET /api/places/:id/reviews` and `GET /api/places/:id/photos`. Show star rating + first photo. | 4 | 3 | 3 | 3 | **3.35** | 4h |
| 24 | **V3-010D: Rich FriendCard** | Enhance FriendCard with: location context (reverse geocoded), activity state text, "View Profile" button, mutual friends count. | 4 | 3 | 4 | 3 | **3.55** | 4h |
| 25 | **V3-010E: Location Sharing Duration** | Add "Share for 1h / 4h / Until I stop" picker to FriendCard. Calls existing location sharing API with duration parameter. | 3 | 3 | 3 | 3 | **3.00** | 3h |
| 26 | **V3-010F: Empty State Design** | When no markers visible: show helpful overlay with "Zoom in", "Enable layers", "Search" suggestions + illustration. | 3 | 4 | 4 | 5 | **3.70** | 2h |
| 27 | **V3-010G: Nearby People Layer** | Optional layer showing non-friend discoverable users (API: `GET /api/location/nearby-users`). Separate marker style (silhouette, not avatar). | 3 | 3 | 4 | 2 | **3.10** | 4h |
| 28 | **V3-010H: Distance Matrix Radial** | "Show all distances" mode: calls `POST /api/routing/matrix` with friend locations. Renders distance labels on all friend markers simultaneously. | 3 | 2 | 4 | 2 | **2.85** | 5h |
| 29 | **V3-010I: Community Map Layer** | Add communities with locations as a new marker layer. Requires `GET /api/location/nearby-communities` integration into useMapData. | 3 | 2 | 3 | 2 | **2.60** | 5h |
| 30 | **V3-010J: Location Bookmarks from Map** | Long-press map → "📌 Save Location" quick action. Calls LocationBookmark API. Shows saved locations as star markers. | 3 | 3 | 3 | 3 | **3.00** | 3h |
| 31 | **V3-010K: Search Enhanced Results** | Add type icon gradient, status indicator, inline navigate button to FloatingSearch results. Highlight matched text. | 3 | 3 | 4 | 4 | **3.30** | 3h |
| 32 | **V3-010L: Card Transition Animations** | Smooth spring-physics transitions for card enter/exit, sheet state changes, tab switches. CSS-only, no bundle impact. | 3 | 4 | 4 | 5 | **3.70** | 2h |

**P2 Total Effort**: ~44 hours  
**P2 Expected Impact**: Product differentiates from generic map apps. Premium feel.

---

## Top 10 Improvements — Maximum UX Gain, Zero Backend Work

Ranked by composite score, filtered to frontend-only changes:

| Rank | Story ID | Name | Effort | Expected UX Impact | Dependencies |
|------|----------|------|--------|-------------------|--------------|
| **1** | V3-008A | **View Page Actions** | 1h | Users escape card jail. Every marker type becomes a gateway to full content. Solves the #1 user complaint: "I can see it but can't interact with it." | `constants.js` DETAIL_ACTIONS + `react-router-dom` `useNavigate`. Zero new components. |
| **2** | V3-008D | **Ghost Mode in Settings** | 1h | Privacy accessible again. V3 chrome recession hid the V2 toggle at 35% opacity. Users can't go invisible. Critical for trust. | Settings panel component (V3-008C). Can ship as standalone if panel doesn't exist yet. |
| **3** | V3-008B | **Notification Bell** | 2h | Users stop missing friend requests, match notifications, event invites. The map is the primary screen — if notifications aren't here, they're invisible. | `GET /api/notifications/unread-count` (existing). Socket `notification:count` for real-time updates. |
| **4** | V3-008C | **Settings Quick Links** | 2h | Users can reach Dating, Events, Groups, Voice, Marketplace, Stories from the map without memorizing URLs. Map becomes the app's home screen. | New component: `MapSettingsPanel.jsx`. Uses `react-router-dom` `useNavigate`. No new hooks. |
| **5** | V3-008E | **Business Promotion Badges** | 1.5h | Promotions become discoverable. Business owners see ROI. Users find deals while browsing. Currently a fully-built system with zero visibility. | Check `marker.data.promotions` in TieredMarker. CSS badge class. |
| **6** | V3-008G | **Live Marker Pulse** | 1h | Users instantly distinguish live events from static markers. "What's happening right now?" becomes answerable at a glance. Currently all markers look identical. | CSS class in TieredMarker conditional on `isLive`. Already have `v3-marker-live` keyframes pattern from live badge. |
| **7** | V3-009A | **Story Rings on Avatars** | 2.5h | Stories engagement loop surfaces on map. Users discover friends have stories without navigating away. Instagram-proven pattern applied to spatial context. | `GET /api/stories/friends` → check if friend ID has active story. Purple ring CSS class on AvatarMarker. |
| **8** | V3-009B | **Custom Status in PeopleTab** | 2h | "What are my friends up to?" answered without tapping. Status messages like "free tonight" or "at work" create social context that drives interaction. | Socket `presence:update` already received. Read `customMessage` field. Display in PeopleTab item. |
| **9** | V3-008F | **Rating in Business Cards** | 1h | Users see business quality at a glance. "Is this place good?" answered before navigating. Data already in API response, just not rendered. | Read `marker.data.rating` and `marker.data.reviewCount`. Render stars in ImmersiveBottomSheet. |
| **10** | V3-009D | **Settings Panel — Layer Toggles** | 3h | Users control what they see without finding the hidden V2 sidebar. Category filtering — the core map interaction — becomes accessible again after V3 chrome recession hid it. | Settings panel component (V3-008C). Wire toggles to existing `useMapLayers` hook `toggleLayer()`. |

---

## Implementation Order (Dependency Graph)

```
Week 1: Foundation (P0)
├── V3-008A (View Actions)         — standalone, no deps
├── V3-008G (Live Pulse)           — standalone, no deps  
├── V3-008E (Promo Badges)         — standalone, no deps
├── V3-008F (Ratings)              — standalone, no deps
├── V3-008H (Participant Count)    — standalone, no deps
├── V3-008C (Settings Panel)       — creates the container
│   ├── V3-008D (Ghost Mode)       — depends on panel
│   └── V3-009D (Layer Toggles)    — depends on panel
└── V3-008B (Notification Bell)    — standalone, no deps

Week 2: Social Loop (P1)
├── V3-009A (Story Rings)          — needs stories API call
├── V3-009B (Custom Status)        — needs socket data read
├── V3-009C (Friend Count)         — needs attendee + friend cross-ref
├── V3-009E (Privacy Section)      — depends on panel (V3-008C)
├── V3-009F (Geofence Toasts)      — standalone socket listener
├── V3-009G (Dating Match Toast)   — standalone socket listener
├── V3-009H (Voice Invite Banner)  — standalone socket listener
├── V3-009I (Presence Colors)      — standalone CSS change
└── V3-009J (Check-in Prompt)      — needs proximity detection

Week 3: Polish (P2)
├── V3-010A (Type-Specific Cards)  — replaces ImmersiveBottomSheet
├── V3-010B (Sheet Thumbnails)     — enhances Discovery Sheet items
├── V3-010D (Rich FriendCard)      — enhances FriendCard
├── V3-010F (Empty State)          — standalone
├── V3-010L (Card Animations)      — standalone CSS
└── V3-010K (Search Enhancement)   — enhances FloatingSearch
```

---

## Budget Impact Estimate

| Phase | Stories | Est. Bundle Addition | Within Budget? |
|-------|---------|---------------------|---------------|
| P0 (8 stories) | Constants edit + CSS + 1 new component (settings panel) | +2-3 KB gzip | Yes (3.44 KB remaining) |
| P1 (12 stories) | Socket listeners + API calls + toast component | +2-3 KB gzip | Marginal — may need to lazy-load settings panel |
| P2 (12 stories) | Card templates + thumbnails + animations | +3-4 KB gzip | Requires code-splitting settings/cards |

**Mitigation**: Settings panel (largest new component) should be `React.lazy()` loaded on gear icon tap. Keeps AdvancedMapV2 under 80KB/25KB budget.

---

## Success Metrics

| Metric | Current | After P0 | After P1 | After P2 |
|--------|---------|----------|----------|----------|
| Backend features exposed | 34% | 42% | 58% | 72% |
| Navigation paths from map | 3 | 11 | 15 | 20+ |
| Marker types with "View Page" | 0/15 | 15/15 | 15/15 | 15/15 |
| Social signals on map | 3 | 6 | 12 | 15+ |
| Privacy controls accessible | 1 (hidden) | 3 | 5 | 7 |
| Information density per card | 3 fields | 5 fields | 7 fields | 8+ fields |

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Bundle budget exceeded | Medium | High | Lazy-load settings panel. CSS animations have zero bundle cost. |
| Too many toasts/banners | Medium | Medium | Max 1 toast at a time. Priority queue: privacy > match > geofence > invite. |
| Settings panel scope creep | High | Medium | Ship Quick Links + Privacy first (V3-008C/D). Add layers and appearance in subsequent PRs. |
| Story ring API adds latency | Low | Low | Cache story list for 60s. Only fetch on mount + when friends change. |
| Type-specific cards (P2) increase maintenance | Medium | Medium | Use single `MarkerCard` component with type-driven template selection, not 5 separate components. |

---

*Roadmap complete. Do not implement. Await prioritization approval.*
