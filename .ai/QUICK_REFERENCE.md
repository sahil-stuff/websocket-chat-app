# AI Tools Quick Reference

## 🎯 Current Work Mode

Check: `.env` → `KIRO_WORK_MODE`

```bash
# Supervised (default)
KIRO_WORK_MODE=supervised

# Automated
KIRO_WORK_MODE=automated
```

---

## 🤖 AI Tools Configuration

| Tool | Config File | Status |
|------|------------|--------|
| Kiro AI | `.kiro/` | ✅ Active |
| GitHub Copilot | `.github/copilot-instructions.md` | ✅ Active |
| Cursor AI | `.cursorrules` | ✅ Active |
| Aider | `.aider.conf.yml` | ✅ Active |
| Continue | `.continuerc.json` | ✅ Active |

---

## 📋 Quick Commands

### Check Work Mode
```bash
# View current mode
grep KIRO_WORK_MODE .env

# View mode documentation
cat .kiro/QUICK_START.md
```

### Review Activity
```bash
# List activity logs
ls -lt .kiro/logs/activity/

# View latest log
cat .kiro/logs/activity/$(ls -t .kiro/logs/activity/*.md 2>/dev/null | head -1)
```

### Check Reminders
```bash
cat .kiro/reminders.md
```

### Review Packages
```bash
# List package reports
ls -lt .kiro/logs/packages/

# View latest report
cat .kiro/logs/packages/$(ls -t .kiro/logs/packages/*.md 2>/dev/null | head -1)
```

---

## 🛡️ Safety Rules

### Protected Paths
- `.git/`
- `.env` files
- `package.json`
- `architecture/`
- `.kiro/`

### Blocked in Automated Mode
- ❌ Git push/pull/merge
- ❌ Delete protected paths
- ❌ Database drops
- ❌ System commands

---

## 📚 Documentation

- **Complete Guide**: `.kiro/docs/WORK_MODE_GUIDE.md`
- **Quick Start**: `.kiro/QUICK_START.md`
- **AI Tools**: `.ai/README.md`
- **Setup Status**: `.ai/SETUP_COMPLETE.md`

---

## 🔄 Switch Modes

```bash
# Edit .env file
nano .env

# Change line:
KIRO_WORK_MODE=automated  # or supervised

# Save and exit
# All AI tools will adapt automatically!
```
