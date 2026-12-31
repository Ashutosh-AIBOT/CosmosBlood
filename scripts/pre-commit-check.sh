#!/usr/bin/env bash
set -euo pipefail

# Lightweight commit guard for CosmosBlood (safe on low-RAM laptops).
# Usage:
#   bash scripts/pre-commit-check.sh [paths...]
#   RUN_BLOOD_CHECK=1 bash scripts/pre-commit-check.sh packages/api

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

if [ "$#" -gt 0 ]; then
  TARGETS=("$@")
else
  TARGETS=("packages" "apps" "tests" "docs")
fi

echo "[pre-commit] 1/3 check-brand-leaks.mjs"
node scripts/check-brand-leaks.mjs "${TARGETS[@]}"

echo "[pre-commit] 2/3 check-secrets.mjs"
node scripts/check-secrets.mjs "${TARGETS[@]}"

echo "[pre-commit] 3/3 check-lines.mjs"
node scripts/check-lines.mjs "${TARGETS[@]}"

if [ "${RUN_BLOOD_CHECK:-0}" = "1" ]; then
  echo "[pre-commit] blood check (serialized flock, BLOOD_JOBS=2)"
  flock /tmp/cosmos-blood-build.lock env BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check "${TARGETS[@]}"
fi

echo "[pre-commit] PASS"
