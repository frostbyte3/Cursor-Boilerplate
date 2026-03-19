import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

function runGit(args, { env } = {}) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: env ? { ...process.env, ...env } : process.env,
  }).trim();
}

function gitExists() {
  try {
    runGit(["--version"]);
    return true;
  } catch {
    return false;
  }
}

function isInsideGitRepo() {
  try {
    runGit(["rev-parse", "--is-inside-work-tree"]);
    return true;
  } catch {
    return false;
  }
}

function hasAnyCommits() {
  try {
    runGit(["rev-parse", "--verify", "HEAD"]);
    return true;
  } catch {
    return false;
  }
}

function ensureMainBranch() {
  const mainExists = (() => {
    try {
      runGit(["show-ref", "--verify", "refs/heads/main"]);
      return true;
    } catch {
      return false;
    }
  })();

  if (mainExists) return;

  // If main doesn't exist, try to rename current branch to main.
  const currentBranch = runGit(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (currentBranch && currentBranch !== "HEAD") {
    runGit(["branch", "-M", "main"]);
    return;
  }

  // Fallback: create main pointing to HEAD (if any).
  if (hasAnyCommits()) {
    runGit(["branch", "main"]);
  }
}

function ensureInitialCommit() {
  if (hasAnyCommits()) return;

  // Stage everything that isn't ignored.
  runGit(["add", "-A"]);

  // If nothing is staged (possible if everything is ignored), create an empty commit.
  // We only do this to ensure branches can be created.
  const status = runGit(["status", "--porcelain"]);
  if (!status) {
    runGit(["commit", "--allow-empty", "-m", "chore: initial baseline"], {
      env: {
        GIT_AUTHOR_NAME: "CursorAgent",
        GIT_AUTHOR_EMAIL: "cursor-agent@example.com",
        GIT_COMMITTER_NAME: "CursorAgent",
        GIT_COMMITTER_EMAIL: "cursor-agent@example.com",
      },
    });
    return;
  }

  runGit(["commit", "-m", "chore: initial baseline"], {
    env: {
      GIT_AUTHOR_NAME: "CursorAgent",
      GIT_AUTHOR_EMAIL: "cursor-agent@example.com",
      GIT_COMMITTER_NAME: "CursorAgent",
      GIT_COMMITTER_EMAIL: "cursor-agent@example.com",
    },
  });
}

export function ensureGitRepo() {
  if (!gitExists()) {
    throw new Error("git binary not found; required for git-per-task workflow.");
  }

  if (!isInsideGitRepo()) {
    if (!fs.existsSync(".git")) {
      runGit(["init"]);
    }

    // Ensure we have a baseline commit so task branches can be created.
    ensureInitialCommit();
  }

  ensureMainBranch();
}

export function checkoutTaskBranch(taskId) {
  const branchName = `task/${taskId}`;

  // Ensure repository exists.
  ensureGitRepo();

  const branchExists = (() => {
    try {
      runGit(["show-ref", "--verify", `refs/heads/${branchName}`]);
      return true;
    } catch {
      return false;
    }
  })();

  if (branchExists) {
    runGit(["checkout", branchName]);
    return;
  }

  // Create from main.
  runGit(["checkout", "-b", branchName, "main"]);
}

export function commitAllIfAny(commitMessage) {
  const status = runGit(["status", "--porcelain"]);
  if (!status) return false;

  runGit(["add", "-A"]);

  // Double-check after staging.
  const postAddStatus = runGit(["status", "--porcelain"]);
  if (!postAddStatus) return false;

  runGit(["commit", "-m", commitMessage], {
    env: {
      GIT_AUTHOR_NAME: "CursorAgent",
      GIT_AUTHOR_EMAIL: "cursor-agent@example.com",
      GIT_COMMITTER_NAME: "CursorAgent",
      GIT_COMMITTER_EMAIL: "cursor-agent@example.com",
    },
  });
  return true;
}

export function mergeTaskBranch(taskId, { deleteBranch = false } = {}) {
  const branchName = `task/${taskId}`;

  ensureGitRepo();
  runGit(["checkout", "main"]);

  // Merge task branch into main.
  // Use --no-ff to keep a clear history per task.
  try {
    runGit(["merge", "--no-ff", "--no-edit", branchName]);
  } catch (err) {
    // If merge fails, leave user on main with conflict state for manual resolution.
    throw err;
  }

  if (deleteBranch) {
    try {
      runGit(["branch", "-d", branchName]);
    } catch {
      // ignore deletion errors
    }
  }
}

