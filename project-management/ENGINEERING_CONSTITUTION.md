# ENGINEERING CONSTITUTION

**Effective:** 2026-06-30  
**Status:** PERMANENT — This document is not subject to revision during Execution Mode.  
**Authority:** Supersedes all verbal instructions, planning documents, and agent defaults that conflict with these rules.

> [!IMPORTANT]
> The planning phase is **permanently closed**. This document governs all future work on this project. No new roadmaps, feature matrices, backlogs, architecture redesigns, or program inventories shall be created.

---

## SECTION 1 — MISSION

The project goal is no longer planning. Planning is complete.

The mission from this point forward is:

1. **Deliver working features** — not descriptions of working features.
2. **Preserve architectural integrity** — do not restructure what is not broken.
3. **Minimize regressions** — every change must be verified not to break existing behavior.
4. **Produce evidence-backed implementations** — no fix without a proven root cause.
5. **Maintain production quality** — every closed milestone must be in a shippable state.

The project has entered **Execution Mode**. All agents, contributors, and maintainers operate under this mode until explicitly declared otherwise by the Project Owner.

---

## SECTION 2 — DOCUMENT HIERARCHY (SOURCE OF TRUTH)

Documents are authoritative in the following order. A higher-ranked document always overrides a lower-ranked one in the event of conflict.

| Rank | Document | Role |
|------|----------|------|
| 1 | `project-management/PROGRAM_BASELINE_v1.md` | **Master milestone registry. Single source of truth for what is to be built, in what order, with what evidence.** |
| 2 | `project-management/FEATURE_STATUS_MATRIX.md` | Reference for current feature state. Read-only unless a Verification Report mandates an update. |
| 3 | `project-management/IMPLEMENTATION_BACKLOG.md` | Detailed milestone specifications. Superseded by PROGRAM_BASELINE_v1.md where they conflict. |
| 4 | `project-management/MILESTONE_TRACKER.md` | Live status tracking. Updated after every milestone closes. |

### Historical Reference Documents (Read-Only)

The following documents are historical references. They provide context but **must never override the Baseline**:

- `PROGRAM_VALIDATION_AUDIT.md`
- `IMPLEMENTATION_READINESS_REPORT.md`
- `PROGRAM_EXECUTIVE_SUMMARY.md`
- `IMPLEMENTATION_PROGRAM.md`
- `reports/C1_MESSAGING_SYSTEM_AUDIT.md`
- `reports/C2_VOICE_CALL_SYSTEM_AUDIT.md`
- `reports/C3_VIDEO_CALL_SYSTEM_AUDIT.md`
- `reports/C4_REALTIME_ARCHITECTURE_AUDIT.md`
- `reports/COMMUNICATION_SPRINT1_COMPLETION.md`
- `reports/PRESENCE_PIPELINE_INVESTIGATION.md`
- `reports/COMMUNICATION_P0_P1_EXECUTION_PLAN.md`

---

## SECTION 3 — ENGINEERING RULES

These rules are mandatory. There are no exceptions.

### 3.1 — Evidence Rules

| Rule | Requirement |
|------|------------|
| **E-01** | No implementation shall begin without a proven root cause classified as **Code Verified** or **Runtime Verified**. |
| **E-02** | A root cause classified as **Hypothesis** must not be implemented. It must first be elevated to **Code Verified** or **Runtime Verified** through investigation. |
| **E-03** | A root cause classified as **Unknown** must not proceed. It must return to investigation. |
| **E-04** | Every change must cite the specific file, line number, and audit or investigation document that justifies it. |
| **E-05** | No speculative fixes. A fix addresses exactly one proven root cause. |

### 3.2 — Scope Rules

| Rule | Requirement |
|------|------------|
| **S-01** | One milestone per implementation session. No combining unrelated milestones. |
| **S-02** | No multi-module implementations. A milestone that touches more than one feature module must be split before implementation begins. |
| **S-03** | No architectural rewrites unless the Project Owner explicitly approves a new milestone for that purpose. |
| **S-04** | No new features may be introduced during implementation of an existing milestone. |
| **S-05** | No milestone may be invented during implementation. If a new bug is discovered, it is logged in `MILESTONE_TRACKER.md` as a new proposed milestone and returned to investigation. |

### 3.3 — Build Rules

| Rule | Requirement |
|------|------------|
| **B-01** | `npm run build` must produce zero errors before any milestone is marked IMPLEMENTED. |
| **B-02** | If the build breaks during implementation, implementation stops. The cause is documented. The milestone remains OPEN. |
| **B-03** | Pre-existing test failures (34 suites documented in Sprint 1) are known infrastructure issues and do not constitute new regressions unless the count increases. |

