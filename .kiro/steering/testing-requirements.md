---
inclusion: always
---

# Testing Requirements (MANDATORY)

## ⚠️ CRITICAL: Test Before Claiming Completion

This document defines the ABSOLUTE MINIMUM testing requirements before declaring any task complete.

## The Golden Rules

1. **If you haven't clicked it in a browser, you don't know if it works**
2. **If you haven't tested it with multiple users, real-time features don't work**
3. **If the build fails, nothing works**
4. **If the server doesn't start, the backend doesn't work**

## Pre-Completion Testing Sequence

### Step 1: Backend Verification (MANDATORY)

```bash
# Start the server
node index.js

# WAIT 10 seconds
# CHECK for errors in console
# VERIFY "Server running on port..." message
# VERIFY "MongoDB connected" message
# VERIFY "WebSocket server initialized" message

# Press Ctrl+C to stop
```

**Pass Criteria:**
- ✅ Server starts without errors
- ✅ No error messages in logs
- ✅ All services initialize successfully
- ✅ Database connects successfully

**Fail Criteria:**
- ❌ Any error messages
- ❌ Server crashes
- ❌ Database connection fails
- ❌ Missing environment variables

### Step 2: Frontend Build Verification (MANDATORY)

```bash
cd client
npm run build

# CHECK for errors
# VERIFY "Build completed" message
# VERIFY no TypeScript errors
# VERIFY no ESLint errors
```

**Pass Criteria:**
- ✅ Build completes successfully
- ✅ No TypeScript errors
- ✅ No ESLint errors
- ✅ No missing imports
- ✅ No duplicate declarations

**Fail Criteria:**
- ❌ Build fails
- ❌ TypeScript errors
- ❌ ESLint errors
- ❌ Import errors
- ❌ Syntax errors

### Step 3: Browser Testing (MOST CRITICAL)

**YOU CANNOT SKIP THIS STEP!**

**⚠️ CRITICAL: ALWAYS USE INCOGNITO/PRIVATE WINDOW TO AVOID CACHE ISSUES!**

```
1. Open browser in Incognito/Private mode:
   - Chrome: Ctrl+Shift+N (Windows/Linux) or Cmd+Shift+N (Mac)
   - Firefox: Ctrl+Shift+P (Windows/Linux) or Cmd+Shift+P (Mac)
   - Edge: Ctrl+Shift+N (Windows/Linux)
   - Safari: Cmd+Shift+N (Mac)
2. Navigate to http://localhost:5173 (or your dev URL)
3. Login with test credentials
4. Navigate to the feature you modified
5. Click EVERY button you added/modified
6. Fill EVERY form field
7. Submit EVERY form
8. Verify EVERY visual element appears correctly
9. Check browser console for errors (F12 or Cmd+Option+I)
10. Test responsive design (resize window)
```

**Why Incognito/Private Mode?**
- Avoids cached JavaScript/CSS from previous builds
- Ensures you're testing the latest code changes
- Prevents localStorage/cookies from interfering
- Simulates a fresh user experience

**Pass Criteria:**
- ✅ Feature is visible in UI
- ✅ Feature responds to clicks
- ✅ Feature produces expected result
- ✅ No console errors
- ✅ UI matches design requirements
- ✅ Responsive on all screen sizes
- ✅ No broken images/icons
- ✅ All text is readable

**Fail Criteria:**
- ❌ Feature not visible
- ❌ Buttons don't respond
- ❌ Console errors
- ❌ UI doesn't match design
- ❌ Not responsive
- ❌ Broken images
- ❌ Unreadable text

### Step 4: Multi-User Testing (For Real-Time Features)

**Required for:**
- WebSocket features
- Real-time updates
- Chat/messaging
- Voice channels
- Notifications
- Presence/online status

**⚠️ CRITICAL: ALWAYS USE INCOGNITO/PRIVATE WINDOWS TO AVOID CACHE ISSUES!**

```
1. Open 2 browser windows in Incognito/Private mode:
   - Chrome: Ctrl+Shift+N (open twice) or Cmd+Shift+N (Mac)
   - Firefox: Ctrl+Shift+P (open twice) or Cmd+Shift+P (Mac)
   - Edge: Ctrl+Shift+N (open twice)
   - Safari: Cmd+Shift+N (open twice)
2. Login as different users in each window
3. Perform action in window 1
4. Verify update appears in window 2 (WITHOUT REFRESH)
5. Perform action in window 2
6. Verify update appears in window 1 (WITHOUT REFRESH)
7. Check both consoles for errors (F12 or Cmd+Option+I)
```

**Why Incognito/Private Mode?**
- Each window has isolated session/storage
- Avoids cached code from interfering
- Simulates real multi-user scenarios
- Prevents cookie/token conflicts

**Pass Criteria:**
- ✅ Updates appear in real-time
- ✅ Both users see changes
- ✅ No delay > 2 seconds
- ✅ No console errors
- ✅ WebSocket connection stable

