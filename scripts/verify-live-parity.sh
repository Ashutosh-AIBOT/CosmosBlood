#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'USAGE'
Usage: bash scripts/verify-live-parity.sh [--skip-blood] [--blood-target <path>]

Runs the live-parity static and Blood verification gate for CosmosBlood.

Options:
  --skip-blood            Skip serialized `blood check` (static guards still run).
  --blood-target <path>   Blood package/app path to check (default: apps/android).
  -h, --help              Show this help.

Environment:
  BLOOD_JOBS              Defaults to 2 (RAM-safe).
  BLOOD_JOBSERVER_SLOTS   Defaults to 2 (RAM-safe).
  COSMOS_BLOOD_LOCK       Defaults to /tmp/cosmos-blood-build.lock.
USAGE
}

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$REPO_ROOT"

SKIP_BLOOD=0
BLOOD_TARGET="apps/android"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --skip-blood)
      SKIP_BLOOD=1
      shift
      ;;
    --blood-target)
      if [ "$#" -lt 2 ]; then
        echo "error: --blood-target requires a path" >&2
        exit 2
      fi
      BLOOD_TARGET="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "error: unknown argument: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

BLOOD_JOBS="${BLOOD_JOBS:-2}"
BLOOD_JOBSERVER_SLOTS="${BLOOD_JOBSERVER_SLOTS:-2}"
COSMOS_BLOOD_LOCK="${COSMOS_BLOOD_LOCK:-/tmp/cosmos-blood-build.lock}"

PASS=()
FAIL=()

record_pass() {
  PASS+=("$1")
  printf '[PASS] %s\n' "$1"
}

record_fail() {
  FAIL+=("$1")
  printf '[FAIL] %s\n' "$1" >&2
}

run_step() {
  local label="$1"
  shift
  printf '\n==> %s\n' "$label"
  if "$@"; then
    record_pass "$label"
  else
    record_fail "$label"
  fi
}

run_blood_check() {
  if [ "$SKIP_BLOOD" -eq 1 ]; then
    printf '\n==> blood check (skipped by --skip-blood)\n'
    record_pass "blood check --offline ${BLOOD_TARGET} (skipped)"
    return 0
  fi
  if ! command -v blood >/dev/null 2>&1; then
    printf '\n==> blood check\n'
    echo "error: blood is not installed or not on PATH" >&2
    record_fail "blood check --offline ${BLOOD_TARGET} (missing blood)"
    return 0
  fi
  if ! command -v flock >/dev/null 2>&1; then
    printf '\n==> blood check\n'
    echo "error: flock is required for serialized Blood builds" >&2
    record_fail "blood check --offline ${BLOOD_TARGET} (missing flock)"
    return 0
  fi
  printf '\n==> blood check (serialized)\n'
  printf 'lock=%s BLOOD_JOBS=%s BLOOD_JOBSERVER_SLOTS=%s target=%s\n' \
    "$COSMOS_BLOOD_LOCK" "$BLOOD_JOBS" "$BLOOD_JOBSERVER_SLOTS" "$BLOOD_TARGET"
  if flock "$COSMOS_BLOOD_LOCK" env \
    BLOOD_JOBS="$BLOOD_JOBS" \
    BLOOD_JOBSERVER_SLOTS="$BLOOD_JOBSERVER_SLOTS" \
    blood check "$BLOOD_TARGET" --offline; then
    record_pass "blood check --offline ${BLOOD_TARGET}"
  else
    record_fail "blood check --offline ${BLOOD_TARGET}"
  fi
}

printf 'Cosmos live parity verification\n'
printf 'root=%s\n' "$REPO_ROOT"

run_step "static: check-lines" node scripts/check-lines.mjs
run_step "static: check-secrets" node scripts/check-secrets.mjs
run_step "static: check-blood-safety" node scripts/check-blood-safety.mjs
run_step "static: check-brand-leaks" node scripts/check-brand-leaks.mjs
run_step "static: check-tokens" node scripts/check-tokens.mjs
if [ -f "scripts/keys/registry.json" ]; then
  run_step "static: check-key-expiration" node scripts/check-key-expiration.mjs --root "$REPO_ROOT"
fi
run_blood_check

printf '\n== Summary ==\n'
printf 'pass: %s\n' "${#PASS[@]}"
printf 'fail: %s\n' "${#FAIL[@]}"

if [ "${#FAIL[@]}" -gt 0 ]; then
  printf '\nFailed steps:\n' >&2
  for step in "${FAIL[@]}"; do
    printf ' - %s\n' "$step" >&2
  done
  exit 1
fi

printf 'LIVE PARITY: PASS\n'
