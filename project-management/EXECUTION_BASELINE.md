# Execution Baseline Report — Location Services V2

**Generated**: 2026-06-02  
**Branch**: `feature/location_services`  
**Commit**: `751d125`  
**Phase**: Phase 0 — Governance & Baseline  
**Status**: Ready for Implementation

---

## 1. Current Milestone

| Field | Value |
|-------|-------|
| **Milestone** | M1 — Baseline & Audit |
| **Phase** | Phase 0 — Governance & Baseline |
| **Entry criteria** | All governance docs complete ✅ |
| **Exit criteria** | 5 items (1 checked: Lighthouse baseline) |
| **Remaining** | 4 of 5 M1 exit criteria unchecked |

---

## 2. Current Task (Next to Execute)

| Field | Value |
|-------|-------|
| **Story ID** | LS2-006 |
| **Title** | Set up Vitest test harness for map hooks |
| **Priority** | P0 |
| **Effort** | M (0.5–2 days) |
| **Milestone task** | M1-02 |
| **Critical path** | YES — entry point for entire execution chain |
| **Dependencies** | None |

**Acceptance criteria**:
1. vitest.config.js handles JSX and path aliases
2. socketService mock (emit, on, off, connect, disconnect)
3. API service mock with configurable responses
4. localStorage mock for persistence tests
5. navigator.geolocation mock
6. At least one placeholder test passes
7. `npx vitest run` completes without errors

---

## 3. Total Stories

| Metric | Count |
|--------|-------|
| Total stories | 55 |
| Done | 5 |
| Pending | 50 |
| In progress | 0 |
| Blocked | 0 |

**By priority**:
| Priority | Count | Description |
|----------|-------|-------------|
| P0 | 13 | Critical — blocks release or milestone |
| P1 | 33 | High — required for phase completion |
| P2 | 9 | Medium — important but not phase-blocking |
| P3 | 0 | — |

**By phase**:
| Phase | Stories | Focus |
|-------|---------|-------|
| Phase 0 | 9 | Governance & Baseline |
| Phase 1 | 23 | Foundation & Consolidation |
| Phase 2 | 16 | Requirements Completion |
| Phase 3 | 5 | Performance & Quality Gate |
| Phase 4 | 6 | 3D & GA |

---

## 4. Total Milestones

| Milestone | Name | Tasks | Subtasks | Estimated Duration | Status |
|-----------|------|-------|----------|-------------------|--------|
| M1 | Baseline & Audit | 5 | 28 | 5–7 days | 🟡 In Progress (1/5 exit criteria done) |
| M2 | Foundation Solid | 14 | 73 | 15–20 days | ⬜ Not Started |
| M3 | Requirements Complete | 9 | 48 | 15–20 days | ⬜ Not Started |
| M4 | Performance & Quality Gate | 5 | 23 | 5–7 days | ⬜ Not Started |
| M5 | GA | 5 | 17 | 5–7 days + 14-day monitoring | ⬜ Not Started |
| **Total** | | **38** | **189** | **45–60 days + monitoring** | |

---

## 5. Critical Path

```
M1-02 (Vitest test harness)         ← YOU ARE HERE
  └──► M2-01 (Fix useMemo bug, PF-01)
        ├──► M2-06 (Adaptive radius)
        │     └──► M2-07 (Marker rendering pipeline)
        │           └──► M2-08 (WS viewport filter)
        └──► M2-14 (Route code splitting, PF-09) [PARALLEL]
              └──► M3-05 (Performance audit — Lighthouse ≥ 90)
                    └──► M4-01 (Lighthouse stabilisation — 3 consecutive ≥ 90)
                          └──► M5-04 (14-day stability monitoring)
```

**Minimum path to GA**: ~50 working days + 14-day monitoring = ~64 days  
**Parallel tracks available**: Streams B (legacy), C (CI/perf), D (testing) can run alongside Stream A

---

## 6. Open Risks

| ID | Risk | Severity | Status | Mitigation |
|----|------|----------|--------|-----------|
| R1 | Legacy file removal breaks undocumented usages | High | 🟡 Watch | Import audit complete; migration required first |
| R2 | WebSocket reconnect regression | High | 🟡 Watch | Integration tests required before hook changes |
| R3 | 3D bundle size creep into 2D | Medium | 🟢 Low | Vite manualChunks verified — three-vendor separate |
| R4 | Lighthouse misses 90 after feature additions | High | 🔴 Confirmed | Baseline = 55; delta = -35; ACR-001 (LS2-012) addresses root cause |
| R5 | Ghost mode race condition (HTTP vs UI) | Medium | 🟡 Watch | ACR-002: HTTP response is inherent ack; simpler fix |
| R6 | useMemo bug causes performance regression | High | 🔴 Confirmed | TD-01: LS2-010 (PF-01 fix) is first M2 task |
| R7 | API keys exposed in .env | Medium | 🟡 Watch | MapTiler/Foursquare/ORS keys unused; review before prod |
| R8 | Dual backend confusion | Medium | 🟢 Mitigated | AR-06: main backend declared authoritative |

**Summary**: 2 confirmed (R4, R6), 4 watching, 2 mitigated/low

---

## 7. Deferred Items (14 total)

