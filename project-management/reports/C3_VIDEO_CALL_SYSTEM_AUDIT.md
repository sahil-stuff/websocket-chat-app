# C3: Video Call System Audit

**Date:** 2026-06-08
**Scope:** 1-on-1 video calls (WebRTC video, screen share, adaptive quality, camera management)
**Status:** Audit only — no implementation

---

## Executive Summary

Video calling inherits all voice call issues (C2-001 through C2-013) plus **3 Critical**, **3 High**, and **3 Medium** video-specific issues. The most impactful are zombie MediaStream leaks when calls end abnormally, screen share track replacement failures, and no adaptive quality actually working despite the UI showing quality indicators.

---

## Findings

### P0 — Critical

#### C3-001: MediaStream Not Stopped on Abnormal Call End

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Camera LED stays on after call ends; browser shows "recording" indicator; mic stays hot |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:108-116` |
| **Root Cause** | If user navigates away (React Router), or socket disconnects, or component unmounts due to error boundary — the cleanup function may not execute, or `localStream.getTracks().forEach(t => t.stop())` may not be reached if cleanup throws before that line. No `beforeunload` failsafe for media tracks. |
| **Recommendation** | (1) Add global `beforeunload` listener that stops all active MediaStreams. (2) Add `visibilitychange` listener for mobile. (3) Store active streams in a module-level Set for emergency cleanup. |
| **Effort** | 1 hour |

---

#### C3-002: Screen Share `replaceTrack()` Failure Unhandled

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Peer sees black screen, local user sees no error — thinks screen is being shared |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:762-802` |
| **Root Cause** | `sender.replaceTrack(videoTrack)` can fail if: (1) sender is null (no video sender in connection), (2) track is ended, (3) connection is in wrong state. The code only wraps the outer `getDisplayMedia()` in try-catch but doesn't verify `replaceTrack()` succeeded. `isScreenSharing` state is set optimistically before verification. |
| **Recommendation** | Await `replaceTrack()`, verify success, only then set `isScreenSharing: true`. Add fallback: if replaceTrack fails, stop screen stream and notify user. |
| **Effort** | 1 hour |

---

#### C3-003: Adaptive Quality Not Actually Connected to WebRTC

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | UI shows "Fair" or "Poor" quality badge but video continues at full resolution, consuming bandwidth and making audio worse |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:357-405` |
| **Root Cause** | `analyzeStats()` sets `connectionQuality` state and `videoQuality` state, but these values are NEVER used to actually constrain the video sender. No call to `sender.setParameters()` to reduce bitrate/resolution/framerate. The quality indicator is purely cosmetic. |
| **Recommendation** | When quality drops to "fair": call `sender.setParameters()` to cap bitrate at 500kbps and resolution at 720p. When "poor": cap at 200kbps and 480p or disable video entirely. |
| **Effort** | 3 hours |

---

### P1 — High

#### C3-004: Video Element Ref Cleanup Race

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Remote video shows black after call connect/reconnect cycle |
| **File** | `client/src/pages/VideoCall.jsx` |
| **Root Cause** | `remoteVideoRef.current.srcObject = remoteStream` is set when stream arrives, but if React re-renders the component (e.g., state change triggers remount), the ref becomes stale pointing to old `<video>` element. New `<video>` element has no srcObject. |
| **Recommendation** | Use `useEffect` watching `remoteStream` to reassign srcObject to current ref. Add `onloadedmetadata` handler to verify video is actually playing. |
| **Effort** | 1 hour |

---

#### C3-005: No Camera Permission Pre-Check Before Call Accept

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | User accepts video call, then gets permission dialog — peer hears silence and sees black for 3-10 seconds while user grants permission |
| **File** | `client/src/contexts/CallContext.jsx`, `client/src/components/call/IncomingCall.jsx` |
| **Root Cause** | `acceptCall()` navigates to VideoCall page which THEN requests `getUserMedia()`. The permission prompt appears after call is already "accepted" on server side. If user denies, call is in broken state. |
| **Recommendation** | Request media permissions BEFORE emitting `call:accept`. If denied, auto-downgrade to voice or show error before accepting. |
| **Effort** | 2 hours |

---

#### C3-006: Screen Share Ended by Browser "Stop Sharing" Button Not Handled

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Peer still sees last frame of screen share; local user's camera doesn't resume |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:762-802` |
| **Root Cause** | When user clicks browser's native "Stop sharing" button, the track's `onended` event fires. But no listener is attached to `screenStream.getVideoTracks()[0].onended`. So `isScreenSharing` stays true, no `replaceTrack()` back to camera, peer sees frozen last frame. |
| **Recommendation** | Attach `track.onended = () => { stopScreenShare(); }` immediately after acquiring screen stream. |
| **Effort** | 30 minutes |

