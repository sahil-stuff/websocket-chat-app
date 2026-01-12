# Contributing to WebSocket Chat Application

First off, thank you for considering contributing to this project! It's people like you that make this application better.

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [How Can I Contribute?](#how-can-i-contribute)
3. [Development Process](#development-process)
4. [Coding Standards](#coding-standards)
5. [Commit Guidelines](#commit-guidelines)
6. [Pull Request Process](#pull-request-process)

---

## Code of Conduct

This project adheres to a Code of Conduct. By participating, you are expected to uphold this code.

### Our Pledge

- Be respectful and inclusive
- Accept constructive criticism gracefully
- Focus on what is best for the community
- Show empathy towards others

---

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

- **Clear title and description**
- **Steps to reproduce**
- **Expected vs actual behavior**
- **Screenshots** if applicable
- **Environment details** (OS, browser, Node version)

**Bug Report Template:**
```markdown
**Describe the bug**
A clear description of the bug.

**To Reproduce**
1. Go to '...'
2. Click on '....'
3. See error

**Expected behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment:**
 - OS: [e.g. Windows 11]
 - Browser: [e.g. Chrome 120]
 - Node: [e.g. 18.0.0]
```

### Suggesting Features

Feature requests are welcome! Please provide:

- **Clear use case** - Why is this needed?
- **Proposed solution** - How should it work?
- **Alternatives considered** - What other options exist?
- **Additional context** - Mockups, examples, etc.

### Your First Code Contribution

Unsure where to start? Look for issues labeled:
- `good first issue` - Simple fixes, perfect for newcomers
- `help wanted` - More complex, but well-defined
- `documentation` - Improve or create documentation

---

## Development Process

### 1. Fork & Clone

```bash
# Fork the repository on GitHub
# Then clone your fork
git clone https://github.com/YOUR-USERNAME/websocket-chat.git
cd websocket-chat
```

### 2. Create a Branch

```bash
# Create a feature branch
git checkout -b feature/amazing-feature

# Or a bugfix branch
git checkout -b fix/bug-description
```

Branch naming conventions:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation only
- `refactor/` - Code refactoring
- `test/` - Adding tests
- `perf/` - Performance improvements

### 3. Make Your Changes

- Write clean, readable code
- Follow existing code style
- Add comments for complex logic
- Update documentation if needed
- Add tests for new functionality

### 4. Test Your Changes

```bash
# Backend tests
npm test

# Frontend tests
cd client && npm test

# E2E tests (if applicable)
cd e2e && npm run cypress:run

# Linting
npm run lint

# Build check
npm run build
```

### 5. Commit Your Changes

See [Commit Guidelines](#commit-guidelines) below.

### 6. Push to Your Fork

```bash
git push origin feature/amazing-feature
```

### 7. Open a Pull Request

Go to the original repository and create a Pull Request.

---

## Coding Standards

### General Principles

- **DRY (Don't Repeat Yourself)** - Avoid code duplication
- **KISS (Keep It Simple, Stupid)** - Simplicity over complexity
- **YAGNI (You Aren't Gonna Need It)** - Don't add unused features
- **Single Responsibility** - Each function/class does one thing

### JavaScript/Node.js

```javascript
// ✅ Good
async function getUserById(userId) {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return user;
  } catch (error) {
    logger.error('Error fetching user:', error);
    throw error;
  }
}

// ❌ Bad
async function getUser(id) {
  const u = await User.findById(id); // No error handling
  return u; // Could be null
}
```

### React Components

```javascript
// ✅ Good - Functional component with proper structure
import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

export default function UserCard({ user, onFollow }) {
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    setIsFollowing(user.isFollowing);
  }, [user]);

  const handleFollow = async () => {
    try {
      await onFollow(user.id);
      setIsFollowing(true);
    } catch (error) {
      console.error('Follow failed:', error);
    }
  };

  return (
    <div className="user-card">
      <h3>{user.name}</h3>
      <button onClick={handleFollow}>
        {isFollowing ? 'Following' : 'Follow'}
      </button>
    </div>
  );
}

UserCard.propTypes = {
  user: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    isFollowing: PropTypes.bool
  }).isRequired,
  onFollow: PropTypes.func.isRequired
};
```

### Testing

```javascript
// ✅ Good test structure
describe('UserController', () => {
  describe('POST /api/users', () => {
    it('should create user with valid data', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com'
      };

      const response = await request(app)
        .post('/api/users')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.name).toBe(userData.name);
    });

    it('should reject invalid email', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({ name: 'Test', email: 'invalid' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
```

### Code Formatting

We use **Prettier** for consistent formatting:

```bash
# Format all files
npm run format

# Check formatting
npm run format:check
```

Configuration in `.prettierrc`:
```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100
}
```

### Linting

We use **ESLint** to catch errors:

```bash
# Run linter
npm run lint

# Fix auto-fixable issues
npm run lint:fix
```

---

## Commit Guidelines

We follow **Conventional Commits** specification.

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, missing semi-colons, etc.)
- `refactor`: Code refactoring
- `perf`: Performance improvement
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `ci`: CI/CD changes

### Examples

```bash
# Feature
git commit -m "feat(auth): add password reset functionality"

# Bug fix
git commit -m "fix(chat): resolve message duplication issue"

# Documentation
git commit -m "docs: update API documentation for user endpoints"

# With body and footer
git commit -m "feat(stories): add story creation

Added ability to create text and image stories
with privacy controls and 24-hour expiration.

Closes #123"
```

### Scope

Optional context for the commit:
- `auth` - Authentication
- `chat` - Chat functionality
- `stories` - Stories feature
- `api` - API changes
- `ui` - User interface
- `db` - Database
- `tests` - Testing

---

## Pull Request Process

### Before Submitting

- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] Tests added/updated
- [ ] All tests pass
- [ ] No linting errors
- [ ] Build succeeds

### PR Template

```markdown
## Description
Brief description of changes.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How has this been tested?

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-reviewed
- [ ] Commented complex code
- [ ] Updated documentation
- [ ] Added tests
- [ ] All tests passing
- [ ] No linting errors

## Screenshots (if applicable)
Add screenshots for UI changes.

## Related Issues
Closes #123
```

### Review Process

1. **Automated checks** must pass (tests, linting, build)
2. **At least one reviewer** must approve
3. **Requested changes** must be addressed
4. **Conflicts** must be resolved

### After Approval

1. Squash commits if needed
2. Ensure branch is up-to-date with main
3. Maintainer will merge

---

## Development Setup

### Required Tools

- Node.js 18+
- MongoDB 6.0+
- Git
- Code editor (VS Code recommended)

### Recommended VS Code Extensions

- ESLint
- Prettier
- GitLens
- MongoDB for VS Code
- Thunder Client (API testing)
- Error Lens

### Environment Setup

```bash
# Clone repository
git clone https://github.com/yourusername/websocket-chat.git
cd websocket-chat

# Install dependencies
npm install
cd client && npm install && cd ..

# Setup environment
cp .env.example .env
# Edit .env with your configuration

# Start MongoDB
docker run -d -p 27017:27017 mongo:6.0

# Run development servers
npm run dev  # Backend
cd client && npm run dev  # Frontend
```

---

## Questions?

- Check [Developer Guide](DEVELOPER_GUIDE.md)
- Browse [API Documentation](API_DOCUMENTATION.md)
- Search existing issues
- Ask in discussions

**Thank you for contributing!** 🙏
