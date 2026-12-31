# CosmosBlood — Verification & Release Gate (`098`–`109`, `115`)

> **Branch**: `day/2026-12-31`
> **Pure-Blood Packages**: `21` (`16` `packages/*` + `5` `apps/*`) — **`blood check` PASS**
> **Total Pure Blood**: `243+` files, `21,900+` lines (`<= 300L` src / `<= 400L` test enforced)

## Dual-Score Release Gate (Do Not Collapse)

| Score | Meaning | Counts As | Does NOT Count As |
| :--- | :--- | :--- | :--- |
| **Contract %** | Pure-Blood `blood check` + package/unit/route/static guards pass against the checked-in contracts. | Compile/contract readiness, static safety, deterministic local proof. | Proof the live server/UI works end-to-end. |
| **Live E2E %** | Booted `cosmos-server` + rendered frontend + Playwright/browser matrix pass against real HTTP/UI behavior. | Runtime parity, UX wiring, integration truth. | A substitute for clean static/contract gates. |

**Release rule:** a ticket is only “release-green” when its required **Contract** gates and required **Live E2E** gates are both green. Report both scores separately.

## RAM-Safe Rules (7.6 GB Host)

- Never run parallel Blood builds. Use the global lock: `flock /tmp/cosmos-blood-build.lock ...`
- Keep Blood serialized: `BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2`.
- Prefer `blood check --offline` for compile gates; avoid release builds unless required.
- Run Playwright with one worker against an already-running server.
- For Docker Postgres verification, use only the optional `postgres` profile and stop it after smoke.

## Executed & Passing Today

| Ticket | Gate / Suite | Command | Result |
| :---: | :--- | :--- | :---: |
| `098` | Repo/DB Contract Parity | `blood check packages/repo` + `verification_suite_tests.blood` | PASS |
| `099` | Security & `L1`–`L12` Scope Isolation | `blood test tests/verification_suite_tests.blood --engine native` | PASS |
| `100` | `BrowserEngine` & REA 32 KiB Budget | `blood check packages/browser packages/mcp` + `verification_suite_tests.blood` | PASS |
| `101` | 8-CLI Adapters, Bridge Locator & Failover | `blood check packages/providers` + `verification_suite_tests.blood` | PASS |
| `107` | Config Rotating Log (`2 MiB`) Guard | `blood test tests/verification_suite_tests.blood --engine native` | PASS |
| `108` | Clean-Room Static Audit (`packages/` + `apps/`) | `check-brand-leaks.mjs`, `check-secrets.mjs`, `check-lines.mjs` | PASS (0 hits in tracked code) |
| `109` | Packaging / Deploy Config Validation | `apps/server/deploy_config_tests.blood` + `deploy/` manifests | PASS (config contracts) |

## Live Runtime Checklist (Requires Booted Server + Display)

| Ticket | Suite | Remaining Live Runtime Requirement |
| :---: | :--- | :--- |
| `102` | Playwright E2E 1 — Auth, Scope Switcher, 4 Modes, `Ctrl+K` | Live `cosmos-server` + rendered UI |
| `103` | Playwright E2E 2 — Projects, Threads, DnD, 3-Mode Split | Live `cosmos-server` + rendered UI |
| `104` | Playwright E2E 3 — 17 Settings & Live Appearance Cascade | Live `cosmos-server` + rendered UI |
| `105` | Playwright E2E 4 — MCP, Remote, Voice STT & Modules | Live `cosmos-server` + rendered UI |
| `106` | Visual & Contrast Audit (`1280x720` + mobile/wide) | Live headless Chromium screenshots |
| `115` | Cross-Platform Desktop Matrix & Side-by-Side Parity | Live desktop build + screenshots |

## Exact Verification Commands

### Contract / Static (RAM-safe)

```bash
# Full static + serialized Blood gate for this deploy/android/e2e slice
bash scripts/verify-live-parity.sh

# Android Blood package (explicit, serialized)
flock /tmp/cosmos-blood-build.lock bash -c '
  BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check apps/android --offline &&
  BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood test apps/android/android_tests.blood --engine native
'

# Static guards (owned paths)
node scripts/check-lines.mjs apps/android
node scripts/check-secrets.mjs deploy apps/android docs
node scripts/check-brand-leaks.mjs deploy apps/android docs
```

### Live E2E (Booted Server)

```bash
# Build/run server separately (example uses prebuilt binary + frontend dist)
# export COSMOS_WEB_DIST=/srv/cosmos/web
# export COSMOS_BIND_HOST=127.0.0.1 COSMOS_PORT=8080
# /usr/local/bin/cosmos-server

cd tests/e2e
npm install
npx playwright install --with-deps chromium
COSMOS_BASE_URL="${COSMOS_BASE_URL:-http://127.0.0.1:8080}" npx playwright test
```

### Dual-Profile Deploy Verification (SQLite default + Postgres profile)

```bash
# Profile A: default SQLite (no Postgres container)
docker compose -f deploy/docker-compose.yml config
docker compose -f deploy/docker-compose.yml up -d --build cosmos-server
curl -fsS "${COSMOS_PUBLIC_ORIGIN:-http://127.0.0.1:8080}/health"
docker compose -f deploy/docker-compose.yml down

# Profile B: optional Postgres (env-configured; no hardcoded password)
export COSMOS_DB_DRIVER=postgres
export COSMOS_DB_URL='postgres://<user>:<password>@postgres:5432/<db>?sslmode=disable'
export COSMOS_POSTGRES_DB='<db>'
export COSMOS_POSTGRES_USER='<user>'
export COSMOS_POSTGRES_PASSWORD='<set-at-runtime>'
docker compose -f deploy/docker-compose.yml --profile postgres config
docker compose -f deploy/docker-compose.yml --profile postgres up -d --build
curl -fsS "${COSMOS_PUBLIC_ORIGIN:-http://127.0.0.1:8080}/health"
docker compose -f deploy/docker-compose.yml --profile postgres down
```

## Clean-Room Notes

- Zero legacy brand identifiers in `packages/` or `apps/`.
- Zero hardcoded secrets, tokens, or laptop paths in tracked code.
- Deploy manifests require runtime-provided secrets/URLs; Postgres password is env-required when profile is enabled.
- Untracked local helper scripts (`scripts/cosmos-ticket-runner.sh`, `scripts/cosmos-watchdog.sh`) remain excluded from git commits.
