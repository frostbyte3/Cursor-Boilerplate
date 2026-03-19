# Agentic Runtime

This directory contains the runtime components for a Cursor “execution loop” that:
1. Parses `PROJECT_TODO.md`
2. Extracts a deterministic task scope document
3. Routes work to role-specific agents
4. Validates changes
5. Marks tasks complete (and optionally commits per task)

## Key subfolders
- `agentic/loop/`: supervisor loop entrypoints and orchestration helpers
- `agentic/routing/`: logic for mapping task scope to worker roles
- `agentic/agents/`: prompt templates and role-specific instruction wrappers
- `agentic/branching/`: git-per-task / draft-patch workflow utilities
- `agentic/contracts/`: JSON contracts exchanged between supervisor and workers
- `agentic/artifacts/`: per-task generated artifacts (scope docs, validation reports, etc.)

