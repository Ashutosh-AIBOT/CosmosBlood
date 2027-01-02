# Git Workflow & Versioning Rulebook

All work in `CosmosBlood` (public repository) follows strict branch hygiene, secret safety, and hybrid SemVer+CalVer versioning.

## 1. Branch Topology

- `main`: Protected branch. Direct commits, pushes, force-pushes, and deletions are blocked by `.githooks/pre-commit`, `.githooks/pre-push`, and GitHub branch protection.
- `day/YYYY-MM-DD`: Daily integration branch (UTC) created off `origin/main` via `bash scripts/day-branch.sh open`.
- `<type>/<ticket-id>-<agent-name>`: Short-lived agent branch created inside `.worktrees/<ticket-id>-<agent-name>` via `bash scripts/worktree-agent.sh <type> <id> <agent>`.
  - `<type>` ∈ `{feat, fix, test, refactor, perf, docs}`
  - `<ticket-id>` matches `^[0-9]{3}$`
  - `<agent-name>` matches `^[a-z0-9-]+$`

## 2. Pull Request Flow

1. Agent branches open PRs targeting `--base day/YYYY-MM-DD`.
2. Verify tests and line caps locally via `bash scripts/bounded-build.sh`.
3. Reviewer/verifier checks the PR diff, tests, and acceptance criteria.
4. Merge with `gh pr merge --merge --delete-branch` and post a closing comment referencing the ticket/issue.
5. Once per day (or at milestone close), open a Release PR from `day/YYYY-MM-DD` targeting `--base main`.

> Required CI status checks on `main` are attached only after `.github/workflows/ci.yml` (Ticket `002`) lands.

## 3. Commit Conventions

Enforced by `.githooks/commit-msg`:

- Format: `<type>(<scope>): <summary>` (Conventional Commits).
- Maximum subject length: `72` characters.
- **No timestamps or dates in commit subjects** — rely on native Git commit timestamps.
- Install hooks locally with `pnpm hooks:install` (`git config core.hooksPath .githooks`).

## 4. Hybrid Versioning (`VERSION.json`)

`VERSION.json` is the single source of truth using `MAJOR.MINOR.PATCH+YYYYMMDD.HHMM` (UTC):

- `node scripts/bump-version.mjs --stamp` — refresh UTC CalVer metadata without changing SemVer.
- `node scripts/bump-version.mjs --patch|--minor|--major` — bump SemVer and stamp current UTC time.
- Add `--dry-run` to preview the JSON output without writing.

## 5. Security & Public Repo Hygiene

- Never commit `.env`, tokens, API keys, private keys, or credentials.
- Use `gh auth setup-git` keyring or runtime environment variables; never write tokens into `.git/config`, scripts, or logs.
- Keep all source files `<= 300` LOC and all test files `<= 400` LOC (checked by `.githooks/pre-commit`).

## 6. Modern Git Configuration & Agent Worktree Rules

Verified global configuration (git 2.56.1; all features version-gated and supported):

| Key | Value | Why |
|---|---|---|
| `safe.bareRepository` | `explicit` | Bare repositories are only trusted when explicitly allowed — guards against hostile bare repos. Note: tooling that uses bare repos internally must opt in per invocation. |
| `push.autoSetupRemote` | `true` | First push of a new branch sets upstream tracking automatically (≥ 2.37). |
| `merge.conflictStyle` | `zdiff3` | Conflict hunks show the common ancestor alongside both sides (≥ 2.36). |
| `rerere.enabled` | `true` | Resolved conflict hunks are cached in `.git/rr-cache` and replayed on compatible future merges. Optional companion: `rerere.autoUpdate=true`. |

Compatibility is empirical, not just theoretical: every blood build/test/push and git operation in this workspace runs under these settings.

**Agent worktree rules (parallel AI agents):**

1. One agent = one worktree = one branch, created via `bash scripts/worktree-agent.sh <type> <ticket-id> <agent-name>` (branch `<type>/<id>-<agent>`, dir `.worktrees/<id>-<agent>`, based on the active `day/` branch).
2. Two agents must never modify the same working directory simultaneously; independent tasks get independent worktrees.
3. Worktrees are merged back through the section-2 PR flow (`gh pr merge --merge --delete-branch`), then removed with `git worktree remove` + `git worktree prune`.
4. No destructive operations — force-push, `reset --hard`, branch deletion — without explicit owner authorization.
5. Hooks remain the enforcement layer: `main` protection, Conventional Commits ≤ 72 chars, secret scanning, line caps (vendored trees excluded — see `scripts/check-lines.mjs` `VENDORED_PREFIXES`).
