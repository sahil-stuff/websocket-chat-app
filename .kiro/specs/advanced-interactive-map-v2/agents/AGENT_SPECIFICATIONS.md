# Sub-Agent Task Specifications & Error Recovery Framework

## Agent Capabilities Template

Each sub-agent has:
- **Autonomy**: Can make decisions within task scope
- **Error Detection**: Catches and categorizes failures
- **Recovery Logic**: Attempts autonomous fixes with retry limits
- **Logging**: Records all attempts, errors, recoveries
- **Reporting**: Sends structured completion reports to Master
- **Context Awareness**: Understands dependencies and constraints

## Task Specification Format

```markdown
## TASK: [TASK_ID]
**Agent(s)**: [Agent Name/Count]
**Category**: [DESIGN|IMPLEMENTATION|INTEGRATION|TESTING]
**Priority**: [HIGH|MEDIUM|LOW]
**Depends On**: [List of blocking tasks]
**Time Estimate**: [Hours]

### Requirements
- Detailed requirement list

### Deliverables
- Artifact list with expected locations

### Acceptance Criteria
- Quality gate checklist

### Error Recovery Map
- Errors → Recovery Actions
```

## Design Agent Task Specification

```markdown
## TASK: DESIGN_MAP_HOME_HUB
**Agent(s)**: Design Agent 1
**Category**: DESIGN
**Priority**: HIGH
**Depends On**: None (starting task)
**Time Estimate**: 1.5 hours

### Requirements
1. Create Map Home landing screen
2. Show 6 feature category cards (Social, Discovery, Business, Utilities, Events, Marketplace)
3. Include quick-access favorites
4. Include "Find Nearby" CTA button
5. Responsive layout (mobile + desktop)
6. Follows immersive design paradigm from design-4

### Deliverables
- designs/01-map-home-hub.html (full interactive mockup)
- designs/01-map-home-hub.md (design specs & notes)

### Acceptance Criteria
- [ ] HTML valid and renders without errors
- [ ] All 6 category cards present and clickable
- [ ] Mobile layout tested (< 768px width)
- [ ] Desktop layout verified (> 768px)
- [ ] Accessibility markup complete (aria-labels, semantic HTML)
- [ ] Glassmorphism styling applied consistently
- [ ] Matches immersive design paradigm
- [ ] No console errors when opened

### Error Recovery Map
| Error | Detection | Recovery | Retry Limit |
|-------|-----------|----------|-------------|
| HTML syntax error | File won't parse | Fix markup | 3 |
| CSS not loading | Styles missing | Fix path/imports | 3 |
| Images broken | 404 on assets | Use Unicode emoji fallback | 3 |
| Layout broken | Visual inspection fails | Recalculate grid/flex | 3 |
| Mobile not responsive | Width test fails | Fix media queries | 3 |

### Key Files to Reference
- design-4-fullscreen-immersive.html (base pattern)
- SERVICE_TYPES constants for category emojis/colors
- magicalMapTheme.css (glass effects, colors)
```

## Implementation Agent Task Specification

```markdown
## TASK: UI_MAP_HOME_COMPONENT
**Agent(s)**: UI Agent 1, UI Agent 2 (parallel)
**Category**: IMPLEMENTATION
**Priority**: HIGH
**Depends On**: DESIGN_MAP_HOME_HUB
**Time Estimate**: 2.5 hours

### Requirements
1. Convert HTML mockup to React component (MapHomeHub.jsx)
2. Implement category card navigation to detail screens
3. Add hover/click animations
4. Implement "Find Nearby" button behavior
5. Add responsive hooks for mobile/desktop detection
6. Include accessibility event handlers
7. Apply React.memo for performance

### Deliverables
- client/src/components/map/v2/MapHomeHub.jsx
- client/src/components/map/v2/MapCategoryCard.jsx (sub-component)
- client/src/components/map/v2/mapHomeStyles.css

### Acceptance Criteria
- [ ] React components compile without errors
- [ ] No ESLint warnings or console errors
- [ ] Props properly typed/documented
- [ ] Mobile detection working
- [ ] All clickable elements have aria-labels
- [ ] Animations perform at 60fps (transform/opacity only)
- [ ] React.memo applied to prevent unnecessary re-renders
- [ ] Responsive tested at 375px, 768px, 1920px widths

### Error Recovery Map
| Error | Detection | Recovery | Retry Limit |
|-------|-----------|----------|-------------|
| Import error | Build fails | Check import paths | 3 |
| Prop type mismatch | Runtime warning | Fix prop passing | 3 |
| CSS not loading | No styles applied | Check CSS import path | 3 |
| Animation jank | Visual inspection | Use transform/opacity only | 2 |
| Mobile responsiveness broken | Width test fails | Debug media query logic | 3 |
| Accessibility missing | a11y audit fails | Add missing aria-* attributes | 3 |
```

