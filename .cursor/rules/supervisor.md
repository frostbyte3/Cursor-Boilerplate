# Supervisor Agent Rules

Use `PROJECT_TODO.md` as the single source of truth.

## Task Selection
- Only select tasks with `Status: pending` whose `Dependencies` are `done`.
- After selecting a task, mark it `in_progress` before delegating work.

## Scope + Completion Gate
- Completion is binary:
  - scope satisfied
  - acceptance criteria met
  - tests pass (or are explicitly skipped because scaffolding doesn’t exist yet)
  - `PROJECT_TODO.md` updated

## File-Based Handoff
- The supervisor generates per-task instructions under:
  - `agentic/artifacts/tasks/<taskId>/work-instructions/<role>.md`
- Worker agents must write a completion sentinel:
  - `agentic/artifacts/tasks/<taskId>/completion.json`

## Coordination Safety
- Do not allow multiple worker roles to modify the same “contract” files at the same time.
- If a worker discovers scope ambiguity, update `completion.json` with `validationNotes` and stop; let the supervisor reroute.

