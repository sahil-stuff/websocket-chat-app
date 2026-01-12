# Testing Guide - WebSocket Chat Application

Comprehensive testing documentation for the WebSocket Chat application.

## Table of Contents

1. [Testing Overview](#testing-overview)
2. [Backend Testing](#backend-testing)
3. [Frontend Testing](#frontend-testing)
4. [Integration Testing](#integration-testing)
5. [E2E Testing](#e2e-testing)
6. [Performance Testing](#performance-testing)
7. [Test Coverage](#test-coverage)
8. [CI/CD Testing](#cicd-testing)

---

## Testing Overview

### Testing Stack

**Backend:**
- **Jest**: Test framework
- **Supertest**: API testing
- **MongoDB Memory Server**: In-memory database
- **Socket.IO Client**: WebSocket testing

**Frontend:**
- **Vitest**: Test framework
- **React Testing Library**: Component testing
- **MSW (Mock Service Worker)**: API mocking

**E2E:**
- **Cypress**: End-to-end testing
- **Playwright**: Alternative E2E framework

**Performance:**
- **Artillery**: Load testing
- **k6**: Performance testing

### Test Structure

```
tests/
├── unit/           # Unit tests
├── integration/    # Integration tests
├── e2e/           # End-to-end tests
└── performance/   # Performance tests
```

### Running Tests

```bash
# All tests
npm test

# Backend tests
npm run test:backend

# Frontend tests
npm run test:frontend

# E2E tests
npm run test:e2e

# Coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

---

## Backend Testing

### Unit Testing

**Test Structure:**
```javascript
describe('UserController', () => {
  describe('createUser', () => {
    it('should create a new user with valid data', async () => {
      // Arrange
      const userData = {
        email: 'test@example.com',
        password: 'Password123!',
        name: 'Test User'
      };
      
      // Act
      const user = await userController.createUser(userData);
      
      // Assert
      expect(user).toHaveProperty('id');
      expect(user.email).toBe(userData.email);
      expect(user.password).not.toBe(userData.password); // Hashed
    });
    
    it('should reject invalid email', async () => {
      const userData = {
        email: 'invalid-email',
        password: 'Password123!',
        name: 'Test User'
      };
      
      await expect(userController.createUser(userData))
        .rejects
        .toThrow('Invalid email');
    });
  });
});
```

**Model Testing:**
```javascript
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const User = require('../src/models/User');

describe('User Model', () => {
  let mongoServer;
  
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });
  
  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });
  
  afterEach(async () => {
    await User.deleteMany({});
  });
  
  it('should hash password before saving', async () => {
    const user = new User({
      email: 'test@example.com',
      password: 'plaintext',
      name: 'Test'
    });
    
    await user.save();
    
    expect(user.password).not.toBe('plaintext');
    expect(user.password.startsWith('$2')).toBe(true); // bcrypt hash
  });
  
  it('should not save duplicate emails', async () => {
    const userData = {
      email: 'test@example.com',
      password: 'password',
      name: 'Test'
    };
    
    await User.create(userData);
    
    await expect(User.create(userData))
      .rejects
      .toThrow(/duplicate key/);
  });
});
```

**Service Testing:**
```javascript
const messageService = require('../src/services/messageService');
const Message = require('../src/models/Message');
const io = require('../src/config/socket');

jest.mock('../src/models/Message');
jest.mock('../src/config/socket');

describe('MessageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('sendMessage', () => {
    it('should save message and emit socket event', async () => {
      const messageData = {
        senderId: 'user1',
        chatId: 'chat1',
        content: 'Hello'
      };
      
      const savedMessage = {
        _id: 'msg1',
        ...messageData,
        createdAt: new Date()
      };
      
      Message.create.mockResolvedValue(savedMessage);
      
      const result = await messageService.sendMessage(messageData);
      
      expect(Message.create).toHaveBeenCalledWith(messageData);
      expect(io.to).toHaveBeenCalledWith(`chat:${messageData.chatId}`);
      expect(result).toEqual(savedMessage);
    });
  });
});
```

### API Testing

**Express Route Testing:**
```javascript
const request = require('supertest');
const app = require('../src/server');
const User = require('../src/models/User');

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('should register new user', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Password123!',
        name: 'Test User',
        handle: 'testuser'
      };
      
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);
      
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(userData.email);
      
      const user = await User.findOne({ email: userData.email });
      expect(user).toBeTruthy();
    });
    
    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'invalid' })
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
    });
  });
  
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await User.create({
        email: 'test@example.com',
        password: 'Password123!',
        name: 'Test',
        handle: 'test'
      });
    });
    
    it('should login with correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Password123!'
        })
        .expect(200);
      
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe('test@example.com');
    });
    
    it('should reject wrong password', async () => {
      await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword'
        })
        .expect(401);
    });
  });
});
```

**Authenticated Routes:**
```javascript
describe('Protected Routes', () => {
  let token;
  
  beforeAll(async () => {
    const user = await User.create({
      email: 'test@example.com',
      password: 'Password123!',
      name: 'Test',
      handle: 'test'
    });
    
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'Password123!'
      });
    
    token = response.body.token;
  });
  
  it('should access protected route with valid token', async () => {
    await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });
  
  it('should reject request without token', async () => {
    await request(app)
      .get('/api/users/profile')
      .expect(401);
  });
});
```

### WebSocket Testing

```javascript
const io = require('socket.io-client');
const { createServer } = require('http');
const { Server } = require('socket.io');

