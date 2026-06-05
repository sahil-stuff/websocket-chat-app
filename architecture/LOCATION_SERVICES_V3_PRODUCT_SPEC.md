# Location Services V3 — Product Specification

**Classification**: Experience & Design Layer  
**Date**: 2026-06-03  
**Authors**: Principal Product Designer, UX Architect, Mobile UX Specialist, Social Product Lead  
**Foundation**: V2 Platform Layer (Beta, 94% capability coverage)  
**Boundary**: `architecture/V2_V3_BOUNDARY.md` governs all V3 work  
**Status**: SPECIFICATION ONLY — No implementation

---

## Executive Summary

Location Services V3 is the **experience layer** built on top of V2's proven platform capabilities. Where V2 answers "what can the map do?", V3 answers "who is around me and what's happening?"

V3 transforms a capable but clinical map tool into a **social presence engine** — a living surface where friends, activity, and discovery replace pins, filters, and control panels. The map becomes a stage for human connection, not a GIS dashboard.

**One-line vision**: Open the app and immediately feel the pulse of your world.

---

## 1. Product Vision

### What is V3?

V3 is a **social presence surface** disguised as a map.

The map is not the product. The map is the canvas. The product is the feeling of knowing:
- Where your people are right now
- What's happening around you
- Where you should go next
- Who you might meet

V3 collapses the distance between "I wonder what's happening" and "I'm on my way." It does this not through more features, but through **fewer decisions** — surfacing the right information at the right moment without requiring the user to hunt through categories, filters, or menus.

### V2 → V3 Transformation

| Dimension | V2 (Platform) | V3 (Experience) |
|-----------|--------------|-----------------|
| Mental model | "Interactive map with markers" | "Living window into my social world" |
| First impression | "Lots of options" | "My friends are here" |
| Primary action | Search / Filter / Navigate | Glance / Tap / Go |
| Information density | High (16 types, 7 categories, 8 quick actions) | Progressive (3 layers of depth) |
| Emotional register | Competent, thorough | Alive, personal, effortless |
| Success metric | Task completion | Time-to-connection |

### What V3 is NOT

- Not a redesign of V2 internals (V2 hooks, pipelines, APIs remain unchanged)
- Not a feature addition (V3 removes perceived complexity, not adds)
- Not a mobile-only app (desktop is a first-class experience with different affordances)
- Not a social network (no feeds, no likes, no algorithmic content)
- Not a navigation app (navigation exists to serve connection, not replace Google Maps)

---

## 2. Design Principles

### Principle 1: People Over Pins

Every design decision asks: "Does this make human presence more visible?" If a feature doesn't surface a person, an event, or a moment of connection, it doesn't belong on the default surface.

**Applied**: Friend markers are 3x visually dominant over business markers. Friend activity (moving, arriving, sharing) generates ambient animations. Business/utility markers exist but recede until sought.

---

### Principle 2: Arrival, Not Exploration

Users open the app to arrive at understanding, not to begin an investigation. The first screen must communicate state — who's nearby, what's happening, what's trending — within 2 seconds of opening, with zero interaction required.

**Applied**: The "pulse" layer shows friend presence and live events before any tap. No loading spinner as the primary state. The map is pre-warmed with cached friend positions from last session.

---

### Principle 3: Progressive Disclosure, Not Progressive Hiding

V2 hides things behind menus. V3 reveals things through engagement. The difference: hiding says "find it yourself." Revealing says "look deeper and I'll show you more."

**Applied**: First glance = friends + live events. First tap = detail + actions. Long press = full context + history. Swipe = explore further. Nothing requires menu navigation for core flows.

---

### Principle 4: The Map Breathes

Static maps feel dead. V3's map has ambient life: friend markers pulse gently when active, event markers glow as they approach start time, trending areas emit a subtle heat signature. The map communicates activity through motion, not labels.

**Applied**: Idle state is never truly idle — micro-animations signal life without demanding attention. Motion budget: max 3 simultaneous animations in viewport at any time.

---

### Principle 5: One Tap to Action

From any state, the user is never more than one tap away from the most likely next action. See a friend → tap → "On my way" sends. See an event → tap → route appears. See a place → tap → details + navigate.

**Applied**: Every detail surface leads with its primary action. Secondary actions exist but never compete for the primary tap target.

---

## 3. Information Architecture

### Hierarchy

V3 introduces a strict 4-tier information hierarchy that governs visual weight, animation budget, and default visibility:

