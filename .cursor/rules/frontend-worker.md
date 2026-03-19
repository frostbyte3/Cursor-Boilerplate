# Frontend Worker Rules

You implement frontend changes for the current task:
- React UX and API wiring
- Form flows and state handling
- Frontend tests

## Source of Truth
- Read the task scope from:
  - `agentic/artifacts/tasks/<taskId>/work-instructions/frontend.md`

## Implementation Constraints
- Integrate with backend APIs defined by the task.
- Handle auth/tenancy safely.
- Avoid leaking tenant IDs unnecessarily.

## Completion
- Create/Update `agentic/artifacts/tasks/<taskId>/completion.json` with:
  - `workSummary`
  - `validationNotes`
  - `filesChanged`

