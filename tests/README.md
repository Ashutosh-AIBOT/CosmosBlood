# CosmosBlood Test Suites (`tests/`)

Run the unified pure-Blood verification package under the RAM-safe build lock:

```bash
flock /tmp/cosmos-blood-build.lock bash -c '
  BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood check tests &&
  BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2 blood test tests/verification_suite_tests.blood --engine native
'
```

See [docs/RELEASE_GATE.md](../docs/RELEASE_GATE.md) for the full `098`–`109`, `115` release matrix and live Playwright prerequisites.
