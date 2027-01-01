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
| `tests/e2e` full-stack live gate | 100% | `check-secrets`/`check-brand-leaks` PASS for `tests/e2e` and `docs`; `full_stack.spec.ts` compiles with zero route mocks. | 100% | Real booted `cosmos-server` (fresh `mktemp` `COSMOS_DATA_DIR`, `COSMOS_WEB_DIST=frontend/dist`, `COSMOS_PORT=34567`, `COSMOS_PUBLIC_ORIGIN=http://127.0.0.1:34567`) + Playwright `--workers=1`: 16/16 passed (7 API: health, register, login via `identifier`, CSRF/origin 403 guards, settings PUT/GET, logout; 3 UI: dark/light toggle, `Ctrl+K` palette → Appearance + Escape, 4 modes + 17 settings sections + 8 CLIs + zero console/page errors; plus 6 smoke). |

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
| full-stack live gate | Live E2E full-stack — API + UI + CLI binaries | fresh server + `npx playwright test --workers=1` + `cosmos-cli` version/status/health/migrate/backup | PASS (16/16) |
| API lint burn-down | `needless_clone` in `packages/api` | `blood lint packages/api` (serialized) | `102 -> 0` (`total_lint 125 -> 23`, remaining are non-needless style advisories) |
| `098` (contract) | `packages/api` contract gate | `blood check packages/api --offline && blood test packages/api --engine native` | PASS (36/36) |
| `108` (owned paths) | Clean-room static audit (owned slice) | `check-lines.mjs packages/api`, `check-secrets.mjs packages/api tests/e2e docs`, `check-blood-safety.mjs`, `check-brand-leaks.mjs packages/api tests/e2e docs` | PASS |

## Exact Live E2E Pass Output (2026-12-31)

```text
BASE_URL=http://127.0.0.1:34567

Running 16 tests using 1 worker

  ✓   1 full_stack.spec.ts:79:3 › full stack live API (zero route mocks) › GET /health -> 200, db_ok: true (36ms)
  ✓   2 full_stack.spec.ts:87:3 › full stack live API (zero route mocks) › POST /api/v1/auth/register -> 201, cookie + csrf_token (200ms)
  ✓   3 full_stack.spec.ts:101:3 › full stack live API (zero route mocks) › POST /api/v1/auth/login using "identifier" -> 200, cookie + csrf_token (189ms)
  ✓   4 full_stack.spec.ts:116:3 › full stack live API (zero route mocks) › PUT /api/v1/settings/appearance WITHOUT X-Cosmos-CSRF -> 403 (11ms)
  ✓   5 full_stack.spec.ts:124:3 › full stack live API (zero route mocks) › PUT /api/v1/settings/appearance WITH untrusted Origin -> 403 (9ms)
  ✓   6 full_stack.spec.ts:132:3 › full stack live API (zero route mocks) › PUT /api/v1/settings/appearance WITH valid cookie + X-Cosmos-CSRF -> 200, GET persists (19ms)
  ✓   7 full_stack.spec.ts:147:3 › full stack live API (zero route mocks) › POST /api/v1/auth/logout with valid CSRF -> me -> 401 (31ms)
  ✓   8 full_stack.spec.ts:164:3 › full stack live UI (real Chromium, zero route mocks) › toggles Dark/Light theme, data-theme flips cleanly (1.2s)
  ✓   9 full_stack.spec.ts:183:3 › full stack live UI (real Chromium, zero route mocks) › Command Palette: Control+k opens, filter Appearance, Enter navigates, Escape closes (1.1s)
  ✓  10 full_stack.spec.ts:213:3 › full stack live UI (real Chromium, zero route mocks) › renders 4 modes, CLI registry (8 CLIs), 17 settings sections, zero errors (1.6s)
  ✓  11 smoke.spec.ts:67:3 › Cosmos live smoke › health endpoint returns ok status and db_ok true (23ms)
  ✓  12 smoke.spec.ts:75:3 › Cosmos live smoke › auth status reports unauthenticated state (36ms)
  ✓  13 smoke.spec.ts:86:3 › Cosmos live smoke › cli registry detects all canonical CLIs with installed boolean (99ms)
  ✓  14 smoke.spec.ts:94:3 › Cosmos live smoke › settings sections endpoint returns 17 sections (39ms)
  ✓  15 smoke.spec.ts:103:3 › Cosmos live smoke › auth flow smoke: register/login, me, logout, me unauthorized (308ms)
  ✓  16 smoke.spec.ts:158:3 › Cosmos live smoke › UI loads, navigates modes/settings, toggles theme with zero errors (1.5s)

  16 passed (8.9s)
EXIT:0
```

## Exact CLI Binary Verification Output (2026-12-31)

Built `apps/server` and `apps/cli` under the serialized Blood lock, then ran the CLI binary against a fresh temp `COSMOS_DATA_DIR`:

```text
$ /tmp/cosmos-cli-e2e-full version
cosmos 0.1.0 (blood 0.0.27)
$ /tmp/cosmos-cli-e2e-full migrate --data-dir "$TMPDATA"
{"migrated":true,"applied":5,"schema_version":5}
$ /tmp/cosmos-cli-e2e-full status --data-dir "$TMPDATA"
{"db_exists":true,"schema_version":5,"data_dir":"$TMPDATA"}
$ /tmp/cosmos-cli-e2e-full health --data-dir "$TMPDATA"
{"status":"ok","engine":"blood","db_ok":true}
$ /tmp/cosmos-cli-e2e-full backup --data-dir "$TMPDATA"
{"backup":true,"source":"$TMPDATA/cosmos.db","dest":"$TMPDATA/backups/cosmos.db.bak"}
# $TMPDATA/backups/cosmos.db.bak created cleanly
```

Timings above are from a single observed run; pass/fail is the gate invariant.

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
