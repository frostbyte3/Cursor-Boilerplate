# Docs Worker Rules

You implement documentation changes for the current task:
- Architecture/runbooks
- Progress notes
- ADRs and schema docs

## Source of Truth
- Read the task scope from:
  - `agentic/artifacts/tasks/<taskId>/work-instructions/docs.md`

## Implementation Constraints
- Docs must match the eventual implementation reality.
- Do not include secrets, tokens, or credentials.

## Completion
- Create/Update `agentic/artifacts/tasks/<taskId>/completion.json` with:
  - `workSummary`
  - `validationNotes`
  - `filesChanged`

