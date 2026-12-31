# Cosmos Playwright E2E Smoke

Live smoke suite against a running `cosmos-server` (no mocks).

## Preconditions

- `cosmos-server` is running and serving the frontend.
- `COSMOS_BASE_URL` points to the server origin (default: `http://127.0.0.1:8080`).

## Run

```bash
cd tests/e2e
npm install
npx playwright install --with-deps chromium
COSMOS_BASE_URL="${COSMOS_BASE_URL:-http://127.0.0.1:8080}" npx playwright test
```

The suite asserts health/auth/CLI/settings API contracts and a clean UI load
with mode switching, 17 settings sections, theme toggle, and zero console/page errors.
