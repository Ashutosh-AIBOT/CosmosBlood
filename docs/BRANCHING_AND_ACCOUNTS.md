# CosmosBlood — Branching, Enterprise PR Flow & Multi-Account Ownership

## 1. Branch Topology (`28` Canonical Module Branches)
All integration flows through **`day/YYYY-MM-DD`** (currently `day/2026-12-31`). **`main`** is protected — never push directly to `main`.

### `packages/` (16 Core Blood Packages)
| Branch | Directory | Primary Account Lane |
| :--- | :--- | :--- |
| `mod/pkg-agent-loop` | `packages/agent_loop/` | `yamilogic` |
| `mod/pkg-api` | `packages/api/` | `yamilogic` |
| `mod/pkg-browser` | `packages/browser/` | `Ashutosh-AIBOT` |
| `mod/pkg-config` | `packages/config/` | `yamilogic` |
| `mod/pkg-contracts` | `packages/contracts/` | `Ashutosh-AIBOT` |
| `mod/pkg-extensions` | `packages/extensions/` | `yamiclaws` |
| `mod/pkg-identity` | `packages/identity/` | `Ashutosh-AIBOT` |
| `mod/pkg-mcp` | `packages/mcp/` | `Ashutosh-AIBOT` |
| `mod/pkg-modules` | `packages/modules/` | `yamilogic` |
| `mod/pkg-providers` | `packages/providers/` | `yamilogic` |
| `mod/pkg-remote` | `packages/remote/` | `yamilogic` |
| `mod/pkg-repo` | `packages/repo/` | `yamilogic` |
| `mod/pkg-security` | `packages/security/` | `Ashutosh-AIBOT` |
| `mod/pkg-ui-core` | `packages/ui_core/` | `yamiclaws` |
| `mod/pkg-voice` | `packages/voice/` | `yamiclaws` |
| `mod/pkg-workspace` | `packages/workspace/` | `yamilogic` |

### `apps/` (5 Target Applications)
| Branch | Directory | Primary Account Lane |
| :--- | :--- | :--- |
| `mod/app-android` | `apps/android/` | `yamiclaws` |
| `mod/app-cli` | `apps/cli/` | `yamilogic` |
| `mod/app-desktop` | `apps/desktop/` | `yamiclaws` |
| `mod/app-server` | `apps/server/` | `yamilogic` |
| `mod/app-web` | `apps/web/` | `yamiclaws` |

### Tests & Supporting (7 Folders)
| Branch | Directory | Primary Account Lane |
| :--- | :--- | :--- |
| `mod/tests` | `tests/` | `yamiclaws` |
| `mod/deploy` | `deploy/` | `Ashutosh-AIBOT` |
| `mod/docs` | `docs/` | `Ashutosh-AIBOT` |
| `mod/examples` | `examples/` | `yamiclaws` |
| `mod/frontend` | `frontend/` (frozen TS/React) | `yamiclaws` |
| `mod/schemas` | `schemas/` | `Ashutosh-AIBOT` |
| `mod/scripts` | `scripts/` | `Ashutosh-AIBOT` |

## 2. Enterprise Short-Lived Task Branch Format
Cut every task branch off `day/YYYY-MM-DD` (or its `mod/*` branch after rebasing on `origin/day/YYYY-MM-DD`):
- `feat/<area>-<issue>-<slug>` — new feature
- `fix/<area>-<issue>-<slug>` — bug fix
- `test/<area>-<issue>-<slug>` — unit / integration / E2E tests
- `refactor/<area>-<issue>-<slug>` — structural cleanup / `<= 300L` splits
- `perf/<area>-<issue>-<slug>` — latency / RAM / bundle optimization
- `docs/<area>-<issue>-<slug>` — architecture, ADRs, protocol specs

## 3. Conventional Commits & PR Gate
- Commit subject: `<type>(<scope>): <imperative summary>` (`<= 72` chars, reference `Refs #<id>`).
- Every PR targets **`day/YYYY-MM-DD`**, links `Fixes #<id>`, and includes exact output from:
  - `scripts/pre-commit-check.sh`
  - `flock /tmp/cosmos-blood-build.lock bash -c 'BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check <pkg>'`
  - `blood test <test_file> --engine native`

## 4. Multi-Account GitHub Lane Switching
All three accounts (`Ashutosh-AIBOT`, `yamilogic`, `yamiclaws`) are supported when invited as repository collaborators with **Write** access:
```bash
# Backend / API / Repo lane
gh auth switch --user yamilogic
git -c user.name="yamilogic" -c user.email="yamilogic@users.noreply.github.com" commit -m "feat(server): ..."

# UI / Frontend / Tests lane
gh auth switch --user yamiclaws
git -c user.name="yamiclaws" -c user.email="yamiclaws@users.noreply.github.com" commit -m "test(ui-core): ..."

# Owner / Security / Contracts / Release merges
gh auth switch --user Ashutosh-AIBOT
```
Never store raw tokens in `.git/config`, scripts, PR bodies, or commits.
