#!/usr/bin/env bash
set -euo pipefail

mkdir -p .cursor/rules
mkdir -p .cursor/prompts
mkdir -p .cursor/hooks
mkdir -p scripts/todo
mkdir -p scripts/ci
mkdir -p docs

chmod +x .cursor/hooks/pre-command.js || true
chmod +x .cursor/hooks/post-command.js || true
chmod +x .cursor/hooks/task-finished.js || true
chmod +x scripts/ci/local-check.sh || true

echo "Bootstrap directories ensured."