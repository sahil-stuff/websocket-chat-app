# Gemini Project Understanding

**Date:** June 2026
**Scope:** WebSocket Chat App (Focus: Communication & Location Services)

---

## 1. Current Architecture Understanding

- **Frontend:** React, Vite, Redux (State Management), React Router, React-Leaflet (Maps), Socket.IO Client.
- **Backend:** Node.js, Express (REST API), MongoDB (Database), Socket.IO (Real-time).
- **Communication Flow:** 
  - Real-time features (Messaging, Typing, Presence, Notifications, Call Signaling) rely entirely on Socket.IO.
  - Video and Voice calls utilize WebRTC (currently STUN-only), with Socket.IO managing the signaling layer (offer/answer/ICE).
  - Messaging uses Socket.IO for instant delivery with a REST API fallback for fetching history and offline sync.
- **Real-Time Architecture:** Currently monolithic. A single `SocketService` class handles all events across the application. A known architectural flaw involves the `MainLayout` component connecting and disconnecting the socket on unmounts, causing race conditions and reconnect loops during routing. The proposed target architecture is a React Context-based `SocketProvider`.
- **Location Services (V3 Map System):** Built on Leaflet and OpenStreetMap. Primarily renders roads and normalized markers (via V3-016). Heavy dependence on geolocation APIs, which often fallback to IP-based location on browsers, reducing accuracy.

---

## 2. Completed Work

### Communication Systems (Sprint 1)
Sprint 1 (Quick Wins & Security) has been completed and verified (17/17 tests passing). Highlights include:
- **Security:** Closed Socket authorization bypass (C1-005) and implemented JWT token refresh for sockets (C4-005).
- **Reliability:** Message acknowledgment protocol and deduplication (C1-001) implemented to prevent duplicate message deliveries. Fixed reconnection room rejoin (C1-003).
- **Performance:** Event flood protection (C4-004) and network listener leak cleanup (C2-006).
- **Calling Fixes:** Guarded against double-click multiple call initiation (C2-004) and fixed glare detection (C2-008).

### Location Services
- Finished up to story **V3-016 (Marker Normalization)**.
- Discovery UI improvements (accordions, scroll locks).
- Live location refresh polling via `watchPosition`.

---

## 3. Remaining Work

### Real-Time & Communications
- **SocketProvider Implementation:** Fixing the socket lifecycle by centralizing it in an `App.jsx`-level `SocketProvider`, removing connect/disconnect calls from `MainLayout` and `Chat.jsx`.
- **Sprint 2 (Core Reliability):** 
  - Fix unread count drift (C1-002).
  - Fix event listener accumulation on reconnect (C1-004).
  - Clean up call ring timers on disconnect (C2-002) and media streams on abnormal end (C3-001).
  - Implement heartbeat failure detection on the client (C4-007).
- **Caller Identity Bug:** Fix the incoming call notification showing `"User is calling you"` instead of the actual name due to a missing/mismatched identity field (`socket.user?.name` vs `displayName`).

### Location Services
- Address the map intermittently opening at stale locations (persisted `mapState` issue).
- Expand Map POIs (current OSM tile server does not provide rich Discovery Data like hospitals/restaurants; requires alternative API like Geoapify or Overpass).

---

## 4. Highest Risk Systems

1. **Monolithic Socket Event Loop (C4-003):** All traffic shares one connection and one event loop. A rapid-fire event storm (like ICE candidate generation or excessive typing indicators) can DoS message delivery.
2. **WebRTC Connectivity (C2-001):** The application currently relies on a STUN-only configuration. 30-40% of calls on restrictive NAT networks will fail without a TURN server fallback.
3. **State Reconciliation (C4-002):** If a network drop occurs, messages sent by others during that offline window are never received until a full page refresh. The client lacks an automated catch-up sync on reconnect.
4. **Multiple Tab Coordination (C4-009):** Opening multiple tabs establishes multiple distinct sockets for the same user, causing presence flapping, redundant broadcasts, and race conditions for incoming calls.

---

## 5. Areas Where Previous Audits May Require Verification

- **V3-016 Marker Normalization:** Does the new canonical marker shape actually resolve the "Unknown" friend label issue across the map? A runtime check is needed to ensure downstream components aren't still expecting `name` instead of `displayName`.
- **Unread Count Drift (C1-002):** Sprint 1 fixed message deduplication, but we need to verify if this implicitly solved part of the unread count drift, or if atomic MongoDB operations (`$inc`) are still explicitly required for Sprint 2.
- **Chat Room Rejoin Retry Logic:** `Chat.jsx` uses a custom hook with a 10-retry fallback because of the old socket disconnections. Once `SocketProvider` is integrated, we need to verify if this legacy retry logic becomes obsolete or actively harmful.

---

## 6. Questions for the Maintainer

1. **Canonical Identity Field:** For resolving the caller identity bug ("User is calling you") and marker label issues, which field is our absolute source of truth across the app? (`name`, `displayName`, `username`, or `handle`?)
2. **Execution Priority:** Should I prioritize the `SocketProvider` architectural overhaul before starting Communication Sprint 2? Fixing the foundational socket lifecycle might passively resolve or alter Sprint 2 tickets (like event listener accumulation).
3. **TURN Server Infrastructure:** Given the 30-40% call failure rate on restrictive networks (C2-001), are we planning to self-host Coturn or use a managed service (e.g., Twilio/Metered) for Sprint 3?
4. **Rich POI Discovery:** For the map system, since standard OSM tiles don't support rich discovery (restaurants, pharmacies), do we have a budget or preference for an external provider (Google Places, Foursquare, Nominatim)?