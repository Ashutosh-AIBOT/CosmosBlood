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

## 5. Scalable 500+ Micro-Branch Matrix & Blood Toolchain Upgrades
All micro-branches cut from **`day/YYYY-MM-DD`** (currently `day/2026-12-31`) and merge back via PR to `day/YYYY-MM-DD` — never directly to `main`. Keeping each branch scoped to a single CLI, component, setting, or toolchain bump lets parallel agents work with zero conflicts and lets CosmosBlood upgrade cleanly whenever a newer stable Blood compiler releases.

### Branch Namespace Formula (500+ Deterministic Slots)
| Namespace Pattern | Est. Slots | Purpose | Example |
| :--- | ---: | :--- | :--- |
| `cli/<cli>/<aspect>` | 64 | 8 CLIs (`claude`, `codex`, `cursor-agent`, `pi`, `muse`, `agy`, `opencode`, `kilo`) × 8 aspects (`detect`, `home`, `env`, `spawn`, `stream`, `resume`, `usage`, `tests`) | `cli/kilo/resume` |
| `mod/<pkg>/<submod>` | 160 | Fine-grained component branches under all 16 `packages/*` (~10 sub-lanes each: types, live-io, guards, errors, migrations, routes, cache, perf, docs, tests) | `mod/repo/pg-libpq` |
| `app/<app>/<feature>` | 50 | Fine-grained branches under `apps/{server,cli,desktop,web,android}` | `app/server/csrf-live` |
| `settings/<slug>/<layer>` | 51 | 17 Global Settings Hub sections × 3 layers (`api`, `db`, `ui`) | `settings/ai-accounts/ui` |
| `blood-up/<ver>/<pkg>` | 100+ | Isolated compiler upgrade branches per Blood release (`0.0.28`, `0.1.0`, …) across every package & app | `blood-up/0.0.28/repo` |
| `conn/<provider>/<aspect>` | 40 | Connectors (`slack`, `google-gmail`, `google-drive`, `google-docs`, `google-sheets`, `google-calendar`, `google-slides`, `whatsapp`, `github`) × (`oauth`, `sync`, `webhook`, `tests`) | `conn/github/webhook` |
| `sec/<domain>/<guard>` | 30 | Auth, CSRF, Origin, SSRF, Vault AEAD, RBAC, token rotation, secret/brand scanners | `sec/vault/aead` |
| `perf/<target>/<metric>` | 25 | Lint burn-down, `needless_clone` removal, RAM ceiling, startup latency, bundle size | `perf/api/needless-clone` |
| `e2e/<flow>/<profile>` | 30 | Playwright & integration smoke suites across `sqlite`, `postgres`, `desktop`, `android` | `e2e/auth/sqlite` |

**Total deterministic capacity: `550+` conflict-free branch slots.**

### Blood Compiler Upgrade Rule (`blood-up/<ver>/*`)
When a newer stable Blood toolchain is released:
1. Cut `blood-up/<ver>/toolchain` off `day/YYYY-MM-DD` and bump `toolchain` in `workspace.blood` only inside that branch.
2. Run `flock /tmp/cosmos-blood-build.lock bash -c 'BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check <pkg> --offline'` sequentially per package.
3. For any breaking change in a single package, fix it on `blood-up/<ver>/<pkg>` with full native tests passing before merging into `blood-up/<ver>/toolchain`.
4. Only merge `blood-up/<ver>/toolchain` into `day/YYYY-MM-DD` when **all 28 folders pass** `blood check`, `blood lint` (0 errors, 0 `unwired_export`), all 5 static guards, and live smoke E2E.

### Practical Rule
Create branches **on demand** as agents pick up tickets (rather than pre-creating hundreds of empty refs on GitHub). Every branch follows the exact namespace table above so two parallel worktrees never touch the same path.
