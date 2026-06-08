# Communication Systems Master Tracker

**Date:** 2026-06-08
**Scope:** All 1-on-1 communication features (messaging, voice, video, real-time infrastructure)
**Phase:** Audit Phase 1 — Assessment Only (No Implementation)

---

## Summary Statistics

| Category | P0 Critical | P1 High | P2 Medium | Total |
|----------|:-----------:|:-------:|:---------:|:-----:|
| C1: Messaging | 5 | 4 | 3 | 12 |
| C2: Voice Calls | 4 | 5 | 4 | 13 |
| C3: Video Calls | 3 | 3 | 3 | 9 |
| C4: Real-Time Architecture | 3 | 4 | 4 | 11 |
| **Total** | **15** | **16** | **14** | **45** |

**Note:** C3 (Video) inherits all C2 (Voice) issues. Unique issues across all systems: **45**.

---

## All Findings — Consolidated

### P0 Critical (15 issues)

| ID | System | Title | User Impact | Effort |
|----|--------|-------|-------------|--------|
| C1-001 | Messaging | Duplicate Message Delivery | Messages appear twice, unread counts drift | 15 min |
| C1-002 | Messaging | Unread Count Drift | Badge shows wrong count permanently | 1 hour |
| C1-003 | Messaging | Socket Reconnection Without Room Rejoin | Messages silently stop arriving after network drop | 30 min |
| C1-004 | Messaging | Event Listener Accumulation on Reconnect | Each message triggers 2-5x handler invocations | 2 hours |
| C1-005 | Messaging | Missing Authorization on Socket Operations | Malicious client can manipulate messages in any chat | 1 hour |
| C2-001 | Voice | ICE Connection Silent Failure | ~30-40% of calls on restrictive networks stuck on "Connecting..." forever | 4 hours |
| C2-002 | Voice | Call Ring Timers Never Cleaned | Server memory grows unbounded; orphaned timers fire | 1 hour |
| C2-003 | Voice | Accept/Reject Race Condition | Call stuck in inconsistent state between parties | 1 hour |
| C2-004 | Voice | Double-Click Initiates Multiple Calls | Recipient gets duplicate incoming call notifications | 15 min |
| C3-001 | Video | MediaStream Not Stopped on Abnormal Call End | Camera LED stays on; mic stays hot after call | 1 hour |
| C3-002 | Video | Screen Share replaceTrack() Failure Unhandled | Peer sees black screen, local user sees no error | 1 hour |
| C3-003 | Video | Adaptive Quality Not Connected to WebRTC | Quality indicator is cosmetic; video stays at full resolution | 3 hours |
| C4-001 | Real-Time | No Message Acknowledgment Protocol | Messages sent during network drops are permanently lost | 4 hours |
| C4-002 | Real-Time | No State Reconciliation After Disconnect | Messages sent while offline never received until page refresh | 4 hours |
| C4-003 | Real-Time | Monolithic Socket — No Feature Isolation | Bug in one feature can DoS entire connection | 4-8 hours |

---

### P1 High (16 issues)

| ID | System | Title | User Impact | Effort |
|----|--------|-------|-------------|--------|
| C1-006 | Messaging | Typing Indicator Stuck Permanently | "User is typing..." shows indefinitely | 2 hours |
| C1-007 | Messaging | Presence Grace Period Timer Stacking | User appears offline when actually online | 30 min |
| C1-008 | Messaging | Message Ordering Not Guaranteed | Messages appear in wrong order | 30 min |
| C1-009 | Messaging | No Concurrent Presence Write Protection | Presence flaps between online/offline rapidly | 1 hour |
| C2-005 | Voice | No Browser Tab Close Cleanup | Other party sees call "connected" for 30-60s after tab close | 30 min |
| C2-006 | Voice | Network Listener Cleanup Leak | Memory leak; event listeners accumulate after calls | 30 min |
| C2-007 | Voice | WebRTC Stats Never Used | No visibility into call quality; can't detect degradation | 3 hours |
| C2-008 | Voice | Glare Detection Doesn't Cover Active Calls | User can initiate second call while first is active | 15 min |
| C2-009 | Voice | Call Duration Timer Leak | Timer continues incrementing after call ends | 30 min |
| C3-004 | Video | Video Element Ref Cleanup Race | Remote video shows black after connect/reconnect cycle | 1 hour |
| C3-005 | Video | No Camera Permission Pre-Check | Peer hears silence for 3-10s while user grants permission | 2 hours |
| C3-006 | Video | Screen Share "Stop Sharing" Button Not Handled | Peer sees frozen frame; camera doesn't resume | 30 min |
| C4-004 | Real-Time | Socket Event Storm from Rapid Operations | Server CPU spikes; other users experience latency | 2 hours |
| C4-005 | Real-Time | Socket Auth Token Expiry Not Handled | After JWT expires, server rejects operations silently | 3 hours |
| C4-006 | Real-Time | Global Presence Broadcast Scalability | Every online/offline event broadcasts to ALL sockets | 3 hours |
| C4-007 | Real-Time | No Heartbeat Failure Detection on Client | Socket appears "connected" but is dead — messages lost | 1 hour |

