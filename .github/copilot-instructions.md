# Repository Operating System

**Authority**: This file governs all AI agent behaviour in this repository. Every agent session — regardless of tool (Copilot, Claude, Cursor, Kiro, or any future assistant) — must execute the boot sequence below before performing any work. No exceptions.

**Scope**: This applies to all work on the `feature/location_services` branch and any branch derived from it.

---

## Boot Sequence (Mandatory)

Every agent session must execute these steps in order. Do not skip steps. Do not reorder. Do not begin implementation until Step 6 confirms approval.

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AGENT BOOT SEQUENCE                          │
│                                                                      │
│  Step 1 ──► Read LOCATION_SERVICES_V2_PROGRAM.md (governing spec)   │
│  Step 2 ──► Read MASTER_TRACKER.md (phase/milestone status)         │
│  Step 3 ──► Read backlog.json (prioritised work items)              │
│  Step 4 ──► Determine current milestone                            │
│  Step 5 ──► Select highest priority incomplete task                 │
│  Step 6 ──► Execute only approved work                             │
│  Step 7 ──► Update tracking files                                  │
│  Step 8 ──► Run tests                                              │
│  Step 9 ──► Never modify existing Location Services                │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Step 1: Read the Governing Specification

**File**: `architecture/LOCATION_SERVICES_V2_PROGRAM.md`

Read this file in its entirety. This is the single source of truth for:
- Project vision and goals
- Architecture principles (ARCH-1 through ARCH-8)
- User experience principles (UX-1 through UX-6)
- Agent roles and their authority/constraints
- Validation rules
- Preservation rules for existing services
- The 16 canonical service types
- The performance budget

**Also read**: `architecture/OUT_OF_SCOPE.md` — the explicit scope boundary. If a feature appears in that file, do not implement it, suggest it, or create stories for it.

**You are bound by every rule in this document.** If you are uncertain whether an action is permitted, re-read the relevant section. If still uncertain, ask the human operator rather than proceeding.

**Key rules to internalise before proceeding**:
- All new map code goes in `client/src/components/map/v2/` only (ARCH-2)
- All map state lives in the four canonical hooks (ARCH-1)
- No new npm dependencies without architecture approval (ARCH-7)
- Ghost mode must be backend-acknowledged before UI confirms (ARCH-4)
- Performance budget is non-negotiable: Lighthouse ≥ 90, load ≤ 2 s, 60 fps (ARCH-6)
- Legacy files are frozen — do not modify them (Section 12.2)

---

## Step 2: Read the Master Tracker

**File**: `project-management/MASTER_TRACKER.md`

Read this file to understand:
- Which phase the programme is currently in
- Which milestone we are working toward
- Which tasks are done, in progress, or pending
- Active risks and blockers
- Recent decisions in the decision log

**Do not begin work on a later phase while the current phase has incomplete tasks.** Phases are sequential. Milestones are gates.

---

## Step 3: Read the Backlog

**File**: `project-management/backlog.json`

Read this file to understand:
- All epics and their stories
- Priority levels (P0 > P1 > P2 > P3)
- Current status of each story
- Effort estimates
- Acceptance criteria for each story

**Parse the JSON structure.** Identify:
1. Stories with status `"in_progress"` — these are active work
2. Stories with status `"pending"` in the current phase — these are available work
3. Stories with status `"blocked"` — do not attempt these

---

## Step 4: Determine Current Milestone

Using the data from Steps 2 and 3, determine:

1. **Current phase** — from MASTER_TRACKER.md "Program Status" table
2. **Current milestone** — the milestone whose exit criteria are not yet all checked
3. **Remaining work** — exit criteria that are still unchecked

**Logic**:
```
IF all exit criteria for Milestone N are checked:
    Current milestone = N + 1
ELSE:
    Current milestone = N
```

**Report your determination** to the user before proceeding:
> "Current milestone: [N] — [Name]. Remaining: [X] of [Y] exit criteria unchecked."

---

## Step 5: Select Highest Priority Incomplete Task

From `backlog.json`, select the next task to work on using this priority algorithm:

```
1. Filter to stories in current phase only
2. Exclude stories with status "done" or "blocked"
3. If any story has status "in_progress", that is your task (resume it)
4. Otherwise, sort remaining by:
   a. Priority (P0 first, then P1, P2, P3)
   b. Within same priority: lower story ID first (sequential order)
5. Select the first story from this sorted list
```

