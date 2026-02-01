# 🚀 Kiro AI Work Mode - Quick Start

## Switch Modes

### Go to Automated Mode (You're Leaving)
```bash
# 1. Edit .env file
KIRO_WORK_MODE=automated

# 2. Tell Kiro
"I'm switching to automated mode, continue with [task description]"
```

### Back to Supervised Mode (You're Back)
```bash
# 1. Edit .env file
KIRO_WORK_MODE=supervised

# 2. Review what happened
Check: .kiro/logs/activity/
Check: .kiro/reminders.md
```

---

## What Automated Mode Does

✅ **WILL DO**
- Install packages (with reports)
- Create/modify files
- Run tests
- Start/restart servers
- Generate logs

❌ **WON'T DO**
- Git push/pull
- Delete architecture/
- Delete .env files
- Major deletions

---

## Quick Commands

```bash
# View activity logs
ls -la .kiro/logs/activity/

# View package reports
ls -la .kiro/logs/packages/

# Check reminders
cat .kiro/reminders.md

# View crash reports (if any)
ls -la .kiro/logs/errors/
```

---

## Full Guide
Read: `.kiro/docs/WORK_MODE_GUIDE.md`
