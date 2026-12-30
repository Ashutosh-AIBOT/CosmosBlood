#!/usr/bin/env bash
set -euo pipefail

CMD="${1:-open}"
DAY_DATE="${2:-$(date -u +%Y-%m-%d)}"
BRANCH="day/${DAY_DATE}"

usage() {
  echo "Usage: $0 {open|sync|status} [YYYY-MM-DD]" >&2
  exit 1
}

[[ "$DAY_DATE" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || usage

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

case "$CMD" in
  open)
    git fetch origin --quiet || true
    if git show-ref --verify --quiet "refs/heads/${BRANCH}"; then
      echo "[day-branch] Branch '${BRANCH}' already exists locally."
    elif git show-ref --verify --quiet "refs/remotes/origin/${BRANCH}"; then
      git branch "$BRANCH" "origin/${BRANCH}"
      echo "[day-branch] Tracked existing remote branch '${BRANCH}'."
    else
      git branch "$BRANCH" origin/main
      echo "[day-branch] Created '${BRANCH}' from origin/main."
    fi
    echo "[day-branch] Active daily integration branch: ${BRANCH}"
    ;;
  sync)
    git fetch origin --quiet
    if ! git show-ref --verify --quiet "refs/heads/${BRANCH}"; then
      echo "ERROR: Branch '${BRANCH}' does not exist locally. Run '$0 open ${DAY_DATE}'." >&2
      exit 1
    fi
    git checkout "$BRANCH"
    git merge --ff-only "origin/${BRANCH}"
    echo "[day-branch] Synced '${BRANCH}' with origin/${BRANCH}."
    ;;
  status)
    git fetch origin --quiet || true
    echo "[day-branch] Target: ${BRANCH}"
    git show-ref --heads --remotes | grep -E "(main|${BRANCH})$" || true
    git worktree list
    ;;
  *)
    usage
    ;;
esac
