# Master Task List - UI/UX Improvements & Features

## 🎯 PHASE 1: Critical UI Fixes (Priority: HIGH)

### Task 1.1: Remove Current User from Online Users List
**Issue**: User sees themselves in the online users list with "Online" status
**Fix**: Filter out current user from online users display
**Files**: 
- `client/src/components/users/OnlineUsers.jsx`
- `client/src/pages/Friends.jsx`
**Estimated Time**: 15 minutes

### Task 1.2: Fix Message & Add Friend Buttons
**Issue**: Buttons visible but non-functional when clicking on user from online users
**Fix**: 
- Implement message functionality (navigate to chat with user)
- Implement add friend functionality (send friend request)
- Add loading states and success/error feedback
**Files**:
- `client/src/pages/Profile.jsx` or user profile modal
- `client/src/services/friendService.js`
- `client/src/services/chatService.js`
**Estimated Time**: 45 minutes

### Task 1.3: Hide Left Menu Panel in Story Creation
**Issue**: Left sidebar visible during story creation, clutters the UI
**Fix**:
- Auto-hide left panel when entering story creation mode
- Add toggle button to show/hide left panel
- Smooth animation for panel hide/show
**Files**:
- `client/src/components/stories/StoryCreator.jsx`
- `client/src/components/layouts/MainLayout.jsx`
**Estimated Time**: 30 minutes

---

## 🎯 PHASE 2: Story Creation Enhancements (Priority: HIGH)

### Task 2.1: Implement Camera Capture
**Issue**: Capture button currently opens gallery instead of camera
**Fix**:
- Use `navigator.mediaDevices.getUserMedia()` for camera access
- Implement live camera preview
- Add capture button to take photo
- Add switch camera button (front/back)
**Files**:
- `client/src/components/stories/StoryCreator.jsx`
- Create new: `client/src/components/stories/CameraCapture.jsx`
**Estimated Time**: 1 hour

### Task 2.2: Implement AR Face Filters
**Issue**: No AR filters available
**Fix**:
- Integrate face detection library (face-api.js or MediaPipe)
- Create filter overlay system
- Implement filters:
  - Dog ears & nose
  - Cat whiskers
  - Glasses
  - Flower crown
  - Sparkles
- Optimize for smooth 30+ FPS
**Files**:
- Create new: `client/src/components/stories/filters/FaceFilters.jsx`
- Create new: `client/src/utils/faceDetection.js`
- Create new: `client/src/components/stories/filters/FilterSelector.jsx`
**Estimated Time**: 3-4 hours

### Task 2.3: Implement Color Filters
**Issue**: Color filters exist but may not be fully functional
**Fix**:
- Ensure all filters work (NORMAL, VINTAGE, VIVID, MONO, WARM)
- Add real-time preview
- Optimize filter application
**Files**:
- `client/src/components/stories/StoryCreator.jsx`
- `client/src/utils/imageFilters.js`
**Estimated Time**: 45 minutes

### Task 2.4: Complete Story Creation Features
**Issue**: Some features may be incomplete
**Fix**:
- Text editing (already implemented, verify)
- Stickers/emojis
- Drawing tool
- Music/audio overlay
- Location tagging
- Mentions
**Files**:
- `client/src/components/stories/StoryCreator.jsx`
- `client/src/components/stories/EnhancedStoryCreator.jsx`
**Estimated Time**: 2 hours

---

## 🎯 PHASE 3: Master/Sub-Agent Ecosystem (Priority: MEDIUM)

### Task 3.1: Design Agent Architecture
**Components**:
- Master Agent: Task coordinator and delegator
- Sub-Agents: Specialized workers (UI, Backend, Testing, etc.)
- Task Queue: Priority-based task management
- Communication Protocol: Agent-to-agent messaging
**Deliverable**: Architecture document
**Estimated Time**: 1 hour

### Task 3.2: Implement Master Agent
**Features**:
- Task analysis and breakdown
- Sub-agent selection based on task type
- Progress monitoring
- Result aggregation
**Files**:
- Create new: `agents/MasterAgent.js`
- Create new: `agents/TaskQueue.js`
**Estimated Time**: 2 hours

### Task 3.3: Implement Sub-Agents
**Types**:
- UI Agent: Frontend components and styling
- Backend Agent: API endpoints and database
- Testing Agent: Test creation and execution
- Documentation Agent: Code documentation
- Debugging Agent: Error analysis and fixes
**Files**:
- Create new: `agents/subagents/UIAgent.js`
- Create new: `agents/subagents/BackendAgent.js`
- Create new: `agents/subagents/TestingAgent.js`
- Create new: `agents/subagents/DocumentationAgent.js`
- Create new: `agents/subagents/DebuggingAgent.js`
**Estimated Time**: 4 hours

### Task 3.4: Implement Task Management System
**Features**:
- Task creation and assignment
- Priority levels (Critical, High, Medium, Low)
- Status tracking (Pending, In Progress, Completed, Failed)
- Dependencies management
- Progress reporting
**Files**:
- Create new: `agents/TaskManager.js`
- Create new: `agents/models/Task.js`
**Estimated Time**: 2 hours

