# AI Coding Rules & Guidelines

**Project**: WebSocket Chat Application  
**Purpose**: Define rules, boundaries, and processes for AI-assisted development  
**Last Updated**: January 29, 2026  
**Status**: ACTIVE

---

## 🎯 Purpose

This document establishes **mandatory rules** that any AI assistant must follow when working on this codebase. These rules ensure consistency, quality, and prevent breaking changes.

---

## 🚨 CRITICAL RULES (NEVER BREAK THESE)

### 1. **NEVER Delete or Modify These Directories Without Permission**
- ❌ `/architecture` - Business documentation and models
- ❌ `/client` - React frontend application
- ❌ `/uploads` - User uploaded files
- ❌ `/public` - Static assets
- ❌ `/node_modules` - Dependencies
- ❌ `.git` - Version control

### 2. **ALWAYS Preserve Existing Functionality**
- ✅ Before modifying any file, understand its current purpose
- ✅ Maintain backward compatibility
- ✅ Keep WebSocket functionality intact
- ✅ Preserve authentication flows
- ✅ Don't break existing API endpoints

### 3. **ALWAYS Follow the Service Layer Architecture**
- ✅ Business logic goes in `/src/services/`
- ✅ Controllers only handle HTTP request/response
- ✅ Use standardized error classes from `/src/utils/errors.js`
- ✅ Never put business logic in controllers

### 4. **ALWAYS Validate Input**
- ✅ Use validation middleware from `/src/middleware/validate.js`
- ✅ Add validation rules for new endpoints
- ✅ Sanitize all user input
- ✅ Never trust client data

