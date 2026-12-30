#!/usr/bin/env bash
set -euo pipefail

TYPE="${1:-}"
TICKET_ID="${2:-}"
AGENT_NAME="${3:-}"
DAY_BRANCH="${DAY_BRANCH:-day/$(date -u +%Y-%m-%d)}"

usage() {
  echo "Usage: $0 <type> <ticket-id> <agent-name>" >&2
  echo "  type:       feat|fix|test|refactor|perf|docs" >&2
  echo "  ticket-id:  3 digits (e.g. 001)" >&2
  echo "  agent-name: lowercase slug [a-z0-9-]+" >&2
  exit 1
}

[[ "$TYPE" =~ ^(feat|fix|test|refactor|perf|docs)$ ]] || usage
[[ "$TICKET_ID" =~ ^[0-9]{3}$ ]] || usage
[[ "$AGENT_NAME" =~ ^[a-z0-9-]+$ ]] || usage

BRANCH="${TYPE}/${TICKET_ID}-${AGENT_NAME}"
WORKTREE_DIR=".worktrees/${TICKET_ID}-${AGENT_NAME}"

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

if [[ "${WORKTREE_DRY_RUN:-0}" == "1" ]]; then
  echo "DRY_RUN branch=${BRANCH} base=${DAY_BRANCH} path=${WORKTREE_DIR}"
  exit 0
fi

git fetch origin --quiet || true

# Refuse branching if local main is behind origin/main.
if git show-ref --verify --quiet refs/heads/main && git show-ref --verify --quiet refs/remotes/origin/main; then
  behind="$(git rev-list --count main..origin/main)"
  if (( behind > 0 )); then
    echo "ERROR: Local 'main' is behind 'origin/main' by ${behind} commit(s). Sync before creating worktrees." >&2
    exit 1
  fi
fi

# Prevent duplicate branch or worktree path.
if git worktree list --porcelain | grep -Fq "branch refs/heads/${BRANCH}"; then
  echo "ERROR: Branch '${BRANCH}' is already checked out in another worktree." >&2
  exit 1
fi
if [[ -e "$WORKTREE_DIR" ]]; then
  echo "ERROR: Worktree path '${WORKTREE_DIR}' already exists." >&2
  exit 1
fi

# Ensure active daily integration branch exists locally.
if ! git show-ref --verify --quiet "refs/heads/${DAY_BRANCH}"; then
  if git show-ref --verify --quiet "refs/remotes/origin/${DAY_BRANCH}"; then
    git branch "$DAY_BRANCH" "origin/${DAY_BRANCH}"
  else
    echo "ERROR: Daily branch '${DAY_BRANCH}' not found. Run: bash scripts/day-branch.sh open" >&2
    exit 1
  fi
fi

mkdir -p .worktrees
git worktree add -b "$BRANCH" "$WORKTREE_DIR" "$DAY_BRANCH"
git config core.hooksPath .githooks
echo "Created worktree '${WORKTREE_DIR}' on branch '${BRANCH}' off '${DAY_BRANCH}'."
