# API-Only Backend Refactoring Plan

## Overview
Refactor the backend to be **API-only** - remove all HTML page serving and ensure all APIs require JWT authentication.

**Current State:**
- Backend serves old HTML pages (login.html, register.html, home.html, etc.)
- Backend has `app.use(express.static('public'))` serving legacy app
- Mix of API routes (with JWT) and HTML page routes
- Frontend (React) is separate on port 5173 (dev) / served from backend (production)

**Target State:**
- Backend serves ONLY JSON API responses
- All API routes require JWT authentication (except login/register)
- Remove all HTML page serving routes
- Frontend consumes backend APIs exclusively
- Production: Backend serves built React app + APIs

---

## Phase 1: API Route Inventory & Analysis

### Task 1.1: Catalog All API Routes
**Status:** Not Started

**Subagent Task:** "Analyze index.js and create a comprehensive list of all API routes, categorized by:
- Authentication routes (login, register, verify-email, etc.)
- Protected routes (require JWT)
- Unprotected routes (no JWT)
- Route patterns (/api/* vs other patterns)
- Authentication middleware usage

Return a structured JSON/markdown report with:
- Route path, HTTP method, middleware, handler location (line number)
- Whether JWT is required
- Any issues (missing auth, inconsistent patterns)"

**Expected Output:** API_ROUTES_INVENTORY.md

---

### Task 1.2: Catalog All HTML Serving Routes
**Status:** Not Started

**Subagent Task:** "Search index.js for all routes that serve HTML files (res.sendFile, .html files). Create a list of:
- Route path (e.g., /login, /home, /profile)
- HTML file served (e.g., public/login.html)
- Line number in index.js
- Whether route is still needed (check if React app has equivalent page)

Return structured report of all HTML routes to be removed."

**Expected Output:** HTML_ROUTES_TO_REMOVE.md

---

## Phase 2: Authentication & Security Audit

### Task 2.1: JWT Authentication Verification
**Status:** Not Started

**Subagent Task:** "Audit all API routes to ensure JWT authentication is properly implemented:
- Find all routes that SHOULD require auth but don't have authenticateToken middleware
- Verify authenticateToken middleware implementation
- Check for public routes that shouldn't be public
- Identify any routes using session-based auth instead of JWT

Return security report with:
- Routes missing JWT protection
- Vulnerable endpoints
- Recommended fixes"

**Expected Output:** JWT_SECURITY_AUDIT.md

---

### Task 2.2: Public vs Protected Route Classification
**Status:** Not Started

**Routes that SHOULD be public (no JWT):**
- POST /api/register
- POST /api/login
- POST /api/verify-email
- POST /api/forgot-password
- POST /api/reset-password
- POST /api/security-questions/verify
- GET /api/health (if exists)

**All other routes MUST require JWT.**

**Subagent Task:** "Review all API routes and create two lists:
1. Public routes (should NOT require JWT) - verify they are truly public endpoints
2. Protected routes (MUST require JWT) - verify authenticateToken is present

Flag any route that doesn't match the expected pattern."

**Expected Output:** ROUTE_CLASSIFICATION.md

---

## Phase 3: Remove Legacy HTML Serving

### Task 3.1: Remove HTML Page Routes
**Status:** Not Started

**Routes to DELETE:**
```javascript
app.get('/login', ...)           // Line ~4100
app.get('/register', ...)        // Line ~4103
app.get('/home', ...)            // Line ~4106
app.get('/profile', ...)         // Line ~4114
app.get('/profile-social', ...)  // Line ~4117
app.get('/profile-test', ...)    // Line ~4123
app.get('/profile-debug', ...)   // Line ~4129
app.get('/friends', ...)         // Line ~4135
app.get('/groups', ...)          // Line ~4138
app.get('/group-chat', ...)      // Line ~4141
app.get('/reset-password', ...) // Line ~4144
app.get('/security-questions', ...) // Line ~4147
app.get('/video-call', ...)      // Line ~4150
// ... and any other HTML serving routes
```

**Subagent Task:** "Remove all HTML page serving routes from index.js:
1. Read the HTML_ROUTES_TO_REMOVE.md file
2. Remove each route identified
3. Verify no references to public/*.html files remain (except static file serving)
4. Keep only the production React app serving route (app.get('*', ...) at end)
5. Test that no routes are broken after removal

Return summary of removed routes and any issues encountered."

**Expected Output:** Code changes in index.js

---

### Task 3.2: Clean Up Static File Serving
**Status:** Not Started

**Current:**
```javascript
app.use(express.static('public'));  // Serves old HTML app
```

**Should become:**
```javascript
// Only serve uploads/avatars from public
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/avatars', express.static(path.join(__dirname, 'public/avatars')));
```

**Subagent Task:** "Refactor static file serving:
1. Remove app.use(express.static('public'))
2. Add specific routes for /uploads and /avatars only
3. Verify React app can still access uploaded files
4. Update any hardcoded references to /uploads or /avatars in code
5. Test that media files (profile pics, chat attachments) still load

Return summary of changes and verification test results."

**Expected Output:** Code changes in index.js

---

## Phase 4: API Route Standardization

### Task 4.1: Ensure All Routes Use /api Prefix
**Status:** Not Started

**Subagent Task:** "Audit all routes and ensure they follow /api/* pattern:
1. Find any routes that don't start with /api/ (except auth routes)
2. Rename routes to use /api/ prefix consistently
3. Update frontend API calls if routes change
4. Document all route changes for frontend team

Return:
- List of renamed routes (old -> new)
- Frontend files that need updating
- API documentation with new route structure"

**Expected Output:** ROUTE_RENAME_MAP.md + code changes

---

### Task 4.2: Add Missing JWT Protection
**Status:** Not Started

**Based on JWT_SECURITY_AUDIT.md findings:**

**Subagent Task:** "Add authenticateToken middleware to all protected routes:
1. Review JWT_SECURITY_AUDIT.md
2. Add authenticateToken to routes missing it
3. Verify middleware order (authenticateToken should come before handler)
4. Test each modified route with/without valid JWT
5. Document which routes were updated

Return summary of protected routes and test results."

**Expected Output:** Code changes in index.js + PROTECTED_ROUTES_VERIFIED.md

---

## Phase 5: API Response Standardization

### Task 5.1: Standardize Error Responses
**Status:** Not Started

**All API errors should return:**
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

**Subagent Task:** "Audit and standardize all error responses:
1. Find all res.status(4xx/5xx) responses
2. Ensure consistent error format
3. Add error codes (INVALID_TOKEN, USER_NOT_FOUND, etc.)
4. Create error handling middleware
5. Update all routes to use standard error format

Return list of error codes and updated routes."

**Expected Output:** ERROR_CODES.md + code changes

---

### Task 5.2: Standardize Success Responses
**Status:** Not Started

**All API success responses should return:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Subagent Task:** "Standardize all success responses:
1. Audit all res.status(200/201) responses
2. Ensure consistent success format with 'success: true'
3. Wrap response data in 'data' field
4. Update frontend to handle new response format
5. Test all API endpoints

Return list of updated routes and frontend changes needed."

**Expected Output:** Code changes + RESPONSE_FORMAT_MIGRATION.md

---

## Phase 6: Frontend API Integration

### Task 6.1: Update Frontend API Calls
**Status:** Not Started

**Subagent Task:** "Update React frontend to match new backend API structure:
1. Find all fetch/axios calls in client/src
2. Update API endpoints if routes changed
3. Update response handling for new format
4. Add JWT token to all protected route requests
5. Test all API integrations

Return:
- List of updated files
- Any broken API calls
- Test coverage report"

**Expected Output:** Code changes in client/src + API_INTEGRATION_TEST.md

---

### Task 6.2: Remove Frontend Legacy Code
**Status:** Not Started

**Subagent Task:** "Clean up frontend code referencing old backend:
1. Remove any references to old HTML pages
2. Remove hardcoded URLs (should use API_BASE_URL)
3. Remove session-based auth code (use JWT only)
4. Update environment variables
5. Verify no dead code remains

Return cleanup summary and list of removed files/code."

**Expected Output:** Code changes in client/src

---

## Phase 7: Testing & Validation

### Task 7.1: API Endpoint Testing
**Status:** Not Started

**Subagent Task:** "Create comprehensive API tests:
1. Test all public endpoints (login, register, etc.)
2. Test all protected endpoints with valid JWT
3. Test all protected endpoints without JWT (should fail)
4. Test all protected endpoints with expired JWT (should fail)
5. Test error handling and response formats
6. Create Postman/Thunder Client collection

Return:
- Test results report
- API test collection
- Coverage statistics"

**Expected Output:** API_TEST_RESULTS.md + test collection JSON

---

### Task 7.2: Integration Testing
**Status:** Not Started

**Subagent Task:** "Test full frontend-backend integration:
1. Test user registration flow
2. Test login and JWT token storage
3. Test authenticated user actions (messages, posts, profile)
4. Test file uploads (avatars, attachments)
5. Test real-time features (Socket.IO + JWT)
6. Test logout and token expiry

Return integration test report with pass/fail status."

**Expected Output:** INTEGRATION_TEST_REPORT.md

---

## Phase 8: Documentation & Deployment

### Task 8.1: Update API Documentation
**Status:** Not Started

**Subagent Task:** "Create comprehensive API documentation:
1. Document all API endpoints (path, method, auth required)
2. Document request/response formats
3. Document error codes
4. Create OpenAPI/Swagger spec
5. Add code examples for each endpoint

Return API documentation in Markdown + Swagger YAML."

**Expected Output:** API_DOCUMENTATION.md + swagger.yaml

---

### Task 8.2: Update Deployment Configuration
**Status:** Not Started

**Files to update:**
- render.yaml (already configured)
- README.md (update architecture section)
- BACKEND_README.md (update with API-only info)
- Environment variables documentation

**Subagent Task:** "Update deployment documentation:
1. Update architecture diagrams (show API-only backend)
2. Document environment variables needed
3. Update Render deployment steps
4. Add troubleshooting guide
5. Create production deployment checklist

Return updated documentation files."

**Expected Output:** Updated .md files

---

## Phase 9: Cleanup & Optimization

### Task 9.1: Remove Legacy Files
**Status:** Not Started

**Files/folders to archive or remove:**
- public/login.html
- public/register.html
- public/home.html
- public/profile.html
- public/friends.html
- public/groups.html
- public/*.html (all legacy HTML files)
- public/styles/* (old CSS files)
- public/js/* (old JavaScript files)

**Keep:**
- public/uploads/* (user uploads)
- public/avatars/* (user avatars)

**Subagent Task:** "Clean up legacy frontend files:
1. Move public/*.html to archive/legacy/ folder
2. Move public/styles to archive/legacy/
3. Move public/js to archive/legacy/
4. Keep only uploads and avatars in public/
5. Update .gitignore if needed
6. Verify app still works after cleanup

Return cleanup summary and folder structure."

**Expected Output:** Folder structure changes + CLEANUP_SUMMARY.md

---

### Task 9.2: Code Optimization
**Status:** Not Started

**Subagent Task:** "Optimize backend code:
1. Remove unused dependencies
2. Remove commented-out code
3. Consolidate duplicate route handlers
4. Move route handlers to separate files (controllers)
5. Improve error handling
6. Add input validation for all routes

Return optimization report and code changes."

**Expected Output:** Code refactoring + OPTIMIZATION_REPORT.md

---

## Success Criteria

✅ **Backend:**
- No HTML page serving routes (except React app catch-all)
- All API routes use /api/* prefix
- All protected routes require JWT authentication
- Consistent error/success response format
- Static file serving only for uploads/avatars

✅ **Frontend:**
- All API calls use JWT token
- No references to old HTML pages
- Consistent API response handling
- All features working with API-only backend

✅ **Testing:**
- 100% API endpoint test coverage
- All integration tests passing
- JWT authentication verified on all protected routes

✅ **Documentation:**
- Complete API documentation
- Updated deployment guides
- Clean codebase with no legacy code

---

## Execution Plan

**Master Agent Workflow:**
1. Read this document
2. Create manage_todo_list with high-level phases
3. Launch subagents for each task in sequence
4. Collect subagent reports
5. Verify each phase before proceeding
6. Update this document with progress
7. Create final summary report

**Subagent Responsibilities:**
- Execute specific task autonomously
- Return structured report
- Flag any blockers or issues
- Suggest improvements if found

---

## Progress Tracking

| Phase | Status | Assignee | Completion Date |
|-------|--------|----------|-----------------|
| Phase 1: API Inventory | Not Started | - | - |
| Phase 2: Security Audit | Not Started | - | - |
| Phase 3: Remove Legacy | Not Started | - | - |
| Phase 4: Standardization | Not Started | - | - |
| Phase 5: Response Format | Not Started | - | - |
| Phase 6: Frontend Update | Not Started | - | - |
| Phase 7: Testing | Not Started | - | - |
| Phase 8: Documentation | Not Started | - | - |
| Phase 9: Cleanup | Not Started | - | - |

---

**Last Updated:** 2026-01-14
**Branch:** feature/api-only-backend
**Estimated Duration:** 8-12 hours (with subagents)
