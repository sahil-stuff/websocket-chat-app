# Developer Guide - WebSocket Chat Application

## Table of Contents
1. [Getting Started](#getting-started)
2. [Project Structure](#project-structure)
3. [Architecture Overview](#architecture-overview)
4. [Development Workflow](#development-workflow)
5. [Testing](#testing)
6. [Debugging](#debugging)
7. [Code Style](#code-style)
8. [Best Practices](#best-practices)

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- MongoDB 6.0+
- Git

### Initial Setup

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/websocket-chat.git
cd websocket-chat
```

2. **Install dependencies**
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start MongoDB**
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:6.0

# Or use local installation
mongod --dbpath /path/to/data
```

5. **Run development servers**
```bash
# Terminal 1 - Backend
npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

Visit http://localhost:5173 for the frontend.

---

## Project Structure

```
websocket-chat/
├── src/                      # Backend source code
│   ├── config/              # Configuration files
│   ├── controllers/         # Route controllers
│   ├── models/              # Mongoose models
│   ├── routes/              # Express routes
│   ├── services/            # Business logic
│   ├── middleware/          # Express middleware
│   ├── websocket/           # Socket.IO handlers
│   ├── utils/               # Utility functions
│   └── tests/               # Backend tests
├── client/                   # Frontend React app
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── store/           # Redux store & slices
│   │   ├── services/        # API services
│   │   ├── hooks/           # Custom React hooks
│   │   ├── utils/           # Helper functions
│   │   └── tests/           # Frontend tests
│   └── public/              # Static assets
├── infrastructure/          # Deployment configs
├── e2e/                     # End-to-end tests
├── performance/             # Performance tests
└── docs/                    # Documentation
```

---

## Architecture Overview

### Backend Architecture

**Tech Stack:**
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose
- **Real-time:** Socket.IO
- **Authentication:** JWT
- **File Upload:** Multer

**Key Patterns:**
- **MVC Pattern:** Models, Controllers, Routes separation
- **Service Layer:** Business logic in services
- **Middleware Pipeline:** Authentication, validation, error handling
- **Event-Driven:** WebSocket event handlers

### Frontend Architecture

**Tech Stack:**
- **Framework:** React 18
- **Build Tool:** Vite
- **State Management:** Redux Toolkit
- **Routing:** React Router
- **Styling:** TailwindCSS
- **Testing:** Vitest + React Testing Library

**Key Patterns:**
- **Component-Based:** Reusable UI components
- **State Management:** Redux with slices and thunks
- **Custom Hooks:** Reusable logic
- **Code Splitting:** Lazy loading for performance

### Database Schema

**Collections:**
- **users:** User accounts and profiles
- **chats:** Chat rooms and metadata
- **messages:** Chat messages
- **stories:** Temporary story posts
- **notifications:** User notifications
- **communities:** Group communities

---

## Development Workflow

### Creating a New Feature

1. **Create feature branch**
```bash
git checkout -b feature/my-new-feature
```

2. **Backend: Add model, controller, route**
```javascript
// src/models/MyModel.js
const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  // fields
});
module.exports = mongoose.model('MyModel', schema);

// src/controllers/myController.js
exports.getItems = async (req, res) => {
  // logic
};

// src/routes/my.routes.js
router.get('/', myController.getItems);
```

3. **Frontend: Add Redux slice and component**
```javascript
// client/src/store/slices/mySlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

export const fetchItems = createAsyncThunk('my/fetch', async () => {
  // API call
});

const mySlice = createSlice({
  name: 'my',
  initialState: {},
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchItems.fulfilled, (state, action) => {
      // update state
    });
  }
});

// client/src/components/MyComponent.jsx
import { useDispatch, useSelector } from 'react-redux';

export default function MyComponent() {
  // component logic
}
```

4. **Write tests**
```javascript
// src/tests/controllers/myController.test.js
describe('My Controller', () => {
  it('should get items', async () => {
    // test
  });
});
```

5. **Commit and push**
```bash
git add .
git commit -m "feat: add my new feature"
git push origin feature/my-new-feature
```

### Making API Changes

1. Update OpenAPI spec (if using)
2. Modify controller
3. Update frontend service
4. Update types/interfaces
5. Write/update tests
6. Update API documentation

---

## Testing

### Backend Tests

**Run all tests:**
```bash
npm test
```

**Run with coverage:**
```bash
npm test -- --coverage
```

**Run specific test:**
```bash
npm test -- src/tests/controllers/userController.test.js
```

**Watch mode:**
```bash
npm test -- --watch
```

### Frontend Tests

**Run all tests:**
```bash
cd client && npm test
```

**Run in watch mode:**
```bash
npm test -- --watch
```

**Run with UI:**
```bash
npm test -- --ui
```

### E2E Tests

**Run Cypress:**
```bash
cd e2e
npm run cypress:open  # Interactive
npm run cypress:run   # Headless
```

### Writing Tests

**Backend test example:**
```javascript
const request = require('supertest');
const app = require('../../app');

describe('POST /api/users', () => {
  it('should create user', async () => {
    const response = await request(app)
      .post('/api/users')
      .send({ name: 'Test' })
      .expect(201);
    
    expect(response.body.success).toBe(true);
  });
});
```

**Frontend test example:**
```javascript
import { render, screen } from '@testing-library/react';
import MyComponent from './MyComponent';

describe('MyComponent', () => {
  it('should render', () => {
    render(<MyComponent />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
```

---

## Debugging

### Backend Debugging

**Using VS Code:**
Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Backend",
      "program": "${workspaceFolder}/index.js",
      "env": {
        "NODE_ENV": "development"
      }
    }
  ]
}
```

**Using Node Inspector:**
```bash
node --inspect index.js
# Open chrome://inspect in Chrome
```

**Logging:**
```javascript
// Use structured logging
console.log('User created:', { userId, timestamp });

// In production, use logger
const logger = require('./utils/logger');
logger.info('User created', { userId });
```

### Frontend Debugging

**React DevTools:**
Install React DevTools browser extension

**Redux DevTools:**
Install Redux DevTools browser extension

**Console debugging:**
```javascript
console.log('State:', state);
console.table(users);
```

**Network debugging:**
Use browser DevTools Network tab to inspect API calls

---

## Code Style

### ESLint Configuration

**Backend (.eslintrc.js):**
```javascript
module.exports = {
  env: { node: true, es2021: true },
  extends: ['eslint:recommended'],
  rules: {
    'no-console': 'warn',
    'no-unused-vars': 'error'
  }
};
```

**Frontend:**
Uses Vite's default ESLint config with React rules

### Prettier Configuration

**(.prettierrc):**
```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

### Naming Conventions

- **Files:** camelCase for utilities, PascalCase for components
- **Variables:** camelCase
- **Constants:** UPPER_SNAKE_CASE
- **Components:** PascalCase
- **Functions:** camelCase, descriptive verbs
- **Classes:** PascalCase

### Code Organization

**Imports order:**
1. External packages
2. Internal modules
3. Components
4. Utilities
5. Types
6. Styles

```javascript
// External
import React from 'react';
import { useDispatch } from 'react-redux';

// Internal
import { fetchUsers } from '../store/slices/userSlice';

// Components
import Button from '../components/Button';

// Utils
import { formatDate } from '../utils/formatters';

// Styles
import './styles.css';
```

---

## Best Practices

### Backend

1. **Always validate input**
```javascript
const { error } = schema.validate(req.body);
if (error) return res.status(400).json({ error });
```

2. **Use async/await with try-catch**
```javascript
try {
  const user = await User.findById(id);
} catch (error) {
  logger.error('Error:', error);
  res.status(500).json({ error: 'Server error' });
}
```

3. **Don't expose sensitive data**
```javascript
const user = await User.findById(id).select('-password -refreshToken');
```

4. **Use transactions for multiple DB operations**
```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  await User.create([userData], { session });
  await Profile.create([profileData], { session });
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
}
```

### Frontend

1. **Memoize expensive computations**
```javascript
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);
```

2. **Use callbacks to prevent re-renders**
```javascript
const handleClick = useCallback(() => {
  doSomething(value);
}, [value]);
```

3. **Lazy load components**
```javascript
const HeavyComponent = lazy(() => import('./HeavyComponent'));
```

4. **Handle loading and error states**
```javascript
if (loading) return <Spinner />;
if (error) return <Error message={error} />;
return <Content data={data} />;
```

### Security

1. **Never commit secrets**
2. **Use environment variables**
3. **Validate all user input**
4. **Implement rate limiting**
5. **Use HTTPS in production**
6. **Sanitize data before rendering**
7. **Implement CSRF protection**
8. **Use secure headers (Helmet)**

### Performance

1. **Database indexes** on frequently queried fields
2. **Pagination** for large datasets
3. **Caching** with Redis for hot data
4. **Code splitting** in frontend
5. **Image optimization** and lazy loading
6. **Bundle size monitoring**
7. **Query optimization** with explain()

---

## Common Tasks

### Adding a New API Endpoint

1. Define route
2. Create controller function
3. Add validation middleware
4. Update API docs
5. Write tests

### Adding a New React Component

1. Create component file
2. Add to component library
3. Write PropTypes/TypeScript
4. Add styles
5. Write tests
6. Update Storybook (if using)

### Database Migration

1. Write migration script
2. Test on dev database
3. Backup production
4. Run migration
5. Verify data integrity

---

## Troubleshooting

### Common Issues

**Port already in use:**
```bash
lsof -ti:3000 | xargs kill -9
```

**MongoDB connection failed:**
- Check MongoDB is running
- Verify connection string
- Check network access

**Tests failing:**
- Clear test database
- Check environment variables
- Update snapshots if needed

**Build errors:**
- Clear node_modules and reinstall
- Check Node version compatibility
- Update dependencies

---

## Resources

- [API Documentation](API_DOCUMENTATION.md)
- [Deployment Guide](../DEPLOYMENT_STEPS.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)

---

## Getting Help

- Check documentation first
- Search existing issues
- Ask in team chat
- Create GitHub issue

**Happy coding!** 🚀
