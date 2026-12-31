#!/usr/bin/env bash
set -euo pipefail

# Ships a verified ticket worktree through GitHub: guards -> push -> PR -> merge -> cleanup.
REPO="/home/creator/Desktop/NewUniverse/CosmosBlood"
STATUS_FILE="/home/creator/Desktop/NewUniverse/.scratch/cosmos-tickets/EXECUTION_STATUS.md"
DAY_BRANCH="${DAY_BRANCH:-day/$(date -u +%Y-%m-%d)}"
DRY_RUN=0
AUTO_MERGE=0
TICKET_ID=""
WT_DIR=""

usage() {
  echo "Usage: $0 [--dry-run] [--auto-merge] <ticket-id> [worktree-dir]" >&2
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    --auto-merge) AUTO_MERGE=1; shift ;;
    -h|--help) usage ;;
    *)
      if [[ -z "$TICKET_ID" ]]; then TICKET_ID="$1"
      elif [[ -z "$WT_DIR" ]]; then WT_DIR="$1"
      else usage; fi
      shift
      ;;
  esac
done

[[ "$TICKET_ID" =~ ^[0-9]{3}$ ]] || usage

if [[ -z "$WT_DIR" ]]; then
  WT_DIR="$(find "${REPO}/.worktrees" -maxdepth 1 -type d -name "${TICKET_ID}-*" | head -n1 || true)"
fi
if [[ -z "$WT_DIR" || ! -d "$WT_DIR" ]]; then
  echo "ERROR: Worktree for ticket ${TICKET_ID} not found." >&2
  exit 1
fi

BRANCH="$(git -C "$WT_DIR" rev-parse --abbrev-ref HEAD)"
if [[ "$BRANCH" == "main" || "$BRANCH" == "$DAY_BRANCH" ]]; then
  echo "ERROR: Refusing to ship protected/integration branch '${BRANCH}'." >&2
  exit 1
fi

DIRTY="$(git -C "$WT_DIR" status --porcelain)"
if [[ -n "$DIRTY" ]]; then
  echo "ERROR: Worktree '${WT_DIR}' has uncommitted changes:" >&2
  echo "$DIRTY" >&2
  exit 1
fi

HEAD_SHA="$(git -C "$WT_DIR" rev-parse --short HEAD)"
SUBJECT="$(git -C "$WT_DIR" log -1 --format=%s)"
echo "[pr-ship] ticket=${TICKET_ID} branch=${BRANCH} head=${HEAD_SHA} base=${DAY_BRANCH}"

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "DRY_RUN: guards -> push ${BRANCH} -> PR into ${DAY_BRANCH} (auto_merge=${AUTO_MERGE})"
  exit 0
fi

# Static guards (fast, zero secrets printed).
node "${REPO}/scripts/check-brand-leaks.mjs" --root "$WT_DIR"
node "${REPO}/scripts/check-secrets.mjs" --root "$WT_DIR"
node "${REPO}/scripts/check-blood-safety.mjs" --root "$WT_DIR"
node "${REPO}/scripts/check-lines.mjs" --root "$WT_DIR"

# Sequential RAM-safe Blood check if workspace packages were touched.
CHANGED_BLOOD="$(git -C "$WT_DIR" diff --name-only "origin/${DAY_BRANCH}...HEAD" | grep -E '\.blood$' || true)"
if [[ -n "$CHANGED_BLOOD" ]]; then
  PKGS="$(echo "$CHANGED_BLOOD" | awk -F/ '/^packages\// {print $1"/"$2}' | sort -u | tr '\n' ' ')"
  if [[ -n "$PKGS" ]]; then
    echo "[pr-ship] BLOOD_JOBS=2 blood check ${PKGS}"
    (cd "$WT_DIR" && BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check $PKGS)
  fi
fi

# Push via gh keyring auth (never writes tokens anywhere).
git -C "$WT_DIR" push -u origin "$BRANCH"

# Ensure PR exists (idempotent).
PR_NUM="$(gh pr list --repo Ashutosh-AIBOT/CosmosBlood --head "$BRANCH" --base "$DAY_BRANCH" --state open --json number --jq '.[0].number // empty')"
if [[ -z "$PR_NUM" ]]; then
  PR_TITLE="${SUBJECT}"
  if ! [[ "$PR_TITLE" =~ ^(feat|fix|test|refactor|perf|docs|chore)\([a-z0-9-]+\): ]]; then
    PR_TITLE="feat(ticket-${TICKET_ID}): integrate ticket ${TICKET_ID}"
  fi
  PR_URL="$(gh pr create --repo Ashutosh-AIBOT/CosmosBlood --base "$DAY_BRANCH" --head "$BRANCH" \
    --title "$PR_TITLE" \
    --body "Automated PR for Ticket \`${TICKET_ID}\` (\`${HEAD_SHA}\`). Static guards and sequential Blood checks passed locally.")"
  PR_NUM="$(echo "$PR_URL" | grep -oE '[0-9]+$')"
  echo "[pr-ship] Opened PR #${PR_NUM}: ${PR_URL}"
else
  echo "[pr-ship] Reusing open PR #${PR_NUM}"
fi

if [[ "$AUTO_MERGE" -eq 1 ]]; then
  gh pr merge "$PR_NUM" --repo Ashutosh-AIBOT/CosmosBlood --merge --delete-branch
  git -C "$REPO" fetch origin --quiet
  if [[ "$(git -C "$REPO" rev-parse --abbrev-ref HEAD)" == "$DAY_BRANCH" ]]; then
    git -C "$REPO" merge --ff-only "origin/${DAY_BRANCH}" || true
  fi
  git -C "$REPO" worktree remove "$WT_DIR" || true
  echo "[pr-ship] MERGED PR #${PR_NUM} into ${DAY_BRANCH} and removed ${WT_DIR}"
fi
