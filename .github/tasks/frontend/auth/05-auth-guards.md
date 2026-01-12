# Auth Guards Migration Tasks

**Category:** Frontend > Auth > Guards & Protection
**Total Tasks:** 70
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 4.5 hours

---

## File Creation Tasks (8 tasks)

- [ ] Create `/public/js/auth-guard.js` file
- [ ] Create `/src/guards/AuthGuard.jsx` (React version)
- [ ] Create `/src/guards/GuestGuard.jsx` (React version)
- [ ] Create `/src/guards/RoleGuard.jsx` (React version)
- [ ] Set up file structure and imports
- [ ] Add JSDoc documentation
- [ ] Create test files
- [ ] Add error handling

## Authentication Check Functions (15 tasks)

### Check User Authenticated (8 tasks)
- [ ] Create `isAuthenticated()` function
- [ ] Check for JWT token in localStorage/cookies
- [ ] Validate token expiration
- [ ] Verify token format
- [ ] Decode token payload
- [ ] Return authentication status
- [ ] Handle invalid tokens
- [ ] Handle expired tokens

### Get Current User (7 tasks)
- [ ] Create `getCurrentUser()` function
- [ ] Fetch user data from token
- [ ] Check if user data is cached
- [ ] Fetch fresh user data from API if needed
- [ ] Return user object
- [ ] Handle fetch errors
- [ ] Cache user data

## Route Protection (20 tasks)

### Protected Route Guard (10 tasks)
- [ ] Create `requireAuth()` guard function
- [ ] Check authentication status on route access
- [ ] Redirect to login if not authenticated
- [ ] Save intended destination URL
- [ ] Redirect back after login
- [ ] Show loading state during check
- [ ] Handle token refresh if expired
- [ ] Allow route access if authenticated
- [ ] Log access attempts
- [ ] Handle guard errors

### Guest Only Routes (5 tasks)
- [ ] Create `requireGuest()` guard function
- [ ] Check if user is authenticated
- [ ] Redirect to dashboard if already logged in
- [ ] Allow access if not authenticated
- [ ] Handle errors

### Email Verification Guard (5 tasks)
- [ ] Create `requireVerified()` guard function
- [ ] Check if user email is verified
- [ ] Redirect to verification pending page if not
- [ ] Allow access if verified
- [ ] Handle errors

## Role-Based Access Control (15 tasks)

### Role Check Function (5 tasks)
- [ ] Create `hasRole(role)` function
- [ ] Extract user roles from token/user data
- [ ] Check if user has required role
- [ ] Support multiple role check
- [ ] Return authorization status

### Permission Check (5 tasks)
- [ ] Create `hasPermission(permission)` function
- [ ] Extract user permissions
- [ ] Check if user has specific permission
- [ ] Support multiple permissions
- [ ] Return permission status

### Role Guard Implementation (5 tasks)
- [ ] Create `requireRole(role)` guard function
- [ ] Check user has required role
- [ ] Redirect to unauthorized page if not
- [ ] Allow access if authorized
- [ ] Log unauthorized attempts

## Token Management (12 tasks)

### Token Refresh (6 tasks)
- [ ] Create `refreshAuthToken()` function
- [ ] Check if refresh token exists
- [ ] Send refresh request to API
- [ ] Store new access token
- [ ] Store new refresh token
- [ ] Handle refresh failure (logout)

### Auto Token Refresh (6 tasks)
- [ ] Implement token expiration monitoring
- [ ] Calculate time until expiration
- [ ] Trigger refresh before expiration (5 min before)
- [ ] Set up auto-refresh interval
- [ ] Clear interval on logout
- [ ] Handle refresh errors

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Auth API, Token Storage Utilities
