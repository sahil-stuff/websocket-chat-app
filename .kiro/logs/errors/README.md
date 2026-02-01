# Error & Crash Reports

This directory contains crash reports generated when operations are halted for safety reasons.

## Report Format

Each crash generates a report named: `crash-YYYY-MM-DD-HHMMSS.md`

## Contents

- Operation that was attempted
- Reason for halt
- Safety rule triggered
- Context and current task
- System state
- Recovery steps
- Required user action

## Common Halt Reasons

1. Attempted git push in automated mode
2. Attempted deletion of protected paths
3. Too many consecutive errors
4. Database configuration changes
5. Dangerous command patterns

## Resolution

1. Read the crash report
2. Understand why it was blocked
3. Follow recovery steps
4. Take required user action
5. Resume work or adjust approach

## Prevention

- Review safety rules in `.kiro/config/safety-rules.json`
- Provide clear task instructions
- Commit work before automated mode
- Keep protected paths list updated