### 3.4 — Documentation Rules (Permitted Going Forward)

Only the following document types may be created after this constitution takes effect:

| Permitted | Description |
|-----------|-------------|
| **Investigation Report** | Output of an INV-XX milestone. Ends with a classified finding. |
| **Implementation Plan** | Brief plan (< 1 page) produced before implementation of a complex milestone. |
| **Completion Report** | Named `reports/{MILESTONE_ID}_IMPLEMENTATION_REPORT.md`. Required for every closed milestone. |
| **Verification Report** | Named `reports/{MILESTONE_ID}_VERIFICATION_REPORT.md`. Required for every closed milestone. |
| **Tracker Update** | An edit to `MILESTONE_TRACKER.md` after milestone status changes. |
| **Baseline Amendment** | An edit to `PROGRAM_BASELINE_v1.md` when a milestone's evidence level, status, or scope changes based on new findings. |

**Permanently prohibited going forward:**
- New roadmaps
- New feature matrices
- New program inventories
- New architecture redesigns
- New backlog documents
- New sprint plans
- New executive summaries

---

## SECTION 4 — INVESTIGATION RULES

Every investigation milestone (INV-XX) must produce an Investigation Report that ends with exactly one classification:

| Classification | Meaning | Next Action |
|----------------|---------|-------------|
| **Runtime Verified** | Root cause confirmed by direct observation in a running system (logs, network traces, browser behavior, socket events). | Proceed to implementation. |
| **Code Verified** | Root cause confirmed by reading source code to the specific file and line. | Proceed to implementation. |
| **Hypothesis** | Likely cause identified but not confirmed by code or runtime. | Return to investigation. Must not be implemented. |
| **Unknown** | No pattern identified. Root cause not found. | Return to investigation with a different approach. |

### Investigation Report Structure

An Investigation Report must contain:

1. **Milestone ID and title**
2. **Investigation method** (code read, runtime test, log analysis)
3. **Findings** — specific files, line numbers, behaviors observed
4. **Classification** — exactly one of the four above
5. **Proposed fix** (if Code Verified or Runtime Verified) — specific file, line, and change
6. **Update to PROGRAM_BASELINE_v1.md** — new or updated milestone entry

---

## SECTION 5 — MILESTONE LIFECYCLE

Every milestone must follow this sequence without exception. No step may be skipped.

```
1. OBSERVATION
   └── A bug, broken feature, or missing behavior is identified.
       Source: PROGRAM_BASELINE_v1.md or a new investigation finding.

2. REPRODUCTION
   └── The problem can be consistently reproduced. (For code bugs,
       this means identifying the code path that causes the behavior.)

3. INVESTIGATION
   └── Root cause analysis. Output: one of the four classifications.

4. ROOT CAUSE
   └── File + line + behavior documented in Investigation Report or
       referenced from an existing audit report.

5. IMPLEMENTATION PLAN
   └── For simple milestones (< 1 hour): brief note in the Completion Report.
       For complex milestones (> 2 hours): a separate Implementation Plan document.

6. IMPLEMENTATION
   └── Code is modified. Scope is limited to the milestone only.

7. BUILD VERIFICATION
   └── `npm run build` runs with zero errors.

8. RUNTIME VERIFICATION
   └── Acceptance criteria from PROGRAM_BASELINE_v1.md are tested manually.

9. DOCUMENTATION UPDATE
   └── Completion Report + Verification Report generated.
       MILESTONE_TRACKER.md updated.
       PROGRAM_BASELINE_v1.md updated if baseline information changed.

10. CLOSE MILESTONE
    └── Status set to CLOSED. Milestone may not be reopened unless a
        regression is discovered.
```

---

## SECTION 6 — CODE REVIEW RULES

Every implementation must be self-documented in its Completion Report. The report must answer all of the following:

| Question | Requirement |
|----------|------------|
| **What changed?** | List of every file modified with a summary of changes. |
| **Why?** | Reference to the milestone ID and the root cause finding (file + line). |
| **What evidence supported the change?** | Cite the audit report, investigation report, or specific code inspection. |
| **Risk level?** | Low / Medium / High — with justification. |
| **Rollback strategy?** | What must be reverted if this change causes a regression. |
| **Build verified?** | `npm run build` output — pass or fail. |
| **Runtime verified?** | Each acceptance criterion: PASS or FAIL. |
| **Regression risk?** | What existing features could be affected. How they were tested. |

A Completion Report that does not answer all eight questions is incomplete. An incomplete milestone may not be closed.

---

## SECTION 7 — RUNTIME VERIFICATION RULES

A milestone is not verified until all of the following are true:

