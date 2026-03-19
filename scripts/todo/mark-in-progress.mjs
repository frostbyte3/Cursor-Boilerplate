import fs from "fs";

const [, , taskId] = process.argv;

if (!taskId) {
  console.error("Usage: node scripts/todo/mark-in-progress.mjs TASK_ID");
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

let updated = false;
for (let i = start; i < end; i++) {
  const line = lines[i];
  const statusMatch = line.match(/^\*\*\s*Status:\s*\*\*\s*(.+?)\s*$/i);
  if (!statusMatch) continue;
  lines[i] = line.replace(/^\*\*\s*Status:\s*\*\*\s*(.+?)\s*$/i, "**Status:** in_progress");
  updated = true;
  break;
}

if (!updated) {
  console.error(`Could not find **Status:** line in task ${taskId}`);
  process.exit(1);
}

fs.writeFileSync("PROJECT_TODO.md", lines.join("\n"));
console.log(`Updated ${taskId} -> in_progress`);