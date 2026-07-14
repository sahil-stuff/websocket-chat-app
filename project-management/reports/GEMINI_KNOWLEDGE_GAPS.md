# Gemini Knowledge Gaps & Self-Review

## Self-Review of Project Understanding

### 1. Current Architecture Understanding
- **Confidence Level:** High
- **Assumptions:** I am assuming the codebase aligns strictly with the architectural design described in `C4_REALTIME_ARCHITECTURE_AUDIT.md` and `V3_SOCKET_REMEDIATION_PLAN.md`, without any recent undocumented deviations.
- **Disagreements in Reports:** No major disagreements. The `COMMUNICATION_PROGRAM_MEMORY` notes that the backend lacks a compile step, which contrasts with the frontend's Vite build process, but this is a standard separation of paradigms rather than a contradiction.
- **Proven Findings:** The stack consists of React/Vite/Redux on the frontend and Node/Express/Socket.io on the backend. The real-time architecture utilizes a monolithic SocketService structure.
- **Likely Findings:** The structural coupling of the Socket.io lifecycle to the `MainLayout` component is universally cited as the core architectural flaw causing disconnects during navigation.
- **Speculative Findings:** Whether merely replacing `SocketService` direct calls with a `SocketProvider` will organically resolve all downstream race conditions, or if further logic rewrites will be required in consumer components.

### 2. Completed Work
- **Confidence Level:** High
- **Assumptions:** I assume `COMMUNICATION_SPRINT1_VERIFICATION.md` accurately reflects the state of the primary development branch, meaning fixes are not just tested but merged and active.
- **Disagreements in Reports:** The Verification document explicitly states "Verification only — no implementation changes", while the Program Memory claims "Fixed 11 issues". This implies the code was changed in a separate phase and the verification document represents the subsequent QA phase, which aligns logically, but presents a slight phrasing tension.
- **Proven Findings:** 11 issues (including auth bypass, message deduplication, and network listener leaks) were fixed and validated.
- **Likely Findings:** V3-016 marker normalization was completed, but its downstream effect on unknown UI labels is highly likely to still be an issue if frontend components weren't updated to consume the new payload.
- **Speculative Findings:** None.

### 3. Remaining Work
- **Confidence Level:** Medium
- **Assumptions:** I assumed the priority list from the recent Project Handoff document overrides the older master tracker sprint plan (e.g., executing the `SocketProvider` fix before starting Sprint 2).
- **Disagreements in Reports:** The Handoff doc suggests fixing the `callerName` identity bug as a priority, while the Master Tracker doesn't explicitly flag this specific identity payload bug under Sprint 2 tasks.
- **Proven Findings:** The `SocketProvider` architecture is planned but not implemented; unread count drift remains (C1-002); the `callerName` bug exists.
- **Likely Findings:** The caller identity bug is caused by a mismatched field name between the backend payload (`socket.user?.name`) and the frontend's expected properties.
- **Speculative Findings:** The depth of work needed to completely fix map stale location persistence, as it may involve complex cache invalidation rules.

### 4. Highest Risk Systems
- **Confidence Level:** High
- **Assumptions:** I am assuming the 30-40% STUN failure rate on restrictive networks is a hard metric observed during previous testing, as stated in the tracker.
- **Disagreements in Reports:** None observed regarding structural risks.
- **Proven Findings:** Monolithic event loop design; STUN-only WebRTC setup; complete absence of state reconciliation upon socket reconnection.
- **Likely Findings:** Multiple tabs causing presence flapping is likely a common occurrence among actual users given standard browser usage patterns.
- **Speculative Findings:** The exact timeline or user load at which the monolithic event loop actually starts dropping messages (projected at 10k users, but could be sooner depending on event payload size).

### 5. Areas Requiring Verification
- **Confidence Level:** High
- **Assumptions:** Assumed that the unread count drift might have been partially alleviated by the Sprint 1 duplicate message fix, but requires confirmation.
- **Disagreements in Reports:** The V3-016 report claims to output a standardized marker format (`{ ... label ... }`), but it's unclear if downstream UI components (like `FriendCard`) were updated to map this correctly, leading to the lingering "Unknown" bug.
- **Proven Findings:** The discrepancy in identity payloads requires code-level verification.
- **Likely Findings:** `Chat.jsx`'s custom retry hook will conflict with or become redundant once `SocketProvider` is introduced.
- **Speculative Findings:** Whether MongoDB atomic `$inc` operations are strictly necessary to fix unread drift, or if the previous deduplication fix stabilized the counts.

### 6. Questions for the Maintainer
- **Confidence Level:** High
- **Assumptions:** Assumed the maintainer has budget or infrastructure opinions regarding STUN/TURN deployment and mapping APIs.
- **Disagreements in Reports:** None.
- **Proven Findings:** The canonical identity field is unknown to me.
- **Likely Findings:** N/A.
- **Speculative Findings:** N/A.

---

## Knowledge Gaps

### What I Know with Certainty
- The project is split between a React frontend and Node.js backend.
- Socket.IO is currently implemented as a monolithic singleton that causes race conditions due to React component lifecycles (specifically `MainLayout`).
- Sprint 1 of the Communication plan is complete and verified.
- The V3 Map system is partially implemented but faces data richness limitations (OSM) and geolocation accuracy issues (IP-based browser fallback).

### What Requires Runtime Verification
- Whether the V3-016 normalized marker payload is correctly consumed by UI components, or if they still stubbornly render "Unknown".
- How the existing `useChatRoom` hook's retry logic behaves alongside a stable socket connection once `SocketProvider` is introduced.
- The actual behavior of the unread count badge after the Sprint 1 deduplication fix (does it still drift under load?).

### What Requires Code Inspection
- The canonical identity field used across the database `User` model, the Socket session (`socket.user`), and frontend Redux store. Is it `displayName`, `name`, `handle`, or `username`?
- The exact implementation of `MainLayout` and `Chat.jsx` to verify how deeply the `socketService.connect()` and `disconnect()` calls are embedded.
- The MongoDB schema to check how `unreadCount` is currently being updated in the database.

### What Requires Manual Testing
- The caller identity bug during a live incoming call to verify the "User is calling you" string.
- Reconnection state reconciliation (or lack thereof) when network drops and messages are sent in the interim.
- Map recentering persistence to reproduce the "Agra vs Jewar" bug via `localStorage.mapState`.