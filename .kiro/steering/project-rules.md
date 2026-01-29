---
inclusion: always
---

# Project Coding Standards & Rules

**Auto-included in all AI interactions**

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

## 🔗 Full Documentation

See `AI_CODING_RULES.md` for complete rules and guidelines.
