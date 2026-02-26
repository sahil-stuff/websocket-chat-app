# Dating System Testing Guide

## Overview

This guide provides comprehensive testing procedures for the Dual-Profile Dating System, covering backend, frontend, integration, and user acceptance testing.

---

## Test Credentials

Use these accounts for testing:

**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`
- Handle: `hehe_beka`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`
- Handle: `yo_aevin`

---

## Backend Testing

### 1. Server Startup Test

**Objective:** Verify server starts without errors

```bash
# Start server
node index.js

# Expected output:
# ✅ MongoDB connected
# ✅ WebSocket server initialized
# ✅ Server running on port 4000
# ✅ No error messages

# Wait 10 seconds, then stop with Ctrl+C
```

**Pass Criteria:**
- ✅ Server starts successfully
- ✅ No error messages in console
- ✅ All services initialize
- ✅ Database connects

### 2. API Endpoint Tests

#### Test: Create Dating Profile

```bash
# Login first to get JWT token
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "bekajames@gmail.com",
    "password": "Apply@2021"
  }'

# Save the token from response
TOKEN="<your_jwt_token>"

# Create dating profile
curl -X POST http://localhost:4000/api/dating/profile/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "displayName": "Beka",
    "bio": "Love hiking and coffee",
    "age": 28,
    "gender": "male",
    "photos": [{
      "url": "/uploads/avatars/default.jpg",
      "order": 0,
      "isPrimary": true
    }],
    "interests": ["sports", "music", "travel"],
    "activities": ["hiking", "concerts", "coffee"],
    "profession": "technology",
    "preferences": {
      "ageRange": { "min": 25, "max": 35 },
      "genderPreference": ["female"],
      "searchRadius": 20,
      "relationshipGoals": ["dating", "friendship"]
    },
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060,
      "accuracy": 10
    }
  }'
```

**Expected Response:** `201 Created`
```json
{
  "success": true,
  "data": { ... },
  "message": "Dating profile created successfully"
}
```

#### Test: Get Dating Profile

```bash
curl -X GET http://localhost:4000/api/dating/profile \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:** `200 OK` with profile data

#### Test: Update Dating Profile

```bash
curl -X PUT http://localhost:4000/api/dating/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "bio": "Updated bio text",
    "interests": ["sports", "music", "art"]
  }'
```

**Expected Response:** `200 OK` with updated profile

#### Test: Get Discovery Feed

```bash
curl -X GET "http://localhost:4000/api/dating/discovery/feed?page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:** `200 OK` with array of profiles

#### Test: Like Profile

```bash
# Get a profile ID from discovery feed first
PROFILE_ID="<target_profile_id>"

curl -X POST "http://localhost:4000/api/dating/discovery/like/$PROFILE_ID" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:** `200 OK` with action data

#### Test: Get Matches

```bash
curl -X GET http://localhost:4000/api/dating/matches \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:** `200 OK` with array of matches

### 3. Error Handling Tests

#### Test: Unauthorized Access

```bash
curl -X GET http://localhost:4000/api/dating/profile
# No Authorization header
```

**Expected Response:** `401 Unauthorized`

#### Test: Profile Not Found

```bash
curl -X GET http://localhost:4000/api/dating/profile \
  -H "Authorization: Bearer $TOKEN_WITHOUT_DATING_PROFILE"
```

**Expected Response:** `404 Not Found`

#### Test: Validation Error

```bash
curl -X POST http://localhost:4000/api/dating/profile/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "displayName": "",
    "age": 15
  }'
```

**Expected Response:** `400 Bad Request` with validation errors

#### Test: Daily Limit Reached

```bash
# Like 51 profiles (exceeds free tier limit of 50)
for i in {1..51}; do
  curl -X POST "http://localhost:4000/api/dating/discovery/like/$PROFILE_ID" \
    -H "Authorization: Bearer $TOKEN"
done
```

**Expected Response:** `422 Unprocessable Entity` on 51st request

---

## Frontend Testing

### 1. Build Test

```bash
cd client
npm run build
```

**Pass Criteria:**
- ✅ Build completes successfully
- ✅ No TypeScript errors
- ✅ No ESLint errors
- ✅ No missing imports
- ✅ No duplicate declarations

### 2. Dating Profile Creation Flow

**⚠️ CRITICAL: Use Incognito/Private Window**

1. Open browser in incognito mode (Ctrl+Shift+N or Cmd+Shift+N)
2. Navigate to `http://localhost:5173`
3. Login with test credentials
4. Navigate to `/dating/create`

**Step 1: Basic Info**
- [ ] Form displays correctly
- [ ] All fields are editable
- [ ] Validation works (try empty fields)
- [ ] "Next" button works
- [ ] Progress indicator shows step 1/4

**Step 2: Photos**
- [ ] Photo upload works
- [ ] Can mark photo as primary
- [ ] Can reorder photos
- [ ] Can delete photos
- [ ] Maximum 6 photos enforced
- [ ] "Next" button works
- [ ] Progress indicator shows step 2/4

