# V3 Design Improvements Plan

**Date**: 2026-06-06  
**Context**: Cards and overall map design need elevation. V3 currently feels functional but not polished.  
**Approach**: Take best patterns from V2's detail panels + V3's social-first philosophy → create cohesive, premium experience

---

## Current Problems

### Card Issues
1. **FriendCard** is minimal — only name, distance, 3 actions. No context (what are they doing? mutual friends? last interaction?)
2. **ImmersiveBottomSheet** (non-friend markers) is generic — same template for events, businesses, groups. No type-specific richness.
3. **Detail cards lack imagery** — avatar/emoji only, no cover photos, no maps previews, no media
4. **No "View Full Page" action** — users are trapped in the mini-card with no way to see full content
5. **Cluster previews show "Unknown"** — fixed by V3-005C, but cluster expansion UX is still basic
6. **Discovery Sheet items are text-only** — no thumbnails, no visual richness

### Overall Design Issues
7. **Map feels empty when zoomed out** — no contextual information at city/region level
8. **No visual distinction between live and static markers** — live events and static businesses look the same size
9. **Transition between states is abrupt** — no smooth animations between card states
10. **No ambient context** — the map area outside markers is "dead" (no neighborhood labels, no area context)
11. **Search results are plain text** — no thumbnails, no type badges in results
12. **No empty state design** — when no markers visible, blank map with no guidance

---

## Design Improvement Plan

### Improvement 1: Rich FriendCard (V3-007A)

**Current**:
```
┌────────────────────────────────┐
│ [Avatar] Alex                  │
│           200m · Online        │
│ [OMW] [Chat 💬] [Wave 👋]    │
└────────────────────────────────┘
```

**Proposed**:
```
┌────────────────────────────────┐
│ [Cover: blurred map snippet]   │
│ ┌──────┐                       │
│ │Avatar│  Alex Johnson       × │
│ │ 72px │  200m away · Online   │
│ └──────┘  📍 Coffee District   │
│                                │
│ ┌─────────────────────────────┐│
│ │ 🎵 Listening to Spotify     ││
│ │ 📍 At Blue Bottle Coffee    ││
│ └─────────────────────────────┘│
│                                │
│ [🧭 Go]  [💬 Chat]  [👋 Wave] │
│ [👤 Profile]  [📍 History]     │
└────────────────────────────────┘
```

**New elements**:
- Blurred map snippet as cover (from current map view centered on friend)
- Location context (reverse geocoded place name)
- Activity context (listening to music, at a place, in a meeting, etc.)
- "View Profile" action → navigates to `/profile/:handle`
- "History" action → shows shared location history

---

### Improvement 2: Type-Specific Marker Cards (V3-007B)

Instead of one generic ImmersiveBottomSheet, create specialized card templates:

#### Event Card
```
┌────────────────────────────────┐
│ [Event cover image / gradient] │
│                                │
│ 🎉 Jazz Night at Blue Note    │
│ 📅 Tonight · 8:00 PM – 11:00  │
│ 📍 2.3 km · Downtown          │
│ 👥 42 attending · 5 friends    │
│                                │
│ [✅ RSVP]  [🧭 Go]  [👁️ View] │
└────────────────────────────────┘
```

#### Business Card
```
┌────────────────────────────────┐
│ [Business photo / street view] │
│                                │
│ 🏢 Blue Bottle Coffee         │
│ ⭐ 4.7 (238 reviews)          │
│ 📍 800m · Open until 9 PM     │
│ 🎁 10% off — Tap to redeem    │
│                                │
│ [🧭 Go]  [📞 Call]  [👁️ View] │
└────────────────────────────────┘
```

#### Dating Card
```
┌────────────────────────────────┐
│ [Profile photo / blurred bg]   │
│                                │
│ 💕 Sarah, 28                   │
│ 📍 ~1.2 km away               │
│ 🎵 Music, Travel, Coffee      │
│ 💫 3 mutual interests          │
│                                │
│ [❤️ Like]  [💬 Chat]  [👁️ View]│
└────────────────────────────────┘
```

#### Voice Room Card
```
┌────────────────────────────────┐
│ 🎤 Friday Vibes Lounge        │
│ 🔴 LIVE · 12 listeners        │
│ 👥 DJ Mike, Anna + 10 more    │
│ 🏷️ Music · Chill · Late Night │
│                                │
│ [🎤 Join]  [👁️ View Channel]  │
└────────────────────────────────┘
```

