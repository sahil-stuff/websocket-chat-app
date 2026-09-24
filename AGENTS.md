# AGENTS.md - Project Rules & Guidelines

## User Interaction Protocol

All AI assistant interactions in this codebase must comply with the user interaction protocol defined in [.agents/rules/user_workflow.md](file:///home/shahid/projects/WebSocket/.agents/rules/user_workflow.md):

1. **Parse & Acknowledge**: Summarize prompt understanding and exact requirements.
2. **Consult & Confirm**: Consult the user on planned scope (files, bounds, analysis range) for complex tasks before taking action.
3. **Deep Execution & 2-Pass Verification**: Execute thoroughly without skipping steps, verifying both technical logic and UI/UX outcomes.
