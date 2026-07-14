# PROGRAM BASELINE v2.0

**Frozen:** 2026-06-30  
**Status:** VALIDATED — Awaiting Implementation  
**Source of Truth:** This document supersedes v1.0.

---

## Master Milestone Table

### Wave 0 — Investigations
| ID | Title | Priority | Status |
|----|-------|----------|--------|
| **INV-01** | Re-investigate: friend list online status | P0 | 🔍 INVESTIGATION REQUIRED |
| **INV-02** | Re-investigate: delete/react broadcast | P1 | 🔍 INVESTIGATION REQUIRED |
| **INV-03** | Verify: socket.join user room | P1 | 🔍 INVESTIGATION REQUIRED |
| **L-01** | Location accessibility breakdown | P2 | 🔍 INVESTIGATION REQUIRED |

### Wave 1 — Verified Fixes
| ID | Title | Priority | Status |
|----|-------|----------|--------|
| **V-05** | VoiceCall reconnectAttempts ReferenceError | P0 | ✅ CLOSED |
| **FR-03** | Friend request decline enum mismatch | P0 | ✅ CLOSED |
| **DI-01** | Post privacy field mismatch | P0 | ✅ CLOSED |
| **S-01** | Blocked users can view public profiles | P0 | ✅ CLOSED |
| **PS-01** | Privacy settings wrong API endpoints | P0 | NEEDS REVISION |
| **DI-02** | Comment unlike ObjectId comparison | P1 | ✅ CLOSED |
| **FR-03b** | friendController missing removeFriend | P0 | ✅ CLOSED |

### Wave 2 — Foundation
| ID | Title | Priority | Status | Depends On |
|----|-------|----------|--------|------------|
| **F-01** | Fix presence pipeline | P0 | 🔴 BLOCKED | INV-01 |
| **F-02** | State reconciliation after disconnect window | P0 | READY WITH CONDITIONS | - |
| **F-03** | Dead socket detection (heartbeat) | P1 | READY WITH CONDITIONS | - |

### Wave 3 — Friends System
| ID | Title | Priority | Status | Depends On |
|----|-------|----------|--------|------------|
| **FR-01** | friendController bypasses friendService | P0 | 🟢 CODE VERIFIED | - |
| **FR-02** | /friends/remove route + controller method | P0 | READY | FR-01 |
| **FR-04** | /friends/suggestions route + controller method | P1 | READY | FR-01 |
| **P-01** | Global presence fix | P0 | 🔴 BLOCKED | INV-01 |
| **P-02** | Concurrent presence write protection | P1 | READY WITH CONDITIONS | INV-03 |

### Wave 4 — Call Stability & WebRTC
| ID | Title | Priority | Status | Depends On |
|----|-------|----------|--------|------------|
| **V-01** | Ring timer cleanup on socket disconnect | P0 | READY WITH CONDITIONS | - |
| **V-02** | Accept/reject race condition (atomic update) | P0 | READY WITH CONDITIONS | V-01 |
| **V-03** | ICE failure detection + TURN server | P0 | READY WITH CONDITIONS | V-02 |
| **V-04** | Tab close + MediaStream cleanup (combined) | P1 | READY WITH CONDITIONS | - |
| **VC-01** | MediaStream zombie on abnormal call end | P0 | READY WITH CONDITIONS | V-04 |
| **VC-02** | Screen share replaceTrack silent failure | P0 | READY WITH CONDITIONS | - |
| **C2-007**| WebRTC stats never wired | P1 | READY WITH CONDITIONS | - |
| **VC-03** | Adaptive quality not wired to WebRTC | P0 | READY WITH CONDITIONS | C2-007 |
| **VC-04** | Remote video ref race | P1 | READY WITH CONDITIONS | - |
| **VC-05** | Camera permission pre-check timing | P1 | READY WITH CONDITIONS | - |
| **VC-06** | Mobile video controls not re-showable | P2 | READY WITH CONDITIONS | - |
| **V-06** | Call signaling handlers missing try-catch | P1 | READY WITH CONDITIONS | - |
| **V-07** | Missing ringtone sound files | P1 | READY WITH CONDITIONS | - |

### Wave 5 — Messaging Reliability
| ID | Title | Priority | Status | Depends On |
|----|-------|----------|--------|------------|
| **C1-A** | Unread count drift | P0 | READY WITH CONDITIONS | - |
| **C1-B** | Event listener accumulation on reconnect | P1 | READY WITH CONDITIONS | F-02 |
| **C1-C** | Typing indicator stuck permanently | P1 | READY WITH CONDITIONS | - |
| **C1-D** | Read receipt lost on disconnect | P1 | READY WITH CONDITIONS | F-02 |
| **C1-F** | Chat join failure silent (no UI feedback) | P1 | READY WITH CONDITIONS | - |

### Wave 6 — Infrastructure & Data Integrity
| ID | Title | Priority | Status | Depends On |
|----|-------|----------|--------|------------|
| **M-01** | ScreenShareVideo useRef bug | P1 | READY WITH CONDITIONS | - |
| **M-02** | CreateMeeting access code not generated | P1 | READY WITH CONDITIONS | - |
| **M-03** | meetingsAPI duplicate method definitions | P1 | READY WITH CONDITIONS | - |
| **RT-01** | Monolithic socket feature isolation | P1 | READY WITH CONDITIONS | - |
| **RT-02** | Circuit breaker for reconnects | P2 | READY WITH CONDITIONS | - |
| **RT-03** | Rate limit events silently dropped | P1 | READY WITH CONDITIONS | - |
| **DI-03** | Story privacy field mismatch | P2 | READY WITH CONDITIONS | - |
| **PS-02** | LocationPermissions 6 missing endpoints | P0 | READY WITH CONDITIONS | - |
| **L-02** | Lighthouse score >=90 | P2 | READY WITH CONDITIONS | - |
| **L-03** | 3D map feature flag | P2 | READY WITH CONDITIONS | - |
