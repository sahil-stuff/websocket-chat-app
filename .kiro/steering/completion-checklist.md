---
inclusion: always
---

# Task Completion Checklist (MANDATORY)

## ⚠️ CRITICAL RULE: Never Mark Tasks Complete Without This Checklist

This checklist MUST be completed for EVERY task before declaring it done.

## Pre-Completion Checklist

### 1. Backend Verification ✅
- [ ] Run `node index.js` - server starts without errors
- [ ] Check server logs - no error messages
- [ ] All new routes respond correctly
- [ ] Database connections working
- [ ] WebSocket events registered

**Command:**
```bash
node index.js
# Wait 10 seconds, check for errors
# Press Ctrl+C to stop
```

### 2. Frontend Verification ✅
- [ ] Run `cd client && npm run build` - builds without errors
- [ ] No TypeScript/ESLint errors
- [ ] All imports resolve correctly
- [ ] No missing dependencies
- [ ] No duplicate declarations

**Command:**
```bash
cd client && npm run build
```

### 3. Browser Testing ✅ (MOST IMPORTANT)
- [ ] Open app in browser
- [ ] Test EVERY new feature manually
- [ ] Click EVERY new button
- [ ] Verify UI looks correct
- [ ] Check responsive design (resize window)
- [ ] Test with multiple users (if applicable)
- [ ] Verify real-time updates work

**YOU CANNOT SKIP THIS STEP!**

### 4. Feature Functionality ✅
For each feature claimed as "working":
- [ ] Feature is visible in UI
- [ ] Feature responds to user interaction
- [ ] Feature produces expected result
- [ ] Feature shows appropriate feedback
- [ ] Feature handles errors gracefully

### 5. Design Verification ✅
- [ ] Colors match app theme
- [ ] Glassmorphism applied correctly
- [ ] Buttons have proper styling
- [ ] Layout is responsive
- [ ] Alignment is consistent
- [ ] Spacing is appropriate

### 6. Integration Testing ✅
- [ ] New code works with existing features
- [ ] No regressions in other features
- [ ] WebSocket events trigger correctly
- [ ] API calls return expected data
- [ ] State management works correctly

### 7. Code Quality ✅
- [ ] No `console.log()` statements
- [ ] No `alert()` calls
- [ ] Used existing components (DRY principle)
- [ ] Followed architecture patterns
- [ ] Added JSDoc comments
- [ ] Proper error handling

### 8. Documentation ✅
- [ ] Updated relevant documentation
- [ ] Added comments for complex logic
- [ ] Updated API documentation (if applicable)
- [ ] Created/updated task files in `/tasks`

## Completion Criteria

### ❌ DO NOT mark complete if:
- Backend doesn't start
- Frontend doesn't build
- Features don't work in browser
- UI doesn't match requirements
- Tests fail
- Any checklist item is unchecked

### ✅ ONLY mark complete when:
- ALL checklist items are checked
- You have personally tested in browser
- Features work as expected
- UI looks correct
- No errors in console

## ⚠️ CRITICAL: What AI Can vs Cannot Do

### AI CAN Do:
- ✅ Write code
- ✅ Run backend server
- ✅ Run frontend build
- ✅ Check for syntax errors
- ✅ Verify imports

### AI CANNOT Do:
- ❌ Open browser
- ❌ Click buttons
- ❌ See UI
- ❌ Verify features work
- ❌ Take screenshots

## Task Status Definitions

Use these EXACT status labels:

### "COMPLETE" ✅
- ALL checklist items checked
- Backend tested
- Frontend tested
- Browser tested by USER
- User approved
- Screenshots provided

### "READY FOR USER TESTING" ⏳
- Code written
- Backend runs
- Frontend builds
- No syntax errors
- Browser testing PENDING
- User approval PENDING

### "IN PROGRESS" 🔄
- Code being written
- Not ready for testing

### "BLOCKED" 🚫
- Waiting for user input
- Waiting for external dependency

## Mandatory End-of-Task Statement

At the end of EVERY task, you MUST include this statement:

```
## Task Status: [READY FOR USER TESTING / IN PROGRESS / BLOCKED]

### What I Completed:
- [List what was done]

### What Requires User Testing:
- [ ] Browser testing
- [ ] Feature verification
- [ ] UI approval
- [ ] Multi-user testing (if applicable)

### Next Steps:
1. User must test in browser
2. User must verify features work
3. User must approve design
4. Only then can task be marked COMPLETE

**I cannot mark this as COMPLETE because I cannot test in a browser.**
```

This statement is MANDATORY and NON-NEGOTIABLE.

## Reporting Completion

When reporting completion, include:

```markdown
## Completion Verification

### Backend Testing
- ✅ Server starts: [timestamp]
- ✅ No errors in logs
- ✅ Routes tested: [list routes]

### Frontend Testing
- ✅ Build successful: [timestamp]
- ✅ No build errors
- ✅ Browser tested: [browser version]

### Feature Testing
- ✅ Feature 1: [test result]
- ✅ Feature 2: [test result]
- ✅ Feature 3: [test result]

### UI Verification
- ✅ Design matches requirements
- ✅ Responsive on [screen sizes tested]
- ✅ Colors match theme
- ✅ Glassmorphism applied

### Screenshots
[Include screenshots of working features]
```

## Common Mistakes to Avoid

### ❌ WRONG:
- "Feature implemented" (without testing)
- "Should work" (without verification)
- "Backend ready" (without frontend testing)
- "UI updated" (without browser check)
- "Complete" (without running checklist)

### ✅ RIGHT:
- "Feature tested in browser - working"
- "Verified with screenshots"
- "Tested with 2 users - real-time updates work"
- "Build successful, no errors"
- "All checklist items completed"

## Automation Mode Rules

Even in automation mode:
- MUST run backend server
- MUST attempt frontend build
- MUST check for errors
- MUST verify syntax
- CANNOT skip browser testing (inform user to test)

## Penalty for Skipping

If you skip this checklist:
- Task will be rejected
- Work must be redone
- User trust is lost
- Time is wasted

## Remember

**"Working" means:**
- User can see it ✅
- User can interact with it ✅
- It produces expected result ✅
- It looks correct ✅
- It has no errors ✅

**NOT:**
- Code exists ❌
- No syntax errors ❌
- Imports are correct ❌
- "Should work" ❌

## Final Rule

> **If you haven't tested it in a browser, it's NOT complete.**
> 
> **If you haven't clicked the button, you don't know if it works.**
> 
> **If you haven't seen it with your own eyes, don't claim it's done.**

This is NON-NEGOTIABLE.
