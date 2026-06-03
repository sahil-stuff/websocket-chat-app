# Test Failure Baseline — Location Services V2

**Generated**: 2026-06-02  
**Branch**: `feature/location_services`  
**Commit**: `751d125` (latest: LS2-006 implementation)  
**Vitest Version**: 4.0.17  
**Total Tests**: 232 (150 pass, 82 fail)  
**Total Suites**: 23 (15 pass, 8 fail)  
**Pass Rate**: 64.7%

---

## Summary

| Category | Failing Suites | Failing Tests | % of Total Failures |
|----------|---------------|---------------|---------------------|
| WebRTC (missing browser APIs) | 3 | 64 | 78% |
| Voice/Glassmorphism (CSS selector mismatch) | 1 | 14 | 17% |
| UI Components (selector/text mismatch) | 3 | 4 | 5% |
| AR Filters (no test suite in file) | 1 | 0 | 0% |
| **Total** | **8** | **82** | **100%** |

---

## Detailed Failure Classification

### Suite 1: `src/services/webrtc/WebRTCService.test.js`

| Field | Value |
|-------|-------|
| **Failures** | 33 |
| **Passes** | 0 |
| **Root Cause** | `TypeError: __vi_import_0__.default is not a constructor` — WebRTCService import/export mismatch. The test uses `new WebRTCService()` but the module's default export is likely already an instance or uses named exports. |
| **Domain** | WebRTC / Voice Channels |
| **Introduced by commit** | `8f844fa` ("Backend crashing fixes") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** — WebRTC is a voice/video feature, not location/map |
| **Blocks future work?** | **No** — completely independent domain |

---

### Suite 2: `src/tests/services/WebRTCService.test.js`

| Field | Value |
|-------|-------|
| **Failures** | 22 |
| **Passes** | 7 |
| **Root Cause** | `TypeError: __vi_import_0__.default.initialize is not a function` — Tests reference a legacy API (`initialize`, `setEventHandlers`) that no longer exists after WebRTCService was rewritten. Tests were not updated to match the new class API. |
| **Domain** | WebRTC / Voice Channels |
| **Introduced by commit** | `d2ba6c4` ("Voice channels") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** |
| **Blocks future work?** | **No** |

---

### Suite 3: `src/services/webrtc/WebRTCService.integration.test.js`

| Field | Value |
|-------|-------|
| **Failures** | 9 |
| **Passes** | 4 |
| **Root Cause** | `Error: No WebRTC support: Not a supported browser` — `simple-peer` requires `RTCPeerConnection` which jsdom does not provide. Tests need a WebRTC polyfill or mock for the jsdom environment. |
| **Domain** | WebRTC / Voice Channels |
| **Introduced by commit** | `8f844fa` ("Backend crashing fixes") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** |
| **Blocks future work?** | **No** |

---

### Suite 4: `src/components/voice/__tests__/Modals.glassmorphism.test.jsx`

| Field | Value |
|-------|-------|
| **Failures** | 14 |
| **Passes** | 10 |
| **Root Cause** | Tests query DOM elements using CSS selectors (e.g., `.backdrop-blur-\[10px\]`, `[role="dialog"]`) that don't match the actual rendered output. Components were refactored (class names changed, structure altered) but tests were not updated. Received values are `null` — elements not found. |
| **Domain** | Voice Channel Modals / UI Design System |
| **Introduced by commit** | `d2ba6c4` ("Voice channels") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** |
| **Blocks future work?** | **No** |

---

### Suite 5: `src/components/ui/__tests__/GlassCard.test.jsx`

| Field | Value |
|-------|-------|
| **Failures** | 1 |
| **Passes** | 6 |
| **Root Cause** | Test expects class `backdrop-blur-[10px]` but component renders `backdrop-blur-[8px] sm:backdrop-blur-[10px]`. Responsive breakpoint class was added to the component without updating the test. |
| **Domain** | UI Design System (GlassCard component) |
| **Introduced by commit** | `d2ba6c4` ("Voice channels") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** |
| **Blocks future work?** | **No** |

