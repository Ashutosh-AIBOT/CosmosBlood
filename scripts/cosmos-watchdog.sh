#!/usr/bin/env bash
set -euo pipefail

# Antigravity + continuous ticket runner watchdog (safe, lock-guarded, zero secrets).
REPO="${COSMOS_REPO:-/home/creator/Desktop/NewUniverse/CosmosBlood}"
STATE_DIR="${COSMOS_WATCHDOG_DIR:-/home/creator/Desktop/NewUniverse/Cosmic-Browser/.scratch/watchdog}"
HEARTBEAT="${STATE_DIR}/heartbeat.json"
LOG_FILE="${STATE_DIR}/watchdog.log"
PAUSE_FILE="${STATE_DIR}/PAUSE"
LOCK_FILE="/tmp/cosmos-watchdog.lock"
MIN_FREE_MB="${COSMOS_MIN_FREE_MB:-1800}"
STALE_SECS="${COSMOS_STALE_SECS:-900}"
AGY_BIN="/opt/Antigravity/antigravity-app"
RUNNER="${REPO}/scripts/cosmos-ticket-runner.sh"

DRY_RUN=0
RESTART_GUI=1
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --no-gui) RESTART_GUI=0 ;;
    --once) ;;
  esac
done

mkdir -p "$STATE_DIR"

log() {
  local ts
  ts="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "[${ts}] $*" | tee -a "$LOG_FILE"
}

notify() {
  if command -v notify-send >/dev/null 2>&1; then
    notify-send "Cosmos Watchdog" "$1" 2>/dev/null || true
  fi
}

if [[ -f "$PAUSE_FILE" ]]; then
  log "PAUSED (sentinel exists: $PAUSE_FILE). Exiting."
  exit 0
fi

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  log "Another watchdog run holds $LOCK_FILE. Exiting."
  exit 0
fi

AGY_PIDS="$(pgrep -f "^${AGY_BIN}( |$)" 2>/dev/null || true)"
RUNNER_PIDS="$(pgrep -f "^(/bin/)?bash .*/cosmos-ticket-runner\.sh" 2>/dev/null || true)"
FREE_MB="$(free -m | awk '/^Mem:/ {print $7}')"

HB_AGE=999999
if [[ -f "$HEARTBEAT" ]]; then
  NOW_EPOCH="$(date -u +%s)"
  HB_EPOCH="$(stat -c %Y "$HEARTBEAT" 2>/dev/null || echo 0)"
  HB_AGE="$((NOW_EPOCH - HB_EPOCH))"
fi

log "check agy=$([[ -n "$AGY_PIDS" ]] && echo UP || echo DOWN) runner=$([[ -n "$RUNNER_PIDS" ]] && echo UP || echo DOWN) hb_age=${HB_AGE}s free_ram=${FREE_MB}MB"

if [[ -z "$AGY_PIDS" && "$RESTART_GUI" -eq 1 ]]; then
  if [[ "$DRY_RUN" -eq 1 ]]; then
    log "DRY_RUN would restart Antigravity GUI ($AGY_BIN)"
  elif [[ -x "$AGY_BIN" ]]; then
    log "Antigravity not running — relaunching GUI in background"
    notify "Antigravity stopped — relaunching and checking ticket runner"
    nohup "$AGY_BIN" >>"${STATE_DIR}/antigravity-restart.log" 2>&1 </dev/null &
  else
    log "WARN: $AGY_BIN not executable"
  fi
fi

if (( FREE_MB < MIN_FREE_MB )); then
  log "LOW_RAM (${FREE_MB}MB < ${MIN_FREE_MB}MB) — skipping runner start to protect laptop"
  exit 0
fi

if [[ -n "$RUNNER_PIDS" ]]; then
  if (( HB_AGE <= STALE_SECS )); then
    log "HEALTHY: ticket runner active (hb_age=${HB_AGE}s)"
    exit 0
  fi
  log "WARN: runner PID active but heartbeat stale (${HB_AGE}s > ${STALE_SECS}s)"
  exit 0
fi

if (( HB_AGE <= STALE_SECS )); then
  log "Recent heartbeat (${HB_AGE}s <= ${STALE_SECS}s) — standing by"
  exit 0
fi

if [[ "$DRY_RUN" -eq 1 ]]; then
  log "DRY_RUN would launch $RUNNER"
  exit 0
fi

if [[ -x "$RUNNER" ]]; then
  log "Starting autonomous ticket runner: $RUNNER"
  notify "Resuming autonomous CosmosBlood ticket runner"
  nohup "$RUNNER" >>"${STATE_DIR}/runner.log" 2>&1 </dev/null &
else
  log "WARN: runner script missing or not executable: $RUNNER"
fi
