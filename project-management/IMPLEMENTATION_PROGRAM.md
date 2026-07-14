# IMPLEMENTATION PROGRAM

**Program:** WebSocket App — Consolidated Engineering Program  
**Generated:** 2026-06-29  
**Consuming Agent:** Gemini Code Assist  
**Rule:** Execute one milestone at a time. Do not advance until acceptance criteria are verified.

---

## Program Summary

| Metric | Value |
|--------|-------|
| Total P0 Milestones | 21 |
| Total P1 Milestones | 17 |
| Total P2 Milestones | 6 |
| Estimated P0 Active Work | 18–25 hours |
| Estimated P1 Active Work | 22–30 hours |
| Estimated P2 Active Work | 15–25 days |
| Sprint 1 Already Closed | 11 issues (do not re-implement) |

---

## Dependency Map

```
SOCKET LIFECYCLE (F-01)
    │
    ├──→ GLOBAL PRESENCE FIX (P-01)
    │       └──→ PRESENCE WRITE PROTECTION (P-02)
    │
    ├──→ STATE RECONCILIATION (F-02)
    │
    └──→ EVENT LISTENER ACCUMULATION (C1-B)

DEAD SOCKET DETECTION (F-03)   [independent]

RING TIMER CLEANUP (V-01)      [independent]
    └──→ ACCEPT/REJECT RACE (V-02)
              └──→ ICE/TURN (V-03)

TAB CLOSE CLEANUP (V-04) ──┐
                            ├──→ Combined beforeunload handler
MEDIASTREAM ZOMBIE (VC-01)──┘

UNREAD COUNT (C1-A)           ← depends on C1-001 (done)
DELETE/REACT BROADCAST (C1-E) [independent]
TYPING INDICATOR (C1-C)       [independent]
READ RECEIPT QUEUE (C1-D)     ← benefits from F-02

FRIEND CONTROLLER (FR-01)
    └──→ REMOVE FRIEND ROUTE (FR-02)

MEETING PAGE CRASH (M-01)     [independent]
MEETING ACCESS CODE (M-02)    [independent]
MEETINGS API DUPE (M-03)      [independent]

POST PRIVACY (DI-01)          [independent]
STORY PRIVACY (DI-03)         [independent]
COMMENT UNLIKE (DI-02)        [independent]

BLOCKED PROFILE (S-01)        [independent]
PRIVACY SETTINGS ROUTES (PS-01) [independent]
LOCATION PERMISSIONS (PS-02)  [independent]

SCREEN SHARE (VC-02)          [independent]
VIDEO REF RACE (VC-04)        [independent]
CAMERA PERMISSION (VC-05)     [independent]

WEBRTC STATS (C2-007)
    └──→ ADAPTIVE QUALITY (VC-03)

VOICECALL CRASH (V-05)        [independent — 15 minutes]
CALL ERROR HANDLING (V-06)    [independent]
SOUND FILES (V-07)            [independent]
RECONNECTS REF (V-05)         [independent]

RATE LIMIT FEEDBACK (RT-03)   [independent]
SOCKET ISOLATION (RT-01)      ← after C4-004 (done)
CIRCUIT BREAKER (RT-02)       ← after F-01

LIGHTHOUSE ≥90 (L-02)         [independent of communication fixes]
ACCESSIBILITY (L-01)          [independent of communication fixes]
3D FEATURE FLAG (L-03)        [independent]
```

---

## Execution Order

### WAVE 1: Zero-Effort Crash Fixes (Do First — < 2 hours total)

These are trivially small but high-impact. Fix immediately before anything else.

| Order | Milestone | Why First | Estimated Time |
|-------|-----------|-----------|----------------|
| 1 | **V-05** — VoiceCall ReferenceError | Crashes UI; 1 line fix | 15 min |
| 2 | **M-01** — Meeting page crash | Crashes entire page; 1 line fix | 15 min |
| 3 | **FR-03** — Friend decline enum | Validation error; 5 char fix | 5 min |
| 4 | **DI-01** — Post privacy field | Data integrity; 1 word fix | 5 min |
| 5 | **DI-03** — Story privacy field | Data integrity; 1 word fix | 5 min |
| 6 | **DI-02** — Comment unlike ObjectId | Logic bug; 2 line fix | 5 min |
| 7 | **PS-01** — Privacy settings endpoints | 404 page; 2 string fixes | 15 min |
| 8 | **C1-E** — Delete/react chatId missing | Real-time broken; 2 return statement fixes | 30 min |

**Wave 1 Total: ~1.5 hours. All root causes proven. All independent.**

---

### WAVE 2: Foundation — Socket Lifecycle (Must Precede Dependent Fixes)

| Order | Milestone | Why | Estimated Time |
|-------|-----------|-----|----------------|
| 9 | **F-01** — Socket lifecycle & presence architecture | Unblocks P-01, F-02, C1-B | 3 hours |
| 10 | **P-01** — Global presence fix | Depends on F-01 | 1.5 hours |
| 11 | **F-02** — State reconciliation after disconnect | Depends on F-01 | 3 hours |
| 12 | **F-03** — Dead socket detection | Independent; strengthens F-02 | 1 hour |

**Wave 2 Total: ~8.5 hours. Serial due to F-01 dependency.**

---

### WAVE 3: Call Stability (Serial — V-01 → V-02 → V-03)

| Order | Milestone | Why | Estimated Time |
|-------|-----------|-----|----------------|
| 13 | **V-01** — Ring timer cleanup | Prerequisite for clean state | 1 hour |
| 14 | **V-02** — Accept/reject race | Depends on clean state from V-01 | 1 hour |
| 15 | **V-04 + VC-01** — Tab close + MediaStream | Share beforeunload handler | 1.5 hours |
| 16 | **V-03** — ICE failure detection + TURN | Depends on V-02; biggest UX impact | 4 hours |

