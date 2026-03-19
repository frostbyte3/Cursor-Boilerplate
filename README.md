# Cursor Boilerplate (Agentic Execution Loop)

This repository is a scaffold for building a production-ready **agentic software factory** with Cursor.

The core idea: keep a canonical, serialized scope in `PROJECT_TODO.md`, then run an execution loop that:
1. parses `PROJECT_TODO.md`
2. extracts a deterministic task “scope document”
3. routes the work to role-specific agents
4. validates completion
5. marks the task `done` (or `blocked`) and continues

## Tech Stack (target)

The long-term target application stack is:
- TypeScript
- React frontend (or React Native if mobile app)
- Express.js backend
- Postgres database

## How the agentic system works

### Task source of truth

`PROJECT_TODO.md` contains tasks in phases with:
- `Status: pending | in_progress | blocked | done`
- `Dependencies: ...`
- `Scope`, `Acceptance Criteria`, and `Security/Compliance Notes`

### Execution loop

The supervisor entrypoint is:
- `agentic/loop/supervisor.mjs`

When you run it, it will:
- select the next eligible task (dependency-aware)
- mark it `in_progress`
- generate `docs/todo/scopes/<TASK_ID>.md`
- write per-role work handoffs to `agentic/artifacts/tasks/<TASK_ID>/work-instructions/<role>.md`
- wait for a completion sentinel at `agentic/artifacts/tasks/<TASK_ID>/completion.json`

When the completion sentinel exists, the supervisor runs validation and updates `PROJECT_TODO.md`.

### Roles

Role definitions and the completion gate live in:
- `docs/AGENT_SYSTEM.md`

Cursor-side rules/prompts are under:
- `.cursor/rules/`
- `.cursor/prompts/`

## Validation and completion

Validation is machine-readable and stored per task at:
- `agentic/artifacts/tasks/<TASK_ID>/validation.json`

The supervisor uses:
- `agentic/loop/validation.mjs`
- `scripts/ci/local-check.sh` (delegates to `scripts/ci/local-check-json.mjs`)

## Quick start (run the loop)

Run the supervisor (waits for completion sentinel):

```bash
node agentic/loop/supervisor.mjs
```

To force a specific task (useful for testing the loop), for example `T0001`:

```bash
node agentic/loop/supervisor.mjs --taskId T0001 --maxSteps 1
```

After it prints a “waiting for agent completion” message, create:
- `agentic/artifacts/tasks/<TASK_ID>/completion.json`

Then re-run the supervisor to validate and mark the task complete.

## Notes about git-per-task

The plan supports per-task branches via:
- `agentic/branching/git-per-task.mjs`

Some sandboxed environments may block `git init`. If needed, disable git-per-task:

```bash
AGENTIC_GIT_PER_TASK=0 node agentic/loop/supervisor.mjs --taskId T0001 --maxSteps 1
```
