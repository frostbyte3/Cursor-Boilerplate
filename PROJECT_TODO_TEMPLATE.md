# Production TODO Master Plan — <Project Name>

**Product:** <One-line product name/description>  
**Platform:** <e.g. React Native (Mobile) or React Web>  
**Document Version:** <x.y.z>  
**Created:** <YYYY-MM-DD>  
**Maintainer:** <Your role / owner>

---

**Execution Order:** Strictly sequential unless dependencies explicitly allow parallelism.

This document is the serialized, production-grade TODO for building <Project>.  
Every task is designed for autonomous agent execution against a real repository.

**Statuses:** `pending` | `in_progress` | `blocked` | `done`

Conventions:
- Task IDs are globally unique: `T0001`, `T0002`, …
- Dependencies reference task IDs.
- "Affected Areas" lists canonical file/folder paths expected after task completion.
- Acceptance Criteria are binary pass/fail. If any criterion is not met, the task is not `done`.

---

## Phase 0 — Discovery, Product Definition, and Architecture Decisions

---

### T0001 — <Task title>
**Status:** pending  
**Purpose:** <What this task accomplishes and why it matters>  
**Scope:**
- <Bullet 1>
- <Bullet 2>
- <Bullet 3>

**Dependencies:**
- None (first task)

**Affected Areas:**
- `<path/to/file-or-folder>`

**Acceptance Criteria:**
- <Artifact or condition that must be true>
- <More criteria>

**Testing:**
- Manual: <what you checked>
- Automated: <what tests were run or N/A>

**Security/Compliance Notes:**
- <Any important guardrails (secrets handling, auth, tenant isolation, etc.)>

---

### T0002 — <Task title>
**Status:** pending  
**Purpose:** <What this task accomplishes>  
**Scope:**
- <Bullet 1>
- <Bullet 2>

**Dependencies:**
- T0001

**Affected Areas:**
- `<path/to/file-or-folder>`

**Acceptance Criteria:**
- <Criterion 1>
- <Criterion 2>

**Testing:**
- Manual: <...>
- Automated: <...>

**Security/Compliance Notes:**
- <Notes>

---

## Phase 1 — Foundation and Architecture

---

### T0100 — <Task title>
**Status:** pending  
**Purpose:** <What this task does>  
**Scope:**
- <Bullet 1>

**Dependencies:**
- T0002, T0100 (or list task IDs as bullets; examples supported by the parser)
  - <SomeDependency>

**Affected Areas:**
- `<docs/ARCHITECTURE.md>`
- `<prisma/schema.prisma>`

**Acceptance Criteria:**
- <Criterion 1>
- <Criterion 2>

**Testing:**
- Manual: <...>
- Automated: <...>

**Security/Compliance Notes:**
- <...>

---

## Meta Execution Tasks

---

### META-EXEC-1 — Keep PROJECT_TODO.md in sync with reality
**Status:** pending  
**Purpose:** Ensure this document remains authoritative and up-to-date.  
**Scope:**
- After each task:
  - Update its `Status`.
  - Add any notes or follow-up sub-tasks discovered.
- If new tasks are needed, add them with new IDs in the appropriate phase.

**Dependencies:**
- None (meta task)

**Affected Areas:**
- `PROJECT_TODO.md`

**Acceptance Criteria:**
- This file accurately reflects remaining work and current status.