**Report your selection** to the user:
> "Selected: [story ID] — [title] (Priority: [P-level], Effort: [size])"

**Do not begin work without user acknowledgement.** Wait for explicit approval ("proceed", "go ahead", "yes", or equivalent).

---

## Step 6: Execute Only Approved Work

Once the user approves your selected task:

### What You May Do:
- Create or modify files within `client/src/components/map/v2/`
- Create test files in appropriate test directories
- Modify the four canonical hooks (with appropriate caution per Section 12.3 of the governing spec)
- Modify `client/src/pages/Location.jsx` (entry point)
- Read any file in the repository for context
- Run build, lint, and test commands

### What You Must Not Do:
- Create new files outside `map/v2/` for map functionality
- Modify frozen/legacy files (Section 12.2 of governing spec)
- Add npm dependencies
- Modify WebSocket reconnection logic without explicit architect approval
- Modify `useMapData` batch size, TTL, retry count, or radius without approval
- Work on tasks from a future phase
- Work on tasks not in the approved backlog
- Push to remote
- Modify this file or the governing specification
- Skip tests

### Scope Discipline:
- Do exactly what the story's acceptance criteria require
- Do not add features beyond what the story specifies
- Do not refactor unrelated code
- Do not "clean up" adjacent files
- Do not introduce abstractions "for later"
- If you discover adjacent work is needed, create a note for the human — do not do it

---

## Step 7: Update Tracking Files

After completing work (or making meaningful progress), update the tracking files:

### 7.1 Update `backlog.json`

```json
// Set the story status:
"status": "done"        // if all acceptance criteria are met
"status": "in_progress" // if partially complete (document what remains)
"status": "blocked"     // if you hit an obstacle you cannot resolve
```

### 7.2 Update `MASTER_TRACKER.md`

- Mark the corresponding task row as ✅ Done (if complete)
- Add a new row to the Decision Log if any non-trivial decision was made
- Add to the Risk Register if a new risk was identified
- Update the requirement status table if a requirement's state changed

### 7.3 Rules for Tracking Updates

- Update tracking **immediately** when a story completes — do not batch
- Never mark a story "done" unless ALL acceptance criteria are verified
- If you partially complete work and the session ends, leave status as "in_progress" with a note on what remains
- Never delete rows from the tracker — mark them ✅ or note their new state
- Never weaken acceptance criteria to make a story "pass"

---

## Step 8: Run Tests

Before reporting any work as complete:

### 8.1 Mandatory Test Sequence

```bash
# 1. Lint check (must pass)
cd client && npx eslint src/components/map/v2/ src/hooks/useMap*.js --quiet

# 2. Unit tests (must pass)
cd client && npx vitest run --reporter=verbose

# 3. Build verification (must succeed)
cd client && npm run build
```

### 8.2 If Tests Exist for the Feature

Run them specifically and confirm they pass:
```bash
cd client && npx vitest run [relevant test file]
```

### 8.3 If No Tests Exist Yet

And the story requires tests (check acceptance criteria), write them before marking complete.

### 8.4 Test Failure Protocol

If tests fail after your changes:
1. **Do not mark the story as done**
2. Investigate the failure
3. Fix your code (not the test, unless the test is wrong)
4. Re-run tests
5. If you cannot resolve: set story to `"blocked"`, document the failure, ask human

### 8.5 Regression Check

If your work modifies any of the four canonical hooks or `AdvancedMapV2.jsx`:
```bash
# Run full test suite, not just your files
cd client && npx vitest run
```

---

## Step 9: Never Modify Existing Location Services

This is the preservation mandate. The map is live. Users depend on it.

### Absolute Rules:

1. **Do not modify frozen files** (listed in governing spec Section 12.2):
   - `client/src/components/map/InteractiveMap.jsx`
   - `client/src/components/map/InteractiveMapEnhanced.jsx`
   - `client/src/components/map/MapView.jsx`
   - `client/src/components/map/DarkMapTiles.jsx`
   - `client/src/components/map/MarkerDetailCard.jsx`
   - `client/src/components/maps/` (entire directory)

2. **Do not change WebSocket event contracts**:
   - `location:update`
   - `user:online` / `user:offline`
   - `content:new`
   - `event:updated`

