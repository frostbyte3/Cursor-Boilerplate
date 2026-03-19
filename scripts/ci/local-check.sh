#!/usr/bin/env bash
set -euo pipefail

VALIDATION_JSON_PATH="${VALIDATION_JSON_PATH:-validation.json}" \
  node scripts/ci/local-check-json.mjs