import fs from "fs";

function isTaskHeaderLine(line) {
  // Examples:
  // - "### T0001 — Audit existing repository structure"
  // - "### T0700 - Implement job queue and worker"
  return /^###\s+[A-Za-z0-9-]+\s+(?:-|—|–)\s+.+/.test(line);
}

function parseTaskHeader(line) {
  // Examples:
  // - "### T0100 - Finalize tenancy model and enforcement strategy"
  const m = line.match(/^###\s+([A-Za-z0-9-]+)\s+(?:-|—|–)\s+(.*)$/);
  if (!m) return null;
  return { taskId: m[1], taskTitle: m[2].trim() };
}

function findTaskBlock(lines, taskId) {
  let startIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith("### ")) continue;
    const header = parseTaskHeader(lines[i]);
    if (!header) continue;
    if (header.taskId === taskId) {
      startIdx = i;
      break;
    }
  }
  if (startIdx === -1) return null;

  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (isTaskHeaderLine(lines[i])) {
      const header = parseTaskHeader(lines[i]);
      if (header) {
        endIdx = i;
        break;
      }
    }
  }

  return lines.slice(startIdx, endIdx);
}

function getSectionText(blockLines, sectionName) {
  const escaped = sectionName.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  const headerBoldRe = new RegExp(`^\\*\\*\\s*${escaped}\\s*:\\*\\*\\s*$`);
  const headerPlainRe = new RegExp(`^${escaped}:\\s*$`);

  let start = -1;
  for (let i = 0; i < blockLines.length; i++) {
    const t = blockLines[i].trimEnd();
    if (headerBoldRe.test(t) || headerPlainRe.test(t)) {
      start = i + 1;
      break;
    }
  }
  if (start === -1) return "";

  // Next section header lines are usually bold and alone, like "**Testing:**"
  const nextHeaderBoldRe = /^\*\*[^*]+:\*\*\s*$/;
  let end = blockLines.length;
  for (let i = start; i < blockLines.length; i++) {
    const t = blockLines[i].trimEnd();
    if (nextHeaderBoldRe.test(t) || t === "---") {
      end = i;
      break;
    }
  }

  // Trim blank leading/trailing lines for cleanliness.
  const raw = blockLines.slice(start, end).join("\n");
  return raw.trim();
}

function getDependencies(blockLines) {
  // Supports both:
  // - "**Dependencies:**\n- T0001"
  // - "**Dependencies:**\n- None (first task)"
  // - "**Dependencies:** T0001" (less common)
  const escaped = "Dependencies";
  const headerBoldRe = new RegExp(`^\\*\\*\\s*${escaped}\\s*:\\*\\*\\s*(?:\\S.*)?$`);

  let headerIdx = -1;
  for (let i = 0; i < blockLines.length; i++) {
    if (headerBoldRe.test(blockLines[i].trimEnd())) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) return [];

  const nextHeaderBoldRe = /^\*\*[^*]+:\*\*\s*$/;
  const depsLines = [];
  for (let i = headerIdx + 1; i < blockLines.length; i++) {
    const t = blockLines[i].trimEnd();
    if (nextHeaderBoldRe.test(t) || t === "---") break;
    depsLines.push(t);
  }

  const joined = depsLines.join("\n").trim();
  if (!joined) return [];
  if (/none/i.test(joined)) return [];

  // Extract task ids from bullet lines.
  const ids = [];
  for (const line of depsLines) {
    const matches = line.match(/\bT[A-Z0-9-]+\b/g);
    if (matches) ids.push(...matches);
  }
  return Array.from(new Set(ids));
}

function main() {
  const taskId = process.argv[2];
  if (!taskId) {
    console.error("Usage: node agentic/loop/task-context.mjs TASK_ID");
    process.exit(1);
  }

  const projectTodoPath = "PROJECT_TODO.md";
  const outputPath = `docs/todo/scopes/${taskId}.md`;

  const text = fs.readFileSync(projectTodoPath, "utf8");
  const lines = text.split("\n");

  const block = findTaskBlock(lines, taskId);
  if (!block) {
    console.error(`Task not found in ${projectTodoPath}: ${taskId}`);
    process.exit(1);
  }

  const header = parseTaskHeader(block[0]);
  if (!header) {
    console.error(`Failed to parse task header for ${taskId}`);
    process.exit(1);
  }

  const scope = getSectionText(block, "Scope");
  const acceptance = getSectionText(block, "Acceptance Criteria");
  const security = getSectionText(block, "Security/Compliance Notes");
  const affected = getSectionText(block, "Affected Areas");

  const acceptanceCriteria = acceptance
    ? acceptance
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => (l.startsWith("- ") ? l.slice(2) : l))
    : [];

  const securityNotes = security
    ? security
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => (l.startsWith("- ") ? l.slice(2) : l))
    : [];

  const deps = getDependencies(block);

  // Persist a deterministic markdown document for downstream agents/supervisor.
  const md = [
    `# ${header.taskId} - ${header.taskTitle}`,
    "",
    "## Affected Areas",
    affected ? affected : "_Not specified in PROJECT_TODO.md_",
    "",
    "## Scope",
    scope ? scope : "_Not specified in PROJECT_TODO.md_",
    "",
    "## Acceptance Criteria",
    acceptance ? acceptance : "_Not specified in PROJECT_TODO.md_",
    "",
    "## Security/Compliance Notes",
    security ? security : "_Not specified in PROJECT_TODO.md_",
    "",
    deps.length ? `## Dependencies\n- ${deps.join("\n- ")}` : "## Dependencies\n_None_",
  ].join("\n");

  fs.mkdirSync("docs/todo/scopes", { recursive: true });
  fs.writeFileSync(outputPath, md, "utf8");

  // Also print a machine-readable JSON summary.
  const payload = {
    taskId: header.taskId,
    taskTitle: header.taskTitle,
    phase: "",
    affectedAreas: affected
      ? affected
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => (l.startsWith("- ") ? l.slice(2) : l))
      : [],
    scope: scope || "",
    acceptanceCriteria,
    securityNotes,
    dependencies: deps,
  };

  console.log(JSON.stringify(payload, null, 2));
}

main();