---

## 🎯 PHASE 4: Performance Optimization (Priority: MEDIUM)

### Task 4.1: Optimize AR Filter Performance
**Target**: 30+ FPS with filters active
**Optimizations**:
- Use WebGL for filter rendering
- Implement frame skipping for heavy filters
- Reduce face detection frequency
- Use Web Workers for processing
**Files**:
- `client/src/utils/faceDetection.js`
- Create new: `client/src/workers/filterWorker.js`
**Estimated Time**: 2 hours

### Task 4.2: Optimize Story Creation UI
**Optimizations**:
- Lazy load filter assets
- Debounce text input
- Optimize canvas rendering
- Reduce re-renders
**Files**:
- `client/src/components/stories/StoryCreator.jsx`
**Estimated Time**: 1 hour

---

## 📋 DETAILED TASK BREAKDOWN

### IMMEDIATE TASKS (Start Now)

#### ✅ Task 1.1: Remove Current User from Online Users
**Steps**:
1. Get current user ID from auth state
2. Filter online users array to exclude current user
3. Update UI to show filtered list
4. Test with multiple users

#### ✅ Task 1.2: Fix Message & Add Friend Buttons
**Steps**:
1. Implement message button:
   - Check if chat exists with user
   - Create chat if doesn't exist
   - Navigate to chat page
2. Implement add friend button:
   - Check if already friends
   - Send friend request
   - Show success/error message
   - Update button state

#### ✅ Task 1.3: Hide Left Panel in Story Creation
**Steps**:
1. Add state to MainLayout for panel visibility
2. Create context to control panel from child components
3. Add toggle button in story creator
4. Implement smooth slide animation
5. Save preference to localStorage

---

## 🚀 EXECUTION PLAN

### Sprint 1 (Today): Critical Fixes
- Task 1.1: Remove current user from online list ✅
- Task 1.2: Fix message & add friend buttons ✅
- Task 1.3: Hide left panel in story creation ✅

### Sprint 2 (Next): Story Features
- Task 2.1: Camera capture implementation
- Task 2.2: Basic AR filters (2-3 filters)
- Task 2.3: Color filter verification

### Sprint 3: Advanced Features
- Task 2.2: Complete AR filter set
- Task 2.4: Complete story creation features
- Task 4.1: Performance optimization

### Sprint 4: Agent Ecosystem
- Task 3.1: Architecture design
- Task 3.2: Master agent implementation
- Task 3.3: Sub-agents implementation
- Task 3.4: Task management system

---

## 📊 PROGRESS TRACKING

| Task | Status | Priority | Estimated | Actual |
|------|--------|----------|-----------|--------|
| 1.1 Remove current user | 🔄 In Progress | HIGH | 15m | - |
| 1.2 Fix buttons | ⏳ Pending | HIGH | 45m | - |
| 1.3 Hide left panel | ⏳ Pending | HIGH | 30m | - |
| 2.1 Camera capture | ⏳ Pending | HIGH | 1h | - |
| 2.2 AR filters | ⏳ Pending | HIGH | 4h | - |
| 2.3 Color filters | ⏳ Pending | MEDIUM | 45m | - |
| 2.4 Story features | ⏳ Pending | MEDIUM | 2h | - |
| 3.1 Agent architecture | ⏳ Pending | MEDIUM | 1h | - |
| 3.2 Master agent | ⏳ Pending | MEDIUM | 2h | - |
| 3.3 Sub-agents | ⏳ Pending | MEDIUM | 4h | - |
| 3.4 Task management | ⏳ Pending | MEDIUM | 2h | - |
| 4.1 AR optimization | ⏳ Pending | MEDIUM | 2h | - |
| 4.2 UI optimization | ⏳ Pending | LOW | 1h | - |

**Total Estimated Time**: ~22 hours
**Completion Target**: 3-4 days

---

## 🎯 SUCCESS CRITERIA

### Phase 1 Complete When:
- ✅ Current user not shown in online users list
- ✅ Message button opens chat with selected user
- ✅ Add friend button sends friend request
- ✅ Left panel hides automatically in story creation
- ✅ Toggle button works to show/hide panel

### Phase 2 Complete When:
- ✅ Camera capture works (not gallery)
- ✅ At least 5 AR face filters working
- ✅ Filters run at 30+ FPS
- ✅ All color filters functional
- ✅ Story creation features complete

### Phase 3 Complete When:
- ✅ Master agent can analyze and delegate tasks
- ✅ Sub-agents can execute specialized tasks
- ✅ Task queue manages priorities
- ✅ Progress tracking works
- ✅ Agents communicate effectively

### Phase 4 Complete When:
- ✅ AR filters maintain 30+ FPS
- ✅ No UI lag during story creation
- ✅ Smooth animations throughout

---

## 📝 NOTES

- All tasks should include unit tests
- Document all new features
- Maintain backward compatibility
- Follow existing code style
- Optimize for mobile devices
- Consider accessibility (a11y)

---

**Last Updated**: January 21, 2026
**Status**: Ready to Execute
**Next Action**: Start Task 1.1