| ID | Item | Revisit Gate | Originally From |
|----|------|-------------|-----------------|
| AR-02 | Zustand migration for map state | Post-GA if hooks unmaintainable | ARCHITECTURE_RECOMMENDATIONS |
| AR-05 | TypeScript migration for hooks | When team has TS experience | ARCHITECTURE_RECOMMENDATIONS |
| PF-05 | Tile prefetch on pan direction | Post-GA if tile load is bottleneck | ARCHITECTURE_RECOMMENDATIONS |
| PF-08 | Virtual marker list for >1000 | Post-GA if counts exceed 1000 | ARCHITECTURE_RECOMMENDATIONS |
| SC-02 | Web Worker for clustering | Post-GA if clustering > 16ms at 500 markers | ARCHITECTURE_RECOMMENDATIONS |
| SC-04 | Server-side viewport filtering | Backend team capacity available | ARCHITECTURE_RECOMMENDATIONS |
| SC-05 | Connection quality adaptive updates | Post-GA if mobile users report issues | ARCHITECTURE_RECOMMENDATIONS |
| SC-06 | Background tab throttling | Post-GA optimisation | ARCHITECTURE_RECOMMENDATIONS |
| MF-01 | Unified /api/v2/map endpoint | Backend team capacity + versioning | ARCHITECTURE_RECOMMENDATIONS |
| MF-02 | Service Worker for map assets | Post-GA if repeat-visit perf is poor | ARCHITECTURE_RECOMMENDATIONS |
| UX-01 | Map style themes (dark/satellite/terrain) | Post-GA, product decision | ARCHITECTURE_RECOMMENDATIONS |
| UX-02 | Marker animation library | Post-GA if static markers get negative feedback | ARCHITECTURE_RECOMMENDATIONS |
| UX-04 | Keyboard shortcut overlay panel | Post-GA accessibility enhancement | ARCHITECTURE_RECOMMENDATIONS |
| UX-06 | Onboarding tour for new users | Post-GA, product decision | ARCHITECTURE_RECOMMENDATIONS |

---

## 8. Out-of-Scope Items (Summary)

**Full list**: `architecture/OUT_OF_SCOPE.md`

**Categories**:
| Category | Count | Examples |
|----------|-------|----------|
| Features | 25 | Offline maps, ML route prediction, fleet management, AR navigation, turn-by-turn |
| Architecture/Infrastructure | 15 | Mapbox migration, GraphQL, microservices, SSR, native mobile, WebAssembly |
| Process/Tooling | 7 | Sentry, LaunchDarkly, A/B testing, load testing infra |

**Governing rule**: If it appears in OUT_OF_SCOPE.md, do not implement it, suggest it, or create stories for it without explicit human operator override.

---

## 9. Current Completion Percentage

| Metric | Value |
|--------|-------|
| **Stories completed** | 9 / 66 = **13.6%** |
| **M1 exit criteria met** | 5 / 5 = **100% ✅ M1 COMPLETE** |
| **Phase 0 tasks done** | 12 / 12 = **100%** |
| **Overall programme** | Phase 1 of 4 = **~10% through execution** |
| **Governance/planning** | 100% complete |

**Done stories**:
1. LS2-001 — Program governance documents
2. LS2-002 — Governing specification (12 sections)
3. LS2-003 — Repository operating system (copilot-instructions)
4. LS2-004 — M0 Full-stack audit (8 domains)
5. LS2-005 — Baseline Lighthouse run
6. LS2-006 — Set up Vitest test harness for map hooks
7. LS2-007 — Privacy enforcement audit
8. LS2-008 — Requirements gap matrix (20 requirements)
9. LS2-009 — Bundle isolation verification (Three.js)

---

## 10. Expected M1 Deliverables

| # | Deliverable | Story | Artifact | Status |
|---|-------------|-------|----------|--------|
| D1 | Lighthouse baseline scores | LS2-005 | MASTER_TRACKER.md (Lighthouse section) | ✅ Done |
| D2 | Vitest + mock infrastructure | LS2-006 | `client/src/__tests__/`, `vitest.config.js`, mocks | ✅ Done |
| D3 | Privacy enforcement audit | LS2-007 | MASTER_TRACKER.md (findings with file:line refs) | ✅ Done |
| D4 | Requirements gap matrix (20 reqs) | LS2-008 | MASTER_TRACKER.md Phase 2 table (no "unverified") | ✅ Done |
| D5 | Bundle isolation verification | LS2-009/LS2-051 | MASTER_TRACKER.md (chunk sizes documented) | ✅ Done |

**M1 exit criteria**:
- [x] Lighthouse baseline recorded with commit hash
- [x] Vitest harness operational (`npx vitest run` passes)
- [x] Privacy audit complete (ghost mode + dating blur paths traced)
- [x] All 20 requirements have definitive status (not "unverified")
- [x] Three.js bundle isolation confirmed with chunk sizes

**Estimated time to M1 completion**: 4–6 working days from implementation start

---

## Execution Readiness Checklist

| Item | Status |
|------|--------|
| Governing specification complete | ✅ |
| Architecture decisions recorded | ✅ |
| Architecture document complete | ✅ |
| Out-of-scope boundary defined | ✅ |
| Milestone plans with acceptance criteria | ✅ |
| Backlog populated with traceability | ✅ |
| Must-do validation items resolved (ACR-001, 002, 003) | ✅ |
| Critical path identified | ✅ |
| Risks registered with mitigations | ✅ |
| Boot sequence for all agents defined | ✅ |

**Verdict: All prerequisites met. Implementation may begin.**

---

*This report establishes the measurement baseline for the Location Services V2 programme. All future progress is measured against these numbers. This file should be referenced at milestone gates to assess schedule health.*