## Integration Agent Task Specification

```markdown
## TASK: INTEGRATE_MAP_HOME_HOOKS
**Agent(s)**: Integration Agent 1
**Category**: INTEGRATION
**Priority**: MEDIUM
**Depends On**: UI_MAP_HOME_COMPONENT, DESIGN_FEATURE_CATEGORIES
**Time Estimate**: 2 hours

### Requirements
1. Wire MapHomeHub to useMapData hook
2. Implement category navigation with router
3. Add location state management
4. Connect "Find Nearby" to map center logic
5. Implement favorites persistence (localStorage)
6. Add error handling for missing data
7. Mock API responses for development

### Deliverables
- client/src/hooks/useMapHome.js (custom hook)
- client/src/utils/mapHomeHelpers.js (utility functions)
- Navigation routing configuration

### Acceptance Criteria
- [ ] All hooks integrate without TypeErrors
- [ ] Navigation works between home and categories
- [ ] Favorites save/load correctly
- [ ] Error states display user-friendly messages
- [ ] Loading states handled
- [ ] No API calls fail silently
- [ ] Offline mode works (with mocks)

### Error Recovery Map
| Error | Detection | Recovery | Retry Limit |
|-------|-----------|----------|-------------|
| Hook initialization fails | Runtime error | Check dependency array | 3 |
| Navigation broken | Link doesn't work | Verify router config | 3 |
| localStorage errors | Data not persisting | Check quota/permissions | 2 |
| API mock failures | Mock data undefined | Provide fallback data | 3 |
```

## Testing Agent Task Specification

```markdown
## TASK: TEST_MAP_HOME_FULL
**Agent(s)**: QA Agent 1
**Category**: TESTING
**Priority**: MEDIUM
**Depends On**: INTEGRATE_MAP_HOME_HOOKS
**Time Estimate**: 2 hours

### Requirements
1. Visual regression testing at multiple breakpoints
2. Interaction testing (hover, click, scroll)
3. Mobile gesture testing (if applicable)
4. Accessibility audit (WCAG 2.1 AA)
5. Performance testing (Lighthouse)
6. Browser compatibility check (Chrome, Safari, Firefox)
7. Generate test report

### Deliverables
- testing/visual-regression-report.md
- testing/a11y-audit-report.md
- testing/performance-report.md
- testing/browser-compatibility.md

### Acceptance Criteria
- [ ] No visual regressions compared to mockup
- [ ] All interactive elements respond correctly
- [ ] WCAG 2.1 AA score 100%
- [ ] Lighthouse score > 90 (performance)
- [ ] Mobile layout works on iOS/Android
- [ ] No console errors or warnings
- [ ] Cross-browser tested

### Error Recovery Map
| Error | Detection | Recovery | Retry Limit |
|-------|-----------|----------|-------------|
| Regression detected | Visual diff comparison | Review + fix | 2 |
| Accessibility issue | a11y audit | Add/fix markup | 3 |
| Performance issue | Lighthouse < 90 | Optimize assets/rendering | 2 |
| Mobile layout broken | Device test | Fix responsive design | 3 |
```

## Sub-Agent Execution Framework

### Startup Phase
1. Agent receives task JSON from Master
2. Agent extracts requirements, dependencies, error recovery map
3. Agent verifies dependencies completed (blocks if not)
4. Agent begins execution with task timer

### Execution Phase
1. Agent executes primary task logic
2. Agent logs each significant step
3. Agent continuously checks for errors
4. On error:
   - Agent logs error details (type, stack, context)
   - Agent checks recovery map for matching error
   - Agent attempts recovery action
   - Agent retries original action
   - If retry succeeds: continue execution
   - If retry fails: check retry count
     - If < limit: retry again
     - If >= limit: log failure, prepare escalation

