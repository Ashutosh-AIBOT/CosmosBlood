#!/usr/bin/env bash
set -euo pipefail

# Continuous autonomous ticket runner rotating across healthy OpenCode + Kilo accounts.
REPO="/home/creator/Desktop/NewUniverse/CosmosBlood"
STATE_DIR="/home/creator/Desktop/NewUniverse/Cosmic-Browser/.scratch/watchdog"
REPORTS_DIR="/home/creator/Desktop/NewUniverse/Cosmic-Browser/.scratch/cli-reports"
HEARTBEAT="${STATE_DIR}/heartbeat.json"
PAUSE_FILE="${STATE_DIR}/PAUSE"
STATUS_FILE="/home/creator/Desktop/NewUniverse/.scratch/cosmos-tickets/EXECUTION_STATUS.md"
QUOTA_STATE="${STATE_DIR}/cli-cooldowns.txt"
DAY_BRANCH="${DAY_BRANCH:-day/$(date -u +%Y-%m-%d)}"
POOL_ROOT="/home/creator/.local/state/agentworks/provider-connections"
LOCK_FILE="/tmp/cosmos-ticket-runner.lock"
MIN_FREE_MB="${COSMOS_MIN_FREE_MB:-1800}"

# Verified healthy OpenCode accounts first (rotate automatically), Kilo fallback.
OPENCODE_ACCOUNTS=(
  "7d8dcd02" "903d1435" "7f6aaa1e" "97ba0d67" "dfa3b38d"
  "e048885f" "d96d680f" "b4fc2681" "2aba5e76" "5d249101"
  "558d8f84" "9992b404" "d0273010" "f59c74ee" "20503117"
  "0133aa2e" "2e34f460" "dbb8a39a"
)
KILO_ACCOUNTS=("9ef1c82b" "8fd5bd73" "35fe0eee" "60e45a3c" "0a7d7dca" "11a357fa" "b481f50c" "b1d8217c")

mkdir -p "$STATE_DIR" "$REPORTS_DIR"
touch "$QUOTA_STATE"

exec 8>"$LOCK_FILE"
if ! flock -n 8; then
  echo "[runner] Another instance holds $LOCK_FILE. Exiting."
  exit 0
fi

write_hb() {
  local phase="$1" ticket="${2:-none}"
  printf '{"ts":"%s","pid":%d,"phase":"%s","ticket":"%s"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$$" "$phase" "$ticket" > "$HEARTBEAT"
}

is_cooling() {
  local acct="$1" now exp
  now="$(date -u +%s)"
  exp="$(awk -v a="$acct" '$1==a {print $2}' "$QUOTA_STATE" | tail -n1 || echo 0)"
  [[ -n "$exp" ]] && (( exp > now ))
}

mark_cooldown() {
  local acct="$1" secs="${2:-3600}" exp
  exp="$(( $(date -u +%s) + secs ))"
  grep -v "^${acct} " "$QUOTA_STATE" > "${QUOTA_STATE}.tmp" || true
  echo "${acct} ${exp}" >> "${QUOTA_STATE}.tmp"
  mv "${QUOTA_STATE}.tmp" "$QUOTA_STATE"
}

pick_next_ticket() {
  # Parse the "Next Ready" line in EXECUTION_STATUS.md for 3-digit ticket IDs.
  grep -m1 'Next Ready' "$STATUS_FILE" 2>/dev/null \
    | grep -oE '`[0-9]{3}`' | tr -d '`' | head -n1 || true
}

