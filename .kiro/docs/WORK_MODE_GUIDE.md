# AI Work Mode System - Universal Guide

**Version**: 1.0.0  
**Last Updated**: 2026-02-01  
**Applies To**: All AI tools (Kiro, Copilot, Cursor, Aider, Continue, etc.)

---

## Overview

This project uses a unified work mode system that works across ALL AI coding assistants:

1. **Supervised Mode** - When you're present at your laptop
2. **Automated Mode** - When you need to step away but want work to continue

---

## Quick Start

### Switch to Automated Mode

1. Open `.env` file
2. Change: `KIRO_WORK_MODE=automated`
3. Save the file
4. Tell Kiro: "I'm switching to automated mode, continue working"

### Switch Back to Supervised Mode

1. Open `.env` file
2. Change: `KIRO_WORK_MODE=supervised`
3. Save the file
4. Review activity logs in `.kiro/logs/activity/`

---

## Mode Comparison

| Feature | Supervised Mode | Automated Mode |
|---------|----------------|----------------|
| File Read | ✅ Auto | ✅ Auto |
| File Write | ❓ Ask | ✅ Auto |
| File Create | ❓ Ask | ✅ Auto |
| File Delete | ❓ Ask | ❌ Block (Safety) |
| Package Install | ❓ Ask | ✅ Auto + Report |
| Test Run | ✅ Auto | ✅ Auto |
| Server Start | ❓ Ask | ✅ Auto |
| Server Restart | ❓ Ask | ✅ Auto (Smart) |
| Git Push | ❓ Ask | ❌ Block (Safety) |
| Major Deletions | ❓ Ask | ❌ Block (Safety) |

---

## Automated Mode Features

### ✅ What It WILL Do

1. **Package Management**
   - Auto-install required packages
   - Generate detailed installation reports
   - Track security vulnerabilities
   - Document usage and purpose

2. **File Operations**
   - Create new files
   - Modify existing files
   - Read any files
   - Organize and refactor code

3. **Testing & Building**
   - Run test suites
   - Execute builds
   - Generate test reports
   - Fix failing tests

4. **Server Management**
   - Start development servers
   - Restart servers (preferred over new ports)
   - Check for active connections
   - Graceful shutdowns

5. **Smart Behaviors**
   - Clear Vite cache when needed
   - Resolve port conflicts by restarting
   - Handle dependency issues
   - Generate activity logs

### ❌ What It WILL NOT Do

1. **Git Operations**
   - No `git push`
   - No `git pull`
   - No `git merge`
   - No force pushes

2. **Critical Deletions**
   - Won't delete `.git/` directory
   - Won't delete `architecture/` folder
   - Won't delete `.env` files
   - Won't delete `package.json`
   - Won't delete database files

3. **Dangerous Commands**
   - No `rm -rf /`
   - No `DROP DATABASE`
   - No `DELETE FROM users`
   - No system-level operations

4. **When In Doubt**
   - Halts operation
   - Creates crash report
   - Waits for your return
   - Preserves system state

---

## Safety System

### Protected Paths
```
.git/
.env
.env.example
package.json
architecture/
node_modules/
.kiro/config/
database/
.github/
```

### Auto-Halt Conditions

1. **Attempting to delete architecture directory**
   - Action: Halt immediately
   - Report: Crash report generated

2. **Attempting git push in automated mode**
   - Action: Halt immediately
   - Report: Reminder created

3. **More than 10 consecutive errors**
   - Action: Halt and wait
   - Report: Error analysis generated

4. **Database connection modification**
   - Action: Halt and request approval
   - Report: Change summary created

---

## Activity Logging

### Log Locations

```
.kiro/logs/activity/     # Daily activity logs
.kiro/logs/packages/     # Package installation reports
.kiro/logs/errors/       # Error and crash reports
.kiro/reminders.md       # Manual action reminders
```

### Activity Log Contents

- All file operations performed
- Packages installed with justifications
- Commands executed
- Tests run and results
- Server operations
- Safety events and blocks
- Recommendations for next session

---

## Package Installation Reports

When a package is installed in automated mode, a detailed report is generated:

### Report Includes:

1. **Package Information**
   - Name and version
   - Installation time
   - Command used

2. **Purpose & Justification**
   - Why it was needed
   - What problem it solves
   - How it's used in the project

3. **Security Analysis**
   - Last published date
   - Weekly downloads
   - Known vulnerabilities
   - License information