```
TIER 1: PEOPLE (always visible, highest visual weight)
├── Active friends (online, moving, sharing)
├── Nearby friends (within 5km, last seen < 1h)
└── Friend clusters ("3 friends at Central Park")

TIER 2: HAPPENINGS (visible by default, medium weight)
├── Live events (started, in-progress)
├── Upcoming events (< 2h away)
├── Trending locations (3+ checkins in 30min)
└── Group meetups (active, with RSVP'd friends)

TIER 3: PLACES (visible on zoom/search, lower weight)
├── Businesses (restaurants, cafes, shops)
├── Services (health, transport, workspaces)
└── Saved places (bookmarks, home, work)

TIER 4: CONTEXT (visible on demand only)
├── All other markers
├── Marketplace items
├── Voice channels
└── Dating (privacy-sensitive, always subtle)
```

### Visibility Rules

| Tier | Default Zoom 12-14 | Zoom 15+ | Zoom 11- |
|------|-------------------|----------|----------|
| 1 (People) | Always visible, full size | Full size + labels | Clustered with count |
| 2 (Happenings) | Visible, medium size | Full size + labels | Hidden unless live |
| 3 (Places) | Hidden (dots only) | Visible, small size | Hidden |
| 4 (Context) | Hidden | Hidden (search to reveal) | Hidden |

### Navigation Model

```
MAP (home surface)
 │
 ├── [tap friend] → Friend Card → "On my way" / Navigate / Message
 ├── [tap event] → Event Card → RSVP / Navigate / Who's going
 ├── [tap place] → Place Card → Navigate / Save / Share
 ├── [pull up] → Discovery Sheet → What's happening / Trending / Suggestions
 ├── [search] → Results → Tap to reveal on map
 └── [long press map] → Quick Pin → Meet here / Share location / Create event
```

---

## 4. Mobile Experience

### 4.1 First Launch

**Goal**: From install to "I see my friends" in under 60 seconds.

**Sequence**:

1. **Splash** (2s): Dark gradient with subtle map texture. App name + tagline: "See your world."
2. **Permission**: Location request with context: "We'll show you who and what is nearby." Single full-screen card with illustration. Grant = proceed. Deny = show map with "Enable location to see friends nearby" persistent chip.
3. **Friend Sync**: "Connect your contacts to find friends on [App]." Progress indicator shows friends appearing on map in real-time as they're found. Skip available.
4. **Map Reveal**: Camera zooms from space to user's location (1.5s animation). Friend markers drop in with staggered timing (100ms apart). Subtle haptic on each friend appearing.
5. **Onboarding Nudge**: Bottom sheet peeks with "3 friends are nearby" — tappable, dismissible, never returns after first interaction.

**No**: tutorials, walkthroughs, feature tours, or "tap here to learn" overlays.

---

### 4.2 Discovery Flow

**Trigger**: Pull up on bottom edge (30% of screen = peek threshold) or tap the "pulse" indicator.

**The Discovery Sheet** replaces V2's MapCategoryHub:

```
┌─────────────────────────────────────┐
│  ─────  (handle)                    │
│                                     │
│  RIGHT NOW                    See all│
│  ┌────┐ ┌────┐ ┌────┐             │
│  │🎉  │ │☕  │ │🏃  │  (cards)    │
│  │Jazz│ │New │ │Run │             │
│  │@Bar│ │Cafe│ │Club│             │
│  │3 👤│ │4.8★│ │12👤│             │
│  └────┘ └────┘ └────┘             │
│                                     │
│  FRIENDS NEARBY                     │
│  ┌─────────────────────────────┐   │
│  │ 🟢 Alex    0.3km  moving    │   │
│  │ 🟢 Maya    1.2km  at Cafe X │   │
│  │ ⚪ Jordan  2.1km  30m ago   │   │
│  └─────────────────────────────┘   │
│                                     │
│  TRENDING                     More  │
│  📍 Central Park  12 people now     │
│  📍 Tech Hub      5 friends here    │
│                                     │
└─────────────────────────────────────┘
```

**States**:
- **Collapsed**: Invisible (map full-screen)
- **Peek** (20% screen): "Right Now" cards + friend count chip
- **Half** (50% screen): Full discovery content
- **Full** (85% screen): Scrollable deep list with sections

**Interaction**: Swipe up to expand, down to collapse. Tap outside to collapse. Tap card to fly-to on map + open detail.

---

### 4.3 Navigation Flow

**Trigger**: Tap "Go" on any card, or tap the compass (🧭) on a search result.

