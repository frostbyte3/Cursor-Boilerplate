import fs from "fs";

const text = fs.readFileSync("PROJECT_TODO.md", "utf8");
const lines = text.split("\n");

function parseTaskHeader(line) {
  // Examples:
  // - "### T0001 — Audit existing repository structure"
  // - "### T0700 - Implement job queue and worker"
  const m = line.match(/^###\s+([A-Za-z0-9-]+)\s+(?:-|—|–)\s+(.*)$/);
  if (!m) return null;
  return { id: m[1], title: m[2].trim() };
}

function isTaskHeaderLine(line) {
  return /^###\s+[A-Za-z0-9-]+\s+(?:-|—|–)\s+/.test(line);
}

function parseStatusValue(line) {
  // Examples:
  // - "**Status:** pending"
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

    if (headerInline) {
      const rest = String(headerInline[1] || "").trim();
      if (rest && !/^none/i.test(rest)) {
        const matches = rest.match(/\bT[A-Z0-9-]+\b/g);
        if (matches) deps.push(...matches);
      }
      // If inline header already had content, we don't necessarily need to read bullets.
      // But if there are bullet lines immediately following, they can still add deps; keep reading until next section.
    }

    if (headerInline || headerOnly) {
      // If the header is on its own line, read following bullet lines until next bold section header.
      if (headerOnly) {
        i += 1;
      } else {
        // headerInline: start reading from next line, in case bullets exist.
        i += 1;
      }

      const nextBoldHeaderRe = /^\*\*[^*]+:\s*\*\*\s*$/;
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

// Parse tasks into structured objects
const tasks = [];
let current = null;
let currentBlock = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (isTaskHeaderLine(line)) {
    if (current) {
      current.dependencies = collectDependencies(currentBlock);
      tasks.push(current);
    }

    const header = parseTaskHeader(line);
    current = {
      id: header.id,
      title: header.title,
      status: null,
      dependencies: [],
    };
    currentBlock = [line];
    continue;
  }

  if (!current) continue;
  currentBlock.push(line);

  const status = parseStatusValue(line);
  if (status) {
    current.status = status;
  }
}

if (current) {
  current.dependencies = collectDependencies(currentBlock);
  tasks.push(current);
}

const doneSet = new Set(tasks.filter((t) => t.status === "done").map((t) => t.id));

const next = tasks.find(
  (t) => t.status === "pending" && t.dependencies.every((dep) => doneSet.has(dep)),
);

if (!next) {
  console.log(JSON.stringify({ done: true, next: null }, null, 2));
  process.exit(0);
}

console.log(JSON.stringify({ done: false, next }, null, 2));