---

### P2 Medium (14 issues)

| ID | System | Title | User Impact | Effort |
|----|--------|-------|-------------|--------|
| C1-010 | Messaging | Chat Join Failure Not Surfaced to UI | User opens chat, new messages never arrive, no error | 1 hour |
| C1-011 | Messaging | Read Receipts Fail Silently on Disconnect | Messages stay "unread" for sender despite being viewed | 2 hours |
| C1-012 | Messaging | Socket Event Registration Race | First message in conversation occasionally missed | 3 hours |
| C2-010 | Voice | ICE Candidates Before Remote Description | Call silently fails in basic hook | 1 hour |
| C2-011 | Voice | Call UI References Non-Existent Ref | "Attempt X of 5" throws error during reconnection | 15 min |
| C2-012 | Voice | No Offer/Answer/ICE Validation | Malicious client can send malformed SDP | 1 hour |
| C2-013 | Voice | Ring Timeout Race with MongoDB | Timer fires but DB query fails — no retry | 30 min |
| C3-007 | Video | Auto-Hide Controls Broken on Touch Devices | Mobile users can't easily tap to end call | 30 min |
| C3-008 | Video | No Video Freeze Detection | Peer's video freezes with no indication | 2 hours |
| C3-009 | Video | Camera Switching Not Supported | Mobile users can't switch front/back camera | 2 hours |
| C4-008 | Real-Time | Custom Event System Fragility | Components miss updates if event fires before listener | 3 hours |
| C4-009 | Real-Time | Multiple Tabs Create Multiple Connections | Presence flaps; messages broadcast to all tabs | 6 hours |
| C4-010 | Real-Time | No Circuit Breaker for Failed Reconnections | Client retries infinitely; no UI feedback | 2 hours |
| C4-011 | Real-Time | Event Handler Memory Pattern | Slow memory growth over long sessions | 2 hours |

---

## Recommended Fix Order

### Sprint 1 — Quick Wins & Critical Security (Target: 1 day)

| ID | Title | Effort | Rationale |
|----|-------|--------|-----------|
| C1-001 | Duplicate Message Delivery | 15 min | Root cause of multiple downstream issues |
| C2-004 | Double-Click Multiple Calls | 15 min | One-line guard |
| C2-008 | Glare Detection Gap | 15 min | One-line query fix |
| C2-011 | Non-Existent Ref | 15 min | Prevents UI crash |
| C1-005 | Missing Socket Authorization | 1 hour | Security vulnerability |
| C1-003 | Reconnection Room Rejoin | 30 min | Causes message loss |
| C1-007 | Presence Timer Stacking | 30 min | Incorrect presence |
| C1-008 | Message Ordering | 30 min | Wrong display order |
| C2-005 | Tab Close Cleanup | 30 min | Ghost connections |
| C2-006 | Network Listener Leak | 30 min | Memory leak |
| C2-009 | Duration Timer Leak | 30 min | Timer leak |
| C3-006 | Screen Share Stop Button | 30 min | Frozen peer video |

**Sprint 1 Total: ~6 hours**

---

### Sprint 2 — Core Reliability (Target: 2 days)

| ID | Title | Effort | Rationale |
|----|-------|--------|-----------|
| C1-002 | Unread Count Drift | 1 hour | Persistent wrong badge |
| C1-004 | Event Listener Accumulation | 2 hours | Performance degradation |
| C1-006 | Typing Indicator Stuck | 2 hours | Confusing UX |
| C1-009 | Presence Write Protection | 1 hour | Presence flapping |
| C2-002 | Ring Timer Cleanup | 1 hour | Server memory leak |
| C2-003 | Accept/Reject Race | 1 hour | Inconsistent state |
| C3-001 | MediaStream Cleanup | 1 hour | Camera stays on |
| C3-002 | replaceTrack Error Handling | 1 hour | Silent black screen |
| C4-007 | Heartbeat Detection | 1 hour | Dead socket detection |
| C4-004 | Rate Limiting per Event | 2 hours | Server protection |

**Sprint 2 Total: ~13 hours**

---