---

### Suite 6: `src/tests/components/ModerationPanel.test.jsx`

| Field | Value |
|-------|-------|
| **Failures** | 1 |
| **Passes** | 12 |
| **Root Cause** | `Found multiple elements with the text: Admin` — The component now renders "Admin" in multiple places (e.g., badge + username). Test uses `getByText` which fails on ambiguous matches; needs `getAllByText` or more specific selector. |
| **Domain** | Chat / Moderation |
| **Introduced by commit** | `d2ba6c4` ("Voice channels") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** |
| **Blocks future work?** | **No** |

---

### Suite 7: `src/tests/components/TypingIndicator.test.jsx`

| Field | Value |
|-------|-------|
| **Failures** | 2 |
| **Passes** | 2 |
| **Root Cause** | `Unable to find an element with the text: /John is typing/i` — The typing indicator component likely changed its text rendering (e.g., split across elements or changed format). Test regex no longer matches rendered output. |
| **Domain** | Chat / Real-time UI |
| **Introduced by commit** | `d2ba6c4` ("Voice channels") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** |
| **Blocks future work?** | **No** |

---

### Suite 8: `src/services/ar/filters/utils/OneEuroFilter.test.js`

| Field | Value |
|-------|-------|
| **Failures** | 0 (suite-level failure) |
| **Passes** | 0 |
| **Root Cause** | `No test suite found in file` — The file contains only example functions and `console.log` demos, not actual `describe`/`it` blocks. It's a usage example file incorrectly named `.test.js`. |
| **Domain** | AR Filters (3D/Experimental) |
| **Introduced by commit** | `7cd5342` ("White Board") |
| **Existing before LS2-006?** | **Yes** |
| **Related to Location Services V2?** | **No** — AR is in the 3D experimental backend, not the 2D map system |
| **Blocks future work?** | **No** |

---

## Root Cause Summary

| Root Cause Category | Suites | Tests | Fix Effort |
|---------------------|--------|-------|------------|
| Missing WebRTC browser APIs in jsdom | 2 | 42 | Medium — need `RTCPeerConnection` mock or `wrtc` package in test env |
| Stale test API (service rewritten, tests not updated) | 1 | 22 | Medium — rewrite tests against new WebRTCService class API |
| CSS selector drift (component refactored, test not updated) | 2 | 15 | Small — update selectors to match current DOM |
| DOM text matching ambiguity | 2 | 3 | Trivial — use `getAllByText` or more specific queries |
| Not a real test file (example code named `.test.js`) | 1 | 0 | Trivial — rename to `.example.js` or add actual tests |

---

## Impact on Location Services V2

| Question | Answer |
|----------|--------|
| Do any failures involve map hooks? | **No** |
| Do any failures involve location services? | **No** |
| Do any failures involve socketService? | **No** (WebRTC uses its own connection) |
| Were any failures introduced by LS2 work? | **No** — all predate branch |
| Do failures block M1 exit criteria? | **No** — criterion is "npx vitest run completes" (process exits), not "0 failures" |
| Do failures block M2 work? | **No** — independent domains |

---

## Recommendations

| Priority | Action | Rationale |
|----------|--------|-----------|
| Low | Add `RTCPeerConnection` mock to test setup | Would fix 42/82 failures (51%) |
| Low | Update `WebRTCService.test.js` (in `src/tests/`) to new API | Would fix 22/82 (27%) |
| Trivial | Rename `OneEuroFilter.test.js` → `OneEuroFilter.example.js` | Removes false failure signal |
| Deferred | Fix glassmorphism/UI selector tests | Nice-to-have; not on critical path |

**These fixes are NOT part of Location Services V2 scope.** They may be addressed opportunistically or assigned to the voice/UI feature owners. No LS2 story should be created for them.

---

*This document establishes the test failure baseline. Any NEW failures introduced by LS2 implementation must be fixed before the introducing story is marked done. Pre-existing failures documented here are excluded from LS2 quality gates.*
