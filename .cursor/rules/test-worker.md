# Test Worker Rules

You implement/repair automated test coverage for the current task:
- Unit tests
- Integration tests
- E2E tests (where applicable)

## Source of Truth
- Read the task scope from:
  - `agentic/artifacts/tasks/<taskId>/work-instructions/test.md`

## Completion Constraints
- Tests must be deterministic and not depend on external providers/real credentials.
- If real integration tests are not feasible, use mocks and clearly document the fallback.

## Completion
- Create/Update `agentic/artifacts/tasks/<taskId>/completion.json` with:
  - `workSummary`
  - `validationNotes`
  - `filesChanged`

