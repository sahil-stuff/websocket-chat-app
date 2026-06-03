# Master Agent Orchestrator - Map V2 Redesign System

## Overview
Master Orchestrator coordinates multiple sub-agents in a resilient task execution framework. Agents autonomously handle assigned tasks, detect/fix failures, and report completion status.

## Master Agent Responsibilities

### 1. Task Assignment & Delegation
```
┌─────────────────────────────────────────────────┐
│ MASTER AGENT                                    │
├─────────────────────────────────────────────────┤
│ • Receives high-level requirements              │
│ • Breaks down into sub-agent tasks              │
│ • Assigns tasks with full context               │
│ • Monitors task progress                        │
│ • Handles inter-task dependencies               │
└─────────────────────────────────────────────────┘
         │          │          │          │
         ↓          ↓          ↓          ↓
    SUB-AGENT   SUB-AGENT  SUB-AGENT  SUB-AGENT
    (Design)    (UI/UX)   (Logic)    (Testing)
```

### 2. Task Lifecycle Management
- **ASSIGNED**: Master sends task + context to agent
- **EXECUTING**: Agent processes task autonomously
- **BLOCKED**: Agent detects error, attempts fix
- **RECOVERED**: Agent fixes issue and resumes
- **COMPLETED**: Agent reports success + artifacts
- **FAILED**: Master receives failure + reasons, re-assigns or escalates

### 3. Verification & Confirmation
- Master receives task completion report from sub-agent
- Master verifies artifact quality (design integrity, code correctness)
- Master runs automated tests on deliverables
- Master confirms completion or sends remediation task

### 4. Task Re-assignment with Context
If task incomplete:
- Master extracts failure context + error logs
- Master re-assigns to same or different agent
- Re-assigned task includes:
  - Original requirements
  - Previous attempt logs
  - Known failure points
  - Updated constraints/hints

## Task Categories

### Category 1: Design & Architecture
- **Tasks**: Screen layouts, component hierarchy, UX flow
- **Sub-agents**: 1-2 design agents
- **Dependency**: Blocks UI implementation

### Category 2: Component Implementation
- **Tasks**: React components, styling, interactions
- **Sub-agents**: 2-3 UI/implementation agents
- **Dependency**: Blocked by Design tasks

### Category 3: Integration & Logic
- **Tasks**: Hook integration, state management, API calls
- **Sub-agents**: 1-2 logic/integration agents
- **Dependency**: Blocked by Component tasks

### Category 4: Testing & Validation
- **Tasks**: Visual testing, interaction testing, accessibility
- **Sub-agents**: 1-2 QA agents
- **Dependency**: Blocked by all previous tasks

## Error Detection & Recovery Strategy

### Sub-Agent Error Handling
1. **Detect**: Agent catches error during execution
2. **Analyze**: Agent categorizes error (syntax, logic, dependency, environment)
3. **Recover**: Agent attempts fix based on error type:
   - Syntax errors → Auto-fix + retry compile
   - Missing dependencies → Install + retry
   - Logic errors → Review, modify, retry
   - Environment issues → Reconfigure, retry
4. **Report**: Agent logs recovery attempt and result
5. **Escalate**: If unrecoverable, agent reports to Master with diagnostics

### Error Categories & Recovery Actions
```
ERROR TYPE              RECOVERY ACTION              ESCALATE IF
─────────────────────────────────────────────────────────────────
Missing import          Auto-add + retry             Failed 3x
Style error             Fix CSS + re-check           Failed 3x
Prop mismatch           Update component props       Failed 3x
API integration         Mock/stub + document        Failed 3x
Build failure           Clear cache + rebuild        Failed 5x
Runtime crash           Check stack trace + fix      Failed 3x
```

## Communication Protocol

### Sub-Agent → Master (Status Report)
```json
{
  "taskId": "DESIGN_MAP_HOME_HUB",
  "agentId": "design-agent-1",
  "status": "COMPLETED",
  "startTime": "2026-06-02T12:00:00Z",
  "endTime": "2026-06-02T13:45:00Z",
  "artifacts": [
    "designs/01-map-home-hub.html",
    "designs/01-map-home-hub.md"
  ],
  "errorLog": [],
  "recoveryAttempts": 0,
  "notes": "Home hub screen with navigation to 6 feature categories"
}
```

### Master → Sub-Agent (Task Assignment)
```json
{
  "taskId": "DESIGN_SOCIAL_DATING",
  "priority": "HIGH",
  "type": "DESIGN",
  "requirements": "Design dating/social category screen with...",
  "context": {
    "previousAttempts": 0,
    "blockedBy": ["DESIGN_MAP_HOME_HUB"],
    "relatedTasks": ["UI_DATING_COMPONENTS"]
  },
  "timeLimit": "2 hours",
  "resources": {
    "existingScreens": "screens/maps/suggested_screens/",
    "designSystem": "design-4-fullscreen-immersive.html"
  }
}
```

## Verification Checklist

Master verifies each completed task against:

### Design Tasks
- [ ] All required screens present
- [ ] Navigation flows work logically
- [ ] Responsive layout respected
- [ ] Consistent with design system
- [ ] Accessible markup included
- [ ] Matches immersive paradigm

### Implementation Tasks
- [ ] Code compiles without errors
- [ ] All linting passed
- [ ] Props properly typed
- [ ] Memoization applied where needed
- [ ] No console warnings/errors
- [ ] Responsive design tested

### Integration Tasks
- [ ] Hooks properly used
- [ ] State management correct
- [ ] API calls functional (mocked ok initially)
- [ ] Error handling present
- [ ] Loading states handled

### Testing Tasks
- [ ] All components render without crash
- [ ] Interactions respond correctly
- [ ] Mobile/desktop modes work
- [ ] Accessibility audit passed
- [ ] No visual regressions

## Master Decision Tree

```
Task Completed?
├─ YES → Run Verification
│        ├─ Pass? → Confirm & Archive
│        └─ Fail? → Create Remediation Task
└─ NO → Check Error Log
         ├─ Recoverable? → Send Recovery Task
         └─ Unrecoverable? → Escalate & Re-assign
```

## Task Execution Timeline

```
Phase 1: DESIGN (2 tasks, parallel, ~3 hours)
├─ Design Map Home Hub
├─ Design Feature Categories (6 screens)

Phase 2: IMPLEMENTATION (4 tasks, sequential, ~8 hours)
├─ Implement Map Home Hub UI
├─ Implement Feature Category Components
├─ Implement Navigation & State
├─ Implement Mobile Responsiveness

Phase 3: INTEGRATION (2 tasks, sequential, ~4 hours)
├─ Integrate Hooks & Data
├─ Integrate Real-time Updates

Phase 4: TESTING & VALIDATION (2 tasks, parallel, ~3 hours)
├─ Visual & Interaction Testing
├─ Accessibility & Performance Testing

Total Estimated Time: 18 hours (with 20% buffer: ~22 hours)
```

## Success Criteria

Master confirms success when:
1. All sub-tasks complete without escalation
2. All verification checklists pass
3. All artifacts present and documented
4. Zero unresolved error logs
5. Code ready for integration with existing map

## Notes
- Sub-agents operate autonomously but synchronously report to Master
- Master maintains central task registry and progress dashboard
- Communication is JSON-based for clarity and logging
- All task context preserved for audit trail and re-assignment scenarios