| Check | Requirement |
|-------|------------|
| **Build passes** | `npm run build` — zero errors. |
| **Manual runtime test** | The acceptance criteria from PROGRAM_BASELINE_v1.md are tested in a running application (browser or Postman). |
| **Console verification** | Browser DevTools console shows no new errors introduced by the change. |
| **Socket/API verification** | For any milestone touching WebSocket handlers or REST endpoints: the socket event or API endpoint is exercised and the response is correct. |
| **Regression check** | At least one adjacent feature is tested to confirm no regression. |
| **Tracker updated** | `MILESTONE_TRACKER.md` status column set to VERIFIED. |
| **Baseline updated** | If the milestone's findings revealed new issues or corrected information, `PROGRAM_BASELINE_v1.md` is amended. |

---

## SECTION 8 — ROLES AND RESPONSIBILITIES

### Antigravity (This AI)

**Role: Engineering Investigator and Program Auditor**

| Responsible For | Not Responsible For |
|-----------------|---------------------|
| Root-cause analysis | Writing application code |
| Code audits | Designing new features |
| Runtime investigations | Restructuring the program |
| Evidence collection and classification | Making product decisions |
| Producing Investigation Reports | Implementing milestones |
| Identifying contradictions in program documents | |
| Maintaining the PROGRAM_BASELINE_v1.md | |
| Verifying milestone acceptance criteria | |

**Antigravity must** call out when a milestone's root cause is unproven before implementation begins.  
**Antigravity must not** implement code changes in response to user requests unless explicitly authorized to act as implementer.

---

### Gemini Code Assist

**Role: Implementation Engineer**

| Responsible For | Not Responsible For |
|-----------------|---------------------|
| Executing one approved milestone at a time | Selecting which milestone to implement |
| Modifying source code per the approved Implementation Plan | Redesigning architecture |
| Running `npm run build` | Opening new milestones |
| Producing Completion Reports | Planning or backlog work |
| Producing Verification Reports | |
| Updating MILESTONE_TRACKER.md | |

**Gemini Code Assist must** implement exactly what the milestone specifies.  
**Gemini Code Assist must not** extend scope, add adjacent fixes, or redesign patterns not explicitly in the milestone.

---

### QA Engineer (Human or Automated)

| Responsible For |
|-----------------|
| Manual acceptance testing against PROGRAM_BASELINE_v1.md criteria |
| Regression testing of adjacent features |
| Authoring Verification Reports if not produced by the implementation agent |
| Flagging failed acceptance criteria |

---

### Project Owner

| Responsible For |
|-----------------|
| Milestone prioritization (reordering Wave sequences) |
| Product acceptance of completed milestones |
| Approving architectural changes (if a milestone proposes one) |
| Declaring Execution Mode changes (pause, resume, scope change) |

---

## SECTION 9 — DEFINITION OF DONE

A milestone is **COMPLETE** only when ALL of the following are true:

| Condition | Verified By |
|-----------|------------|
| Root cause proven (Code Verified or Runtime Verified) | Investigation Report or audit reference |
| Implementation completed within milestone scope | Completion Report — files + lines |
| `npm run build` passes with zero errors | Build output in Completion Report |
| All acceptance criteria pass | Verification Report — PASS for each criterion |
| No new console errors introduced | Console screenshot or log in Verification Report |
| Adjacent features regression-tested | Verification Report |
| `MILESTONE_TRACKER.md` updated to CLOSED | Tracker record |
| Completion Report generated | `reports/{ID}_IMPLEMENTATION_REPORT.md` |
| Verification Report generated | `reports/{ID}_VERIFICATION_REPORT.md` |
| No known blocker remains | Explicitly stated in Verification Report |

**If any condition is false, the milestone status is OPEN. It may not be declared closed.**

---

## SECTION 10 — FINAL DECLARATION

> **The planning phase of this project is permanently closed.**

The program is defined. The evidence is documented. The milestones are specified. The priorities are set.

From this point forward, all work on this project consists of exactly four actions:

| Action | Description |
|--------|-------------|
| **INVESTIGATE** | Run an INV-XX milestone. Produce an Investigation Report. Classify the finding. |
| **IMPLEMENT** | Execute one milestone from PROGRAM_BASELINE_v1.md. Produce Completion Report. |
| **VERIFY** | Test a completed milestone against its acceptance criteria. Produce Verification Report. |
| **CLOSE** | Mark the milestone CLOSED in MILESTONE_TRACKER.md after all Definition of Done conditions are met. |

No other category of work exists. If a requested activity does not fit one of these four actions, it is not permitted in Execution Mode.

---

**The project has entered Execution Mode.**

*ENGINEERING_CONSTITUTION.md — Effective 2026-06-30 — No expiry.*
