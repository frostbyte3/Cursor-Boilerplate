import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";

function existsNonEmpty(p) {
  try {
    return fs.existsSync(p) && fs.statSync(p).size > 0;
  } catch {
    return false;
  }
}

function sanitizeAffectedAreas(affectedAreas) {
  return (affectedAreas || []).map((a) => {
    const s = String(a).trim();
    if (s.startsWith("`") && s.endsWith("`")) return s.slice(1, -1);
    return s;
  });
}

function extractBacktickedPaths(acceptanceCriteria) {
  const paths = [];
  for (const item of acceptanceCriteria || []) {
    const s = String(item);
    for (const m of s.matchAll(/`([^`]+)`/g)) {
      paths.push(m[1]);
    }
  }
  return Array.from(new Set(paths));
}

function runCommand(command, args, cwd, { env } = {}) {
  const start = Date.now();
  const proc = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: env ? { ...process.env, ...env } : process.env,
  });
  const dur = Date.now() - start;
  return {
    status: proc.status === 0 ? "pass" : "fail",
    durationMs: dur,
    stdout: proc.stdout || "",
    stderr: proc.stderr || "",
  };
}

export function validateTask({ taskId, acceptanceCriteria, affectedAreas }) {
  const checks = [];
  const failedChecks = [];
  const durationsMs = {};

  const startAll = Date.now();

  // Check 1: scope doc generated
  const scopeDocPath = path.join("docs", "todo", "scopes", `${taskId}.md`);
  {
    const ok = existsNonEmpty(scopeDocPath);
    const check = {
      name: "scopeDocExists",
      command: `test -s ${scopeDocPath}`,
      status: ok ? "pass" : "fail",
      summary: ok ? "Scope doc exists" : "Scope doc missing/empty",
    };
    checks.push(check);
    durationsMs.scopeDocExists = 0;
    if (!ok) failedChecks.push(check.name);
  }

  // Check 2: referenced acceptance artifacts exist (best-effort heuristic)
  const backtickedPaths = extractBacktickedPaths(acceptanceCriteria);
  if (backtickedPaths.length > 0) {
    const affected = sanitizeAffectedAreas(affectedAreas);
    const missing = [];
    for (const p of backtickedPaths) {
      if (existsNonEmpty(p)) continue;

      // If acceptance criteria references only a bare filename (no directory),
      // try resolving it against affected areas and common docs locations.
      if (!p.includes("/")) {
        const byAffected = affected.find((a) => a.endsWith(`/${p}`) || a === p);
        const candidates = [
          byAffected,
          path.join("docs", "audit", p),
          path.join("docs", p),
        ].filter(Boolean);

        const ok = candidates.some((c) => existsNonEmpty(c));
        if (ok) continue;
      }

      missing.push(p);
    }
    const ok = missing.length === 0;
    const check = {
      name: "acceptanceBacktickedPathsExist",
      command: `check backticked paths from Acceptance Criteria`,
      status: ok ? "pass" : "fail",
      summary: ok
        ? "All backticked paths exist"
        : `Missing: ${missing.join(", ")}`,
    };
    checks.push(check);
    durationsMs.acceptanceBacktickedPathsExist = 0;
    if (!ok) failedChecks.push(check.name);
  } else {
    checks.push({
      name: "acceptanceBacktickedPathsExist",
      command: `check backticked paths from Acceptance Criteria`,
      status: "skipped",
      summary: "No backticked paths found in Acceptance Criteria",
    });
    durationsMs.acceptanceBacktickedPathsExist = 0;
  }

  // Check 3: run the repository CI-style checks (machine-readable contract)
  const artifactDir = path.join("agentic", "artifacts", "tasks", taskId);
  fs.mkdirSync(artifactDir, { recursive: true });
  const validationJsonPath = path.join(artifactDir, "validation.json");

  const res = runCommand(
    "node",
    ["scripts/ci/local-check-json.mjs"],
    process.cwd(),
    { env: { VALIDATION_JSON_PATH: validationJsonPath } },
  );

  let localReport = null;
  try {
    localReport = JSON.parse(
      fs.readFileSync(validationJsonPath, "utf8"),
    );
  } catch {
    // Best-effort: fall back to parsing stdout.
    try {
      localReport = JSON.parse(res.stdout || "{}");
    } catch {
      localReport = null;
    }
  }

  const ok = localReport && localReport.status === "pass";
  const check = {
    name: "localCheckJson",
    command: `VALIDATION_JSON_PATH=${validationJsonPath} node scripts/ci/local-check-json.mjs`,
    status: ok ? "pass" : "fail",
    summary: ok
      ? "CI-style validation passed"
      : "CI-style validation failed (see validation.json)",
  };
  checks.push(check);
  durationsMs.localCheckJson = res.durationMs;
  if (!ok) failedChecks.push(check.name);

  const overallOk = failedChecks.length === 0;
  const status = overallOk ? "pass" : "fail";

  return {
    taskId,
    status,
    checks,
    failedChecks,
    durationsMs: { ...durationsMs, totalMs: Date.now() - startAll },
  };
}

