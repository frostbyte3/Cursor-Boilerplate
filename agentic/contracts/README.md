# Agent Contracts

These JSON files define the exchange formats that the Cursor “supervisor loop” and role-specific workers should use.

## Schemas
- `taskScope.schema.json`: extracted “source of truth” for a single `PROJECT_TODO.md` task block.
- `agentWorkProduct.schema.json`: what a worker produced in its task branch.
- `validationReport.schema.json`: machine-readable validation results used to decide whether to merge/commit.

## Conventions
- All schema files assume strict JSON objects (`additionalProperties: false`) so missing/extra fields surface quickly.
- Field values should be plain strings and arrays (no nested dynamic objects) unless a later task explicitly expands the contract.