describe('Socket.IO', () => {
  let ioServer, serverSocket, clientSocket;
  
  beforeAll((done) => {
    const httpServer = createServer();
    ioServer = new Server(httpServer);
    
    httpServer.listen(() => {
      const port = httpServer.address().port;
      clientSocket = io(`http://localhost:${port}`);
      
      ioServer.on('connection', (socket) => {
        serverSocket = socket;
      });
      
      clientSocket.on('connect', done);
    });
  });
  
  afterAll(() => {
    ioServer.close();
    clientSocket.close();
  });
  
  it('should receive message', (done) => {
    clientSocket.on('message', (data) => {
      expect(data).toEqual({ text: 'Hello' });
      done();
    });
    
    serverSocket.emit('message', { text: 'Hello' });
  });
  
  it('should join room', (done) => {
    serverSocket.on('join_room', (room) => {
      expect(room).toBe('chat:123');
      done();
    });
    
    clientSocket.emit('join_room', 'chat:123');
  });
});
```

---

## Frontend Testing

### Component Testing

**Basic Component:**
```javascript
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import Button from './Button';

test('renders button with text', () => {
  render(<Button>Click me</Button>);
  expect(screen.getByText('Click me')).toBeInTheDocument();
});

test('calls onClick when clicked', async () => {
  const handleClick = vi.fn();
  const { user } = render(<Button onClick={handleClick}>Click</Button>);
  
  await user.click(screen.getByText('Click'));
  expect(handleClick).toHaveBeenCalledTimes(1);
});

test('disables button when disabled prop is true', () => {
  render(<Button disabled>Disabled</Button>);
  expect(screen.getByText('Disabled')).toBeDisabled();
});
```

**Redux Connected Component:**
```javascript
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ChatList from './ChatList';
import chatReducer from '../features/chat/chatSlice';

const createMockStore = (initialState) => {
  return configureStore({
    reducer: { chat: chatReducer },
    preloadedState: initialState
  });
};

test('renders chat list', () => {
  const store = createMockStore({
    chat: {
      chats: [
        { id: '1', name: 'Chat 1', lastMessage: 'Hello' },
        { id: '2', name: 'Chat 2', lastMessage: 'Hi' }
      ]
    }
  });
  
  render(
    <Provider store={store}>
      <ChatList />
    </Provider>
  );
  
  expect(screen.getByText('Chat 1')).toBeInTheDocument();
  expect(screen.getByText('Chat 2')).toBeInTheDocument();
});
```

**Async Component:**
```javascript
import { render, screen, waitFor } from '@testing-library/react';
import UserProfile from './UserProfile';

test('loads and displays user', async () => {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      json: () => Promise.resolve({
        name: 'John Doe',
        email: 'john@example.com'
      })
    })
  );
  
  render(<UserProfile userId="123" />);
  
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  
  await waitFor(() => {
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
  
  expect(global.fetch).toHaveBeenCalledWith('/api/users/123');
});
```

### Hook Testing

```javascript
import { renderHook, act } from '@testing-library/react';
import useCounter from './useCounter';

test('increments counter', () => {
  const { result } = renderHook(() => useCounter());
  
  expect(result.current.count).toBe(0);
  
  act(() => {
    result.current.increment();
  });
  
  expect(result.current.count).toBe(1);
});
```

### API Mocking with MSW

```javascript
import { rest } from 'msw';
import { setupServer } from 'msw/node';

