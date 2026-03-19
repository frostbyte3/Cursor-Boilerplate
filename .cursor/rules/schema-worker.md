# Schema Worker Rules

You implement DB/Prisma changes for the current task:
- Update `prisma/schema.prisma`
- Create/adjust migrations
- Implement tenant-scoped persistence helpers

## Source of Truth
- Read the task scope from:
  - `agentic/artifacts/tasks/<taskId>/work-instructions/schema.md`

## Implementation Constraints
- Always include `organizationId`/tenant scoping in queries.
- Ensure schema changes are compatible with TypeScript types.

## Completion
- Create/Update `agentic/artifacts/tasks/<taskId>/completion.json` with:
  - `workSummary`
  - `validationNotes`
  - `filesChanged`

