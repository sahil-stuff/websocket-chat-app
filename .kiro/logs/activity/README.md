# Activity Logs

This directory contains detailed logs of all operations performed by Kiro AI in automated mode.

## Log Format

Each session generates a log file named: `activity-YYYY-MM-DD-HHMMSS.md`

## Contents

- File operations (create, modify, delete attempts)
- Package installations
- Commands executed
- Tests run
- Server operations
- Safety events
- Reminders created
- Session recommendations

## Retention

- Logs are kept for 30 days
- Critical logs are archived
- Review logs when returning from automated mode

## Privacy

- Logs may contain code snippets
- No sensitive data (passwords, tokens) is logged
- Safe to commit to git (already in .gitignore)