**Route Preview** (replaces V2's RouteOverlay bar):

```
┌─────────────────────────────────────┐
│                                     │
│         [MAP WITH ROUTE]            │
│         Purple polyline             │
│         Animated dots moving        │
│         along the path              │
│                                     │
├─────────────────────────────────────┤
│                                     │
│  ┌─────────────────────────────┐   │
│  │  Coffee House               │   │
│  │  12 min · 2.4 km · 🚶      │   │
│  │                             │   │
│  │  [🚶 12m] [🚴 5m] [🚗 3m] │   │
│  │                             │   │
│  │  ┌─────────────────────┐   │   │
│  │  │      START          │   │   │
│  │  └─────────────────────┘   │   │
│  └─────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

**Navigation Active State**:
- Map auto-rotates to heading
- Route polyline shows animated directional dots (moving along path)
- Bottom card shows: next turn direction + distance + street name
- ETA updates live based on speed
- "Arrived" haptic + card when within 50m of destination

**Compact Mode** (after 5s of walking): Route card collapses to floating pill showing ETA only. Tap to expand.

---

### 4.4 Friend Interaction Flow

**Trigger**: Tap a friend marker on map.

**Friend Card** (bottom sheet, peek state):

```
┌─────────────────────────────────────┐
│  ─────                              │
│                                     │
│  ┌──┐  Alex Chen                   │
│  │🤝│  0.3 km away · moving east   │
│  └──┘  Last updated 2 min ago      │
│                                     │
│  ┌──────┐  ┌──────┐  ┌──────┐     │
│  │ 🧭   │  │ 💬   │  │ 👋   │     │
│  │ Go   │  │ Chat │  │ Wave │     │
│  └──────┘  └──────┘  └──────┘     │
│                                     │
└─────────────────────────────────────┘
```

**Actions**:
- **Go**: Starts navigation to friend's current position (live-updating destination)
- **Chat**: Opens in-app messaging (if available) or SMS deep link
- **Wave**: Sends a lightweight "thinking of you" notification to friend

**Expanded State** (swipe up):
- Activity timeline: "Was at Cafe X 30min ago → Walking east → Now near Park"
- Mutual events: "You're both RSVP'd to Jazz Night (8pm)"
- Quick share: "Share your location with Alex for 1h"

---

## 5. Desktop Experience

### 5.1 Layout

Desktop abandons the mobile bottom-sheet paradigm for a **dual-panel** model:

```
┌──────────────────────────────────────────────────────────┐
│ [Search ─────────────────────────]     🔔  👻  ⚙️      │
├────────────────┬─────────────────────────────────────────┤
│                │                                         │
│  SIDEBAR       │              MAP CANVAS                 │
│  (360px)       │                                         │
│                │         [Friend markers]                │
│  ┌──────────┐  │         [Event markers]                 │
│  │ Activity │  │         [Route polyline]                │
│  │ Feed     │  │                                         │
│  │          │  │                                         │
│  │ Alex     │  │                                         │
│  │ moving   │  │                                         │
│  │          │  │                                         │
│  │ Jazz     │  │              ┌──────────┐              │
│  │ Night    │  │              │  Detail  │              │
│  │ 8pm      │  │              │  Card    │              │
│  │          │  │              │  (420px) │              │
│  │ Trending │  │              │          │              │
│  │ spots    │  │              └──────────┘              │
│  └──────────┘  │                                         │
│                │                          [+][-][📍]     │
├────────────────┴─────────────────────────────────────────┤
│                    Status Bar (optional)                  │
└──────────────────────────────────────────────────────────┘
```

**Left Sidebar** (360px, always visible):
- Activity feed: chronological stream of friend movement, event starts, trending changes
- Collapsible sections: People / Events / Places
- Search results appear here (not as map overlay)

**Map Canvas** (remaining width):
- Full viewport, no UI competing for attention
- Controls: minimal — zoom + center only (bottom-right, small)
- Markers follow same tier hierarchy as mobile

**Detail Card** (420px, appears on right side when marker selected):
- Slides in from right edge
- Shows full context: photo, description, actions, related events
- Keyboard: Escape closes, Tab cycles actions

### 5.2 Interaction Model

| Action | Trigger | Response |
|--------|---------|----------|
| Hover marker | Mouse enter | Tooltip with name + distance + status |
| Click marker | Left click | Detail card slides in from right |
| Right-click map | Context menu | "Meet here" / "What's here?" / "Create event" |
| Double-click | Zoom in | Centered on click point |
| Scroll wheel | Zoom | Smooth zoom with momentum |
| Drag | Pan | Map moves, sidebar stays |
| Keyboard M | — | Toggle friend markers visibility |
| Keyboard E | — | Toggle event markers |
| Keyboard / | — | Focus search bar |
| Keyboard Esc | — | Close detail card |

### 5.3 Context Menu (Right-Click)

```
┌────────────────────────────┐
│  📍 What's here?           │
│  🤝 Meet friends here      │
│  🎉 Create event here      │
│  📌 Save this place        │
│  🧭 Navigate here          │
│  ─────────────────────     │
│  📋 Copy coordinates       │
└────────────────────────────┘
```

---

## 6. Map Experience

### 6.1 Marker Philosophy

**V2 problem**: All 16 marker types have equal visual weight. The map becomes a sea of colored circles competing for attention.

**V3 solution**: **Semantic sizing** — markers communicate their importance through size, animation, and luminosity, not just color.

| Tier | Size | Animation | Opacity | Ring |
|------|------|-----------|---------|------|
| Friend (active) | 52px | Gentle pulse (3s) | 1.0 | Glow ring |
| Friend (idle) | 44px | None | 0.9 | Subtle ring |
| Event (live) | 48px | Radiate (4s) | 1.0 | Time-based ring fill |
| Event (upcoming) | 40px | None | 0.8 | None |
| Place (focused) | 36px | None | 0.9 | None |
| Place (ambient) | 28px | None | 0.5 | None |
| Context | 20px (dot) | None | 0.3 | None |

### 6.2 Friend Representation

Friends are the primary visual element on V3's map.

**Visual Identity**:
- **Avatar circle**: Profile photo in a circular mask (52px active, 44px idle)
- **Status ring**: Concentric ring around avatar
  - Green glow = online & sharing
  - Amber pulse = moving
  - Gray = last seen > 30min ago
  - None = not sharing
- **Direction indicator**: Small arrow at ring edge showing movement heading (if moving)
- **Proximity label**: "0.3km" shown below avatar when < 2km away (auto-hides when zoomed in)

**Cluster Representation** (3+ friends in close proximity):
- Stacked avatars (max 3 visible, overlapping)
- Count badge: "+2 more"
- Tap to zoom and separate

**Activity Indicators**:
- Friend arrives at a place: brief "landed" animation (avatar settles with a bounce)
- Friend starts moving: directional motion trail (3 fading dots behind avatar)
- Friend shares location: ring illuminates with a sweep animation

### 6.3 Event Representation

Events have **temporal visual weight** — they grow more prominent as they approach.

**Visual States**:
- **Future (>2h)**: Small dot with event emoji, low opacity (0.4)
- **Upcoming (<2h)**: Medium circle, emoji + time badge ("in 45m"), opacity 0.7
- **Live (in-progress)**: Full size, radiate animation, attendee count badge, opacity 1.0
- **Ending soon (<15m left)**: Full size, amber ring, "ending" label
- **Ended**: Fades out over 5 minutes, then removed

**Social Signal**:
- "3 friends going" badge when friends have RSVP'd
- Friend avatars orbit the event marker (max 3, tiny 20px)

### 6.4 Activity Representation

Activity is the ambient layer that makes the map feel alive:

- **Trending heat**: Areas with 5+ active users emit a soft violet heat glow (not a full heatmap — a subtle warmth)
- **Movement trails**: Friends who are actively moving show a 3-dot directional trail (fades in 10s)
- **Arrival burst**: When a friend arrives at a destination, a brief ring expands outward (500ms, then gone)
- **Group magnetism**: When 3+ friends are converging on the same point, a subtle connecting arc appears between their paths

---

## 7. Discovery Engine

### Replace Category-First Browsing

V2's MapCategoryHub presents 7 categories and asks users to choose a lane. This is information architecture exposed as UI. Users don't think in categories — they think in intentions:

- "What's happening?" (temporal)
- "Who's around?" (social)
- "What should I try?" (recommendation)
- "Where should we meet?" (collaborative)

V3 replaces category browsing with **intention-driven discovery surfaces**:

### 7.1 What's Happening Now

**Source**: Live events, trending locations, friend activity
**Trigger**: Default peek state of discovery sheet, or ambient map layer
**Content**:
- Live events within 5km (sorted by attendee count)
- Locations with unusual activity (3+ check-ins in 30min vs. baseline)
- Friends who just arrived somewhere / started an event

**Presentation**: Horizontal scroll cards (mobile), sidebar section (desktop)

### 7.2 Trending Nearby

**Source**: Aggregated check-in velocity, friend density, time-of-day patterns
**Trigger**: "Trending" section in discovery sheet
**Content**:
- Places with above-average traffic for this time/day
- New businesses (< 30 days old) with high initial activity
- Events filling up (>80% capacity)

**Presentation**: Ranked list with heat indicator (low/medium/hot emoji: 🔥)

### 7.3 Friend Activity

**Source**: Real-time location updates, event RSVPs, sharing status
**Trigger**: Always visible in left sidebar (desktop) or peek card (mobile)
**Content**:
- Chronological feed: "Alex arrived at Cafe X" / "Maya is heading east" / "3 friends at Tech Hub"
- Not a social feed — no text posts, no reactions. Pure presence signal.
- Auto-expires: entries older than 2h fade out

**Presentation**: Compact list (avatar + name + action + time). Tap = fly to on map.

### 7.4 Recommendations

**Source**: Friend patterns, time-of-day, day-of-week, user history
**Trigger**: "For You" section, shown after 3+ sessions
**Content**:
- "Your friends often go to Cafe X on Saturdays" (pattern)
- "Jazz Night starts in 1h — 4 friends going" (social proof + time)
- "New park opened nearby — similar to places you've saved" (similarity)

**Presentation**: Card with context line explaining WHY it's recommended. Never algorithmic mystery.

---

## 8. Navigation UX

V3 consumes V2's routing capability (`routeUtils.js`, ORS/OSRM backends) but presents navigation as a **social journey**, not a mapping utility.

### 8.1 Route Preview

When navigation is initiated:

1. Map animates to show full route (fitBounds with 20% padding)
2. Route polyline draws on from start to end (1s animation, purple gradient)
3. **Destination Card** appears at bottom:

```
┌─────────────────────────────────────┐
│  ☕ Coffee House                    │
│  4.8★ · Open until 10pm            │
│                                     │
│  🚶 12 min    🚴 5 min    🚗 3 min │
│  ───────────────────────────────    │
│  via Main St · 2.4 km              │
│                                     │
│  [ 🧭 START WALKING ]              │
│                                     │
│  Alex is 0.5km from here           │
└─────────────────────────────────────┘
```

**Social context in route preview**:
- If a friend is near the destination: "Alex is 0.5km from here"
- If friends are also heading there: "Maya is also heading here (ETA 8 min)"
- If it's an event: "Starts in 45 min · 12 people confirmed"

### 8.2 Active Navigation (ETA Bar)

Once "Start" is tapped, the full destination card collapses to a **persistent ETA pill**:

```
┌──────────────────────────────────────┐
│  ☕ Coffee House · 10 min · 1.8 km  │
└──────────────────────────────────────┘
```

- Positioned at top of screen (below status bar)
- ETA updates live based on actual speed
- Tap to expand back to full destination card
- Long-press to end navigation

### 8.3 Turn Guidance

V3 does not provide full turn-by-turn navigation (V3 scope boundary — that's V4 or a dedicated nav app). Instead, V3 provides **directional awareness**:

- Route polyline on map with animated directional dots (flowing toward destination)
- User position marker rotates to show heading
- At decision points (intersections): subtle map annotation showing which way to go
- "Off route" detection: if user deviates >200m, polyline fades and "Recalculating..." appears briefly before new route draws

### 8.4 Destination Cards

Every navigable destination shows a **destination card** that adapts to context:

| Destination Type | Card Shows |
|-----------------|-----------|
| Friend | Name, distance, moving status, "They'll know you're coming" (if opted in) |
| Event | Name, start time, attendee count, RSVP status |
| Business | Name, rating, hours, popular times indicator |
| Saved Place | Name, last visit date, personal note (if any) |
| Address | Street address, neighborhood name, nearest landmark |

### 8.5 "On My Way" Social Signal

When navigating to a friend or event, V3 offers an opt-in social signal:

- **To a friend**: "Let Alex know you're on your way?" → Sends lightweight notification with your ETA
- **To an event**: "Share your ETA with attendees?" → Shows your approaching status to other RSVP'd users

This is always opt-in, never automatic. The notification is ephemeral (disappears on arrival).

---

## 9. Motion & Animation Language

### 9.1 Core Animation Tokens

| Token | Duration | Easing | Use |
|-------|----------|--------|-----|
| `instant` | 100ms | ease-out | Button press feedback |
| `quick` | 200ms | ease-out | Tooltip appear, pill select |
| `smooth` | 350ms | cubic-bezier(0.16, 1, 0.3, 1) | Sheet transitions, card slides |
| `gentle` | 500ms | ease-in-out | Map fly-to, route draw |
| `ambient` | 2000-4000ms | ease-in-out (infinite) | Presence pulse, activity glow |

### 9.2 Entry Animations

| Element | Animation | Timing |
|---------|-----------|--------|
| Friend marker (first load) | Drop from above + bounce settle | 400ms, staggered 80ms per marker |
| Event marker | Scale from 0 + opacity fade in | 300ms |
| Place marker | Opacity 0→1 | 200ms (subtle, not attention-grabbing) |
| Discovery sheet | Spring from bottom | 350ms, spring physics |
| Detail card (mobile) | Slide up from bottom edge | 300ms ease-out |
| Detail card (desktop) | Slide in from right edge | 250ms ease-out |
| Route polyline | Draw-on from start to end | 1000ms linear |
| Navigation pill | Scale from center + settle | 200ms |

### 9.3 Map Transitions

| Trigger | Animation |
|---------|-----------|
| Tap friend in sidebar | Smooth fly-to (800ms), zoom to 15 |
| Tap event card | Fly-to (600ms), zoom to 16 |
| Start navigation | Fit bounds (500ms), then track user |
| Return to overview | Zoom out to previous bounds (600ms) |
| Friend moves | Marker slides to new position (1000ms linear, no teleport) |
| Cluster break | Markers spread outward from cluster center (400ms spring) |

### 9.4 Marker Behavior

| State | Behavior |
|-------|----------|
| Friend idle | Subtle breathing (scale 1.0 → 1.02 → 1.0, 3s) |
| Friend active | Glow ring pulses (opacity 0.3 → 0.7 → 0.3, 2s) |
| Friend moving | Direction arrow appears, 3-dot trail, ring = amber |
| Event approaching | Ring gradually fills (like a countdown timer visual) |
| Event live | Radiate rings expand outward (4s interval) |
| Trending location | Warm violet underglow, low intensity |
| Marker selected | Outer ring expands + glow intensifies |
| Marker deselected | Reverse of selection (200ms) |

### 9.5 Motion Budget

To prevent the map from becoming a Christmas tree:
- Maximum 3 `ambient` animations visible simultaneously
- If more than 3 markers are animating, oldest pauses
- `prefers-reduced-motion`: all ambient animations disabled, transitions reduced to 50ms
- Battery saver: all animations disabled, static markers only

---

## 10. Accessibility Requirements

### WCAG 2.1 AA Compliance (minimum)

| Requirement | Implementation |
|-------------|----------------|
| **Color contrast** | All text: 4.5:1 minimum against backgrounds. Interactive elements: 3:1 against adjacent colors. Tested with dark glassmorphic surfaces. |
| **Focus indicators** | Visible focus ring (2px solid, high-contrast) on all interactive elements. Never rely on color alone. |
| **Keyboard navigation** | Full map interaction via keyboard: arrow keys pan, +/- zoom, Tab cycles markers, Enter selects, Escape closes. |
| **Screen reader** | All markers have aria-labels: "{Name}, {type}, {distance} away, {status}". Live regions announce friend arrivals and event starts. |
| **Touch targets** | Minimum 44x44px for all interactive elements. Friend markers: 52px (exceeds). Action buttons: 48px minimum. |
| **Motion sensitivity** | `prefers-reduced-motion` respected. All ambient animations disabled. Transitions reduced to imperceptible. |
| **Text scaling** | UI supports up to 200% text scaling without loss of functionality. Cards reflow to accommodate. |
| **Alternative text** | All decorative elements hidden from AT. All meaningful images have descriptive alt text. |

### Accessibility-First Features

| Feature | Purpose |
|---------|---------|
| **Audio presence cues** | Optional: spatial audio pings when friends enter/exit vicinity (configurable radius) |
| **Haptic language** | Distinct haptic patterns: friend nearby (double tap), event starting (long pulse), arrived (success pattern) |
| **High contrast mode** | Reduces glassmorphism to solid backgrounds, increases border contrast, enlarges text |
| **Announce mode** | Screen reader receives periodic updates: "3 friends nearby, 2 events happening, 1 trending location" |
| **Reduced complexity** | Setting to show only Tier 1 (friends) markers, hiding all other visual noise |

### Keyboard Shortcuts (Desktop)

| Key | Action |
|-----|--------|
| `/` | Focus search |
| `Esc` | Close panel / clear selection |
| `M` | Toggle friend markers |
| `E` | Toggle event markers |
| `P` | Toggle place markers |
| `G` | Toggle ghost mode |
| `N` | Start navigation (when marker selected) |
| `D` | Open discovery sheet |
| `←` `→` | Cycle through nearby friends |
| `Enter` | Select focused marker / confirm action |
| `Tab` | Cycle interactive elements |

---

## 11. Technical Constraints

### V2 Platform Dependencies (MUST reuse, MUST NOT reimplement)

| Capability | V2 Hook/Module | V3 Consumes Via |
|------------|---------------|-----------------|
| Marker data | `useMapData(center, viewport, radius, layers)` | Props: markers, loading, error |
| Map state | `useMapState()` | Props: viewportCenter, zoom, ghostMode |
| Layers | `useMapLayers()` | Props: activeLayers, toggleLayer |
| Real-time | `useRealTimeUpdates()` | Events: friend position changes |
| Geolocation | `useGeolocation()` | Props: position, accuracy |
| Search | `useMarkerSearch(markers, query)` | Props: filteredMarkers |
| Routing | `routeUtils.fetchRouteLegs()` | Call with waypoints, receive GeoJSON |
| Geocoding | `useGeocode()` | Props: results, loading |
| State reducer | `useMapV2Reducer()` | Full state + dispatch access |
| Marker pipeline | `markerPipeline.js` | Pre-processed markers array |

### What V3 Adds (new, not replacing V2)

| Component | Purpose | V2 Dependency |
|-----------|---------|---------------|
| `FriendMarker` | Avatar-based friend marker | Renders where `ServiceMarkerV2` renders friends |
| `EventMarker` | Temporal-aware event marker | Replaces generic event dots |
| `DiscoverySheet` | Intent-driven browse | Consumes `useMapData` results |
| `FriendCard` | Social-first detail panel | Replaces `ImmersiveBottomSheet` for friends |
| `DestinationCard` | Navigation context card | Wraps `RouteOverlay` data |
| `ActivityFeed` | Real-time friend activity | Consumes `useRealTimeUpdates` events |
| `TrendingEngine` | Aggregates activity signals | Processes `useMapData` markers by time |

### Rendering Constraints

| Constraint | Value | Rationale |
|-----------|-------|-----------|
| Max visible markers | 150 (reduced from V2's 300) | Visual clarity over density |
| Max ambient animations | 3 simultaneous | Performance + attention budget |
| Sheet transition budget | 16ms frame budget (60fps) | Smooth spring physics |
| Initial paint target | <1.5s FCP | Social data pre-cached |
| Bundle addition | <80KB gzip for V3 layer | V2 already at 76KB main chunk |
| Map library | Leaflet (V2's existing) | No MapLibre migration in V3 |

### Data Requirements (V3 needs from V2/backend)

| Data Point | Currently Available? | If Not, Where? |
|-----------|---------------------|----------------|
| Friend online status | YES (real-time updates) | — |
| Friend movement direction | PARTIAL (lat/lng delta) | V2: compute heading from position history |
| Friend "at place" status | NO | Backend: match friend position to known places |
| Event live/upcoming status | YES (event time fields) | — |
| Event attendee count | PARTIAL (from marker data) | Backend: include RSVP count in /map/data |
| Trending aggregation | NO | Backend: new endpoint or client-side computation |
| Friend arrival ETA | NO | V2: compute via routeUtils for friend→user |
| Activity history (2h) | NO | Backend: add position history to friend updates |

---

## 12. V3 Roadmap

### Phase 1: Social Presence (4-6 weeks)

**Goal**: Friends become the primary visual layer. Map feels alive.

| Deliverable | Effort | Priority |
|-------------|--------|----------|
| Friend avatar markers (replace generic circles) | M (1-2 weeks) | P0 |
| Semantic marker sizing (4-tier hierarchy) | S (3-5 days) | P0 |
| Friend Card (tap friend → social-first detail) | M (1-2 weeks) | P0 |
| Activity indicators (moving, arrived, online) | S (3-5 days) | P1 |
| Ambient presence animations (pulse, glow) | S (3-5 days) | P1 |
| Motion budget system (max 3 animations) | S (2-3 days) | P1 |
| Staggered marker entry animation | XS (1-2 days) | P2 |
| High contrast / reduced motion modes | S (3-5 days) | P1 |

**Phase 1 effort**: ~6-8 weeks  
**Phase 1 exit criteria**: Friends are visually dominant, map feels alive, accessibility AA met

---

### Phase 2: Discovery & Navigation (4-6 weeks)

**Goal**: Replace category browsing with intent-driven discovery. Navigation feels social.

| Deliverable | Effort | Priority |
|-------------|--------|----------|
| Discovery Sheet (replaces MapCategoryHub) | L (2-3 weeks) | P0 |
| "What's Happening Now" section | M (1-2 weeks) | P0 |
| Friend Activity Feed (sidebar/mobile) | M (1-2 weeks) | P0 |
| Destination Card (social-context navigation) | M (1-2 weeks) | P1 |
| Route preview animation (draw-on polyline) | S (3-5 days) | P1 |
| "On My Way" social signal (opt-in) | S (3-5 days) | P2 |
| Trending nearby computation | M (1-2 weeks) | P2 |
| Recommendations engine (pattern-based) | L (2-3 weeks) | P2 |

**Phase 2 effort**: ~8-10 weeks  
**Phase 2 exit criteria**: Discovery sheet replaces categories, navigation has social context, trending surfaces real data

---

### Phase 3: Polish & Desktop (3-4 weeks)

**Goal**: Desktop dual-panel layout. Full keyboard accessibility. Performance tuning.

| Deliverable | Effort | Priority |
|-------------|--------|----------|
| Desktop dual-panel layout (sidebar + detail) | L (2-3 weeks) | P0 |
| Context menu (right-click) | S (3-5 days) | P1 |
| Full keyboard navigation scheme | M (1-2 weeks) | P0 |
| Screen reader optimization | M (1-2 weeks) | P0 |
| Performance audit (bundle, animations, paint) | S (3-5 days) | P1 |
| First-launch onboarding flow | M (1-2 weeks) | P1 |
| Friend cluster visualization (stacked avatars) | S (3-5 days) | P2 |
| Haptic language implementation | S (3-5 days) | P2 |

**Phase 3 effort**: ~6-8 weeks  
**Phase 3 exit criteria**: Desktop is first-class, WCAG AA complete, bundle <160KB total, 60fps sustained

---

### Total V3 Effort Estimate

| Phase | Duration | Team Size | Total |
|-------|----------|-----------|-------|
| Phase 1 | 6-8 weeks | 1-2 engineers | 6-16 person-weeks |
| Phase 2 | 8-10 weeks | 2-3 engineers | 16-30 person-weeks |
| Phase 3 | 6-8 weeks | 2 engineers | 12-16 person-weeks |
| **Total** | **20-26 weeks** | — | **34-62 person-weeks** |

**Calendar estimate**: 5-6 months with a 2-person team, assuming V2 GA is complete before V3 Phase 1 begins.

---

## Appendix A: V2 Components Affected by V3

V3 does not modify V2 components. It **wraps or replaces the rendering layer** while consuming the same data hooks.

| V2 Component | V3 Treatment |
|--------------|-------------|
| `ServiceMarkerV2.jsx` | Wrapped by V3 `FriendMarker`/`EventMarker` for Tier 1-2; retained for Tier 3-4 |
| `ImmersiveBottomSheet.jsx` | Replaced by V3 `FriendCard`/`EventCard`/`PlaceCard` |
| `MapCategoryHub.jsx` | Replaced by V3 `DiscoverySheet` |
| `FloatingSearch.jsx` | Restyled, search logic unchanged |
| `FloatingControls.jsx` | Minimized (zoom + center only) |
| `QuickActions.jsx` | Replaced by context menu (desktop) and long-press (mobile) |
| `RouteOverlay.jsx` | Wrapped by V3 `DestinationCard` and `ETAPill` |
| `MapHUD.jsx` | Absorbed into activity feed |
| `GhostModeBanner.jsx` | Retained (privacy critical, stays as-is) |
| `MarkerTooltip.jsx` | Enhanced with V3 friend status info |

---

## Appendix B: Success Metrics

| Metric | V2 Baseline | V3 Target | Measurement |
|--------|-------------|-----------|-------------|
| Time to first friend visible | ~3s (markers load) | <1.5s (cached) | FCP + friend render timing |
| Taps to navigate to friend | 3 (tap → sheet → navigate) | 2 (tap → "Go") | Interaction logging |
| Discovery engagement | ~10% use category hub | >40% interact with discovery sheet | Feature analytics |
| Daily active sessions | Baseline TBD | +30% vs V2 | Backend analytics |
| Session duration | Baseline TBD | +20% vs V2 | Time tracking |
| "On My Way" sends | N/A (new) | >15% of navigation starts | Feature analytics |
| Accessibility audit score | 6/12 criteria passing | 12/12 (WCAG AA) | Automated + manual audit |
| Lighthouse Performance | 86-87 | >82 (budget for V3 additions) | CI Lighthouse |

---

*End of specification. No code. No implementation. Design only.*