**Step 3: Interests**
- [ ] Interest checkboxes display
- [ ] Can select multiple interests
- [ ] Activity checkboxes display
- [ ] Can select multiple activities
- [ ] "Next" button works
- [ ] Progress indicator shows step 3/4

**Step 4: Preferences**
- [ ] Age range sliders work
- [ ] Gender preference checkboxes work
- [ ] Search radius slider works
- [ ] Relationship goals checkboxes work
- [ ] "Create Profile" button works
- [ ] Progress indicator shows step 4/4

**After Creation:**
- [ ] Success toast appears
- [ ] Redirects to discovery feed
- [ ] Profile data is saved

### 3. Discovery Feed Testing

**⚠️ CRITICAL: Use Incognito/Private Window**

1. Navigate to `/discovery`

**Feed Display:**
- [ ] Profiles load and display
- [ ] Profile cards show: photo, name, age, bio, distance, compatibility score
- [ ] Verified badge shows (if verified)
- [ ] Loading spinner shows while loading
- [ ] Empty state shows if no profiles

**Swipe Actions:**
- [ ] Like button works
- [ ] Pass button works
- [ ] Success toast shows after action
- [ ] Next profile loads automatically
- [ ] Daily limit warning shows when approaching limit
- [ ] Error toast shows if limit reached

**Pagination:**
- [ ] "Load More" button appears
- [ ] Clicking loads next page
- [ ] Loading spinner shows while loading
- [ ] No duplicate profiles

### 4. Matches Page Testing

**⚠️ CRITICAL: Use Incognito/Private Window**

1. Navigate to `/discovery/matches`

**Matches Display:**
- [ ] Matches load and display
- [ ] Match cards show: photo, name, age, compatibility score, match date
- [ ] Empty state shows if no matches
- [ ] Loading spinner shows while loading

**Match Actions:**
- [ ] Click match card opens chat (if implemented)
- [ ] Unmatch button works
- [ ] Confirmation modal appears
- [ ] Unmatch removes match from list
- [ ] Success toast shows

### 5. Settings Page Testing

**⚠️ CRITICAL: Use Incognito/Private Window**

1. Navigate to `/dating/settings`

**Profile Tab:**
- [ ] Current profile data displays
- [ ] Can edit display name
- [ ] Can edit bio
- [ ] Can add/remove photos
- [ ] Save button works
- [ ] Success toast shows

**Privacy Tab:**
- [ ] Show age toggle works
- [ ] Show distance toggle works
- [ ] Show last active toggle works
- [ ] Incognito mode toggle works
- [ ] Pause profile toggle works
- [ ] Save button works

**Preferences Tab:**
- [ ] Age range sliders work
- [ ] Gender preference checkboxes work
- [ ] Search radius slider works
- [ ] Relationship goals checkboxes work
- [ ] Verified only toggle works
- [ ] Save button works

**Blocked Tab:**
- [ ] Blocked profiles list displays
- [ ] Unblock button works
- [ ] Confirmation modal appears
- [ ] Profile removed from list

**Danger Zone Tab:**
- [ ] Delete profile button shows
- [ ] Confirmation modal appears
- [ ] Delete works
- [ ] Redirects to profile creation

---

## Integration Testing

### Multi-User Match Flow

**⚠️ CRITICAL: Use 2 Incognito/Private Windows**

**Setup:**
1. Open 2 incognito browser windows
2. Window 1: Login as User 1 (bekajames@gmail.com)
3. Window 2: Login as User 2 (blackaevin@gmail.com)
4. Both users create dating profiles

**Test Mutual Like:**

**Window 1 (User 1):**
1. Navigate to `/discovery`
2. Find User 2's profile
3. Click "Like" button
4. Verify success toast appears

**Window 2 (User 2):**
1. Navigate to `/discovery`
2. Find User 1's profile
3. Click "Like" button
4. **VERIFY:** Match notification toast appears immediately
5. Navigate to `/discovery/matches`
6. **VERIFY:** User 1 appears in matches list

**Window 1 (User 1):**
1. **VERIFY:** Match notification toast appeared
2. Navigate to `/discovery/matches`
3. **VERIFY:** User 2 appears in matches list

**Pass Criteria:**
- ✅ Both users receive match notification in real-time
- ✅ Match appears in both users' matches lists
- ✅ Compatibility score is displayed
- ✅ Distance is displayed
- ✅ No errors in console

### Test Unmatch Flow

**Window 1 (User 1):**
1. Navigate to `/discovery/matches`
2. Find User 2's match
3. Click "Unmatch" button
4. Confirm in modal
5. **VERIFY:** Match removed from list
6. **VERIFY:** Success toast appears

**Window 2 (User 2):**
1. **VERIFY:** Unmatch notification toast appears immediately
2. Navigate to `/discovery/matches`
3. **VERIFY:** User 1 no longer in matches list

