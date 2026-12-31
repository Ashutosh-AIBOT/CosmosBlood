# CosmosBlood — Verification & Release Gate (`098`–`109`, `115`)

> **Branch**: `day/2026-12-31` (slice recorded from `e2e/auth/sqlite-smoke`)
> **Pure-Blood Packages**: `21` (`16` `packages/*` + `5` `apps/*`) — **`blood check` PASS** (per package contract gates)
> **Total Pure Blood**: `243+` files, `21,900+` lines (`<= 300L` src / `<= 400L` test enforced)

## Dual-Score Release Gate (Do Not Collapse)

| Score | Meaning | Counts As | Does NOT Count As |
| :--- | :--- | :--- | :--- |
| **Contract %** | Pure-Blood `blood check` + package/unit/route/static guards pass against the checked-in contracts. | Compile/contract readiness, static safety, deterministic local proof. | Proof the live server/UI works end-to-end. |
| **Live E2E %** | Booted `cosmos-server` + rendered frontend + Playwright/browser matrix pass against real HTTP/UI behavior. | Runtime parity, UX wiring, integration truth. | A substitute for clean static/contract gates. |

**Release rule:** a ticket is only “release-green” when its required **Contract** gates and required **Live E2E** gates are both green. Report both scores separately.

## Dual-Score Snapshot (2026-12-31, this worktree)

| Surface | Contract % | Contract evidence | Live E2E % | Live E2E evidence |
| :--- | ---: | :--- | ---: | :--- |
| `packages/api` | 100% | `blood check packages/api --offline` PASS; `blood test packages/api --engine native` PASS (`ok listed=0 picked=36 executed=36 passed=36 failed=0 skipped=0 refused=0`); `check-lines`/`check-secrets`/`check-blood-safety`/`check-brand-leaks` PASS for owned paths. | 100% (smoke slice) | Real booted `/tmp/cosmos-server-e2e` (fresh `mktemp` `COSMOS_DATA_DIR`, `COSMOS_WEB_DIST=frontend/dist`, `COSMOS_PORT=0`) + Playwright `--workers=1`: 6/6 passed (health+db_ok, auth status, 8-CLI detect, 17 settings sections, auth register/me/logout/me-401, UI 4 modes + 17 settings + dark/light toggle + zero console/page errors). |
| `tests/e2e` smoke gate | 100% | Playwright spec compiles/runs against live server; no mocks. | 100% | See exact output below. |

## RAM-Safe Rules (7.6 GB Host)

- Never run parallel Blood builds. Use the global lock: `flock /tmp/cosmos-blood-build.lock ...`
- Keep Blood serialized: `BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2`.
- Prefer `blood check --offline` for compile gates; avoid release builds unless required.
- Run Playwright with one worker against an already-running server.
- For Docker Postgres verification, use only the optional `postgres` profile and stop it after smoke.

## Executed & Passing (this slice)

| Ticket | Gate / Suite | Command | Result |
| :---: | :--- | :--- | :---: |
| `102` (smoke slice) | Live E2E smoke — health/auth/CLI/settings/UI | `/tmp/run-e2e.sh` (fresh temp DB, real server, Playwright workers=1) | PASS (6/6) |
| API lint burn-down | `needless_clone` in `packages/api` | `blood lint packages/api` (serialized) | `102 -> 0` (`total_lint 125 -> 23`, remaining are non-needless style advisories) |
| `098` (contract) | `packages/api` contract gate | `blood check packages/api --offline && blood test packages/api --engine native` | PASS (36/36) |
| `108` (owned paths) | Clean-room static audit (owned slice) | `check-lines.mjs packages/api`, `check-secrets.mjs packages/api tests/e2e docs`, `check-blood-safety.mjs`, `check-brand-leaks.mjs packages/api tests/e2e docs` | PASS |

## Exact Live E2E Pass Output (2026-12-31)

```text
BASE_URL=http://127.0.0.1:33427

Running 6 tests using 1 worker

  ✓  1 smoke.spec.ts:60:3 › Cosmos live smoke › health endpoint returns ok status and db_ok true (77ms)
  ✓  2 smoke.spec.ts:68:3 › Cosmos live smoke › auth status reports uninitialized unauthenticated state (14ms)
  ✓  3 smoke.spec.ts:77:3 › Cosmos live smoke › cli registry detects all canonical CLIs with installed boolean (27ms)
  ✓  4 smoke.spec.ts:94:3 › Cosmos live smoke › settings sections endpoint returns 17 sections (12ms)
  ✓  5 smoke.spec.ts:103:3 › Cosmos live smoke › auth flow smoke: register, me, logout, me unauthorized (205ms)
  ✓  6 smoke.spec.ts:135:3 › Cosmos live smoke › UI loads, navigates modes/settings, toggles theme with zero errors (1.4s)

  6 passed (2.9s)
EXIT:0
```

## Live Runtime Checklist (Still Requires Broader Matrix)

| Ticket | Suite | Remaining Live Runtime Requirement |
| :---: | :--- | :--- |
| `102` | Playwright E2E 1 — Auth, Scope Switcher, 4 Modes, `Ctrl+K` | Scope switcher / `Ctrl+K` / broader auth cases beyond smoke slice |
| `103` | Playwright E2E 2 — Projects, Threads, DnD, 3-Mode Split | Live `cosmos-server` + rendered UI |
| `104` | Playwright E2E 3 — 17 Settings & Live Appearance Cascade | Live `cosmos-server` + rendered UI (smoke confirms 17 sections + theme toggle) |
| `105` | Playwright E2E 4 — MCP, Remote, Voice STT & Modules | Live `cosmos-server` + rendered UI |
| `106` | Visual & Contrast Audit (`1280x720` + mobile/wide) | Live headless Chromium screenshots |
| `115` | Cross-Platform Desktop Matrix & Side-by-Side Parity | Live desktop build + screenshots |

## Exact Verification Commands

### Contract / Static (RAM-safe)

```bash
# Owned-slice gates (this worktree)
flock /tmp/cosmos-blood-build.lock bash -c 'BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check packages/api --offline && BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood test packages/api --engine native'
node scripts/check-lines.mjs packages/api
node scripts/check-secrets.mjs packages/api tests/e2e docs
node scripts/check-blood-safety.mjs
node scripts/check-brand-leaks.mjs packages/api tests/e2e docs
```

### Live E2E (Booted Server, fresh DB)

```bash
# Build frontend dist (if missing)
NODE_OPTIONS="--max-old-space-size=2048" pnpm --dir frontend build

# Build server binary (serialized, RAM-safe)
flock /tmp/cosmos-blood-build.lock bash -c 'BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood build apps/server -o /tmp/cosmos-server-e2e'

# Run smoke (starts real server on COSMOS_PORT=0 with mktemp COSMOS_DATA_DIR; cleans up)
# See tests/e2e/README.md for the exact wrapper used; key invariants:
#   - fresh temp COSMOS_DATA_DIR
#   - COSMOS_WEB_DIST=frontend/dist
#   - capture COSMOS_SERVER_URL from server log
#   - npx playwright test --workers=1
```

## Clean-Room Notes

- Zero legacy brand identifiers in owned touched files (`packages/api`, `tests/e2e`, `docs/RELEASE_GATE.md`).
- Zero hardcoded secrets/tokens in owned touched files; e2e uses local test-only credentials against a fresh temp DB.
- Deploy manifests require runtime-provided secrets/URLs; Postgres password is env-required when profile is enabled.
