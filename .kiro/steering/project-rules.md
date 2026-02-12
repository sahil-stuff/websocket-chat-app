---
inclusion: always
---

# Project Coding Standards & Rules

## Architecture Pattern (MANDATORY)

This is a Node.js/Express backend with React frontend following strict layered architecture:

**Backend Structure:**
- **Controllers** (`/src/controllers/`) - Handle HTTP only. Keep under 15 lines. Call services, return responses.
- **Services** (`/src/services/`) - All business logic lives here. Throw errors, don't catch them.
- **Models** (`/src/models/`) - Mongoose schemas and database queries only.
- **Middleware** (`/src/middleware/`) - Request processing (auth, validation, rate limiting).
- **Routes** (`/src/routes/`) - Define endpoints and wire to controllers.
- **Utils** (`/src/utils/`) - Pure helper functions with no side effects.
- **WebSocket** (`/src/websocket/`) - Real-time event handlers.

**Frontend Structure:**
- **Pages** (`/client/src/pages/`) - Route-level components.
- **Components** (`/client/src/components/`) - Reusable UI components.
- **Services** (`/client/src/services/`) - API calls and external integrations.
- **Contexts** (`/client/src/contexts/`) - React context providers.
- **Hooks** (`/client/src/hooks/`) - Custom React hooks.
- **Store** (`/client/src/store/`) - State management.

## Code Patterns (MANDATORY)

### Error Handling
Services throw, controllers catch:

```javascript
// Service - THROW errors
async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) throw new NotFoundError('User not found');
  return user;
}

// Controller - CATCH and delegate to error middleware
async function getUser(req, res, next) {
  try {
    const user = await userService.getUserById(req.params.id);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}
```

### Input Validation
Always validate at route level using middleware:

```javascript
// In routes file
router.post('/users', 
  validate(userValidationRules.create),
  userController.createUser
);
```

### Logging
Use structured logger, never console.log:

```javascript
const logger = require('./utils/logger');
logger.info('User created', { userId, email });
logger.error('Database error', { error: err.message, stack: err.stack });
```

### Authentication & Authorization
Check auth in middleware, not in controllers or services:

```javascript
router.get('/admin/users', 
  auth.requireAuth,
  auth.requireRole('admin'),
  adminController.listUsers
);
```

## Critical Rules

**NEVER:**
- Put business logic in controllers (belongs in services)
- Use `console.log` (use logger from `/src/utils/logger.js`)
- Skip input validation on endpoints
- Delete or modify `/architecture` directory (business documentation)
- Commit secrets, API keys, or `.env` files
- Break WebSocket real-time functionality
- Create task/report files in root directory

**ALWAYS:**
- Follow the layered architecture pattern
- Wrap controller logic in try-catch
- Validate all user input
- Use authentication middleware for protected routes
- Add JSDoc comments to functions
- Test changes before declaring completion
- Check for syntax errors and missing imports

## File Organization

**Task and Report Files:**
Use `/tasks` directory structure:
- `/tasks/pending/` - Active work
- `/tasks/completed/` - Finished work and reports
- `/tasks/archived/` - Historical reference

**Root-level exceptions:**
- `README.md`, `AI_CODING_RULES.md`, `/architecture/*` only

**Examples:**
- ✅ `tasks/pending/FEATURE_NAME.md`
- ✅ `tasks/completed/COMPLETION_REPORT.md`
- ❌ `TASK_TRACKER.md` (in root)

## Testing & Verification (MANDATORY)

**⚠️ CRITICAL: See `.kiro/steering/completion-checklist.md` for full checklist**

Before marking any task complete:

1. **Backend:** Run `node index.js` - server must start without errors
2. **Frontend:** Run `cd client && npm run build` - must build without errors
3. **Browser:** Open app and test EVERY feature manually
4. **UI:** Verify design matches requirements (colors, glassmorphism, alignment)
5. **Features:** Click every button, verify every feature works
6. **Real-time:** Test WebSocket events with multiple users
7. **Syntax:** Verify no duplicate declarations or missing imports
8. **Routes:** Ensure new endpoints are properly wired
9. **Tests:** Run existing test suites if modified related code

**Never declare completion without verification.**

**If you haven't tested it in a browser, it's NOT complete.**

## Work Mode System

Controlled by `KIRO_WORK_MODE` in `.env`:
- **supervised** (default) - Request approval for major operations
- **automated** - Work autonomously within safety boundaries

In automated mode:
- Auto-install packages (with reports)
- Auto-run tests and servers
- Auto-create/modify files
- Never git push/pull
- Never perform major deletions without user confirmation

## WebSocket Architecture

This app uses WebSocket for real-time features:
- Friend requests and notifications
- Voice channel updates
- Chat messages
- Presence/online status

When modifying WebSocket handlers (`/src/websocket/`), ensure:
- Events are properly emitted to correct rooms/users
- Handlers are registered in `/src/websocket/index.js`
- Client-side listeners match server events

## Additional Resources

See `AI_CODING_RULES.md` for comprehensive guidelines and examples.