**Fail Criteria:**
- ❌ Updates don't appear
- ❌ Only one user sees changes
- ❌ Delay > 5 seconds
- ❌ Console errors
- ❌ WebSocket disconnects

## Feature-Specific Testing

### UI Components
- [ ] Component renders without errors
- [ ] All props work correctly
- [ ] Styling matches design
- [ ] Responsive on mobile/tablet/desktop
- [ ] Accessibility (keyboard navigation, screen readers)

### API Endpoints
- [ ] Endpoint responds with correct status code
- [ ] Response data matches expected format
- [ ] Error handling works correctly
- [ ] Authentication/authorization works
- [ ] Rate limiting doesn't block legitimate requests

### WebSocket Events
- [ ] Event emits correctly
- [ ] Event received by all intended users
- [ ] Event data is correct
- [ ] Event handlers don't crash
- [ ] Multiple events don't conflict

### Forms
- [ ] All fields accept input
- [ ] Validation works correctly
- [ ] Submit button works
- [ ] Success message appears
- [ ] Error messages appear for invalid input
- [ ] Form clears after submission

### Modals/Dialogs
- [ ] Modal opens correctly
- [ ] Modal closes correctly
- [ ] Backdrop click closes (if enabled)
- [ ] ESC key closes (if enabled)
- [ ] Focus trap works
- [ ] Content is readable

## Reporting Completion

When reporting completion, you MUST include:

```markdown
## Completion Verification Report

### Backend Testing
- ✅ Server started: [timestamp]
- ✅ No errors in logs
- ✅ All services initialized
- ✅ Database connected

### Frontend Build
- ✅ Build successful: [timestamp]
- ✅ No TypeScript errors
- ✅ No ESLint errors
- ✅ No import errors

### Browser Testing
- ✅ Feature tested in: [browser name/version]
- ✅ All buttons clicked and working
- ✅ UI matches design requirements
- ✅ No console errors
- ✅ Responsive on: [screen sizes tested]

### Multi-User Testing (if applicable)
- ✅ Tested with 2 users
- ✅ Real-time updates working
- ✅ WebSocket events broadcasting correctly
- ✅ No errors in either console

### Screenshots
[Attach screenshots showing working features]

### Test Credentials Used
- User 1: [email]
- User 2: [email]
```

## Common Testing Mistakes

### ❌ WRONG Approach:
- "Code looks correct" → NOT TESTED
- "No syntax errors" → NOT TESTED
- "Imports are correct" → NOT TESTED
- "Should work" → NOT TESTED
- "Feature implemented" → NOT TESTED

### ✅ RIGHT Approach:
- "Clicked button, modal opened" → TESTED
- "Sent message, appeared in other window" → TESTED
- "Build completed successfully" → TESTED
- "Server started without errors" → TESTED
- "Tested with 2 users, works correctly" → TESTED

## Test User Credentials

For automated and manual testing, use these test accounts:

**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`
- Handle: `hehe_beka`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`
- Handle: `yo_aevin`

## Chat Testing Navigation Flow

To test messaging functionality, follow one of these paths:

### Option 1: Start from Home (Online Users)
1. Login to home page
2. Look for "Online Users" section
3. Click on the user you want to message
4. This opens the chat conversation
5. Send message

### Option 2: Start from Friends Section
1. Login and navigate to `/friends`
2. Go to "All Friends" tab
3. Find the friend you want to message
4. Click "Message" button
5. This opens the chat conversation
6. Send message

### Option 3: Start from Chat List
1. Login and navigate to `/chat`
2. If existing conversation exists, click on it
3. If no conversation, use Option 1 or 2 to create one
4. Send message

**Note for Automated Tests:** Use Option 2 (Friends section) as it's most reliable for finding and messaging users.

## Automation Mode Testing

Even in automation mode, you MUST:
1. ✅ Run backend server (check for errors)
2. ✅ Run frontend build (check for errors)
3. ✅ Check for syntax errors
4. ✅ Verify imports resolve
5. ✅ Use Puppeteer for automated browser testing when possible

## Consequences of Skipping Testing

If you skip testing:
- ❌ Task will be rejected
- ❌ Work must be redone
- ❌ User trust is lost
- ❌ Time is wasted
- ❌ Other features may break
- ❌ Production bugs may occur

## Remember

> **"Working" means the user can see it, interact with it, and it produces the expected result.**
> 
> **NOT: "Code exists and has no syntax errors."**

## Final Checklist

Before declaring ANY task complete:

- [ ] Backend server starts without errors
- [ ] Frontend builds without errors
- [ ] Feature tested in browser
- [ ] All buttons clicked
- [ ] All features verified working
- [ ] UI matches design requirements
- [ ] Responsive design tested
- [ ] Multi-user testing (if real-time)
- [ ] Screenshots taken
- [ ] Completion report written

**If ANY checkbox is unchecked, the task is NOT complete.**

This is NON-NEGOTIABLE.
