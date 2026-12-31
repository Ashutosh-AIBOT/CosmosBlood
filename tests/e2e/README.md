# Cosmos Playwright E2E Smoke

Live smoke suite against a real `cosmos-server` (no mocks).

## What this suite verifies

- `GET /health` returns `200` with `db_ok: true`
- `GET /api/v1/auth/status` returns `initialized: false` and `authenticated: false` on a fresh DB
- `GET /api/v1/cli-registry/detect` returns all 8 canonical CLIs with boolean `installed`
- `GET /api/v1/settings/sections` returns `count: 17`
- Auth flow: register -> cookie session -> `/api/v1/auth/me` -> logout -> `/api/v1/auth/me` returns `401`
- UI: loads `/`, shows 4 modes (`Workspace`, `Profile`, `AI`, `Settings`), opens Settings showing all 17 sections, toggles Dark/Light, zero console/page errors

## Recommended run (builds real server + frontend, uses fresh temp DB)

```bash
cd /home/creator/Desktop/NewUniverse/wt-e2e-live-smoke

# 1) Build frontend dist (if missing)
NODE_OPTIONS="--max-old-space-size=2048" pnpm --dir frontend build

# 2) Build server binary (serialized, RAM-safe)
flock /tmp/cosmos-blood-build.lock bash -c 'BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood build apps/server -o /tmp/cosmos-server-e2e'

# 3) Start real server with fresh data dir and free port
export COSMOS_DATA_DIR="$(mktemp -d /tmp/cosmos-e2e-data.XXXXXX)"
export COSMOS_WEB_DIST="$PWD/frontend/dist"
export COSMOS_PORT=0
export COSMOS_HOST=127.0.0.1
/tmp/cosmos-server-e2e >"$COSMOS_DATA_DIR/server.log" 2>&1 & echo $! >"$COSMOS_DATA_DIR/server.pid"
export COSMOS_BASE_URL="$(rg -o 'COSMOS_SERVER_URL=http://[^ ]+' "$COSMOS_DATA_DIR/server.log" -m1 | cut -d= -f2-)"
echo "$COSMOS_BASE_URL"

# 4) Run Playwright (single worker)
cd tests/e2e
npm install
npx playwright install --with-deps chromium
COSMOS_BASE_URL="$COSMOS_BASE_URL" npx playwright test --workers=1

# 5) Cleanup
kill "$(cat "$COSMOS_DATA_DIR/server.pid")" 2>/dev/null || true
rm -rf "$COSMOS_DATA_DIR"
```

Notes:
- Respect 7.6 GB host: keep Blood serialized (`flock /tmp/cosmos-blood-build.lock`, `BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2`) and Playwright at `--workers=1`.
- The suite is serial and assumes a fresh DB (`COSMOS_DATA_DIR` is a new temp dir) because first registration creates the owner.
