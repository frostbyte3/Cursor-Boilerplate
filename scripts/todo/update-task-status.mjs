import fs from "fs";

const [, , taskId, newStatus = "done", ...noteParts] = process.argv;
const note = noteParts.join(" ").trim() || "Completed";

if (!taskId) {
  console.error(
    'Usage: node scripts/todo/update-task-status.mjs TASK_ID done "note"',
  );
  process.exit(1);
}

const text = fs.readFileSync("PROJECT_TODO.md", "utf8");
const lines = text.split("\n");

function parseTaskHeader(line) {
  const m = line.match(/^###\s+([A-Za-z0-9-]+)\s+(?:-|—|–)\s+(.*)$/);
  if (!m) return null;
  return { id: m[1], title: m[2].trim() };
}

function isTaskHeaderLine(line) {
  return /^###\s+[A-Za-z0-9-]+\s+(?:-|—|–)\s+/.test(line);
}

let start = -1;
let end = lines.length;
for (let i = 0; i < lines.length; i++) {
  if (!lines[i].startsWith("### ")) continue;
  const header = parseTaskHeader(lines[i]);
  if (header && header.id === taskId) {
    start = i;
    break;
  }
}

if (start === -1) {
  console.error(`Task not found: ${taskId}`);
  process.exit(1);
}

for (let i = start + 1; i < lines.length; i++) {
  if (isTaskHeaderLine(lines[i])) {
    end = i;
    break;
  }
}

// Update status line inside the task block.
let updatedStatus = false;
for (let i = start; i < end; i++) {
  const line = lines[i];
  const statusMatch = line.match(/^\*\*\s*Status:\s*\*\*\s*(.+?)\s*$/i);
  if (!statusMatch) continue;
  lines[i] = line.replace(
    /^\*\*\s*Status:\s*\*\*\s*(.+?)\s*$/i,
    `**Status:** ${newStatus}`,
  );
  updatedStatus = true;
  break;
}

if (!updatedStatus) {
  console.error(`Could not find **Status:** line in task ${taskId}`);
  process.exit(1);
}

// Insert/update Completion Notes section.
const completionHeaderRe = /^\*\*\s*Completion Notes:\s*\*\*\s*$/i;
const nextBoldHeaderRe = /^\*\*[^*]+:\s*\*\*\s*$/;

let completionHeaderIdx = -1;
for (let i = start; i < end; i++) {
  if (completionHeaderRe.test(lines[i].trimEnd())) {
    completionHeaderIdx = i;
    break;
  }
}

if (completionHeaderIdx !== -1) {
  // Insert after existing bullet list, before the next bold section header.
  let insertAt = completionHeaderIdx + 1;
  for (let i = completionHeaderIdx + 1; i < end; i++) {
    const t = lines[i].trimEnd();
    if (t.startsWith("- ")) insertAt = i + 1;
    else if (t === "" || nextBoldHeaderRe.test(t)) break;
  }
  lines.splice(insertAt, 0, `- ${note}`);
} else {
  // Insert before the first separator "---" inside the task block, else at end.
  let insertAt = end;
  for (let i = start; i < end; i++) {
    if (lines[i].trimEnd() === "---") {
      insertAt = i;
      break;
    }
  }

  if (insertAt > start && lines[insertAt - 1].trim() !== "") {
    lines.splice(insertAt, 0, "");
    insertAt += 1;
  }

  lines.splice(insertAt, 0, "**Completion Notes:**", `- ${note}`, "");
}

fs.writeFileSync("PROJECT_TODO.md", lines.join("\n"));
console.log(`Updated ${taskId} -> ${newStatus}`);