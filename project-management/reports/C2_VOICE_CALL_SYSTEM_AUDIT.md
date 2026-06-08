# C2: Voice Call System Audit

**Date:** 2026-06-08
**Scope:** 1-on-1 voice calls (WebRTC, signaling, call state, audio processing)
**Status:** Audit only — no implementation

---

## Executive Summary

The voice calling system has **4 Critical**, **5 High**, and **4 Medium** issues. Most critical are silent ICE failures (calls stuck on "Connecting..." forever), zombie call timers consuming server memory, and race conditions in accept/reject handling.

---

## Findings

### P0 — Critical

#### C2-001: ICE Connection Silent Failure — No TURN Fallback Detection

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | ~30-40% of calls on corporate/restrictive networks show "Connecting..." forever with no error message or timeout |
| **File** | `client/src/config/webrtc.js`, `client/src/services/webrtc/WebRTCService.js:205-233` |
| **Root Cause** | Only STUN servers are configured by default. When both users are behind symmetric NAT, STUN fails silently. WebRTCService creates SimplePeer but has NO `oniceconnectionstatechange` monitoring. The `iceConnectionState` transitions to `'failed'` but nothing reacts to it. User sees "Connecting..." indefinitely. |
| **Recommendation** | (1) Add ICE state monitoring: detect `failed` state after 15 seconds, show "Connection failed — check your network" with retry. (2) Add free TURN via Coturn self-hosted or TURN server health pre-check before accepting call. (3) Show clear error state instead of infinite spinner. |
| **Effort** | 4 hours |

---

#### C2-002: Call Ring Timers Never Cleaned on Socket Disconnect

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Server memory grows unbounded; orphaned timers fire and update stale CallLog entries |
| **File** | `src/websocket/callHandlers.js:13-23, 219-253` |
| **Root Cause** | `activeCallTimers` Map stores timeouts by callId. If a socket disconnects while a call is ringing (user closes browser, loses network), no disconnect handler cleans the timer. Timer fires 60 seconds later, updates CallLog to "missed" even though call was already abandoned. |
| **Recommendation** | Add socket `disconnect` handler that iterates `activeCallTimers`, finds timers associated with that user, clears them, and marks calls appropriately. |
| **Effort** | 1 hour |

---

#### C2-003: Accept/Reject Race Condition

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Call stuck in inconsistent state — one side thinks connected, other thinks declined |
| **File** | `src/websocket/callHandlers.js:292-402` |
| **Root Cause** | `call:accept` and `call:reject` handlers both do `CallLog.findById(callId)` then mutate `status` without checking current state. No atomic compare-and-swap. If both fire within milliseconds (e.g., recipient taps accept at second 59, ring timeout fires at second 60), both succeed. |
| **Recommendation** | Use atomic update: `CallLog.findOneAndUpdate({ _id: callId, status: 'ringing' }, { status: 'answered' })`. If result is null, call was already handled — return early. |
| **Effort** | 1 hour |

---

#### C2-004: Double-Click Initiates Multiple Calls

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Recipient gets 2 incoming call notifications; accepting one leaves the other orphaned |
| **File** | `client/src/contexts/CallContext.jsx:196-216` |
| **Root Cause** | `initiateCall()` emits to socket immediately with no debounce or guard. `setActiveCall()` is async (React state), so a second click arrives before state reflects "already calling". Server receives two `call:initiate` events, creates two CallLogs, sends two `call:incoming` to recipient. |
| **Recommendation** | Add `isInitiating` ref guard: set synchronously before emit, clear on response. Or disable call button on first click. |
| **Effort** | 15 minutes |

---

### P1 — High

#### C2-005: No Browser Tab Close Cleanup

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Other party sees call as "connected" for 30-60 seconds after peer closes tab |
| **File** | All call pages — `VoiceCall.jsx`, `VideoCall.jsx` |
| **Root Cause** | No `window.addEventListener('beforeunload')` handler to emit `call:end` and stop media streams before tab closes. Server only detects via socket disconnect (which has its own grace period). |
| **Recommendation** | Add `beforeunload` listener that emits `call:end` synchronously. Also add `visibilitychange` handling for mobile (tab backgrounded). |
| **Effort** | 30 minutes |

---

