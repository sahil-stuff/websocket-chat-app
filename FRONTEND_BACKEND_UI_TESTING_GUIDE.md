# Frontend-Backend UI Testing System

**Created:** January 18, 2026  
**Purpose:** Comprehensive UI-based testing of frontend-backend API alignment  
**Approach:** Master-agent orchestration with browser-based verification

---

## 📚 Documentation Files

### 1. Task Specification
**File:** [FRONTEND_BACKEND_API_ALIGNMENT_TASKS.md](./FRONTEND_BACKEND_API_ALIGNMENT_TASKS.md)
- Complete list of all APIs (105 endpoints)
- Frontend vs Backend path comparison
- Priority classification
- Status tracking

### 2. Master Test Agent
**File:** [scripts/master-ui-test-agent.js](./scripts/master-ui-test-agent.js)
- Orchestrates UI testing
- Generates test instructions
- Tracks progress
- Creates reports

### 3. Progress Report
**File:** FRONTEND_BACKEND_UI_TEST_REPORT.md (auto-generated)
- Real-time progress tracking
- Category-by-category status
- Test completion percentage

---

## 🎯 System Overview

### Master-Agent Architecture

```
Master UI Test Agent
    │
    ├─── Reads: FRONTEND_BACKEND_API_ALIGNMENT_TASKS.md
    │
    ├─── Checks: Server Status (Frontend + Backend)
    │
    ├─── Generates: Browser Test Instructions
    │
    ├─── Delegates To:
    │    ├─ Authentication Sub-Agent (HIGH)
    │    ├─ Users Sub-Agent (HIGH)
    │    ├─ Friends Sub-Agent (HIGH)
    │    ├─ Chats Sub-Agent (HIGH)
    │    ├─ Messages Sub-Agent (HIGH)
    │    ├─ Stories Sub-Agent (MEDIUM)
    │    ├─ Posts Sub-Agent (MEDIUM)
    │    ├─ Groups Sub-Agent (MEDIUM)
    │    └─ Communities Sub-Agent (MEDIUM)
    │
    └─── Outputs: FRONTEND_BACKEND_UI_TEST_REPORT.md
```

---

## 🚀 Quick Start

### Prerequisites
1. Backend server running on port 4000
2. Frontend dev server running on port 5173
3. Test user account available

### Step 1: Start Servers

```bash
# Terminal 1: Start Backend
cd /home/shahid/projects/WebSocket
node index.js

# Terminal 2: Start Frontend
cd /home/shahid/projects/WebSocket/client
npm run dev
```

### Step 2: Run Master Agent

```bash
# Generate test instructions and progress report
node scripts/master-ui-test-agent.js

# With verbose output
node scripts/master-ui-test-agent.js --verbose

# For specific category only
node scripts/master-ui-test-agent.js --category=authentication
```

### Step 3: Follow Browser Instructions

The agent will output:
1. ✅ Server status check
2. 📋 Detailed testing instructions
3. 🔑 Test credentials
4. 📊 Progress report location

---

## 📋 Test Workflow

### For Each API Test:

1. **Open Browser**
   - Navigate to http://localhost:5173
   - Open DevTools (F12)
   - Go to Network tab
   - Filter by Fetch/XHR

2. **Perform UI Action**
   - Example: Click login, fill form, submit
   - Example: View profile, search users
   - Example: Send message, create post

3. **Monitor Network**
   - Watch for API call
   - Check endpoint path
   - Verify method (GET, POST, etc.)
   - Note response status

4. **Verify Alignment**
   - Does frontend call match backend route?
   - Is response successful?
   - Does UI update correctly?

5. **Update Status**
   - Mark in progress report
   - Note any misalignments
   - Document errors

---

## 🎯 Test Categories

### Priority HIGH (25 tests)
- **Authentication** (4 tests)
  - Login, Register, Logout, Get User
- **Users** (3 tests)
  - Profile, Update, Search
- **Friends** (3 tests)
  - List, Requests, Send Request
- **Chats** (2 tests)
  - List Chats, Create Chat
- **Messages** (2 tests)
  - Get Messages, Send Message

### Priority MEDIUM (12 tests)
- **Stories** (2 tests)
- **Posts** (2 tests)
- **Groups** (2 tests)
- **Communities** (1 test)

---

## 🔑 Test Credentials

**DO NOT CHANGE THESE - Used by automation:**

