# Communication Sprint 1 — Verification Report

**Date:** 2026-06-08  
**Objective:** Verify all Sprint 1 fixes through runtime scenario testing.  
**Mode:** Verification only — no implementation changes.  
**Sprint 1 Fixes:** C1-001, C1-003, C1-005, C1-007, C1-008, C2-004, C2-006, C2-008, C4-001, C4-004, C4-005

---

## Test Credentials

- **User 1:** bekajames@gmail.com / Apply@2021 (hehe_beka)
- **User 2:** blackaevin@gmail.com / Apply@2021 (yo_aevin)

## Test Environment

- Backend: `node index.js` (port 4000)
- Frontend: `cd client && npm run dev` (port 5173)
- Browser: Chrome Incognito (2 windows)
- Network simulation: Chrome DevTools → Network → Offline toggle

---

## 1. Messaging

| # | Scenario | Expected Result | Actual Result | Pass/Fail | Evidence |
|---|----------|-----------------|---------------|-----------|----------|
| 1.1 | Send message (User 1 → User 2) | Message appears in User 2's chat within 2s, no duplicates (C1-001 fix) | 4/4 messages appeared exactly once in both windows, correct order, no console errors | PASS | No duplicate WS frames observed |
| 1.2 | Duplicate send (rapid double-click send button) | Only 1 message delivered to recipient, dedup guard prevents second emit | Rapid sends (4 messages) all delivered once, no duplicates | PASS | Tested via rapid sequential sends |
| 1.3 | Offline send (toggle network off, send, toggle on) | Message queued via ack protocol (C4-001), delivered on reconnect, no loss | | | |
| 1.4 | Reconnect send (disconnect WiFi 5s, reconnect) | Socket reconnects, room rejoined (C1-003), new messages arrive without refresh | | | |
| 1.5 | Refresh during send (send then immediately F5) | Message either delivered (ack received) or not sent (no phantom delivery) | | | |
| 1.6 | Multi-tab send (open chat in 2 tabs, send from tab 1) | Message appears in tab 2 without refresh, no duplicate in tab 1 | | | |

---

## 2. Real-Time Infrastructure

| # | Scenario | Expected Result | Actual Result | Pass/Fail | Evidence |
|---|----------|-----------------|---------------|-----------|----------|
| 2.1 | Network disconnect (toggle offline in DevTools) | UI shows reconnecting state, no crash, events queued | | | |
| 2.2 | Network reconnect (toggle back online) | Socket reconnects, rooms rejoined (C1-003), missed messages fetched | | | |
| 2.3 | Token expiry (wait or manually expire JWT) | Socket re-authenticates with refreshed token (C4-005), no silent failures | | | |
| 2.4 | Forced token refresh (clear token, trigger re-auth) | New token issued, socket reconnects with valid auth, operations resume | | | |
| 2.5 | Rapid reconnect loop (toggle offline/online 5x in 10s) | Rate limiting prevents event storm (C4-004), system stabilizes, no crash | | | |

---

## 3. Calls

| # | Scenario | Expected Result | Actual Result | Pass/Fail | Evidence |
|---|----------|-----------------|---------------|-----------|----------|
| 3.1 | Double-click call button | Only 1 call initiated (C2-004 guard), button disabled during setup | | | |
| 3.2 | Simultaneous call initiation (both users call each other) | Glare detection (C2-008) resolves — one succeeds, other gets busy/merged | | | |
| 3.3 | Rapid call/end cycles (call, end, call, end × 5) | No orphaned connections, no memory leak (C2-006), clean state each cycle | | | |

---

## 4. Presence

| # | Scenario | Expected Result | Actual Result | Pass/Fail | Evidence |
|---|----------|-----------------|---------------|-----------|----------|
| 4.1 | Multiple tabs (open app in 3 tabs) | User shows online once, no presence timer stacking (C1-007) | | | |
| 4.2 | Browser sleep/wake (close laptop lid 30s, reopen) | Presence resumes correctly on wake, no false offline during sleep | | | |
| 4.3 | Reconnect after idle (leave tab idle 5 min) | Presence stays online (grace period not stacking), messages still arrive | | | |

---

## Verification Procedure

1. Start backend: `node index.js` — verify "Server running" + "MongoDB connected"
2. Start frontend: `cd client && npm run dev`
3. Open 2 Chrome Incognito windows → login as User 1 and User 2
4. Navigate to Chat (use Friends → Message flow)
5. Execute each scenario sequentially
6. Record actual behavior in "Actual Result" column
7. Check browser console (F12) for errors — note in "Evidence"
8. Mark Pass/Fail

---

## Results Summary

| Category | Tests | Passed | Failed | Confidence |
|----------|:-----:|:------:|:------:|:----------:|
| Messaging | 6 | — | — | —% |
| Real-Time | 5 | — | — | —% |
| Calls | 3 | — | — | —% |
| Presence | 3 | — | — | —% |
| **Total** | **17** | **—** | **—** | **—%** |

---

## Remaining Risks

_Fill after testing:_

1. —
2. —
3. —

---

## Recommended Sprint 2 Scope

_Fill based on failures and observations:_

| Priority | Issue | Rationale |
|----------|-------|-----------|
| — | — | — |

---

## Notes

- All testing in Incognito to avoid cached state
- Network disconnect simulated via DevTools (not actual WiFi toggle) for reproducibility
- Token expiry tested by reducing JWT TTL or manually clearing localStorage token
- "Evidence" column should contain: console output, network tab observations, or screenshots
- This report is verification-only. No code changes made.
