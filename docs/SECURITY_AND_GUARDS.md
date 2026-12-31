# CosmosBlood — Security Architecture & Automated Commit Checks

## 1. Hard Security Invariants
1. **Zero secrets in git/logs:** never read, echo, commit, or hardcode `.env`, API keys, PATs, cookies, or `auth.json`. Use `std.Redacted<str>` and `mask_secret_hint` (`••••last4`).
2. **Zero legacy brand leaks:** forbidden legacy product identifiers (prior workspace/browser/automation names) must remain at `0` hits across all tracked code and docs.
3. **Strict file-size caps:** source files `<= 300` lines; test files `<= 400` lines.
4. **Tenant & `L1`–`L12` scope isolation:** every query, token, vault entry, SSE stream, browser session, and approval item is bound to `(tenant_id, scope_id)`. Scope switch / logout purges all active streams and cached cold tools.
5. **Sender provenance & human-only decisions:** agent subprocesses (`AgentSubprocess`) are blocked from deciding approvals, escalating `Review` -> `Auto`/`Yolo`, or creating unapproved schedules.
6. **Immutable protected-target floor:** `auth.json`, `master.key`, `mcp-tokens`, `provider-connections`, `cosmos.toml`, and `vault` always require human prompt and forbid `AllowAlways`.
7. **Destructive command safety net:** `packages/mcp/auto_reviewer.blood` blocks destructive shell/SQL/git commands regardless of LLM approval.
8. **Input & SSRF hygiene:** strict validators for `YYYY-MM-DD`, `person_id`, `slug`, `secret_name`, git branch names, SSH hostnames, relative tunnel base paths, loopback-only local model endpoints, CSV formula escaping, and spoofed forwarded-header stripping.

## 2. Automated Pre-Commit & CI Checks
Run **`scripts/pre-commit-check.sh`** before every commit (or install it as `.git/hooks/pre-commit`):

```bash
bash scripts/pre-commit-check.sh packages/providers apps/server
```

It verifies:
1. **`check-brand-leaks.mjs`** — blocks legacy brand names.
2. **`check-secrets.mjs`** — blocks leaked tokens, keys, and credentials.
3. **`check-lines.mjs`** — enforces `<= 300L` src / `<= 400L` test.
4. **Optional serialized Blood check** (`RUN_BLOOD_CHECK=1`) — runs `blood check` under `flock /tmp/cosmos-blood-build.lock` with `BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2` to protect 7.6 GB RAM hosts.

## 3. Release Verification Reference
- Cross-package Blood verification suite: `tests/verification_suite_tests.blood`
- Full release matrix & remaining live E2E gates (`102`–`106`, `115`): [RELEASE_GATE.md](./RELEASE_GATE.md)