**Pass Criteria:**
- ✅ Both users receive unmatch notification in real-time
- ✅ Match removed from both users' lists
- ✅ No errors in console

---

## WebSocket Testing

### Test Real-Time Events

**Setup:**
1. Open browser console (F12)
2. Navigate to dating pages
3. Monitor console for WebSocket messages

**Test Match Event:**
```javascript
// In console, listen for events
socket.on('discovery:new_match', (data) => {
  console.log('Match event received:', data);
});

// Perform mutual like
// Verify event is received
```

**Expected Event Payload:**
```json
{
  "matchId": "...",
  "otherProfile": { ... },
  "compatibilityScore": 85,
  "distance": 5.2,
  "matchedAt": "..."
}
```

**Test Like Received Event:**
```javascript
socket.on('discovery:like_received', (data) => {
  console.log('Like received:', data);
});
```

**Test Unmatch Event:**
```javascript
socket.on('discovery:unmatched', (data) => {
  console.log('Unmatched:', data);
});
```

---

## Performance Testing

### Load Testing

```bash
# Install artillery
npm install -g artillery

# Create load test config
cat > load-test.yml << EOF
config:
  target: 'http://localhost:4000'
  phases:
    - duration: 60
      arrivalRate: 10
scenarios:
  - name: "Discovery Feed"
    flow:
      - get:
          url: "/api/dating/discovery/feed"
          headers:
            Authorization: "Bearer {{token}}"
EOF

# Run load test
artillery run load-test.yml
```

**Pass Criteria:**
- ✅ Response time < 500ms (p95)
- ✅ Error rate < 1%
- ✅ No memory leaks
- ✅ No database connection issues

### Geospatial Query Performance

```javascript
// Test discovery feed with various search radii
const radii = [5, 10, 20, 50, 100];

for (const radius of radii) {
  const start = Date.now();
  const feed = await generateDiscoveryFeed(profileId, { searchRadius: radius });
  const duration = Date.now() - start;
  console.log(`Radius ${radius}km: ${duration}ms, ${feed.length} profiles`);
}
```

**Pass Criteria:**
- ✅ 5km: < 200ms
- ✅ 10km: < 300ms
- ✅ 20km: < 500ms
- ✅ 50km: < 1000ms
- ✅ 100km: < 2000ms

---

## Security Testing

### Test Authentication

```bash
# Test without token
curl -X GET http://localhost:4000/api/dating/profile

# Expected: 401 Unauthorized
```

### Test Authorization

```bash
# Try to access another user's profile
curl -X PUT http://localhost:4000/api/dating/profile \
  -H "Authorization: Bearer $USER1_TOKEN" \
  -d '{"_id": "$USER2_PROFILE_ID", "bio": "Hacked"}'

# Expected: 403 Forbidden or profile not updated
```

### Test Input Validation

```bash
# Test XSS
curl -X POST http://localhost:4000/api/dating/profile/create \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "displayName": "<script>alert(1)</script>",
    "bio": "<img src=x onerror=alert(1)>"
  }'

# Expected: Input sanitized or rejected
```

### Test SQL Injection (NoSQL)

```bash
# Test NoSQL injection
curl -X GET "http://localhost:4000/api/dating/profile?_id[$ne]=null" \
  -H "Authorization: Bearer $TOKEN"

# Expected: Query sanitized or rejected
```

---

## Regression Testing

After any code changes, run this checklist:

- [ ] Server starts without errors
- [ ] Frontend builds without errors
- [ ] Can create dating profile
- [ ] Can view discovery feed
- [ ] Can like/pass profiles
- [ ] Can view matches
- [ ] Can unmatch
- [ ] WebSocket events work
- [ ] Settings page works
- [ ] No console errors
- [ ] No broken UI elements

---

## Test Automation

### Unit Tests

```bash
# Run backend unit tests
npm test

# Run frontend unit tests
cd client && npm test
```

### Integration Tests

```bash
# Run integration tests
npm run test:integration
```

### E2E Tests (if implemented)

```bash
# Run Cypress tests
cd client && npm run test:e2e
```

---

## Bug Reporting Template

When reporting bugs, include:

```markdown
## Bug Description
[Clear description of the issue]

## Steps to Reproduce
1. Step 1
2. Step 2
3. Step 3

## Expected Behavior
[What should happen]

## Actual Behavior
[What actually happens]

## Environment
- Browser: [Chrome 120, Firefox 121, etc.]
- OS: [Windows 11, macOS 14, etc.]
- Server: [Development, Staging, Production]

## Screenshots
[Attach screenshots if applicable]

## Console Errors
[Paste any console errors]

## Additional Context
[Any other relevant information]
```

---

## Test Coverage Goals

- Backend: > 80% code coverage
- Frontend: > 70% code coverage
- Integration: All critical paths tested
- E2E: All user flows tested

---

**Last Updated:** February 24, 2026  
**Version:** 1.0.0
