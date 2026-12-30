#!/usr/bin/env bash
set -euo pipefail

export BLOOD_JOBS="${BLOOD_JOBS:-2}"
export BLOOD_JOBSERVER_SLOTS="${BLOOD_JOBSERVER_SLOTS:-2}"
export CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-2}"
export RUSTFLAGS="${RUSTFLAGS:--C link-arg=-fuse-ld=lld}"
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=2560}"
export PLAYWRIGHT_WORKERS="${PLAYWRIGHT_WORKERS:-1}"

PHASE="${1:-check}"
MIN_MEM_KB="${BOUNDED_MIN_MEM_KB:-512000}"
MEMINFO_PATH="${BOUNDED_MEMINFO_PATH:-/proc/meminfo}"
DRY_RUN="${BOUNDED_DRY_RUN:-0}"

check_mem() {
  local label="$1"
  local avail_kb=""
  local waited=0

  if [[ ! -r "$MEMINFO_PATH" ]]; then
    return 0
  fi

  while true; do
    avail_kb="$(awk '/^MemAvailable:/ { print $2; exit }' "$MEMINFO_PATH")"
    if [[ -z "$avail_kb" ]]; then
      return 0
    fi
    if (( avail_kb >= MIN_MEM_KB )); then
      echo "[bounded-build] MemAvailable=${avail_kb}kB OK before ${label}"
      return 0
    fi
    if (( waited >= 30 || DRY_RUN == 1 )); then
      echo "[bounded-build] ERROR: MemAvailable=${avail_kb}kB < ${MIN_MEM_KB}kB before ${label}" >&2
      exit 10
    fi
    echo "[bounded-build] Low memory (${avail_kb}kB < ${MIN_MEM_KB}kB); waiting 5s before ${label}..." >&2
    sleep 5
    waited=$((waited + 5))
  done
}

run_step() {
  local label="$1"
  shift
  check_mem "$label"
  echo "[bounded-build] >>> ${label}: $*"
  if [[ "$DRY_RUN" == "1" ]]; then
    return 0
  fi
  "$@" || {
    echo "[bounded-build] FAILED: ${label}" >&2
    exit 1
  }
}

run_blood_check() {
  if [[ -f "workspace.blood" ]] && command -v blood >/dev/null 2>&1; then
    run_step "blood check" blood check
  else
    echo "[bounded-build] SKIP blood check (workspace.blood or blood missing)"
  fi
}

run_blood_lint() {
  if [[ -f "workspace.blood" ]] && command -v blood >/dev/null 2>&1; then
    run_step "blood lint" blood lint
  else
    echo "[bounded-build] SKIP blood lint (workspace.blood or blood missing)"
  fi
}

run_blood_test() {
  if [[ -f "workspace.blood" ]] && command -v blood >/dev/null 2>&1; then
    run_step "blood test" blood test
  else
    echo "[bounded-build] SKIP blood test (workspace.blood or blood missing)"
  fi
}

run_frontend() {
  if [[ -d "frontend" && -f "frontend/package.json" ]]; then
    run_step "frontend build" pnpm --workspace-concurrency=1 --filter ./frontend build
  else
    echo "[bounded-build] SKIP frontend (frontend/package.json not yet present)"
  fi
}

run_desktop() {
  if [[ -f "apps/desktop/src-tauri/Cargo.toml" ]]; then
    run_step "desktop build" cargo build --manifest-path apps/desktop/src-tauri/Cargo.toml -j "$CARGO_BUILD_JOBS"
  else
    echo "[bounded-build] SKIP desktop (Cargo.toml not yet present)"
  fi
}

run_scripts_test() {
  if [[ -f "scripts/tests/bounded_build.test.mjs" ]]; then
    run_step "scripts test" node --test scripts/tests/bounded_build.test.mjs
  fi
}

case "$PHASE" in
  env)
    echo "BLOOD_JOBS=$BLOOD_JOBS"
    echo "BLOOD_JOBSERVER_SLOTS=$BLOOD_JOBSERVER_SLOTS"
    echo "CARGO_BUILD_JOBS=$CARGO_BUILD_JOBS"
    echo "RUSTFLAGS=$RUSTFLAGS"
    echo "NODE_OPTIONS=$NODE_OPTIONS"
    echo "PLAYWRIGHT_WORKERS=$PLAYWRIGHT_WORKERS"
    ;;
  check)
    check_mem "check"
    run_blood_check
    ;;
  lint)
    check_mem "lint"
    run_blood_lint
    ;;
  test)
    check_mem "test"
    run_blood_test
    run_scripts_test
    ;;
  frontend)
    check_mem "frontend"
    run_frontend
    ;;
  desktop)
    check_mem "desktop"
    run_desktop
    ;;
  build)
    check_mem "build"
    run_blood_check
    run_blood_lint
    run_frontend
    run_desktop
    ;;
  all)
    check_mem "all"
    run_blood_check
    run_blood_lint
    run_blood_test
    run_scripts_test
    run_frontend
    run_desktop
    ;;
  *)
    echo "Usage: $0 {check|lint|test|build|frontend|desktop|all|env}" >&2
    exit 1
    ;;
esac