#### C2-006: Network Listener Cleanup Leak

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Memory leak; after multiple calls, event listeners accumulate |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:426-477, 108-116` |
| **Root Cause** | `setupNetworkMonitoring()` and `setupVisibilityHandling()` both return cleanup functions. But in the `useEffect` at lines 108-116, their return values are DISCARDED — never called during cleanup. The effect's cleanup calls `cleanup()` which doesn't know about these listeners. |
| **Recommendation** | Store returned cleanup functions in refs and call them in the effect's return function. |
| **Effort** | 30 minutes |

---

#### C2-007: WebRTC Stats Never Used

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | No visibility into call quality issues; can't detect degradation or diagnose failures |
| **File** | `client/src/services/webrtc/WebRTCService.js:650-677` |
| **Root Cause** | `getPeerStats()` method is implemented but never called anywhere in the codebase. Connection quality displayed in UI (`VoiceCall.jsx`) comes from the enhanced hook's heuristics, not actual WebRTC stats. No real packet loss, jitter, or bitrate monitoring. |
| **Recommendation** | Call `getStats()` on RTCPeerConnection every 5 seconds during call. Expose metrics to UI. Use for adaptive quality decisions. |
| **Effort** | 3 hours |

---

#### C2-008: Glare Detection Doesn't Cover Active Calls

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | User can initiate second call while first is still active |
| **File** | `src/websocket/callHandlers.js:145-151` |
| **Root Cause** | Glare check queries CallLog with `status: 'ringing'` only. If first call is `status: 'answered'` (ongoing), a second `call:initiate` between same users passes the check and creates a duplicate CallLog. |
| **Recommendation** | Extend query: `status: { $in: ['ringing', 'answered', 'ongoing'] }` |
| **Effort** | 15 minutes |

---

#### C2-009: Call Duration Timer Leak

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Timer continues incrementing after call ends if cleanup races with state update |
| **File** | `client/src/pages/VoiceCall.jsx:135-140` |
| **Root Cause** | `setInterval` created in useEffect with `[]` dependency — correct for single lifecycle. But if component doesn't unmount cleanly (e.g., navigation without cleanup, React Strict Mode double-mount), interval accumulates. Also, timer runs before call is actually connected — duration starts from page load, not from actual audio connection. |
| **Recommendation** | Start timer only when `callStatus === 'connected'`. Clear on any status change to non-connected. |
| **Effort** | 30 minutes |

---

### P2 — Medium

#### C2-010: ICE Candidates Before Remote Description (Basic Hook)

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Call silently fails if ICE arrives before SDP answer is set |
| **File** | `client/src/hooks/useWebRTC.js:128-134` |
| **Root Cause** | Basic hook calls `peerConnection.addIceCandidate()` immediately without checking if remote description is set. This throws `InvalidStateError` which is caught and logged but not retried. Enhanced hook buffers correctly, but basic hook doesn't. |
| **Recommendation** | Buffer candidates in array. After `setRemoteDescription` succeeds, flush buffer. (Enhanced hook already does this — backport pattern.) |
| **Effort** | 1 hour |

---

#### C2-011: Call UI References Non-Existent Ref

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | "Attempt X of 5" display throws error during reconnection, potentially crashing call UI |
| **File** | `client/src/pages/VoiceCall.jsx:268` |
| **Root Cause** | Template references `reconnectAttempts.current` but this ref is internal to `useWebRTC.enhanced.js` hook and not exposed in its return value. |
| **Recommendation** | Expose `reconnectAttempts` in hook's return object, or remove reference from UI. |
| **Effort** | 15 minutes |

---

#### C2-012: No Offer/Answer/ICE Validation

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Malicious client can send oversized/malformed SDP causing parsing errors |
| **File** | `src/websocket/callHandlers.js:82-134` |
| **Root Cause** | Call signaling events (`call:offer`, `call:answer`, `call:ice-candidate`) relay payloads directly without size or format validation. |
| **Recommendation** | Add max payload size check (SDP typically <10KB). Validate SDP starts with `v=0`. Validate ICE candidate format. |
| **Effort** | 1 hour |

---

#### C2-013: Ring Timeout Race with MongoDB

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Timer fires but DB query fails — timer already removed from map, can't retry |
| **File** | `src/websocket/callHandlers.js:219-253` |
| **Root Cause** | `activeCallTimers.delete(callIdStr)` executes at the start of the timeout callback. If `CallLog.findById()` then fails (network issue, MongoDB timeout), the timer is already gone — no retry mechanism. |
| **Recommendation** | Delete timer from map only AFTER successful DB update. Add try-catch with retry. |
| **Effort** | 30 minutes |

---

## UX Issues

| Issue | Impact | Recommendation | Effort |
|-------|--------|----------------|--------|
| No "calling..." timeout for caller | Caller waits 60s with no feedback if recipient's phone is off | Show "No answer" after 30s with option to cancel | 30 min |
| No call quality warning | User has no idea why audio is choppy | Show quality badge (already in UI but not connected to real data) | 2 hours |
| No "reconnecting" state for user | On brief network drop, call appears normal but audio stops | Show banner "Reconnecting..." during ICE restart | 1 hour |
| Ringtone plays even in silent mode | No respect for device audio settings | Use Web Audio API to check audio output state | 1 hour |
| No call-back button on missed call | User must navigate to chat, then click call | Add "Call back" action on missed call notification | 1 hour |

---

## Free-Service Constraints

| Constraint | Impact | Mitigation |
|-----------|--------|------------|
| STUN-only (no TURN) | ~30-40% failure rate on restrictive networks | Self-host Coturn (free, open-source TURN) on same Render instance or separate free tier |
| Google STUN servers | Subject to rate limiting, no SLA | Add backup STUN from Mozilla or Twilio free tier |
| No SFU/MCU | Cannot do multi-party | N/A for 1-on-1 scope |
| WebRTC codec negotiation | Opus is standard, but no fallback | Already handled by browser |
| No call recording infra | CallLog has recording fields but no backend | Not needed for MVP; can add with MediaRecorder API later |

---

## Architecture Risks

| Risk | Description | Mitigation |
|------|-------------|------------|
| `activeCallTimers` in-memory Map | Lost on server restart | Accept: calls in progress when server restarts will fail anyway |
| No call state machine library | State transitions are ad-hoc if/else | Implement finite state machine (XState or simple switch) |
| SimplePeer abstraction | Hides RTCPeerConnection details, harder to debug | Acceptable for 1-on-1; would need to drop for advanced features |
| Single-server signaling | No horizontal scaling for WebSocket | Accept for now; add Redis adapter for Socket.IO when needed |