#### Group Card
```
┌────────────────────────────────┐
│ 👥 Morning Runners Club        │
│ 🏃 Activity: Running           │
│ 📍 1.5 km · Central Park      │
│ 👥 28 members · 4 friends     │
│ 📅 Next: Tomorrow 6:30 AM     │
│                                │
│ [👥 Join]  [🧭 Go]  [👁️ View] │
└────────────────────────────────┘
```

---

### Improvement 3: Discovery Sheet Visual Upgrade (V3-007C)

**Current Discovery Sheet items** (text-only):
```
┌─────────────────────────────┐
│ 🎉 Jazz Night               │
│    2.3 km · Tonight         │
└─────────────────────────────┘
```

**Proposed** (thumbnail + badge):
```
┌─────────────────────────────────┐
│ ┌─────┐ Jazz Night at Blue Note │
│ │ img │ 2.3 km · Tonight 8 PM   │
│ │48×48│ 🔴 LIVE · 42 attending  │
│ └─────┘                     →   │
└─────────────────────────────────┘
```

**New elements per item**:
- 48×48 thumbnail (event image, business photo, user avatar, or type gradient)
- LIVE badge for active events/voice rooms
- Attendee/member count
- Friend overlap indicator ("3 friends going")
- Chevron indicating tappable

---

### Improvement 4: Marker Visual Enhancement (V3-007D)

#### Live Markers — Pulsing Ring
Currently all markers look the same. Live markers should pulse:
```css
.v3-marker-live {
  animation: v3-live-pulse 2s ease-in-out infinite;
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.3);
}
```

#### Popular Markers — Size Boost
Markers with high activity get +20% size:
```javascript
const popularBoost = (data?.data?.attendees > 20 || data?.data?.listeners > 10) ? 1.2 : 1;
const finalSize = size * popularBoost;
```

#### Marker Badges
Small count badges for attendees/listeners:
```
    ┌───┐
    │ 🎉│ ← marker
    └───┘
  [42] ← attendee count badge
```

---

### Improvement 5: Search Results Enhancement (V3-007E)

**Current**:
```
┌─────────────────────────────┐
│ Jazz Night                   │
│ Events · 2.3 km             │
└─────────────────────────────┘
```

**Proposed**:
```
┌─────────────────────────────────┐
│ ┌────┐ Jazz Night at Blue Note  │
│ │ 🎉 │ Events · 2.3 km · Tonight│
│ │grad│ 🔴 Live now              │
│ └────┘                   [🧭]   │
└─────────────────────────────────┘
```

**New elements**:
- Type icon with gradient background (mini-marker preview)
- Status indicator (Live, Starting soon, Open, Closed)
- Inline navigate button
- Matched text highlighting (bold the search match)

---

### Improvement 6: Map Empty State (V3-007F)

When no markers are visible (zoomed out too far, or filters hide everything):

```
┌─────────────────────────────────────┐
│                                     │
│        [Map with light overlay]     │
│                                     │
│          📍                         │
│    Nothing nearby right now         │
│                                     │
│    Try:                             │
│    • Zoom into your neighborhood    │
│    • Enable more layers in ⚙️       │
│    • Search for something specific  │
│                                     │
│    [🔍 Search]  [⚙️ Settings]       │
│                                     │
└─────────────────────────────────────┘
```

---

### Improvement 7: "View Full Page" Navigation (V3-007G)

**Critical missing feature**: Every marker detail card needs a "View" action that navigates to the full page.

| Marker Type | View Action Destination | Route |
|-------------|------------------------|-------|
| Friends | Profile page | `/profile/:handle` |
| Dating | Dating profile | `/dating/profile/:id` |
| Events | Event detail | `/events/:id` |
| Businesses | Business detail | `/business/:id` |
| Groups | Group page | `/groups/:id` |
| Voice Channels | Channel page | `/voice-channels/:id` |
| Marketplace | Listing page | `/marketplace/:id` |
| Communities | Community page | `/communities/:id` |

**Implementation**: Add `👁️ View` button to all DETAIL_ACTIONS in `constants.js`, with `navigate(route)` handler.

---

### Improvement 8: Ambient Map Context (V3-007H)

Add subtle contextual labels to the map at different zoom levels:

**Zoom 10-12** (city level):
- Neighborhood/district names as light text overlays
- Activity density indicators ("12 events tonight in Downtown")

