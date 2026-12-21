# Pending Issues & Roadmap

This document tracks unresolved bugs, architectural gaps, and planned features across the WebSocket Chat App. It is synthesized from product UX reviews, system audits, and sprint plans.

## 🔴 P0 Critical (Trust Breakers & Data Loss)
- **Unread Count Drift (C1-002):** Notification badge shows wrong unread count (often phantom notifications), only fixable by page refresh.
- **State Reconciliation (C4-002):** Messages sent by others during brief offline windows are never fetched or synced upon reconnecting.
- **Stale Map Centering:** Map loads using stale `localStorage` coordinates (e.g., Agra instead of Jewar) ignoring immediate geolocation.
- **Caller Identity Bug:** Incoming call notification displays "User is calling you" instead of the caller's actual name due to missing/mismatched identity payload.
- **"Unknown" Map Markers:** V3 markers and UI components display "Unknown" instead of entity/friend names due to nested data path issues.
- **MediaStream Memory Leak (C3-001):** Camera and microphone remain active after an abnormal call end (tab close/navigation).
- **Screen Share Track Failure (C3-002):** Screen share failures cause a black screen instead of falling back or throwing a visible error.
- **Call Ring Timer Leaks (C2-002):** Timers aren't cleaned up on socket disconnect, causing orphaned timers to update stale `CallLog` entries.

## 🟠 P1 High (Core Reliability & UX)
- **Event Listener Accumulation (C1-004):** Handlers multiply on socket reconnect, causing performance degradation and duplicate state mutations.
- **Heartbeat Failure Detection (C4-007):** Silent TCP drops leave the socket in a "connected" state for up to 45s, causing sent messages to vanish into the void.
- **Socket Authentication Expiry (C4-005):** JWT token expiry (~24h) is not handled for active, long-lived socket connections.
- **Presence Flapping (C4-009):** Opening multiple tabs establishes multiple sockets, causing online/offline presence to flap and creating race conditions for incoming calls.
- **Camera Permission Delay:** 3-10 seconds of silence/black screen while a peer grants camera permissions after accepting a call.
- **Rich POI Map Discovery:** OpenStreetMap tiles lack rich discovery data (hospitals, restaurants, etc.).
- **Missing "Calling..." Feedback:** Lack of auditory or visual feedback when initiating a call makes the app feel broken.

## 🟡 P2 Medium (Architecture & Friction Reduction)
- **Monolithic Socket Refactor (C4-003):** Transition from a single connection event loop (coupled to `MainLayout`) to a React Context-based `SocketProvider` at the `App.jsx` level.
- **WebRTC Connectivity / TURN Server (C2-001):** 30-40% of calls fail on restrictive NATs due to STUN-only configuration.
- **Stuck Typing Indicators (C1-006):** "User is typing..." displays indefinitely if the corresponding `isTyping: false` event is lost.
- **Mobile Camera Switching (C3-009):** Cannot flip between front and rear cameras during an active call.
- **Call Quality Warnings:** WebRTC stats are collected but not used to display "Poor network connection" warnings.
- **Ghost Mode / Incognito Toggle:** Need a clear, one-tap visual toggle on the map to hide location.
- **Auto-Hide Controls (C3-007):** Touch devices cannot easily re-summon auto-hidden controls during video calls.

## 🟢 P3 Low (Delight & Engagement)
- **Adaptive Quality Control (C3-003):** Connect WebRTC visual quality badges to actual bandwidth throttling (`sender.setParameters()`).
- **Audio-Only Fallback:** Gracefully downgrade video calls to voice calls if bandwidth drops significantly.
- **Granular "Last Seen":** Replace generic "Offline" with contextual "Last seen Xm ago".
- **Smart Replies:** Contextual quick responses based on recent message history.

## 🛠 Technical Debt & Verification
- **`useChatRoom` Retry Logic:** Validate if legacy 10-retry fallback hooks are still necessary once the `SocketProvider` architectural overhaul is implemented.
- **Canonical Identity Field:** Standardize user reference fields (`name` vs `displayName` vs `username` vs `handle`) across database schemas, sockets, and Redux UI state.
- **Map Location Blurring:** Verify if the dating profile location blur works correctly under real-world testing constraints.