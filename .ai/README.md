# AI Tools Configuration Directory

This directory contains configuration files for various AI coding assistants.

## Supported AI Tools

1. **Kiro AI** - Primary AI assistant
   - Config: `.kiro/` directory
   - Instructions: `.kiro/steering/project-rules.md`

2. **GitHub Copilot** - VS Code extension
   - Config: `.github/copilot-instructions.md`

3. **Cursor AI** - AI-powered IDE
   - Config: `.cursorrules`

4. **Aider** - Command-line AI pair programmer
   - Config: `.aider.conf.yml`

5. **Continue** - VS Code extension
   - Config: `.continuerc.json`

## Work Mode System

All AI tools respect the unified work mode system:

**Mode Control**: `.env` file → `KIRO_WORK_MODE` variable

**Modes**:
- `supervised` (default) - User present, ask for approvals
- `automated` - User away, work autonomously within safety rules

**Documentation**: `.kiro/docs/WORK_MODE_GUIDE.md`

## Quick Start

### Switch to Automated Mode
```bash
# Edit .env
KIRO_WORK_MODE=automated
```

### Switch to Supervised Mode
```bash
# Edit .env
KIRO_WORK_MODE=supervised
```

## Safety Rules

All AI tools follow the same safety rules defined in:
- `.kiro/config/safety-rules.json`

**Protected Paths** (never delete):
- `.git/`
- `.env` files
- `package.json`
- `architecture/`
- Database files

**Blocked Operations** (automated mode):
- Git push/pull/merge
- Major deletions
- Database drops
- System commands

## Logging

All AI tools log to the same locations:
- Activity logs: `.kiro/logs/activity/`
- Package reports: `.kiro/logs/packages/`
- Error reports: `.kiro/logs/errors/`
- Reminders: `.kiro/reminders.md`

## Configuration Files

| Tool | Config File | Location |
|------|------------|----------|
| Kiro | Multiple | `.kiro/` |
| Copilot | Instructions | `.github/copilot-instructions.md` |
| Cursor | Rules | `.cursorrules` |
| Aider | YAML | `.aider.conf.yml` |
| Continue | JSON | `.continuerc.json` |

## Adding New AI Tools

To add support for a new AI tool:

1. Create configuration file in appropriate location
2. Include work mode system integration
3. Reference `.kiro/config/work-mode.json` for behaviors
4. Reference `.kiro/config/safety-rules.json` for boundaries
5. Point to `.kiro/docs/WORK_MODE_GUIDE.md` for documentation
6. Update this README

## Support

For help with the work mode system:
- Read: `.kiro/docs/WORK_MODE_GUIDE.md`
- Quick ref: `.kiro/QUICK_START.md`
- Check: `.kiro/reminders.md`