**Zoom 13-15** (street level):
- Current state: just markers
- Add: subtle area labels, POI density, "friend zone" highlight (area where friends cluster)

**Zoom 16+** (building level):
- Show street-level detail
- Building outlines if available

---

### Improvement 9: Transition Animations (V3-007I)

| Transition | Current | Proposed |
|-----------|---------|----------|
| Card appear | Instant | Slide up + fade (0.3s ease-out) |
| Card dismiss | Instant | Slide down + fade (0.2s) |
| Marker select | Glow pulse | Scale 1.2 + ring expand + card enters |
| Sheet state change | CSS translateY | Spring physics (overdamp 0.8) |
| Discovery tab switch | Content swap | Cross-fade content (0.15s) |
| Search expand | Width change | Smooth width + height + content reveal |

---

### Improvement 10: Color-Coded Marker Clusters (V3-007J)

**Current clusters**: Generic circle with count  
**Proposed**: Pie-chart style showing composition

```
    ┌─────────┐
    │  ●●●●●  │  ← colored dots showing mix
    │   12    │  ← total count
    │ 📍      │
    └─────────┘
```

The cluster border color reflects the dominant type:
- Mostly events → orange border
- Mostly friends → cyan border  
- Mostly businesses → blue border
- Mixed → white border

---

## Implementation Phases

### Phase A: Quick Wins (1-2 days)

1. **V3-007G**: Add "View" navigation action to all marker types in `constants.js`
2. **V3-007D** (partial): Add live pulse animation to markers with `isLive`
3. **V3-007F**: Add empty state message when no markers visible

### Phase B: Card Redesign (3-4 days)

4. **V3-007A**: Rich FriendCard with activity context + profile link
5. **V3-007B**: Type-specific marker cards (event, business, dating, voice, group)
6. **V3-007E**: Enhanced search results with thumbnails and status

### Phase C: Discovery Polish (2-3 days)

7. **V3-007C**: Discovery Sheet visual upgrade (thumbnails, badges, counts)
8. **V3-007I**: Transition animations for all card/sheet states
9. **V3-007D** (full): Popular markers size boost + attendee badges

### Phase D: Advanced (3-4 days)

10. **V3-007H**: Ambient map context (neighborhood labels, density)
11. **V3-007J**: Color-coded marker clusters
12. Performance audit of new animations (must stay under bundle budget)

---

## Design Tokens (V3 Consistent)

```css
/* Colors */
--v3-surface: rgba(15, 23, 42, 0.92);
--v3-surface-elevated: rgba(30, 41, 59, 0.95);
--v3-border: rgba(255, 255, 255, 0.1);
--v3-border-active: rgba(34, 211, 154, 0.4);
--v3-text-primary: #f3f4f6;
--v3-text-secondary: #9ca3af;
--v3-text-tertiary: #6b7280;
--v3-accent: #22d3a0;
--v3-live: #ef4444;
--v3-warning: #f59e0b;

/* Spacing */
--v3-card-padding: 16px;
--v3-card-radius: 16px;
--v3-item-gap: 12px;

/* Typography */
--v3-title: 15px/600;
--v3-subtitle: 13px/500;
--v3-meta: 11px/600;
--v3-badge: 10px/700;

/* Effects */
--v3-blur: blur(20px);
--v3-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
--v3-transition: 0.2s cubic-bezier(0.16, 1, 0.3, 1);
```

---

## Bundle Budget

Current: 73.71 KB / 21.56 KB gzip  
Budget: 80 KB / 25 KB  
Remaining: 6.29 KB / 3.44 KB

**Strategy**: 
- Type-specific cards use conditional rendering (same component, different template)
- CSS animations are cheap (no JS bundle impact)
- Thumbnails are from existing API data (no new fetches)
- If approaching budget: code-split settings panel into lazy chunk

---

## Success Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Information density per card | 3 fields | 6-8 fields |
| Actions per marker type | 2-3 generic | 3-4 type-specific |
| Visual richness (thumbnails/images) | 0% of cards | 80% of cards |
| Navigation paths from map | 3 (chat, navigate, wave) | 8+ (profile, page, RSVP, join, etc.) |
| Time to understand marker | ~2 taps | 0 taps (glanceable) |
| Empty state guidance | None | Contextual help + actions |

---

*This plan should be implemented incrementally. Phase A provides immediate value with minimal effort.*
