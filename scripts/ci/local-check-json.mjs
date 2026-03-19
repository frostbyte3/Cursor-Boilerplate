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

function run(command, args) {
  const start = Date.now();
  const proc = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const durationMs = Date.now() - start;
  return {
    status: proc.status === 0 ? "pass" : "fail",
    durationMs,
    summary:
      proc.status === 0
        ? "OK"
        : (proc.stderr || proc.stdout || "").split("\n").slice(-8).join("\n").trim(),
  };
}

const outPath = process.env.VALIDATION_JSON_PATH || "validation.json";

const checks = [];

const packageJsonExists = existsNonEmpty("package.json");
if (packageJsonExists) {
  for (const cmd of [
    { name: "npmRunLint", args: ["run", "lint", "--if-present"] },
    { name: "npmRunTypecheck", args: ["run", "typecheck", "--if-present"] },
    { name: "npmRunTest", args: ["run", "test", "--if-present"] },
    { name: "npmRunBuild", args: ["run", "build", "--if-present"] },
  ]) {
    const res = run("npm", cmd.args);
    checks.push({
      name: cmd.name,
      command: `npm ${cmd.args.join(" ")}`,
      status: res.status,
      summary: res.summary,
    });
  }
} else {
  checks.push({
    name: "npmChecksSkipped",
    command: "package.json missing/empty",
    status: "skipped",
    summary: "No package.json; skipping npm checks.",
  });
}

const prismaSchemaExists = existsNonEmpty(path.join("prisma", "schema.prisma"));
if (prismaSchemaExists) {
  const res = run("npx", ["prisma", "validate"]);
  checks.push({
    name: "prismaValidate",
    command: "npx prisma validate",
    status: res.status,
    summary: res.summary,
  });
} else {
  checks.push({
    name: "prismaValidateSkipped",
    command: "prisma/schema.prisma missing/empty",
    status: "skipped",
    summary: "Skipping prisma validate until schema exists.",
  });
}

const report = {
  status: checks.some((c) => c.status === "fail") ? "fail" : "pass",
  checks,
  createdAt: new Date().toISOString(),
};

fs.mkdirSync(path.dirname(outPath) === "." ? "." : path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");
console.log(JSON.stringify(report, null, 2));

