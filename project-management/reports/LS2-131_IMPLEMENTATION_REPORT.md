# LS2-131: WebSocket Polling Fallback Implementation Report

**Date:** 2026-06-03  
**Implementer:** Master Agent  
**Branch:** `feature/location_services`  
**Status:** COMPLETE  
**Beta Blocker Resolution:** 3 of 7 Beta blockers resolved (LS2-183, LS2-184, LS2-131)

---

## Problem Statement

When a WebSocket connection permanently fails (network transition, server restart, mobile sleep/wake), the map silently goes stale. Friend positions freeze at their last-known locations with no indicator to the user that data is outdated. No recovery mechanism existed — the user had to manually refresh the page.

**Risk:** HIGH — silent data loss. Users make decisions (meeting a friend, navigating to a business) based on stale positions they believe are real-time. On mobile networks, WS disconnects are common.

**Severity:** Beta blocker. Cannot release to external users where the primary real-time feature has no fallback.

---

## Solution

### Architecture

```
Normal mode:                 Fallback mode:
┌──────────┐                ┌──────────┐
│ Socket.IO │ ──events──→   │ HTTP Poll │ ──30s interval──→
│ (WS)     │                │ GET /map/ │
└──────────┘                │  data     │
     │                      └──────────┘
     │ reconnect_failed          │
     └──────────────────────────→│ startPolling()
                                 │
     ┌───────── connect ─────────┘ stopPolling()
     ↓
┌──────────┐
│ Socket.IO │ ──events──→  (restored)
│ (WS)     │
└──────────┘
```

### State Machine