const server = setupServer(
  rest.get('/api/users', (req, res, ctx) => {
    return res(ctx.json([
      { id: '1', name: 'User 1' },
      { id: '2', name: 'User 2' }
    ]));
  }),
  
  rest.post('/api/messages', (req, res, ctx) => {
    return res(ctx.json({
      id: '1',
      content: req.body.content,
      createdAt: new Date()
    }));
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

---

## Integration Testing

### Full Flow Testing

```javascript
const request = require('supertest');
const app = require('../src/server');

describe('Message Flow Integration', () => {
  let user1Token, user2Token, chatId;
  
  it('should complete full chat flow', async () => {
    // 1. Register users
    const user1Res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'user1@test.com',
        password: 'Password123!',
        name: 'User 1',
        handle: 'user1'
      });
    user1Token = user1Res.body.token;
    
    const user2Res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'user2@test.com',
        password: 'Password123!',
        name: 'User 2',
        handle: 'user2'
      });
    user2Token = user2Res.body.token;
    
    // 2. Create chat
    const chatRes = await request(app)
      .post('/api/chats')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        participants: [user1Res.body.user.id, user2Res.body.user.id]
      });
    chatId = chatRes.body.data.id;
    
    // 3. Send message
    const messageRes = await request(app)
      .post(`/api/chats/${chatId}/messages`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Hello!' })
      .expect(201);
    
    expect(messageRes.body.data.content).toBe('Hello!');
    
    // 4. Retrieve messages
    const messagesRes = await request(app)
      .get(`/api/chats/${chatId}/messages`)
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(200);
    
    expect(messagesRes.body.data).toHaveLength(1);
    expect(messagesRes.body.data[0].content).toBe('Hello!');
    
    // 5. Mark as read
    await request(app)
      .put(`/api/messages/${messageRes.body.data.id}/read`)
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(200);
  });
});
```

---

## E2E Testing

### Cypress Tests

**Setup:**
```javascript
// cypress/support/commands.js
Cypress.Commands.add('login', (email, password) => {
  cy.request('POST', '/api/auth/login', { email, password })
    .then((response) => {
      localStorage.setItem('token', response.body.token);
    });
});
```

**Test:**
```javascript
// cypress/e2e/chat.cy.js
describe('Chat Flow', () => {
  beforeEach(() => {
    cy.login('test@example.com', 'Password123!');
    cy.visit('/');
  });
  
  it('should send and receive message', () => {
    // Open chat
    cy.contains('Test Chat').click();
    
    // Type message
    cy.get('[data-testid="message-input"]')
      .type('Hello, this is a test message');
    
    // Send
    cy.get('[data-testid="send-button"]').click();
    
    // Verify message appears
    cy.contains('Hello, this is a test message').should('be.visible');
    
    // Verify message status
    cy.get('[data-testid="message-status"]').should('contain', 'Sent');
  });
  
  it('should create new chat', () => {
    cy.get('[data-testid="new-chat-button"]').click();
    cy.get('[data-testid="user-search"]').type('John');
    cy.contains('John Doe').click();
    cy.get('[data-testid="create-chat"]').click();
    
    cy.url().should('include', '/chat/');
  });
});
```

---

## Performance Testing

### Artillery Load Testing

```yaml
# artillery.yml
config:
  target: "http://localhost:3000"
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"
    - duration: 120
      arrivalRate: 50
      name: "Sustained load"
    - duration: 60
      arrivalRate: 100
      name: "Spike"

scenarios:
  - name: "Send messages"
    flow:
      - post:
          url: "/api/auth/login"
          json:
            email: "test@example.com"
            password: "Password123!"
          capture:
            - json: "$.token"
              as: "token"
      
      - post:
          url: "/api/messages"
          headers:
            Authorization: "Bearer {{ token }}"
          json:
            chatId: "{{ $randomString() }}"
            content: "Load test message"
```

**Run:**
```bash
artillery run artillery.yml
```

---

## Test Coverage

### Coverage Goals

- **Unit Tests**: >80% coverage
- **Integration Tests**: Critical paths
- **E2E Tests**: User journeys

### Generate Coverage

```bash
# Backend
npm run test:coverage

# Frontend
cd client && npm run test:coverage

# View report
open coverage/lcov-report/index.html
```

---

## CI/CD Testing

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      mongodb:
        image: mongo:5
        ports:
          - 27017:27017
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run backend tests
        run: npm run test:backend
        env:
          MONGODB_URI: mongodb://localhost:27017/test
      
      - name: Run frontend tests
        run: cd client && npm ci && npm test
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
```

---

**Keep tests updated with code changes!** ✅