### Sprint 3 — Connection Resilience (Target: 2 days)

| ID | Title | Effort | Rationale |
|----|-------|--------|-----------|
| C2-001 | ICE Failure Detection + TURN | 4 hours | 30-40% call failure rate |
| C4-001 | Message Acknowledgment Protocol | 4 hours | Messages lost on network drops |
| C4-002 | State Reconciliation on Reconnect | 4 hours | Missed messages on reconnect |
| C4-005 | Token Refresh for Sockets | 3 hours | Silent auth failures |

**Sprint 3 Total: ~15 hours**

---

### Sprint 4 — Video Quality & Scalability (Target: 2 days)

| ID | Title | Effort | Rationale |
|----|-------|--------|-----------|
| C3-003 | Connect Adaptive Quality to WebRTC | 3 hours | Cosmetic-only quality indicator |
| C3-004 | Video Ref Cleanup Race | 1 hour | Black video on reconnect |
| C3-005 | Camera Permission Pre-Check | 2 hours | Delayed video on accept |
| C2-007 | Use WebRTC Stats | 3 hours | No quality visibility |
| C4-006 | Scoped Presence Broadcasts | 3 hours | O(N) → O(friends) |
| C4-003 | Namespace Separation (priority queue approach) | 4 hours | Feature isolation |

**Sprint 4 Total: ~16 hours**

---

### Sprint 5 — Polish & Edge Cases (Target: 2 days)

| ID | Title | Effort | Rationale |
|----|-------|--------|-----------|
| C1-010 | Chat Join Failure UI | 1 hour | Silent failures |
| C1-011 | Read Receipt Queuing | 2 hours | Lost receipts |
| C1-012 | Event Registration Race | 3 hours | Missed first message |
| C2-010 | ICE Candidate Buffering | 1 hour | Silent call failures |
| C2-012 | SDP Validation | 1 hour | Security hardening |
| C2-013 | Ring Timeout Race | 30 min | DB failure resilience |
| C4-008 | Event Bus with Replay | 3 hours | Missed state updates |
| C4-010 | Circuit Breaker | 2 hours | Infinite retry UX |

**Sprint 5 Total: ~13.5 hours**

---

### Future — Low Priority / High Effort

| ID | Title | Effort | Rationale |
|----|-------|--------|-----------|
| C3-007 | Touch Device Controls | 30 min | Mobile UX |
| C3-008 | Video Freeze Detection | 2 hours | Quality monitoring |
| C3-009 | Camera Switching | 2 hours | Mobile feature |
| C4-009 | Multi-Tab Coordination | 6 hours | Complex; current behavior acceptable |
| C4-011 | Event Handler Memory | 2 hours | Only affects long sessions |

**Future Total: ~12.5 hours**

---

## Effort Summary

| Sprint | Effort | Cumulative |
|--------|--------|------------|
| Sprint 1 (Quick Wins) | 6 hours | 6 hours |
| Sprint 2 (Core Reliability) | 13 hours | 19 hours |
| Sprint 3 (Connection Resilience) | 15 hours | 34 hours |
| Sprint 4 (Video & Scale) | 16 hours | 50 hours |
| Sprint 5 (Polish) | 13.5 hours | 63.5 hours |
| Future | 12.5 hours | 76 hours |

**Total estimated effort: ~76 hours** (across all priorities)

---

## Cross-System Dependencies

| Dependency | Systems | Impact |
|------------|---------|--------|
| Socket reconnection fix (C1-003) enables message sync (C4-002) | C1 + C4 | Fix C1-003 first |
| Dedup fix (C1-001) required before unread fix (C1-002) | C1 | Fix in order |
| Tab close cleanup (C2-005) + MediaStream cleanup (C3-001) overlap | C2 + C3 | Combine into one `beforeunload` handler |
| Rate limiting (C4-004) + Heartbeat (C4-007) are independent | C4 | Can parallelize |
| ICE monitoring (C2-001) + Stats usage (C2-007) share same WebRTC APIs | C2 | Implement together |
| Token refresh (C4-005) affects all socket operations | C4 + C1 + C2 | High-priority dependency |
| Namespace separation (C4-003) changes all handler registration | C4 + C1 + C2 | Must coordinate with feature handlers |

---

## UX Issues (Non-Bug Improvements)