```javascript
{
  email: 'shahid.kahn006@gmail.com',
  password: 'Apply@2021',
  handle: 'hehe_beka',
  name: 'James Beka'
}
```

---

## 📊 Progress Tracking

### Status Indicators

- ⏳ **Pending** - Not yet tested
- 🔄 **In Progress** - Currently testing
- ✅ **Completed** - Successfully tested
- ❌ **Failed** - Test failed, needs fix
- ⏭️ **Skipped** - Intentionally skipped

### Updating Progress

Manual: Edit the progress report file  
Automatic: Re-run master agent after UI tests

---

## 🔍 Common Issues & Solutions

### Issue: 404 Not Found

**Symptom:** API returns 404  
**Cause:** Frontend path doesn't match backend route  
**Solution:** Update service file to correct path

**Example:**
```javascript
// Wrong
api.post('/login', ...)  // Calls /api/login ❌

// Correct
api.post('/auth/login', ...)  // Calls /api/auth/login ✅
```

### Issue: 401 Unauthorized

**Symptom:** API returns 401  
**Cause:** Missing or invalid auth token  
**Solution:** Check login, verify token storage

### Issue: 500 Server Error

**Symptom:** API returns 500  
**Cause:** Backend error  
**Solution:** Check backend logs, fix controller

---

## 📁 File Structure

```
WebSocket/
├── FRONTEND_BACKEND_API_ALIGNMENT_TASKS.md (Task List)
├── FRONTEND_BACKEND_UI_TEST_REPORT.md (Auto-generated)
├── FRONTEND_BACKEND_UI_TESTING_GUIDE.md (This file)
├── scripts/
│   └── master-ui-test-agent.js (Master Agent)
└── shared/services/
    ├── authService.js (To fix)
    ├── userService.js (To fix)
    ├── chatService.js (To fix)
    ├── messageService.js (To fix)
    ├── storyService.js (To fix)
    └── communityService.js (To fix)
```

---

## 🎬 Example Test Session

### Test: Login API

**Step 1:** Start servers
```bash
# Backend: ✅ Running on :4000
# Frontend: ✅ Running on :5173
```

**Step 2:** Open browser
- Navigate to http://localhost:5173/login
- Open DevTools Network tab

**Step 3:** Perform action
- Enter email: shahid.kahn006@gmail.com
- Enter password: Apply@2021
- Click "Log In"

**Step 4:** Check network
```
Request:
  POST http://localhost:4000/api/login
  Status: 404 ❌
  
Expected:
  POST http://localhost:4000/api/auth/login
  Status: 200 ✅
```

**Step 5:** Document
- Status: ❌ Failed - Path mismatch
- Issue: Frontend calls /api/login
- Fix needed: Change to /api/auth/login
- File: shared/services/authService.js

---

## 🔧 Fixing Misalignments

### Process:

1. **Identify Issue**
   - Note frontend path
   - Note backend path
   - Determine correct path (backend is source of truth)

2. **Locate Service File**
   - Find in `shared/services/`
   - Locate specific method

3. **Update Path**
   ```javascript
   // Before
   return api.post('/login', credentials)
   
   // After
   return api.post('/auth/login', credentials)
   ```

4. **Test Again**
   - Restart frontend dev server
   - Clear browser cache
   - Repeat UI test
   - Verify 200 OK response

5. **Mark Complete**
   - Update progress report
   - Update task file

---

## 📈 Success Metrics

### Goal: 100% Alignment

- ✅ All HIGH priority tests passing
- ✅ All MEDIUM priority tests passing
- ✅ All service files updated
- ✅ Zero 404 errors on API calls
- ✅ UI functions correctly

---

## 🎯 Next Actions

1. ✅ Run master agent: `node scripts/master-ui-test-agent.js`
2. ⏳ Follow browser test instructions
3. ⏳ Test authentication first (HIGH priority)
4. ⏳ Document all misalignments
5. ⏳ Fix service files
6. ⏳ Re-test after fixes
7. ⏳ Complete all categories
8. ⏳ Generate final report

---

## 🤝 Collaboration

### For Developers:
- Follow the test instructions
- Update progress report after each test
- Document any issues found
- Fix misalignments immediately

### For QA:
- Verify each fix works in UI
- Test edge cases
- Ensure no regressions
- Sign off on completed categories

---

**Status:** Ready for Testing  
**Last Updated:** January 18, 2026  
**Completion:** 0% (0/37 tests)

---

*Run the master agent to begin testing!*