---

### P2 — Medium

#### C3-007: Auto-Hide Controls Can't Be Re-Shown on Touch Devices

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | On mobile, controls disappear and user can't easily tap to end call |
| **File** | `client/src/pages/VideoCall.jsx` |
| **Root Cause** | Auto-hide relies on `mousemove` event — which doesn't fire on touch devices. Touch users must tap precisely in the controls area to re-trigger visibility, but controls are invisible so they don't know where to tap. |
| **Recommendation** | Add `touchstart` listener. Or use a visible "tap anywhere" hint. Or keep a small persistent "end call" button always visible. |
| **Effort** | 30 minutes |

---

#### C3-008: No Video Freeze Detection

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Peer's video freezes but no indication — user thinks peer is motionless |
| **File** | `client/src/hooks/useWebRTC.enhanced.js` |
| **Root Cause** | No monitoring of `videoTrack.getSettings().frameRate` or `RTCInboundRtpStreamStats.framesDecoded`. If frames stop arriving (freeze), UI continues showing last frame with no indicator. |
| **Recommendation** | Monitor `framesDecoded` counter every 2 seconds. If delta is 0, show "Video paused" overlay. |
| **Effort** | 2 hours |

---

#### C3-009: Camera Switching Not Supported

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Mobile users can't switch between front and back camera during video call |
| **File** | `client/src/hooks/useWebRTC.enhanced.js` |
| **Root Cause** | No `switchCamera()` function exists. Media constraints use `facingMode: 'user'` (front camera only). No way to request `facingMode: 'environment'` and replace track mid-call. |
| **Recommendation** | Add `switchCamera()` that gets new stream with opposite facingMode and replaces video track via `replaceTrack()`. |
| **Effort** | 2 hours |

---

## Inherited Issues from Voice (C2)

All issues from C2_VOICE_CALL_SYSTEM_AUDIT.md apply to video calls:
- C2-001: ICE silent failure (even more impactful for video — more bandwidth needed)
- C2-002: Ring timer memory leak
- C2-003: Accept/reject race
- C2-004: Double-click initiation
- C2-005: No tab close cleanup (camera stays on)
- C2-006: Network listener leak
- C2-007: Stats not used
- C2-008: Glare detection incomplete
- C2-009: Duration timer leak

---

## UX Issues

| Issue | Impact | Recommendation | Effort |
|-------|--------|----------------|--------|
| No "camera off" placeholder | When peer disables video, shows black rectangle | Show avatar with "Camera off" text | 1 hour |
| No audio-only fallback option | If camera fails, no way to continue as voice | Show "Continue as voice call?" dialog | 1 hour |
| No bandwidth usage indicator | User on mobile data doesn't know call is consuming 2MB/s | Show data usage estimate | 2 hours |
| PIP (picture-in-picture) browser API not used | User can't multitask while on video call | Implement browser PIP API for remote video | 2 hours |
| No mirror toggle for local video | Some users confused by mirrored self-view | Add CSS transform toggle | 15 min |

---

## Free-Service Constraints (Video-Specific)

| Constraint | Impact | Mitigation |
|-----------|--------|------------|
| No TURN for video | Video requires more bandwidth than audio; STUN failure rate higher | Self-host Coturn with adequate bandwidth allowance |
| No SFU for multi-party | Cannot add observers/spectators to video call | Accept for 1-on-1 scope |
| No recording server | Can't record calls server-side | Use browser MediaRecorder API for local recording |
| No bandwidth estimation API | Can't pre-check if network supports video | Use `navigator.connection.downlink` as heuristic |
| VP8/VP9 codec only | No H.264 hardware acceleration on some devices | Accept: most modern browsers support VP8/VP9 HW accel |

---

## Architecture Risks

| Risk | Description | Mitigation |
|------|-------------|------------|
| Single video quality for both directions | Both sides use same resolution | Implement simulcast (send multiple qualities, peer picks) — complex but possible with raw RTCPeerConnection |
| No bandwidth probing | Quality adapts reactively not proactively | Add initial bandwidth test at call start (WebRTC's built-in BWE) |
| Track replacement vs renegotiation | `replaceTrack()` doesn't always trigger renegotiation | Monitor for silent failures, add `negotiationneeded` handler |
| No fallback to relay for video | STUN failure → dead call | Priority: configure TURN for video calls specifically |
