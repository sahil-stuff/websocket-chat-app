# Root Cause Cluster Analysis

**Role:** Principal Engineer  
**Date:** June 2026  
**Scope:** Analysis of `PENDING_ISSUES.md`  

## Executive Summary

A review of the pending issues backlog reveals that the majority of our P0 and P1 bugs are not isolated incidents. They are surface-level symptoms of a few deep architectural flaws. By grouping these symptoms into clusters, we can target the foundational systems rather than playing "whack-a-mole" with individual bug tickets.

---

## 1. The Highest-Impact Root Cause

**The Monolithic & Component-Coupled Socket Lifecycle (C4-003)**

If addressed, redesigning the socket lifecycle and decoupling it from the React component tree (e.g., `MainLayout`) would eliminate the largest number of remaining bugs. 

Currently, the socket's connection, disconnection, and event binding are tied to UI rendering lifecycles. This fundamental architectural flaw directly spawns the following symptoms:
- **Event Listener Accumulation (C1-004):** Handlers are registered on re-renders but not cleanly destroyed, causing state corruption.
- **Call Ring Timer Leaks (C2-002):** Timers are orphaned when the socket connection drops or the component unmounts unpredictably.
- **State Reconciliation (C4-002):** The socket reconnects implicitly via Socket.IO, but the application layer lacks a centralized initialization/sync state machine to catch up.
- **Stuck Typing Indicators (C1-006):** Event drops during micro-disconnects leave the UI in a dirty state.
- **`useChatRoom` Retry Logic:** This entire technical debt item is a band-aid for the unstable socket lifecycle.
- **Unread Count Drift (C1-002):** Exacerbated by duplicate listeners firing multiple times per message.

---

## 2. Identified Bug Clusters & Shared Root Causes

### Cluster A: The Canonical Identity Mismatch
**Shared Root Cause:** Lack of a standardized, strictly typed data contract for User/Entity references across the stack. The backend, WebRTC signaling layer, and Map V3 system disagree on where the "name" lives (`name` vs `displayName` vs `username` vs `handle`), and at what nesting depth it resides.

**Symptoms to Group into a Single Investigation:**
- **Caller Identity Bug:** "User is calling you" instead of the caller's name.
- **"Unknown" Map Markers:** Map components failing to extract the label from nested marker payloads.
- **Canonical Identity Field (Tech Debt):** The structural confusion driving both above bugs.

### Cluster B: Absence of Cross-Tab Coordination
**Shared Root Cause:** The client application assumes it has exclusive control over the browser session. State, WebSockets, and media streams are instantiated per-tab without a centralized leader election (e.g., SharedWorker or BroadcastChannel) or synchronized state.

**Symptoms to Group into a Single Investigation:**
- **Presence Flapping (C4-009):** Multiple sockets fighting over the `isOnline` state.
- **MediaStream Memory Leak (C3-001):** Hardware peripherals stay locked when a tab is abruptly closed or duplicated without a master controller handling the `beforeunload` cleanup.
- **Race conditions for incoming calls:** Multiple tabs attempting to ring and accept/reject the same WebRTC offer.

### Cluster C: Fire-and-Forget Networking (Lack of ACKs)
**Shared Root Cause:** Real-time events and signaling payloads are dispatched without application-layer acknowledgment, retry mechanisms, or fallback timeouts. The system assumes a 100% reliable TCP connection.

**Symptoms to Group into a Single Investigation:**
- **Heartbeat Failure Detection (C4-007):** Silent drops leave the UI looking connected.
- **Stuck Typing Indicators (C1-006):** "Stop typing" events vanish into the void.
- **Missing "Calling..." Feedback:** Emitting an offer to the server yields no confirmation that it is actually routing to the peer.
- **Screen Share Track Failure (C3-002):** Unhandled track replacements fail silently without UI feedback.

### Cluster D: Persisted Stale Client State
**Shared Root Cause:** Trusting `localStorage` or cached browser APIs without a forced invalidation/refresh strategy upon application initialization. 

**Symptoms to Group into a Single Investigation:**
- **Stale Map Centering:** Blindly accepting `localStorage` coordinates instead of waiting for a fresh geolocation lock.
- **Socket Authentication Expiry (C4-005):** Trusting an initially valid JWT without validating its expiry against the current system clock during long-lived sessions.

---

## 3. Investigation Priorities

Based on this cluster analysis, the following investigations should be prioritized before any code is written:

1. **Investigation 1: Global Socket Provider Architecture (Cluster A)** 
   *Scope:* How to move socket initialization to the root of the app, implement connection state machines, and ensure guaranteed event listener cleanup.
2. **Investigation 2: Identity Payload Standardization (Cluster B)** 
   *Scope:* Map the exact schema shape emitted by the DB vs. WebRTC vs. Map API to find the exact discrepancy causing "Unknown/User".
3. **Investigation 3: Application-Layer ACKs & Timers (Cluster C)** 
   *Scope:* Audit where Socket.IO `emit` is used without an `ack` callback, and map where UI loading/timeout states are missing.
4. **Investigation 4: Tab Leadership (Cluster D)** 
   *Scope:* Evaluate BroadcastChannel API to designate a "Master Tab" for socket/presence management.