# GitHub Copilot Instructions for ChatApp Project

## 🤖 AI Work Mode System

**IMPORTANT**: This project uses a unified work mode system for ALL AI tools (Copilot, Kiro, Cursor, etc.)

**Current Mode**: Check `.env` file → `KIRO_WORK_MODE` variable
- `supervised` = User present, ask for approvals
- `automated` = User away, work autonomously within safety rules

**Read full guide**: `.kiro/docs/WORK_MODE_GUIDE.md`

### Quick Rules by Mode

**SUPERVISED Mode** (User Present):
- ✅ Suggest code changes
- ❓ Ask before major refactors
- ❓ Ask before package installations
- ❓ Ask before file deletions

**AUTOMATED Mode** (User Away):
- ✅ Auto-implement changes
- ✅ Auto-install packages (log in `.kiro/logs/packages/`)
- ❌ NEVER git push/pull
- ❌ NEVER delete protected paths (see `.kiro/config/safety-rules.json`)
- ✅ Log all actions in `.kiro/logs/activity/`
- ✅ Create reminders in `.kiro/reminders.md` for manual review

---

# GitHub Copilot Instructions

**Project**: WebSocket Chat Application  
**Auto-read by GitHub Copilot**

## 🎯 Architecture Pattern (MANDATORY)

### Service Layer Pattern
- **Services** (`/src/services/`) - Business logic ONLY
- **Controllers** (`/src/controllers/`) - HTTP request/response ONLY (5-15 lines max)
- **Models** (`/src/models/`) - Database schemas
- **Middleware** (`/src/middleware/`) - Request processing
- **Utils** (`/src/utils/`) - Helper functions

### Example Pattern
```javascript
// ✅ CORRECT - Controller (thin)
exports.createChat = async (req, res, next) => {
    try {
        const chat = await chatService.createChat(req.user.id, req.body);
        res.json({ success: true, data: { chat } });
    } catch (error) {
        next(error);
    }
};

// ❌ WRONG - Business logic in controller
exports.createChat = async (req, res) => {
    const chat = await Chat.create({ ... }); // NO!
    // ... lots of business logic ... // NO!
};
```

## 🚨 Critical Rules

### NEVER:
- ❌ Put business logic in controllers
- ❌ Use `console.log` (use `logger` from `/src/utils/logger.js`)
- ❌ Skip input validation
- ❌ Access database directly in controllers
- ❌ Delete `/architecture` directory

### ALWAYS:
- ✅ Use service layer for business logic
- ✅ Use try-catch with next(error) in controllers
- ✅ Validate input with middleware from `/src/middleware/validate.js`
- ✅ Use structured logging: `logger.info()`, `logger.error()`
- ✅ Add JSDoc comments to functions

## 📝 Error Handling Pattern

```javascript
// In Services - THROW errors
const { NotFoundError, ValidationError } = require('../utils/errors');

if (!user) {
    throw new NotFoundError('User not found');
}

// In Controllers - CATCH and pass to next
try {
    const result = await service.method();
    res.json({ success: true, data: result });
} catch (error) {
    next(error); // Let error middleware handle it
}
```

## 🔒 Security Rules

```javascript
// ✅ ALWAYS validate input
const { validateCreateChat } = require('../middleware/validate');
router.post('/chats', validateCreateChat, chatController.createChat);

// ✅ ALWAYS check authentication
const { authenticate } = require('../middleware/auth');
router.use(authenticate);

// ✅ ALWAYS use structured logging
const logger = require('../utils/logger');
logger.info('User action', { userId, action });
```

## 📦 Import Patterns

```javascript
// Services
const chatService = require('../services/chatService');
const messageService = require('../services/messageService');

// Utilities
const logger = require('../utils/logger');
const { Cache, CacheKeys } = require('../utils/cache');
const { paginateQuery } = require('../utils/pagination');

// Errors
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');

// Middleware
const { authenticate } = require('../middleware/auth');
const { validateCreateChat } = require('../middleware/validate');
const { rateLimiter } = require('../middleware/rateLimiter');
```

## 🎨 Code Style

- **Variables**: camelCase (`userId`, `chatMessage`)
- **Functions**: camelCase (`getUserById`, `sendMessage`)
- **Classes**: PascalCase (`ChatService`, `UserController`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_FILE_SIZE`)
- **Booleans**: Prefix with is/has/can (`isActive`, `hasPermission`)

## �  File Organization (MANDATORY)

### Task/Report Files
**NEVER create task, report, or documentation files in root directory!**

Use structured `/tasks` directory:
```
tasks/
├── pending/      # In-progress or not started
├── completed/    # Finished tasks
└── archived/     # Old/reference files
```

**Examples:**
- ✅ `tasks/pending/FEATURE_IMPLEMENTATION.md`
- ✅ `tasks/completed/PHASE_1_REPORT.md`
- ❌ `TASK_TRACKER.md` (root - NO!)

**Exceptions (allowed in root):**
- `README.md`, `AI_CODING_RULES.md`, `/architecture/*`

## 📚 Full Documentation

For complete rules, see:
- `AI_CODING_RULES.md` - Comprehensive guidelines
- `.kiro/steering/project-rules.md` - Kiro-specific rules
- `IMPLEMENTATION_GUIDE.md` - Integration guide
