---
inclusion: always
---

# Project Coding Standards & Rules

**Auto-included in all AI interactions**

## 🤖 Work Mode System

Kiro AI supports two work modes controlled by `.env` variable `KIRO_WORK_MODE`:

- **supervised** (default): User present - request approvals for major operations
- **automated**: User away - work autonomously within safety boundaries

See `.kiro/docs/WORK_MODE_GUIDE.md` for complete documentation.

### Automated Mode Behavior
- ✅ Auto-install packages (with detailed reports)
- ✅ Auto-run tests and servers
- ✅ Auto-create/modify files
- ❌ NO git push/pull operations
- ❌ NO major deletions (halt with report)
- ✅ Smart server management (restart vs new port)
- ✅ Generate activity logs and reminders

## 🎯 Quick Reference

### Architecture Pattern (MANDATORY)
- **Services** (`/src/services/`) - Business logic only
- **Controllers** (`/src/controllers/`) - HTTP request/response only (5-15 lines)
- **Models** (`/src/models/`) - Database schemas and queries
- **Middleware** (`/src/middleware/`) - Request processing
- **Utils** (`/src/utils/`) - Helper functions

### Error Handling (MANDATORY)
```javascript
// In Services - THROW errors
throw new NotFoundError('User not found');

// In Controllers - CATCH and pass to next
try {
    const result = await service.method();
    res.json({ success: true, data: result });
} catch (error) {
    next(error);
}
```

### Validation (MANDATORY)
- Use validation middleware from `/src/middleware/validate.js`
- Add validation rules for ALL new endpoints
- Never trust client input

### Logging (MANDATORY)
```javascript
const logger = require('./utils/logger');
logger.info('Message', { context });
// NEVER use console.log
```

## 🚨 CRITICAL RULES

### NEVER:
- ❌ Delete `/architecture` directory
- ❌ Put business logic in controllers
- ❌ Use console.log (use logger)
- ❌ Skip input validation
- ❌ Commit secrets/API keys
- ❌ Break WebSocket functionality

### ALWAYS:
- ✅ Follow service layer pattern
- ✅ Use try-catch in controllers
- ✅ Validate all input
- ✅ Add JSDoc comments
- ✅ Use structured logging
- ✅ Check authentication/authorization

## 📋 Before Making Changes

1. Read existing code
2. Understand dependencies
3. Check `AI_CODING_RULES.md` for detailed rules
4. Ask user for major changes

## 📁 File Organization (MANDATORY)

### Task/Report Files
**NEVER create task, report, or documentation files in root directory!**

Use structured `/tasks` directory:
- `/tasks/pending/` - In-progress or not started tasks
- `/tasks/completed/` - Finished tasks and reports
- `/tasks/archived/` - Old/reference files

**Examples:**
- ✅ `tasks/pending/FEATURE_IMPLEMENTATION.md`
- ✅ `tasks/completed/PHASE_1_REPORT.md`
- ❌ `TASK_TRACKER.md` (root - NO!)
- ❌ `COMPLETION_REPORT.md` (root - NO!)

**Exceptions (allowed in root):**
- `README.md` - Project documentation
- `AI_CODING_RULES.md` - Coding standards
- `/architecture/*` - Business architecture docs

## 🔗 Full Documentation

See `AI_CODING_RULES.md` for complete rules and guidelines.
