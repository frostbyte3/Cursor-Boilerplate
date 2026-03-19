import fs from "fs";

const [, , taskId] = process.argv;
if (!taskId) {
  console.error("Usage: node scripts/todo/task-deps.mjs TASK_ID");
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

function parseStatusValue(line) {
  const m = line.match(/^\*\*\s*Status:\s*\*\*\s*(.+?)\s*$/i);
  return m ? m[1].trim() : null;
}

function collectDependencies(blockLines) {
  const deps = [];
  let i = 0;
  while (i < blockLines.length) {
    const line = blockLines[i].trimEnd();
    const headerInline = line.match(/^\*\*\s*Dependencies:\s*\*\*\s*(.*)$/i);
    const headerOnly = /^\*\*\s*Dependencies:\s*\*\*\s*$/i.test(line);

    if (headerInline || headerOnly) {
      const nextBoldHeaderRe = /^\*\*[^*]+:\s*\*\*\s*$/;
      if (headerInline && headerInline[1]) {
        const rest = String(headerInline[1]).trim();
        if (rest && !/^none/i.test(rest)) {
          const matches = rest.match(/\bT[A-Z0-9-]+\b/g);
          if (matches) deps.push(...matches);
        }
      }

      i += 1;
      for (; i < blockLines.length; i++) {
        const t = blockLines[i].trimEnd();
        if (nextBoldHeaderRe.test(t) || isTaskHeaderLine(t) || t === "---") break;
        const bullet = t.match(/^-+\s*(.+)$/);
        if (bullet) {
          const content = bullet[1].trim();
          if (/none/i.test(content)) continue;
          const matches = content.match(/\bT[A-Z0-9-]+\b/g);
          if (matches) deps.push(...matches);
        }
      }
      break;
    }
    i += 1;
  }

  return Array.from(new Set(deps));
}

let current = null;
let currentBlock = [];
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (isTaskHeaderLine(line)) {
    if (current) {
      current.dependencies = collectDependencies(currentBlock);
      if (current.id === taskId) {
        console.log(JSON.stringify(current, null, 2));
        process.exit(0);
      }
    }

    const header = parseTaskHeader(line);
    current = header ? { id: header.id, title: header.title, status: null, dependencies: [] } : null;
    currentBlock = [line];
    continue;
  }

  if (!current) continue;
  currentBlock.push(line);
  const status = parseStatusValue(line);
  if (status) current.status = status;
}

if (current) {
  current.dependencies = collectDependencies(currentBlock);
  if (current.id === taskId) {
    console.log(JSON.stringify(current, null, 2));
    process.exit(0);
  }
}

console.error(`Task not found: ${taskId}`);
process.exit(1);