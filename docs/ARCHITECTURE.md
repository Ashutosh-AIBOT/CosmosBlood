# Cosmos Architecture (`CosmosBlood`)

Blood-first (`v0.0.27`), server-deployable, multi-user architecture unifying the `L1`–`L12` universal identity hierarchy, 4 top-level modes (`Workspace`, `Profile`, `AI`, `Settings`), 3-mode per-card workspace (`Normal`, `Code`, `System`), and 17-section Global Settings Hub.

## 1. Module Topology (`5 apps/` + `16 packages/` + `tests/` = `22` Blood Workspace Members)

### Client & Host Applications (`apps/`)
- `apps/desktop/` — Native desktop shell (Blood `pkg/ui/app`, Wayland/X11/macOS/Windows)
- `apps/web/` — Blood WASM32 web app shell (`ui.web.Surface<Msg>`)
- `apps/android/` — Compact mobile shell sharing `packages/ui_core` (WASM32 WebView host until Blood adds native Android NDK)
- `apps/server/` — Single headless multi-user server binary (`COSMOS_*` env + CLI flags)
- `apps/cli/` — Operator CLI & diagnostics entrypoint

### Core & Domain Packages (`packages/`)
- `packages/contracts/` — Pure shared errors, types, events, query & sidebar schemas
- `packages/config/` — `COSMOS_*` env/CLI loader, redacted secrets, child-env scrubbing
- `packages/identity/` — `L1`–`L12` universal hierarchy, `RolePolicy`, scope isolation & purge
- `packages/security/` — Argon2id, 7-day sessions, RBAC, CSRF, origin & rate limiter
- `packages/repo/` — Unified repository (`migrations/`, `sqlite/` WAL, `pg/` Postgres TLS)
- `packages/ui_core/` — Shared UI state, routes & 4 workspace modes
- `packages/api/` — HTTP API (`query/`, `routes/`, `sse/`), sidebar, purge wiring, bridge
- `packages/agent_loop/` — Turn orchestrator, planner/executor loop, stop continuation
- `packages/providers/` — 8-CLI multi-account pool, failover order, accent color contract
- `packages/workspace/` — Sandboxed files, git operations, PTY, project/thread lifecycle
- `packages/mcp/` — `controller/` (external agent access), `gateway/` (catalog/relay), `evidence/` (disk cache)
- `packages/browser/` — `BrowserEngine` seam (`ChromiumCdpAdapter` + `BloodBrowserAdapter`)
- `packages/extensions/` — Browser bridge extension manifest & bundle assets
- `packages/modules/` — `toolbox/`, `skills/`, `knowledge/`, `reports/`, `notifications/`, `system_mode/`
- `packages/voice/` — On-device STT/TTS, dictation hotkey, model manager
- `packages/remote/` — Direct vs Via Server remote control, Tailscale, QR pairing, device revoke

### Supporting Directories
- `frontend/` — Existing TypeScript/React/CSS shared web layer (`@layer` + `:where()` tokens)
- `schemas/api-v1/` — Canonical JSON schemas (`enums`, `envelope`, `error`)
- `deploy/` — `Dockerfile`, `docker-compose.yml`, `cosmos-server.service`
- `examples/` — Non-secret configuration templates
- `tests/` — Cross-package integration & Playwright E2E root
- `scripts/` — Bounded builds, worktrees, day-branching, static CI guards

## 2. Universal Identity Hierarchy (`L1`–`L12`)
`L1` The Void → `L2` Void Instance → `L3` Galaxy → `L4` Spiral Arm → `L5` Star System → `L6` Celestial Body → `L7` Observatory Place → **`L8` Identity (default un-elevated scope)** → `L9` Workspace/Company → `L10` Profile/Account → `L11` Profile Home → `L12` Project Card.

Provider precedence: **`L12 Card → L9 Workspace → L8 Person → Global`**.

## 3. Hard Invariants

See also:
- [BRANCHING_AND_ACCOUNTS.md](./BRANCHING_AND_ACCOUNTS.md) — `28` `mod/*` branches, enterprise PR flow & 3-account lanes (`Ashutosh-AIBOT`, `yamilogic`, `yamiclaws`)
- [PROTOCOLS_MCP_A2A_A2C.md](./PROTOCOLS_MCP_A2A_A2C.md) — MCP, A2A, and A2C protocol contracts & invariants
- [SECURITY_AND_GUARDS.md](./SECURITY_AND_GUARDS.md) — security invariants & automated pre-commit/CI checks
- [RELEASE_GATE.md](./RELEASE_GATE.md) — verified workspace matrix & live E2E release gates
- Zero legacy brand identifiers, zero secrets in repo, zero hardcoded laptop paths/ports.
- Source files `<= 300` lines; test files `<= 400` lines; token-only CSS.
- Single backend store with strict tenant/scope isolation across every route, stream, and cache.
- RAM-safe builds (`flock /tmp/cosmos-blood-build.lock`, `BLOOD_JOBS=2 BLOOD_JOBSERVER_SLOTS=2`).