run_with_pool() {
  local wt="$1" ticket="$2" prompt="$3"
  local report="${REPORTS_DIR}/auto-${ticket}.md"
  for short in "${OPENCODE_ACCOUNTS[@]}"; do
    is_cooling "$short" && continue
    local h
    h="$(ls -d "${POOL_ROOT}/${short}-"* 2>/dev/null | head -n1 || true)"
    [[ -n "$h" ]] || continue
    write_hb "opencode:${short}" "$ticket"
    echo "[runner] ticket=${ticket} trying opencode ${short}"
    set +e
    (cd "$wt" && HOME="$h" timeout 300 opencode run --auto --title "ticket-${ticket}" \
      --model opencode/deepseek-v4.1-flash-free "$prompt") > "$report" 2>&1
    local rc=$?
    set -e
    if [[ "$rc" -eq 0 ]]; then
      echo "[runner] ticket=${ticket} opencode ${short} OK"
      return 0
    fi
    if grep -qiE "Free usage limit|quota.?exceeded|rate.?limit|429|sign up" "$report"; then
      echo "[runner] opencode ${short} cooling 2h (quota/limit)"
      mark_cooldown "$short" 7200
    fi
  done
  for short in "${KILO_ACCOUNTS[@]}"; do
    is_cooling "kilo-${short}" && continue
    local h
    h="$(ls -d "${POOL_ROOT}/${short}-"* 2>/dev/null | head -n1 || true)"
    [[ -n "$h" ]] || continue
    write_hb "kilo:${short}" "$ticket"
    echo "[runner] ticket=${ticket} trying kilo ${short}"
    set +e
    HOME="$h" timeout 300 /usr/bin/kilo run --auto -m kilo/stealth/glyph-cluster \
      --dir "$wt" "$prompt" > "$report" 2>&1
    local rc=$?
    set -e
    if [[ "$rc" -eq 0 ]]; then
      echo "[runner] ticket=${ticket} kilo ${short} OK"
      return 0
    fi
    if grep -qiE "sign up|quota.?exceeded|rate.?limit|429" "$report"; then
      echo "[runner] kilo ${short} cooling 2h (auth/quota gate)"
      mark_cooldown "kilo-${short}" 7200
    fi
  done
  return 1
}

echo "[runner] Autonomous loop started (repo=${REPO}, day=${DAY_BRANCH})"
while true; do
  [[ -f "$PAUSE_FILE" ]] && { echo "[runner] PAUSED"; exit 0; }
  FREE_MB="$(free -m | awk '/^Mem:/ {print $7}')"
  if (( FREE_MB < MIN_FREE_MB )); then
    write_hb "low-ram:${FREE_MB}MB" "none"
    echo "[runner] Low RAM (${FREE_MB}MB < ${MIN_FREE_MB}MB), sleeping 120s"
    sleep 120
    continue
  fi

  TICKET="$(pick_next_ticket)"
  if [[ -z "$TICKET" ]]; then
    write_hb "idle-complete" "none"
    echo "[runner] No ready ticket found in EXECUTION_STATUS.md — sleeping 300s"
    sleep 300
    continue
  fi

  write_hb "active" "$TICKET"
  WT="$(find "${REPO}/.worktrees" -maxdepth 1 -type d -name "${TICKET}-*" | head -n1 || true)"
  if [[ -z "$WT" ]]; then
    echo "[runner] Creating worktree for ticket ${TICKET}"
    (cd "$REPO" && DAY_BRANCH="$DAY_BRANCH" bash scripts/worktree-agent.sh feat "$TICKET" "auto") || {
      write_hb "worktree-error" "$TICKET"
      sleep 120
      continue
    }
    WT="${REPO}/.worktrees/${TICKET}-auto"
  fi

  PROMPT="Complete CosmosBlood ticket ${TICKET} inside this worktree following docs/GIT_WORKFLOW_AND_VERSIONING.md. Keep all source files <=300 lines and tests <=400 lines. Run static guards and targeted blood check/test. Do not touch secrets, tokens, ../agentworks, or ../Cosmic-Browser2026. Commit cleanly with Conventional Commits (<=72 chars) when tests pass."

  if run_with_pool "$WT" "$TICKET" "$PROMPT"; then
    if [[ -n "$(git -C "$WT" status --porcelain)" ]]; then
      echo "[runner] Dirty tree after ticket ${TICKET} — holding for review"
      write_hb "needs-review" "$TICKET"
      sleep 180
      continue
    fi
    if bash "${REPO}/scripts/cosmos-pr-ship.sh" --auto-merge "$TICKET" "$WT"; then
      write_hb "shipped" "$TICKET"
      echo "[runner] Shipped ticket ${TICKET}!"
      sleep 10
      continue
    fi
  fi

  echo "[runner] All available accounts cooled or failed on ${TICKET} — sleeping 300s before retry"
  write_hb "backoff" "$TICKET"
  sleep 300
done