4. **Integration Details**
   - Files modified/created
   - Import statements
   - Usage examples

5. **Rollback Instructions**
   - How to uninstall
   - Files to revert
   - Alternative solutions

---

## Smart Server Management

### Port Conflict Resolution

**Automated Mode Behavior**:
1. Detects server already running
2. Stops existing server gracefully
3. Restarts on same port
4. Logs the operation

**Why Not New Port?**
- Maintains consistent URLs
- Avoids port exhaustion
- Cleaner development experience
- Easier to track

### Cache Management

**Vite Cache**:
- Cleared on build errors
- Cleared on dependency changes
- Cleared when explicitly reminded

**Node Modules**:
- Reinstalled on lock file conflicts
- Reinstalled on resolution errors

---

## Reminders System

### When Reminders Are Created

1. **Manual Action Needed**
   - Git operations blocked
   - Major deletions blocked
   - Configuration changes needed

2. **Review Required**
   - Multiple packages installed
   - Major refactoring completed
   - Test failures need attention

3. **Optimization Opportunities**
   - Performance improvements found
   - Security updates available
   - Code cleanup suggestions

### Reminder Format

```markdown
## 2026-02-01 - HIGH - Review Package Installations

**Context**: Installed 3 new packages for WebRTC
**Reason**: Security review recommended
**Status**: Pending
**Files**: .kiro/logs/packages/2026-02-01-*.md
```

---

## Best Practices

### Before Switching to Automated Mode

1. ✅ Commit current work to git
2. ✅ Ensure tests are passing
3. ✅ Clear any pending errors
4. ✅ Set clear task instructions
5. ✅ Check `.env` configuration

### After Returning from Automated Mode

1. ✅ Review activity log
2. ✅ Check package reports
3. ✅ Review reminders
4. ✅ Run tests locally
5. ✅ Review git diff
6. ✅ Commit changes with descriptive message

### Task Instructions for Automated Mode

**Good Instructions**:
- "Complete all remaining tasks in Phase 3"
- "Implement WebRTC voice chat following the spec"
- "Fix all failing tests and generate reports"

**Avoid**:
- "Do whatever you think is best" (too vague)
- "Refactor the entire codebase" (too broad)
- "Deploy to production" (requires supervision)

---

## Troubleshooting

### Automated Mode Not Working

1. Check `.env` file: `KIRO_WORK_MODE=automated`
2. Verify file permissions
3. Check for syntax errors in config files
4. Review error logs

### Too Many Operations Blocked

1. Review `.kiro/config/safety-rules.json`
2. Check if paths are correctly configured
3. Verify operation limits
4. Review crash reports for patterns

### Missing Activity Logs

1. Check `.kiro/logs/activity/` directory exists
2. Verify write permissions
3. Check disk space
4. Review error logs

---

## Configuration Files

### Main Configuration
- `.kiro/config/work-mode.json` - Mode behaviors
- `.kiro/config/safety-rules.json` - Safety boundaries

### Templates
- `.kiro/templates/package-report.md` - Package report format
- `.kiro/templates/activity-log.md` - Activity log format
- `.kiro/templates/crash-report.md` - Crash report format

### Logs
- `.kiro/logs/activity/` - Daily activity logs
- `.kiro/logs/packages/` - Package installation reports
- `.kiro/logs/errors/` - Error and crash reports
- `.kiro/reminders.md` - Manual action reminders

---

## Security Considerations

### What's Safe

✅ All file operations are tracked by git  
✅ No remote changes (no git push)  
✅ Protected paths prevent critical deletions  
✅ Operation limits prevent runaway processes  
✅ Detailed logging for audit trail  

### What to Watch

⚠️ Review package installations for security  
⚠️ Check activity logs regularly  
⚠️ Monitor for unusual patterns  
⚠️ Keep safety rules updated  

---

## Support

### Getting Help

1. Check this guide first
2. Review crash reports in `.kiro/logs/errors/`
3. Check reminders in `.kiro/reminders.md`
4. Review activity logs for context

### Reporting Issues

Include:
- Current work mode
- Activity log from session
- Crash report (if applicable)
- Steps to reproduce

---

## Version History

### v1.0.0 (2026-02-01)
- Initial release
- Supervised and automated modes
- Safety system implementation
- Activity logging
- Package reporting
- Smart server management

---

**Happy Coding! 🚀**

Remember: Automated mode is your assistant, not a replacement. Always review its work when you return!
