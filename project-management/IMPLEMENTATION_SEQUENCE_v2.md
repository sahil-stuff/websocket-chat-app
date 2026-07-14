# IMPLEMENTATION SEQUENCE v2.0

**Status:** READY FOR EXECUTION

This sequence orders all `READY` and `READY WITH CONDITIONS` milestones into a safe execution pipeline. `BLOCKED`, `INVALIDATED`, and `NEEDS REVISION` milestones have been omitted.

---

## 1. Core Data Integrity & Security

These are independent, fully verified, and zero-risk bug fixes. They must be executed first to stabilize the underlying data model.

1. **FR-01** - `friendController` bypasses `friendService`
2. **FR-03b** - `friendController` missing removeFriend
3. **FR-02** - `/friends/remove` route + controller method *(Depends on FR-01)*
4. **FR-04** - `/friends/suggestions` route + controller method *(Depends on FR-01)*
5. **S-01** - Blocked users can view public profiles
6. **DI-02** - Comment unlike ObjectId comparison

---

## 2. Infrastructure & Routing Fixes

1. **PS-02** - LocationPermissions 6 missing endpoints
2. **DI-03** - Story privacy field mismatch
3. **M-03** - meetingsAPI duplicate method definitions

---

## 3. WebRTC & Call Foundation

Because WebRTC handlers are highly fragile, these fixes must be applied serially to ensure one fix does not break the next.

1. **V-01** - Ring timer cleanup on socket disconnect
2. **V-02** - Accept/reject race condition (atomic update) *(Depends on V-01)*
3. **V-03** - ICE failure detection + TURN server *(Depends on V-02)*
4. **V-04** - Tab close + MediaStream cleanup (combined)
5. **VC-01** - MediaStream zombie on abnormal call end *(Depends on V-04)*
6. **VC-02** - Screen share replaceTrack silent failure
7. **VC-04** - Remote video ref race
8. **VC-05** - Camera permission pre-check timing
9. **VC-06** - Mobile video controls not re-showable
10. **C2-007** - WebRTC stats never wired
11. **VC-03** - Adaptive quality not wired to WebRTC *(Depends on C2-007)*
12. **V-06** - Call signaling handlers missing try-catch
13. **V-07** - Missing ringtone sound files
14. **M-01** - ScreenShareVideo useRef bug
15. **M-02** - CreateMeeting access code not generated

---

## 4. Socket & Messaging Pipeline

These directly affect the global socket instance and require rigorous multi-tab runtime testing.

1. **F-02** - State reconciliation after disconnect window
2. **C1-B** - Event listener accumulation on reconnect *(Depends on F-02)*
3. **C1-D** - Read receipt lost on disconnect *(Depends on F-02)*
4. **F-03** - Dead socket detection (heartbeat)
5. **C1-A** - Unread count drift
6. **C1-C** - Typing indicator stuck permanently
7. **C1-F** - Chat join failure silent (no UI feedback)
8. **P-02** - Concurrent presence write protection
9. **RT-01** - Monolithic socket feature isolation
10. **RT-02** - Circuit breaker for reconnects
11. **RT-03** - Rate limit events silently dropped

---

## 5. Location Features

1. **L-02** - Lighthouse score >=90
2. **L-03** - 3D map feature flag
