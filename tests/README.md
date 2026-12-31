# Cosmos Test Suites

- **Unit & package tests:** colocated `*_tests.blood` files (`<= 400` lines each), run sequentially via `flock /tmp/cosmos-blood-build.lock` with `BLOOD_JOBS=2`.
- **Static guard tests:** `scripts/tests/*.test.mjs`.
- **Integration & E2E (Phase 5):** place Playwright E2E specs under `tests/e2e/` and run with `PLAYWRIGHT_WORKERS=1` on low-RAM hosts.
