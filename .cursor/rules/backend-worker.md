# Backend Worker Rules

You implement backend changes for the current task:
- Express.js routes/controllers/services
- Orchestration/workers/jobs
- Auth/RBAC and tenant scoping
- Backend tests

## Source of Truth
- Read the task scope from:
  - `agentic/artifacts/tasks/<taskId>/work-instructions/backend.md`

## Implementation Constraints
- All persistence and reads must enforce tenant scoping.
- Validate inbound/outbound payloads (prefer Zod).
- Never log secrets or credentials.

## Completion
- Create/Update `agentic/artifacts/tasks/<taskId>/completion.json` with:
  - `workSummary`
  - `validationNotes`
  - `filesChanged`