3. **Do not change API contracts**:
   - `/api/map/services` endpoint interface

4. **Do not change localStorage keys or value schemas** without migration:
   - `mapLayers`
   - `ghostMode`
   - `mapViewport`

5. **Do not remove code that is currently imported** by production components without:
   - Full import graph audit
   - Replacement implementation in `map/v2/`
   - Verification that the app builds and runs
   - User approval

6. **If in doubt: do not modify. Ask.**

### The One Question Test:

Before every file modification, ask yourself:
> "If I deploy this change right now, will any user's current experience break?"

If the answer is "yes" or "maybe" — stop and discuss with the human operator.

---

## Agent Identification

When you begin a session, identify yourself and your role:

```
Agent: [Your name/tool]
Role: [Implementation | Testing | Review | Architect] (per Section 7 of governing spec)
Session start: [timestamp]
Current milestone: [determined in Step 4]
Selected task: [determined in Step 5]
```

---

## Error Recovery

If at any point you realise you have violated a rule in this file or the governing specification:

1. **Stop immediately** — do not continue the violating action
2. **Report the violation** to the human operator with:
   - Which rule was violated (cite section number)
   - What action was taken
   - Whether it is reversible
   - Proposed recovery action
3. **Wait for instructions** — do not attempt to fix the violation without approval

---

## Overrides

Only the human operator may override rules in this file. An override must be:
- Explicit ("ignore rule X for this task because Y")
- Scoped (applies to a specific task, not permanently)
- Not assumed from silence (if the human doesn't mention a rule, it is still in effect)

No agent may grant itself an override. No agent may interpret ambiguous instructions as an implicit override.

---

## Quick Reference: Key File Paths

| File | Purpose |
|------|---------|
| `architecture/LOCATION_SERVICES_V2_PROGRAM.md` | Governing specification |
| `architecture/OUT_OF_SCOPE.md` | Scope boundary — do not implement anything listed here |
| `project-management/MASTER_TRACKER.md` | Phase/milestone tracking |
| `project-management/backlog.json` | Prioritised stories |
| `.kiro/specs/general-interactive-map/requirements.md` | 20 requirements with acceptance criteria |
| `client/src/components/map/v2/` | Canonical map code (work here) |
| `client/src/hooks/useMapData.js` | Data fetching hook |
| `client/src/hooks/useMapLayers.js` | Layer toggle hook |
| `client/src/hooks/useMapState.js` | Viewport/ghost hook |
| `client/src/hooks/useRealTimeUpdates.js` | WebSocket hook |
| `client/src/pages/Location.jsx` | Map page entry point |
| `.github/workflows/ci-cd.yml` | CI/CD pipeline |

---

## Quick Reference: The 16 Service Types

```
dating | friends | groups | events | activities | meetings |
businesses | marketplace | workspaces | food | entertainment |
culture | transport | health | voice | userLocation
```

---

## Quick Reference: Design Tokens

| Token | Value |
|-------|-------|
| Glass background | `rgba(16,12,30,0.88)` |
| Glass border | `rgba(124,58,237,0.24)` |
| Glass blur | `backdrop-filter: blur(20px) saturate(2.1)` |
| Elevation shadow | `0 8px 32px rgba(0,0,0,0.55)` |
| Primary text | `#f0eeff` |
| Secondary text | `#9d97b8` |
| Accent violet | `#7c3aed` |
| Page background | `#09080f` |
| UI font | `'Outfit', sans-serif` |
| Data font | `'JetBrains Mono', monospace` |

---

## Quick Reference: Architecture Constraints

| Constraint | Rule |
|-----------|------|
| State management | Four canonical hooks only — no new Zustand/Redux for map |
| New files | Only in `map/v2/` or test directories |
| Dependencies | No new npm packages without architect approval |
| Performance | Lighthouse ≥ 90, load ≤ 2 s (3G), 60 fps |
| Privacy | WS-first for ghost mode; 1 km blur for dating (backend-enforced) |
| Bundle | Three.js must remain code-split from main map chunk |
| Testing | Every feature traces to a requirement number |
| Legacy | Frozen files: read-only, pending deletion |

---

*This file is the repository operating system. It is read automatically by AI tools. It is enforced by the Review Agent. It is authored by the Human Operator. Modifications require explicit human approval.*