| Issue | System | Impact | Effort |
|-------|--------|--------|--------|
| No "calling..." timeout for caller | Voice | User waits 60s with no feedback | 30 min |
| No call quality warning | Voice | User has no idea why audio is choppy | 2 hours |
| No "reconnecting" state for user | Voice | Audio stops with no indicator | 1 hour |
| Ringtone plays in silent mode | Voice | Disruptive in meetings | 1 hour |
| No call-back button on missed call | Voice | Extra navigation steps | 1 hour |
| No "camera off" placeholder | Video | Black rectangle when peer disables video | 1 hour |
| No audio-only fallback option | Video | If camera fails, no graceful degradation | 1 hour |
| No bandwidth usage indicator | Video | Mobile data consumption surprise | 2 hours |
| PIP browser API not used | Video | Can't multitask during video call | 2 hours |
| No mirror toggle for local video | Video | Confusing mirrored self-view | 15 min |

---

## Architecture Risks

| Risk | Category | Current State | Mitigation Path |
|------|----------|---------------|-----------------|
| Single socket for all features | Reliability | One event storm breaks everything | Namespace separation or priority queue |
| No message queue | Durability | Socket failure = lost message | Ack protocol + localStorage queue |
| STUN-only (no TURN) | Connectivity | 30-40% call failure on restrictive networks | Self-host Coturn |
| In-memory call timers | Durability | Lost on server restart | Accept for now; calls fail on restart anyway |
| No state machine for calls | Maintainability | Ad-hoc if/else state transitions | XState or simple switch |
| Global presence broadcast | Scalability | O(N) per connect/disconnect | Friends-only scoping |
| Single-server Socket.IO | Scalability | Can't horizontally scale | Redis adapter when needed |
| Redux as sole truth | Consistency | Server can diverge from client | Periodic reconciliation |

---

## Scalability Thresholds

| Metric | Current (100 users) | First Bottleneck | At Bottleneck |
|--------|:-------------------:|:----------------:|:-------------:|
| Presence events/sec | ~3 | 1,000 users | Global broadcast saturates |
| Socket connections | 100 | 10,000 users | Single process ~65K limit |
| Typing events/sec | ~10 | 50+ in group | Per-room, OK for 1-on-1 |
| Message events/sec | ~5 | 10,000+ users | Single server OK until then |

---

## Free-Service Constraints

| Constraint | Systems Affected | Impact | Mitigation |
|-----------|------------------|--------|------------|
| No TURN server | Voice, Video | ~30-40% call failures on restrictive NAT | Self-host Coturn (free) |
| Socket.IO single server | All | No horizontal scaling | Redis adapter when needed |
| MongoDB non-atomic counters | Messaging | Unread count drift | Use `$inc` atomic ops |
| No Redis/RabbitMQ queue | All | Lost messages on crash | Client-side ack + queue |
| Google STUN rate limits | Voice, Video | No SLA, potential throttling | Add backup STUN servers |

---

## Report Index

| Report | Path | Findings |
|--------|------|----------|
| C1: Messaging | `project-management/reports/C1_MESSAGING_SYSTEM_AUDIT.md` | 12 issues |
| C2: Voice Calls | `project-management/reports/C2_VOICE_CALL_SYSTEM_AUDIT.md` | 13 issues |
| C3: Video Calls | `project-management/reports/C3_VIDEO_CALL_SYSTEM_AUDIT.md` | 9 issues (+C2 inherited) |
| C4: Real-Time Architecture | `project-management/reports/C4_REALTIME_ARCHITECTURE_AUDIT.md` | 11 issues |
| Sprint 1 Completion | `project-management/reports/COMMUNICATION_SPRINT1_COMPLETION.md` | 11 fixed |
| P0/P1 Execution Plan | `project-management/reports/COMMUNICATION_P0_P1_EXECUTION_PLAN.md` | 31 issues |

---

## Sprint 1 Completion Status (2026-06-08)

| ID | Title | Status |
|----|-------|--------|
| C1-005 | Authorization bypass | ✅ Fixed |
| C4-005 | JWT token expiry | ✅ Fixed |
| C4-004 | Event flood protection | ✅ Fixed |
| C4-001 | Message acknowledgment | ✅ Fixed |
| C1-003 | Reconnection room rejoin | ✅ Fixed |
| C1-001 | Duplicate messages | ✅ Fixed |
| C2-004 | Double-click calls | ✅ Fixed |
| C2-008 | Glare detection gap | ✅ Fixed |
| C1-007 | Presence timer stacking | ✅ Fixed |
| C1-008 | Message ordering | ✅ Fixed |
| C2-006 | Network listener leak | ✅ Fixed |
| C2-009 | Duration timer leak | Already correct |
| C3-006 | Screen share stop button | Already correct |

---

## Status Legend

- **Audit Complete** — All findings documented
- **Sprint 1 Complete** — 11 issues fixed, 2 found already correct
- **Sprint 2 Not Started** — Requires explicit approval