### Completion Phase
1. Agent verifies deliverables exist
2. Agent runs acceptance criteria checks (automated where possible)
3. Agent generates task completion report
4. Agent sends report to Master with:
   - Status (COMPLETED | FAILED)
   - Artifacts list
   - Error logs
   - Recovery attempts
   - Duration
   - Notes

### Failure Phase
1. Agent prepares failure report including:
   - Last error encountered
   - Recovery attempts made
   - Final stack trace
   - Diagnostic suggestions
   - Partial artifacts (if any)
2. Agent sends report to Master
3. Master decides: re-assign or escalate

## Example Error Recovery Scenario

**Scenario**: Design Agent encounters CSS not loading error

```
1. DETECT: Agent inspects designs/01-map-home-hub.html
   → Error: CSS path incorrect (style.css not found)

2. ANALYZE: Error type = File Path Error
   → Recovery action = Fix CSS import path

3. ATTEMPT RECOVERY #1:
   → Change: <link href="style.css">
   → To: <link href="./styles/design.css">
   → Retry: Check if file loads
   → Result: Still fails (file doesn't exist)

4. ATTEMPT RECOVERY #2:
   → Check available CSS files in project
   → Find: magicalMapTheme.css exists
   → Change import to: <link href="../../styles/magicalMapTheme.css">
   → Retry: Check if file loads
   → Result: Success! CSS loads

5. CONTINUE EXECUTION with correct CSS path

6. LOG REPORT:
   → Error: CSS loading failed
   → Recovery attempts: 2
   → Final status: Recovered
   → Note: CSS imported from magicalMapTheme.css
```

## Master → Agent Communication Examples

### Example Task Assignment
```json
{
  "taskId": "DESIGN_MAP_HOME_HUB",
  "agentId": "design-agent-1",
  "type": "ASSIGN",
  "requirements": {
    "description": "Create interactive HTML mockup of Map Home Hub",
    "features": [
      "6 category cards (Social, Discovery, Business, Utilities, Events, Marketplace)",
      "Quick favorites section",
      "Find Nearby CTA",
      "Responsive mobile/desktop"
    ]
  },
  "dependencies": [],
  "timeLimit": "1.5 hours",
  "deliverables": [
    "designs/01-map-home-hub.html",
    "designs/01-map-home-hub.md"
  ],
  "errorRecoveryMap": {
    "HTML_SYNTAX_ERROR": "Fix markup and retry",
    "CSS_NOT_LOADING": "Verify CSS path and adjust imports",
    "MOBILE_RESPONSIVE_FAIL": "Debug media queries"
  },
  "resources": {
    "baseDesign": "screens/maps/suggested_screens/design-4-fullscreen-immersive.html",
    "colorSystem": "styles/magicalMapTheme.css"
  }
}
```

### Example Task Completion Report
```json
{
  "taskId": "DESIGN_MAP_HOME_HUB",
  "agentId": "design-agent-1",
  "type": "REPORT",
  "status": "COMPLETED",
  "timestamp": "2026-06-02T13:45:00Z",
  "duration": "1h 45m",
  "artifacts": [
    {
      "path": "designs/01-map-home-hub.html",
      "type": "html",
      "size": "8.2KB",
      "description": "Interactive mockup with all 6 category cards"
    },
    {
      "path": "designs/01-map-home-hub.md",
      "type": "markdown",
      "size": "2.1KB",
      "description": "Design specifications and notes"
    }
  ],
  "errorLog": [],
  "recoveryAttempts": 0,
  "acceptanceCriteria": {
    "HTML_VALID": true,
    "CATEGORIES_PRESENT": true,
    "MOBILE_RESPONSIVE": true,
    "DESKTOP_VERIFIED": true,
    "ACCESSIBILITY_COMPLETE": true,
    "GLASSMORPHISM_APPLIED": true,
    "NO_CONSOLE_ERRORS": true
  },
  "notes": "All requirements met. Design follows immersive paradigm. Ready for implementation phase."
}
```

---

This framework enables sub-agents to execute autonomously with built-in error detection, recovery, and clear escalation paths to Master for issues that can't be auto-resolved.
