# Communication Program Memory

**Last Updated:** 2026-06-08

---

## Sprint 1 — Completed

### What Was Done
- Fixed 11 issues across 9 files (4 P0 Critical, 7 P1 High)
- Security: Authorization bypass closed (C1-005)
- Reliability: Message ack protocol, dedup, reconnection room rejoin
- Performance: Per-event rate limiting, network listener cleanup
- Calls: Double-click guard, glare detection extended

### Key Decisions
- Message ack uses Socket.IO built-in callback (not custom protocol)
- Pending messages stored in-memory array (not localStorage) — acceptable for MVP
- Token re-validation every 15 minutes (balances security vs DB load)
- Per-event rate limits chosen conservatively (won't affect normal usage)
- Message sort uses full array sort (not insertion) — acceptable for per-chat arrays < 100 msgs

### What Was Found Already Fixed
- C2-009 (Duration timer) — code already only starts on `callStatus === 'connected'`
- C3-006 (Screen share stop) — `track.onended` already attached

### Test Infrastructure Issues
- ESLint config broken (v10 expects `eslint.config.js`, project has `.eslintrc`)
- 34/41 test suites fail due to import path issues (`../../index` not found)
- Only focused websocket tests reliable: `npx jest src/tests/websocket/chatHandlers.test.js`

### Build Commands
- Backend: No compile step (Node.js); test with `npx jest <path>`
- Frontend: `npm run build` (from root = `cd client && npm install --legacy-peer-deps && npm run build`)

---

## What's Next (Sprint 2 — NOT started)

Priority issues for next sprint:
- C1-002: Unread count drift (depends on C1-001 dedup being done ✅)
- C1-004: Event listener accumulation on reconnect
- C2-002: Ring timer cleanup on disconnect
- C2-003: Accept/reject race condition
- C3-001: MediaStream cleanup on abnormal end
- C4-007: Heartbeat failure detection

Requires explicit user approval to proceed.