**Wave 3 Total: ~7.5 hours. Serial within wave.**

---

### WAVE 4: Messaging Reliability (Parallel-Eligible)

| Milestone | Depends On | Estimated Time |
|-----------|-----------|----------------|
| **C1-A** — Unread count drift | None (C1-001 already done) | 1 hour |
| **C1-B** — Event listener accumulation | F-01 complete | 2 hours |
| **C1-C** — Typing indicator stuck | None | 2 hours |
| **C1-D** — Read receipt queuing | F-02 complete | 2 hours |
| **C1-F** — Chat join failure UI | None | 1 hour |

**Wave 4 Total: ~8 hours. Most can be parallelized.**

---

### WAVE 5: Presence Polish + Friend System

| Milestone | Depends On | Estimated Time |
|-----------|-----------|----------------|
| **P-02** — Presence write protection | P-01 | 1 hour |
| **FR-01** — friendController refactor | None | 2 hours |
| **FR-02** — /friends/remove route | FR-01 | 30 min |
| **FR-04** — /friends/suggestions route | FR-01 | 1–3 hours |
| **S-01** — Blocked users profile fix | None | 30 min |
| **PS-02** — Location permissions decision | None | 30 min or 4 hours |

**Wave 5 Total: ~6–10 hours.**

---

### WAVE 6: Video Call Quality

| Milestone | Depends On | Estimated Time |
|-----------|-----------|----------------|
| **VC-02** — Screen share replaceTrack | None | 1 hour |
| **VC-04** — Video element ref race | None | 1 hour |
| **VC-05** — Camera permission pre-check | None | 2 hours |
| **C2-007** — WebRTC stats wiring | None | 3 hours |
| **VC-03** — Adaptive quality | C2-007 complete | 3 hours |
| **VC-06** — Mobile controls | None | 30 min |

**Wave 6 Total: ~10.5 hours.**

---

### WAVE 7: Meetings + Infrastructure + Call Polish

| Milestone | Depends On | Estimated Time |
|-----------|-----------|----------------|
| **M-02** — Meeting access code | None | 15 min |
| **M-03** — meetingsAPI duplicate methods | None | 30 min |
| **V-06** — Call signaling error handling | None | 1 hour |
| **V-07** — Missing sound files | None | 30 min |
| **RT-03** — Rate limit error feedback | None | 1 hour |
| **RT-01** — Socket feature isolation | C4-004 done | 4 hours |
| **RT-02** — Circuit breaker | F-01 complete | 2 hours |

**Wave 7 Total: ~9 hours.**

---

### WAVE 8: Location GA + Enhancement

| Milestone | Depends On | Estimated Time |
|-----------|-----------|----------------|
| **L-02** — Lighthouse ≥90 | None | 1–2 days |
| **L-01** — Accessibility | None | 3–5 days |
| **L-03** — 3D feature flag | None | 4–8 hours |
| **L-04** — Lighthouse CI | L-02 | 1–2 days |

**Wave 8 Total: ~5–10 days.**

---

## Milestone Implementation Contract

Every milestone implementation by Gemini Code Assist must produce:

### 1. Implementation Report
Named: `reports/{MILESTONE_ID}_IMPLEMENTATION_REPORT.md`  
Contains:
- Files modified (with line ranges)
- Changes made
- Build status (`npm run build` output)
- Test results (if applicable)

### 2. Verification Report
Named: `reports/{MILESTONE_ID}_VERIFICATION_REPORT.md`  
Contains:
- Acceptance criteria: PASS / FAIL for each criterion
- Method of verification (manual steps, test output, or code inspection)
- Any regressions discovered

### 3. MILESTONE_TRACKER.md Update
Update the row for the completed milestone:
- `Implementation Complete` → YES
- `Runtime Verified` → YES (after verification)
- `Status` → VERIFIED or CLOSED

---

## Quality Gates

| Gate | Requirement |
|------|------------|
| No implementation without proven root cause | Check MILESTONE_TRACKER.md: `Root Cause Proven = YES` |
| No mixing unrelated systems | One milestone = one objective |
| Build must pass | `npm run build` 0 errors before closing any milestone |
| No speculative fixes | Every change must trace to a specific file + line in evidence |
| Acceptance criteria must all pass | No partial acceptance |

---

## What Is Already Done (Do Not Re-Implement)

From Sprint 1 Completion Report (`COMMUNICATION_SPRINT1_COMPLETION.md`):

| ID | Title |
|----|-------|
| C1-001 | Duplicate message delivery |
| C1-003 | Socket reconnection room rejoin |
| C1-005 | Socket authorization bypass |
| C1-007 | Presence timer stacking |
| C1-008 | Message ordering |
| C2-004 | Double-click multiple calls |
| C2-006 | Network listener cleanup leak |
| C2-008 | Glare detection coverage |
| C4-001 | Message acknowledgment protocol |
| C4-004 | Event flood protection |
| C4-005 | JWT token expiry handling |

From Location Services V2 Program:
- M1 (100% complete), M2 (86% complete), location marker pipeline, routing, geocoding, privacy, Lighthouse 86-87

---

*This program was synthesized from: C1-C4 system audits, COMMUNICATION_MASTER_TRACKER.md, COMMUNICATION_SPRINT1_COMPLETION.md, issues_to_fix.md, RUNTIME_REALITY_AUDIT.md, MILESTONE_BURNDOWN_ANALYSIS.md, PRESENCE_PIPELINE_INVESTIGATION.md, FEATURE_STATUS_MATRIX.md, IMPLEMENTATION_BACKLOG.md*