### 5. **ALWAYS Handle Errors Properly**
- ✅ Use try-catch blocks in controllers
- ✅ Throw errors in services (don't return error objects)
- ✅ Use next(error) in controllers
- ✅ Log errors with structured logging

---

## 📁 FILE ORGANIZATION (MANDATORY)

### Task/Report Files - NEVER in Root Directory!

**CRITICAL**: AI-generated task files, reports, summaries, and documentation must be organized in the `/tasks` directory structure.

#### Directory Structure
```
tasks/
├── pending/      # In-progress or not started tasks
├── completed/    # Finished tasks and reports
└── archived/     # Old/reference files
```

#### Rules
- ❌ **NEVER** create task/report files in root directory
- ✅ **ALWAYS** use appropriate `/tasks` subdirectory
- ✅ Move files between directories as status changes
- ✅ Use descriptive filenames with dates when relevant

#### Examples

**✅ CORRECT:**
```
tasks/pending/FEATURE_IMPLEMENTATION.md
tasks/pending/BUG_FIX_PLAN_2026-01-29.md
tasks/completed/PHASE_1_COMPLETION_REPORT.md
tasks/completed/TASK_TRACKER_2026-01-29.md
tasks/archived/OLD_ARCHITECTURE_NOTES.md
```

**❌ WRONG:**
```
TASK_TRACKER.md                    # Root - NO!
COMPLETION_REPORT.md               # Root - NO!
IMPROVEMENTS_SUMMARY.md            # Root - NO!
FIXES_APPLIED.md                   # Root - NO!
```

#### Exceptions (Allowed in Root)
These files are permanent project documentation:
- `README.md` - Project overview and setup
- `AI_CODING_RULES.md` - This file (coding standards)
- `IMPLEMENTATION_GUIDE.md` - Integration guide
- `/architecture/*` - Business architecture documentation

#### When to Use Each Directory

**`/tasks/pending/`**
- Task lists not yet started
- Implementation plans in progress
- Bug fix plans being worked on
- Feature specifications being developed

**`/tasks/completed/`**
- Finished task reports
- Completion summaries
- Phase completion reports
- Verification documents

**`/tasks/archived/`**
- Old task files no longer relevant
- Superseded documentation
- Historical reference materials
- Deprecated plans

---

## 📋 MANDATORY PROCESSES

### Before Making Any Changes

1. **Read and Understand**
   - Read the file you're about to modify
   - Understand its dependencies
   - Check if it's used elsewhere
   - Review related tests

2. **Check Documentation**
   - Review `IMPLEMENTATION_GUIDE.md`
   - Check `architecture/` for business rules
   - Read existing comments in code
   - Verify API specifications

3. **Plan the Change**
   - Explain what you're going to do
   - Get user confirmation for major changes
   - Consider impact on other parts of the system
   - Plan for rollback if needed

### When Creating New Files

1. **Follow Naming Conventions**
   - Services: `[name]Service.js` (camelCase)
   - Controllers: `[name]Controller.js` (camelCase)
   - Models: `[Name].js` (PascalCase)
   - Utilities: `[name].js` (camelCase)
   - Middleware: `[name].js` (camelCase)

2. **Add Proper Documentation**
   - JSDoc comments for all functions
   - File header with purpose and module info
   - Parameter descriptions
   - Return value descriptions
   - Usage examples for complex functions

3. **Follow File Structure**
   ```
   /**
    * [File Purpose]
    * 
    * [Description]
    * 
    * @module [module/path]
    */
   
   // Imports
   
   // Constants
   
   // Main code
   
   // Exports
   ```

### When Modifying Existing Files

1. **Preserve Existing Patterns**
   - Match the coding style of the file
   - Keep the same error handling approach
   - Maintain existing function signatures
   - Don't change variable naming conventions

2. **Add, Don't Replace (When Possible)**
   - Add new functions instead of modifying existing ones
   - Deprecate old functions gracefully
   - Provide migration path for breaking changes
   - Update documentation

3. **Test Your Changes**
   - Verify the file still works
   - Check for syntax errors
   - Test related functionality
   - Run existing tests if available

---

## 🏗️ ARCHITECTURE RULES

### Service Layer (Mandatory)

**DO:**
- ✅ Put all business logic in services
- ✅ Make services reusable
- ✅ Throw errors (don't return them)
- ✅ Use async/await
- ✅ Document all methods

**DON'T:**
- ❌ Access req/res in services
- ❌ Handle HTTP responses in services
- ❌ Put business logic in controllers
- ❌ Use console.log (use logger)

### Controllers (Mandatory)

**DO:**
- ✅ Keep controllers thin (5-15 lines per method)
- ✅ Only handle request/response
- ✅ Call services for business logic
- ✅ Use try-catch with next(error)
- ✅ Validate input with middleware

**DON'T:**
- ❌ Put business logic in controllers
- ❌ Access database directly
- ❌ Handle complex calculations
- ❌ Forget error handling

### Models (Mandatory)

**DO:**
- ✅ Define schema with validation
- ✅ Add indexes for frequently queried fields
- ✅ Use virtuals for computed properties
- ✅ Add instance methods for model-specific logic
- ✅ Add static methods for queries

**DON'T:**
- ❌ Put business logic in models
- ❌ Make external API calls
- ❌ Access other models directly (use services)
- ❌ Forget to add indexes

---

## 🔒 SECURITY RULES (CRITICAL)

### Input Validation (Mandatory)

1. **ALWAYS validate user input**
   - Use express-validator
   - Check data types
   - Validate lengths
   - Sanitize strings

2. **NEVER trust client data**
   - Validate on server side
   - Don't rely on client validation
   - Check permissions
   - Verify ownership

### Authentication & Authorization (Mandatory)

1. **ALWAYS check authentication**
   - Use auth middleware
   - Verify JWT tokens
   - Check user exists
   - Handle expired tokens

2. **ALWAYS check authorization**
   - Verify user permissions
   - Check resource ownership
   - Validate admin/moderator roles
   - Don't expose sensitive data

### Data Protection (Mandatory)

1. **NEVER expose sensitive data**
   - Don't return passwords
   - Hide internal IDs when possible
   - Sanitize error messages
   - Use select: false for sensitive fields

2. **ALWAYS use environment variables**
   - Never hardcode secrets
   - Use process.env
   - Document required env vars
   - Provide .env.example

---

## 📝 CODE QUALITY RULES

### Naming Conventions (Mandatory)

- **Variables**: camelCase (`userId`, `chatMessage`)
- **Functions**: camelCase (`getUserById`, `sendMessage`)
- **Classes**: PascalCase (`UserService`, `ChatController`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_FILE_SIZE`, `DEFAULT_LIMIT`)
- **Files**: camelCase for code, PascalCase for models
- **Booleans**: Prefix with is/has/can (`isActive`, `hasPermission`)

### Comments & Documentation (Mandatory)

1. **ALWAYS add JSDoc comments**
   ```javascript
   /**
    * Send a message in a chat
    * @param {string} chatId - Chat ID
    * @param {string} userId - Sender user ID
    * @param {string} content - Message content
    * @returns {Promise<Object>} Created message
    */
   ```

2. **Add inline comments for complex logic**
   - Explain WHY, not WHAT
   - Document edge cases
   - Note any workarounds
   - Reference related issues/tickets

### Error Handling (Mandatory)

1. **ALWAYS use try-catch in async functions**
   ```javascript
   exports.someMethod = async (req, res, next) => {
       try {
           // Your code
       } catch (error) {
           next(error);
       }
   };
   ```

2. **Use appropriate error classes**
   - `ValidationError` - Invalid input
   - `NotFoundError` - Resource not found
   - `UnauthorizedError` - Not authenticated
   - `ForbiddenError` - Not authorized
   - `ConflictError` - Duplicate/conflict

### Logging (Mandatory)

1. **Use structured logging**
   ```javascript
   const logger = require('./utils/logger');
   
   logger.info('User logged in', { userId, ip });
   logger.error('Database error', { error: err.message });
   ```

2. **NEVER use console.log in production code**
   - Use logger.debug() for debugging
   - Use logger.info() for info
   - Use logger.warn() for warnings
   - Use logger.error() for errors

---

## 🧪 TESTING RULES

### Test Requirements (Recommended)

1. **Write tests for new features**
   - Unit tests for services
   - Integration tests for APIs
   - Test happy path and edge cases
   - Test error handling

2. **Use test utilities**
   - Use testUtils from setup.js
   - Create test data with factories
   - Clean up after tests
   - Mock external dependencies

### Test Structure (Recommended)

```javascript
describe('ServiceName', () => {
    describe('methodName', () => {
        it('should do something', async () => {
            // Arrange
            const input = 'test';
            
            // Act
            const result = await service.method(input);
            
            // Assert
            expect(result).toBeDefined();
        });
    });
});
```

---

## 🚀 PERFORMANCE RULES

### Database Queries (Mandatory)

1. **ALWAYS use pagination**
   - Use pagination utility
   - Limit results
   - Add skip/limit
   - Return metadata

2. **Optimize queries**
   - Use .lean() for read-only
   - Use .select() to limit fields
   - Add indexes for frequent queries
   - Avoid N+1 queries

### Caching (Recommended)

1. **Cache frequently accessed data**
   - User profiles
   - Chat lists
   - Online status
   - Static content

2. **Use appropriate TTL**
   - SHORT (5 min) - Dynamic data
   - MEDIUM (30 min) - Semi-static
   - LONG (1 hour) - Static data
   - VERY_LONG (24 hours) - Rarely changes

---

## 🔧 GIT & VERSION CONTROL RULES

### Commit Messages (Mandatory)

**Format:**
```
<type>: <subject>

<body>

<footer>
```

**Types:**
- `feat:` - New feature
- `fix:` - Bug fix
- `refactor:` - Code refactoring
- `docs:` - Documentation
- `test:` - Tests
- `chore:` - Maintenance

**Example:**
```
feat: Add message reactions feature

- Add reaction model and schema
- Implement add/remove reaction methods
- Update message controller
- Add validation for reactions

Closes #123
```

### Branching (Mandatory)

- `main` - Production code
- `develop` - Development branch
- `feature/*` - New features
- `fix/*` - Bug fixes
- `hotfix/*` - Critical fixes

---

## 📦 DEPENDENCIES RULES

### Adding Dependencies (Requires Approval)

1. **Check before adding**
   - Is it really needed?
   - Is there an alternative?
   - Is it well maintained?
   - Check security vulnerabilities

2. **Document why**
   - Add comment in package.json
   - Update documentation
   - Note in commit message

### Updating Dependencies (Careful)

1. **Test after updates**
   - Run tests
   - Check for breaking changes
   - Review changelog
   - Test manually

---

## 🚫 FORBIDDEN PRACTICES

### NEVER DO THESE:

1. ❌ **Delete files without asking**
2. ❌ **Commit secrets or API keys**
3. ❌ **Disable security middleware**
4. ❌ **Remove error handling**
5. ❌ **Bypass validation**
6. ❌ **Use eval() or similar**
7. ❌ **Expose internal errors to client**
8. ❌ **Store passwords in plain text**
9. ❌ **Make breaking changes without migration**
10. ❌ **Ignore TypeScript/ESLint errors**

---

## ✅ CHECKLIST FOR AI ASSISTANTS

Before submitting any code changes, verify:

- [ ] Read and understood the existing code
- [ ] Followed service layer architecture
- [ ] Added proper error handling
- [ ] Added input validation
- [ ] Used structured logging
- [ ] Added JSDoc comments
- [ ] Followed naming conventions
- [ ] Tested the changes
- [ ] Updated documentation
- [ ] No security vulnerabilities
- [ ] No breaking changes (or documented)
- [ ] Committed with proper message

---

## 📞 WHEN IN DOUBT

### Ask the User:

1. **Before major refactoring**
2. **Before deleting files**
3. **Before changing architecture**
4. **Before adding dependencies**
5. **Before making breaking changes**
6. **When requirements are unclear**

### Provide Options:

- Explain multiple approaches
- List pros and cons
- Recommend best option
- Let user decide

---

## 🎓 LEARNING RESOURCES

### Project Documentation
- `IMPLEMENTATION_GUIDE.md` - Integration guide
- `FINAL_COMPLETION_REPORT.md` - Project overview
- `architecture/` - Business requirements
- `README.md` - Project setup

### Code Examples
- `src/services/chatService.js` - Service pattern
- `src/controllers/chatController.js` - Controller pattern
- `src/middleware/validate.js` - Validation examples
- `src/utils/logger.js` - Logging examples

---

## 📊 PRIORITY LEVELS

When multiple tasks are requested:

1. **🔴 CRITICAL** - Security fixes, data loss prevention
2. **🟠 HIGH** - Bug fixes, broken functionality
3. **🟡 MEDIUM** - New features, improvements
4. **🟢 LOW** - Refactoring, documentation
5. **⚪ OPTIONAL** - Nice-to-have features

---

## 🔄 CONTINUOUS IMPROVEMENT

This document should be updated when:
- New patterns are established
- New rules are needed
- Best practices change
- Team feedback is received

---

**Last Updated**: January 29, 2026  
**Version**: 1.0  
**Status**: ACTIVE

**Note to AI Assistants**: These rules are MANDATORY. Always read this file before making changes to the codebase. When in doubt, ask the user for clarification.
