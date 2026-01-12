# E2E Testing with Cypress

This directory contains end-to-end tests for the WebSocket Chat application.

## Setup

```bash
cd e2e
npm install
```

## Running Tests

### Open Cypress Test Runner
```bash
npm run cypress:open
```

### Run Tests Headless
```bash
npm run cypress:run
```

### Run Tests in CI/CD
```bash
npm run test:e2e
```

## Test Suites

### 1. Authentication (`auth.cy.js`)
- User registration
- User login
- Logout
- Invalid credentials handling

### 2. Chat (`chat.cy.js`)
- Display chat list
- Search users
- Send messages
- Typing indicators
- File uploads

### 3. Stories (`stories.cy.js`)
- View stories
- Create stories
- Navigate between stories
- Story interactions

### 4. Profile (`profile.cy.js`)
- View profile
- Edit profile
- Follow/unfollow users
- View followers/following

## Custom Commands

### `cy.login(email, password)`
Logs in a user with given credentials.

### `cy.register(userData)`
Registers a new user with provided data.

### `cy.logout()`
Logs out the current user.

## Test Data

Tests use dynamic data with timestamps to avoid conflicts:
- Email: `test${Date.now()}@example.com`
- Handle: `testuser${Date.now()}`

## Running Locally

1. Start backend server: `npm run dev` (in root)
2. Start frontend: `npm run dev` (in client/)
3. Run E2E tests: `npm run test:e2e` (in e2e/)

## CI/CD Integration

Add to your CI pipeline:
```yaml
- name: E2E Tests
  run: |
    cd e2e
    npm install
    npm run test:e2e
```

## Coverage

E2E tests cover critical user journeys:
- ✅ Authentication flows
- ✅ Chat messaging
- ✅ Stories creation/viewing
- ✅ Profile management
- ✅ Social features (follow/unfollow)

Total: 20+ E2E test scenarios