```
CONNECTED ──(disconnect)──→ DISCONNECTED
DISCONNECTED ──(reconnecting)──→ RECONNECTING
RECONNECTING ──(connect)──→ CONNECTED
RECONNECTING ──(reconnect_failed)──→ POLLING
POLLING ──(connect)──→ CONNECTED
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Trigger on `reconnect_failed` (not `disconnect`) | Socket.IO's built-in reconnect should attempt recovery first. Polling only activates after all retry attempts fail. |
| Poll friends layer only | Location staleness is the primary user-facing issue. Full marker data is fetched by `useMapData` on viewport change. |
| 30-second interval | Balance between data freshness and API load. Matches existing cache TTL (60s) — at most 2 polls per cache window. |
| Deduplication via `updatedAt` timestamps | Prevents re-delivering unchanged positions. Only emits `onLocationUpdate` when a friend's position has actually changed since last poll. |
| Amber banner (not red error) | Polling mode is degraded but functional — not an error. Amber communicates "limited" without alarming users. |
| Automatic recovery | When WS reconnects, polling stops silently. No user action required. Toast confirms restoration. |
| No backend changes | Uses existing `GET /api/map/data` endpoint with `layers=friends` param. Zero server-side work. |

---

## Files Modified

| File | Change |
|------|--------|
| `client/src/hooks/useRealTimeUpdates.js` | Added polling fallback: `startPolling()`, `stopPolling()`, `pollingActive` state, deduplication via `lastPollTimestampRef`, imports `api` service |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Destructure `pollingActive` from hook, pass to MapHUD |
| `client/src/components/map/overlays/MapHUD.jsx` | Accept `pollingActive` prop, render amber "Limited connectivity" banner |
| `client/src/hooks/__tests__/useRealTimeUpdates.polling.test.js` | NEW — 14 tests for polling fallback behavior |
| `project-management/backlog.json` | LS2-131 status → done |
| `project-management/MASTER_TRACKER.md` | Decision log entry added |

---

## Implementation Details

### `useRealTimeUpdates.js` — Core Changes

**New state:**
```javascript
const [pollingActive, setPollingActive] = useState(false);
const pollingIntervalRef = useRef(null);
const lastPollTimestampRef = useRef(null);
```

**Polling activation (on `reconnect_failed`):**
```javascript
const handleReconnectFailed = () => {
  setReconnecting(false);
  startPolling();
};
```

**Polling logic:**
- Computes viewport center from `viewportBoundsRef.current`
- Calls `GET /api/map/data?lat=...&lng=...&radius=20000&layers=friends`
- Extracts friend locations from response (handles both GeoJSON `coordinates` and flat `latitude`/`longitude` formats)
- Deduplicates: skips friends whose `updatedAt` hasn't changed since last poll
- Calls `onLocationUpdateRef.current(id, loc)` for each changed friend

**Recovery (on `connect` while polling):**
```javascript
const handleConnect = () => {
  setConnected(true);
  setReconnecting(false);
  reconnectAttemptsRef.current = 0;
  if (pollingIntervalRef.current) {
    stopPolling();
    toast.success('Real-time updates restored', { duration: 2000 });
  } else {
    toast.success('Real-time updates connected', { duration: 2000 });
  }
};
```

### `MapHUD.jsx` — Polling Banner

```jsx
{pollingActive && (
  <div style={{ position: 'absolute', top: '70px', left: '50%', ... }}>
    <div style={{ background: 'rgba(245,158,11,0.9)', ... }}>
      <span>📡</span>
      <span>Limited connectivity — updates every 30s</span>
    </div>
  </div>
)}
```

---

## Deduplication Strategy

Prevents duplicate updates when both WS and polling could theoretically deliver the same data:

| Mechanism | Protection |
|-----------|-----------|
| `lastPollTimestampRef` (Map) | Tracks last-seen `updatedAt` per friend ID. Skips re-delivery if timestamp unchanged. |
| Polling only when `pollingActive` | Interval only runs when WS is confirmed dead. No overlap during normal operation. |
| Immediate stop on reconnect | `stopPolling()` called synchronously in `handleConnect`. Clears interval and resets timestamp tracker. |
| Single source per mode | In WS mode: real-time events only. In polling mode: HTTP only. Never both simultaneously. |

---

## Test Results

### New Tests (14/14 PASS)

| # | Test | Verifies |
|---|------|----------|
| 1 | pollingActive is false when WS is connected | Normal state |
| 2 | does not poll when WS is connected | No unnecessary API calls |
| 3 | sets connected=false on disconnect | State transition |
| 4 | does not immediately start polling on disconnect | Waits for reconnect failure |
| 5 | activates polling after reconnect_failed event | State transition |
| 6 | calls GET /map/data immediately on polling activation | First poll fires instantly |
| 7 | polls every 30 seconds | Interval timing |
| 8 | delivers friend location updates from poll response | Data extraction |
| 9 | deduplicates — does not re-deliver unchanged positions | Timestamp check |
| 10 | stops polling when WS reconnects | Recovery path |
| 11 | resets reconnect attempt counter on successful connect | State cleanup |
| 12 | does not call API when viewportBounds is null | Guard condition |
| 13 | stops polling interval on unmount | Memory leak prevention |
| 14 | continues polling after API error | Resilience |

### Regression Tests

| Suite | Result |
|-------|--------|
| useRealTimeUpdates core (20 tests) | PASS |
| useRealTimeUpdates viewport (13 tests) | PASS |
| useRealTimeUpdates polling (14 tests) | PASS |
| **Total hook tests** | **47 PASS** |
| Full frontend suite (26 files / 287 tests) | PASS |
| Pre-existing failures (8 files / 82 tests) | Unchanged (baseline) |
| Build (Vite production) | PASS (23.43s) |
| ESLint | 0 errors, 0 warnings |

---

## Acceptance Criteria Verification

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | After max reconnect attempts, polling activates | **PASS** | `handleReconnectFailed` calls `startPolling()`. Test #5 confirms. |
| 2 | Polling interval is 30 seconds (GET /api/map/data) | **PASS** | `POLLING_INTERVAL = 30000`, `setInterval(poll, POLLING_INTERVAL)`. Test #7 confirms. |
| 3 | UI shows polling mode indicator | **PASS** | MapHUD renders amber banner when `pollingActive=true`. |
| 4 | Polling stops if WS reconnects successfully | **PASS** | `handleConnect` calls `stopPolling()`. Test #10 confirms. |

---

## Runtime Behavior Verification

### Scenario: Network drops on mobile

1. Socket.IO detects disconnect → `connected=false`, toast "disconnected"
2. Socket.IO attempts reconnect (exponential backoff: 1s, 2s, 4s, 8s, 16s, 30s cap) → `reconnecting=true`
3. After max attempts (default 5) → fires `reconnect_failed`
4. `handleReconnectFailed()` → `startPolling()` → `pollingActive=true`
5. Immediate first poll → API call → friend positions updated
6. Every 30s → repeat poll → only changed positions delivered
7. MapHUD shows: "📡 Limited connectivity — updates every 30s"

### Scenario: Network recovers

1. Socket.IO reconnects → fires `connect` event
2. `handleConnect()` → `stopPolling()` → `pollingActive=false`
3. Interval cleared, timestamp tracker reset
4. Toast: "Real-time updates restored"
5. Banner disappears
6. WS events resume normally

### Scenario: API error during polling

1. `poll()` catches error silently
2. Next interval fires 30s later → retries
3. No error shown to user (polling is background recovery, not user-initiated)

---

## Beta Blocker Status Update

| # | Blocker | Status |
|---|---------|--------|
| 1 | ~~Server-side dating blur (LS2-183)~~ | **RESOLVED** |
| 2 | ~~Incognito filter (LS2-184)~~ | **RESOLVED** |
| 3 | ~~WS polling fallback (LS2-131)~~ | **RESOLVED** |
| 4 | Lighthouse ≥ 80 (LS2-121) | Open |
| 5 | E2E: Map load + markers (LS2-140) | Open |
| 6 | E2E: Navigation flow (LS2-144) | Open |
| 7 | Cross-browser smoke test (LS2-173) | Open |

**Resolved: 3/7 blockers (privacy + reliability)**  
**Remaining: 4 blockers, ~19 hours**

---

## Conclusion

The WebSocket polling fallback eliminates silent data staleness — the highest-risk reliability gap for Beta. When WebSocket connectivity is permanently lost, the system gracefully degrades to 30-second HTTP polling with clear user feedback. Recovery is automatic and seamless. No backend changes required. The implementation is fully tested with 14 dedicated tests covering all state transitions, deduplication, error resilience, and cleanup.
