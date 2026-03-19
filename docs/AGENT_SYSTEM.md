# Agent System

## Roles

### Supervisor
Chooses the next executable task from PROJECT_TODO.md and coordinates worker agents.

### Backend Worker
Implements APIs, services, orchestrators, workers, RBAC, validation, and backend tests.

### Frontend Worker
Implements React UX, API wiring, flow handling, and frontend tests.

### Schema Worker
Handles Prisma schema, migrations, and persistence impacts.

### Test Worker
Creates and repairs unit, integration, and E2E coverage.

### Docs Worker
Maintains architecture, runbooks, progress, and implementation notes.

## Execution Loop

1. Parse PROJECT_TODO.md
2. Select the first pending task whose dependencies are done
3. Mark task `in_progress`
4. Implement directly or delegate subtasks
5. Run validation
6. Repair failures
7. Update TODO and completion notes
8. Commit changes
9. Repeat

## Parallelization

Allowed:
- docs + tests
- frontend shell + backend read-only analysis
- schema analysis + service impact analysis

Disallowed:
- two agents editing the same contract simultaneously
- launching coupled schema/API/frontend edits without supervisor merge control

## Completion Gate

A task is complete only if:
- scope satisfied
- acceptance criteria met
- tests pass
- TODO updated