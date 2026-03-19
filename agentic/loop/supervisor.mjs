import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { routeRoles } from "../routing/task-router.mjs";
import { validateTask } from "./validation.mjs";
import {
  checkoutTaskBranch,
  commitAllIfAny,
  mergeTaskBranch,
} from "../branching/git-per-task.mjs";

function runNode(modulePath, args = []) {
  // modulePath is relative to repo root.
  const out = execFileSync("node", [modulePath, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return out.trim();
}

function parseJsonSafe(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function usage() {
  console.log(
    [
      "Usage: node agentic/loop/supervisor.mjs [--taskId T0001] [--maxSteps N]",
      "",
      "Behavior:",
      "- Select next eligible task from PROJECT_TODO.md using scripts/todo/get-next-task.mjs.",
      "- Mark it in_progress and generate scope + role routing artifacts.",
      "- If agent completion sentinel exists, run validation and update PROJECT_TODO.md status.",
      "- Otherwise, exit and wait for agents to create completion sentinel.",
    ].join("\n"),
  );
}

function parseArgs(argv) {
  const args = { taskId: null, maxSteps: 20 };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--taskId") args.taskId = argv[++i];
    else if (a === "--maxSteps") args.maxSteps = Number(argv[++i]);
    else if (a === "--help" || a === "-h") {
      usage();
      process.exit(0);
    }
  }
  return args;
}

function nextTask() {
  const raw = runNode("scripts/todo/get-next-task.mjs", []);
  const parsed = parseJsonSafe(raw);
  if (!parsed) {
    throw new Error(`Failed to parse get-next-task output: ${raw}`);
  }
  return parsed;
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function writeRoleInstructions(taskId, taskTitle, taskScopePayload, roles) {
  const artifactDir = path.join("agentic", "artifacts", "tasks", taskId);
  const instructionsDir = path.join(artifactDir, "work-instructions");
  ensureDir(instructionsDir);

  const completionSentinel = path.join(artifactDir, "completion.json");

  const common = [
    `# Task Execution Handoff: ${taskId}`,
    "",
    `Task: ${taskId} - ${taskTitle}`,
    "",
    "## Extracted Task Scope (source of truth)",
    "",
    "This handoff is derived from `PROJECT_TODO.md`.",
    "",
    "### Affected Areas",
    ...(taskScopePayload.affectedAreas?.length
      ? taskScopePayload.affectedAreas.map((a) => `- ${a}`)
      : ["- _none_"]),
    "",
    "### Scope",
    ...(taskScopePayload.scope
      ? taskScopePayload.scope.split("\n").map((l) => (l ? l : "")).map((l) => l)
      : ["_none_"]),
    "",
    "### Acceptance Criteria",
    ...(taskScopePayload.acceptanceCriteria?.length
      ? taskScopePayload.acceptanceCriteria.map((l) => `- ${l}`)
      : ["_none_"]),
    "",
    "### Security/Compliance Notes",
    ...(taskScopePayload.securityNotes?.length
      ? taskScopePayload.securityNotes.map((l) => `- ${l}`)
      : ["_none_"]),
    "",
    "## Completion Gate (must be satisfied)",
    "- scope satisfied",
    "- acceptance criteria met",
    "- tests pass (or are skipped because scaffolding doesn’t exist yet)",
    "- TODO updated",
    "",
    "## Agent Responsibilities",
    "- Implement code changes to satisfy the Scope and Acceptance Criteria.",
    "- Do NOT leak secrets into commits.",
    "- Respect tenant/security notes when touching auth/RBAC/DB scoping.",
    "",
    "## When Finished",
    `Create the completion sentinel at: \`${completionSentinel}\``,
    "with the following JSON shape:",
    "",
    "```json",
    "{",
    '  "workSummary": "string",',
    '  "validationNotes": "string",',
    '  "filesChanged": ["path1", "path2"]',
    "}",
    "```",
    "",
    "Then re-run the supervisor to perform validation and update `PROJECT_TODO.md` to `done` or `blocked`.",
  ].join("\n");

  // Write per-role versions so Cursor can focus its work.
  for (const role of roles) {
    const roleFile = path.join(instructionsDir, `${role}.md`);
    const roleHeader = [
      `# Role: ${role} Worker`,
      "",
      "## What to do in this role",
    ];

    const roleHints = {
      supervisor:
        "- Keep work aligned to completion gate; request reroutes if scope changes are needed.",
      backend:
        "- Implement backend/API/worker/service logic and backend tests as needed for this task.",
      frontend:
        "- Implement frontend UX, forms, wiring to backend, and frontend tests as needed.",
      schema:
        "- Update Prisma schema/migrations and persistence logic as needed.",
      test:
        "- Add/repair unit/integration/E2E coverage to satisfy acceptance criteria.",
      docs:
        "- Update relevant docs/runbooks/architecture notes and ensure they reflect implementation decisions.",
    }[role];

    const content = [
      ...roleHeader,
      roleHints ? roleHints : "- Follow Scope and Acceptance Criteria; coordinate with other roles as needed.",
      "",
      "---",
      "",
      common,
    ].join("\n");

    fs.writeFileSync(roleFile, content, "utf8");
  }

  // Supervisor writes also a combined routing snapshot.
  const routingSnapshotPath = path.join(artifactDir, "routing.json");
  fs.writeFileSync(
    routingSnapshotPath,
    JSON.stringify(
      {
        taskId,
        taskTitle,
        roles,
        createdAt: new Date().toISOString(),
        completionSentinel,
      },
      null,
      2,
    ),
    "utf8",
  );
}

function main() {
  const { taskId: forcedTaskId, maxSteps } = parseArgs(process.argv);
  const steps = { done: 0 };
  const gitEnabled = process.env.AGENTIC_GIT_PER_TASK !== "0";

  while (steps.done < maxSteps) {
    const selection = forcedTaskId ? { done: false, next: { id: forcedTaskId, title: forcedTaskId } } : nextTask();

    if (selection.done) {
      console.log("No pending task found. Execution loop complete.");
      return;
    }

    const id = selection.next.id;

    const artifactDir = path.join("agentic", "artifacts", "tasks", id);
    ensureDir(artifactDir);

    // Put agent work on an isolated branch.
    if (gitEnabled) {
      checkoutTaskBranch(id);
    }

    // Mark in_progress (idempotent enough for our update scripts).
    runNode("scripts/todo/mark-in-progress.mjs", [id]);

    // Extract deterministic scope doc for this task.
    const rawPayload = runNode("agentic/loop/task-context.mjs", [id]);
    const taskScopePayload = parseJsonSafe(rawPayload);
    if (!taskScopePayload) {
      throw new Error(`task-context returned non-JSON output: ${rawPayload}`);
    }

    // Determine which worker roles should run for this scope.
    const roles = routeRoles(taskScopePayload);

    // Write routing + role-specific handoff instructions.
    writeRoleInstructions(id, taskScopePayload.taskTitle || selection.next.title || "", taskScopePayload, roles);

    // If agents already completed this task, update TODO via validation + update-task-status.
    const completionPath = path.join(artifactDir, "completion.json");
    if (fs.existsSync(completionPath)) {
      const completionRaw = fs.readFileSync(completionPath, "utf8");
      const completion = parseJsonSafe(completionRaw) || {};

      const report = validateTask({
        taskId: id,
        acceptanceCriteria: taskScopePayload.acceptanceCriteria || [],
        affectedAreas: taskScopePayload.affectedAreas || [],
      });

      const newStatus = report.status === "pass" ? "done" : "blocked";
      const note = newStatus === "done" ? "Auto-validation passed." : "Auto-validation failed.";

      runNode("scripts/todo/update-task-status.mjs", [
        id,
        newStatus,
        note,
      ]);

      if (gitEnabled) {
        const commitMessage = `task(${id}): ${newStatus}`;
        commitAllIfAny(commitMessage);
        mergeTaskBranch(id);
      }

      // Keep artifacts for traceability; do not delete completion.json.
      steps.done += 1;
      continue;
    }

    console.log(
      [
        `Supervisor is waiting for agent completion for ${id}.`,
        `Create \`agentic/artifacts/tasks/${id}/completion.json\` after implementing the scope.`,
      ].join("\n"),
    );
    return;
  }

  console.log(`Max steps reached (${maxSteps}). Exiting.`);
}

main();

