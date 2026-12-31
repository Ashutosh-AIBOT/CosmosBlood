# Implementation Plan

## Overview

Execute **Wave C** (Full Product Wiring: apps/server routes, apps/desktop native loop, frontend live parity, 8-CLI runtime certification) and **Wave D** (Zero-Warning Quality Burn-Down, Deploy Verification, Playwright E2E, PR to `main`) across all 28 folders of CosmosBlood. Target: **2,000+ PRs** and **20,000+ atomic commits** via maximal task decomposition. All work targets `day/2026-12-31`; `main` remains protected until the final release PR.

## Types

### Type System Changes (Blood v0.0.27)

| Type | File | Definition | Purpose |
|------|------|-----------|---------|
| `ServerRoute` | `apps/server/routes.live.blood` | `pub struct ServerRoute { method: str, path: str, handler: fn, csrf_required: bool, origin_required: bool }` | Canonical route registration |
| `SseChatDelta` | `apps/server/chat_stream.blood` | `pub struct SseChatDelta { thread_id: str, turn_id: str, delta: str, done: bool }` | SSE chat delta messages |
| `DesktopWindowPrefs` | `apps/desktop/window_prefs.blood` | `pub struct DesktopWindowPrefs { width: u32, height: u32, x: i32, y: i32, maximized: bool }` | Desktop window geometry |
| `SidecarHealth` | `apps/desktop/sidecar_health.blood` | `pub struct SidecarHealth { pid: u64, last_ping_ms: u64, status: .Alive/.Dead/.Zombie }` | Sidecar process health |
| `CliRuntimeProfile` | `packages/cli/runtime_profile.blood` | `pub struct CliRuntimeProfile { cli_name: str, home_dir: str, env_scrubbed: bool, version: str }` | Per-CLI runtime data |
| `LintWarning` | `scripts/lint_burn_down.blood` | `pub struct LintWarning { rule: str, file: str, line: u64, fixable: bool }` | Tracks lint warnings |
| `E2eTestFlow` | `tests/e2e/e2e_flows.blood` | `pub struct E2eTestFlow { name: str, steps: Vec<str>, expected_status: u16 }` | E2E flow definitions |

## Files

### New Files

| File | Purpose | Wave |
|------|---------|------|
| `apps/server/live_routes_projects.blood` | Projects CRUD routes + CSRF/Origin guards | C |
| `apps/server/live_routes_cards.blood` | Cards CRUD routes + CSRF/Origin guards | C |
| `apps/server/live_routes_chat_threads.blood` | Chat thread routes + SSE streaming | C |
| `apps/server/live_routes_sse_chat.blood` | SSE chat delta streaming endpoint | C |
| `apps/server/live_routes_teams_invites.blood` | Teams/invites management routes | C |
| `apps/server/live_routes_admin_overview.blood` | Admin dashboard overview route | C |
| `apps/server/live_routes_mcp_approvals.blood` | MCP approval queue routes | C |
| `apps/server/live_routes_browser_actions.blood` | Browser action routes (CDP proxy) | C |
| `apps/server/live_routes_workspace_pty.blood` | Workspace PTY/SSH routes | C |
| `apps/server/live_routes_connectors_oauth.blood` | Connector OAuth/webhook routes | C |
| `apps/server/live_routes_skills.blood` | Skills 5-gate routes (422/200) | C |
| `apps/server/live_routes_reports.blood` | Reports/knowledge/leases routes | C |
| `apps/server/live_routes_notifs.blood` | Notifications routes | C |
| `apps/server/live_routes_costs.blood` | Costs CSV export (formula-injection safe) | C |
| `apps/server/route_registry.blood` | Central route registration + mount | C |
| `apps/server/route_registry_tests.blood` | Tests for route registry | C |
| `apps/desktop/sidecar_live.blood` | Live sidecar spawn/health/teardown | C |
| `apps/desktop/window_prefs.blood` | Desktop window preferences persistence | C |
| `apps/desktop/sidecar_health.blood` | Sidecar health-poll loop | C |
| `apps/desktop/sidecar_teardown.blood` | Clean-exit teardown logic | C |
| `apps/desktop/sidecar_live_tests.blood` | Sidecar tests | C |
| `apps/desktop/window_prefs_tests.blood` | Window prefs tests | C |
| `frontend/src/app/chat/ChatStream.tsx` | Live chat/thread stream view | C |
| `frontend/src/app/chat/ChatStream.test.tsx` | Chat stream tests | C |
| `frontend/src/app/workspace/WorkspaceModeToggle.tsx` | 3-mode per-card toggle (Normal/Code/System) | C |
| `frontend/src/app/workspace/WorkspaceModeToggle.test.tsx` | Mode toggle tests | C |
| `frontend/src/app/workspace/SplitPane.tsx` | Split pane workspace view | C |
| `frontend/src/app/workspace/SplitPane.test.tsx` | Split pane tests | C |
| `frontend/src/app/workspace/DnDSidebar.tsx` | Draggable sidebar | C |
| `frontend/src/app/workspace/DnDSidebar.test.tsx` | DnD sidebar tests | C |
| `frontend/src/app/mcp/McpApprovalDrawer.tsx` | MCP approval drawer | C |
| `frontend/src/app/mcp/McpApprovalDrawer.test.tsx` | MCP drawer tests | C |
| `frontend/src/app/workspace/FileSearchPanel.tsx` | Live workspace file/search/git panel | C |
| `frontend/src/app/workspace/FileSearchPanel.test.tsx` | File search panel tests | C |
| `frontend/src/app/settings/SettingsApiClient.ts` | Live API client for all 17 settings sections | C |
| `frontend/src/app/settings/SettingsApiClient.test.ts` | Settings API client tests | C |
| `frontend/src/app/cli/CliDetector.tsx` | 8-CLI detection UI | C |
| `frontend/src/app/cli/CliRuntimeView.tsx` | Per-CLI runtime status view | C |
| `frontend/src/app/cli/CliSpawnView.tsx` | CLI spawn/stream/resume view | C |
| `frontend/src/app/cli/CliDetector.test.tsx` | CLI detector tests | C |
| `frontend/src/app/cli/CliRuntimeView.test.tsx` | CLI runtime view tests | C |
| `frontend/src/app/cli/CliSpawnView.test.tsx` | CLI spawn view tests | C |
| `scripts/lint_burn_down_unwired_export.mjs` | Burn down unwired_export warnings | D |
| `scripts/lint_burn_down_silent_catch.mjs` | Burn down silent_catch warnings | D |
| `scripts/lint_burn_down_needless_clone.mjs` | Burn down needless_clone warnings | D |
| `scripts/lint_burn_down_empty_catch_swallow.mjs` | Burn down empty_catch_swallow warnings | D |
| `scripts/lint_burn_down_clone_in_loop.mjs` | Burn down clone_in_loop warnings | D |
| `scripts/lint_burn_down_unsafe_text_push.mjs` | Burn down unsafe_text_push_byte warnings | D |
| `deploy/Dockerfile.cosmos-server` | Multi-stage Dockerfile for cosmos-server | D |
| `deploy/Dockerfile.frontend` | Multi-stage Dockerfile for frontend | D |
| `deploy/docker-compose.sqlite.yml` | SQLite profile compose | D |
| `deploy/docker-compose.postgres.yml` | Postgres profile compose | D |
| `deploy/systemd/cosmos.service.hardened` | Hardened systemd unit | D |
| `tests/e2e/e2e_flows.blood` | E2E test flow definitions | D |
| `tests/e2e/playwright_auth_flow.spec.ts` | Auth register/login E2E | D |
| `tests/e2e/playwright_settings_flow.spec.ts` | 17 settings save/reload E2E | D |
| `tests/e2e/playwright_csrf_origin.spec.ts` | CSRF/Origin 403 checks E2E | D |
| `tests/e2e/playwright_workspace_flow.spec.ts` | Workspace write/read/search/git E2E | D |
| `tests/e2e/playwright_costs_csv.spec.ts` | Costs CSV formula safety E2E | D |
| `tests/e2e/playwright_skills_gate.spec.ts` | Skills 5-gate 422/200 E2E | D |
| `tests/e2e/playwright_scraper_ssrf.spec.ts` | Scraper SSRF 403 E2E | D |
| `tests/e2e/playwright_dark_light.spec.ts` | Dark/light toggle E2E | D |
| `tests/e2e/playwright_e2e_suite.runner.ts` | E2E suite runner (workers=1) | D |

### Existing Files to Modify

| File | Changes | Wave |
|------|---------|------|
| `apps/server/package.blood` | Add deps for new route modules; add `.Net` cap if missing | C |
| `apps/desktop/package.blood` | Add sidecar/window_prefs modules to build | C |
| `frontend/package.json` | Add test dependencies for new components | C |
| `workspace.blood` | Add new package members if any | C |
| `packages/*/package.blood` | Add `allow_ffi: true` where FFI deps are used | C/D |

### Files to Delete

None — all existing files are retained.

## Functions

### New Functions

| Name | Signature | File | Purpose |
|------|-----------|------|---------|
| `register_route` | `pub fn register_route(move route: ServerRoute) -> () needs { .Fs }` | `apps/server/route_registry.blood` | Register a single server route |
| `mount_all_routes` | `pub fn mount_all_routes() -> () needs { .Net, .Fs }` | `apps/server/route_registry.blood` | Mount all registered routes on HTTP server |
| `handle_projects_crud` | `pub fn handle_projects_crud(req: HttpRequest) -> HttpResponse needs { .Fs, .Clock }` | `apps/server/live_routes_projects.blood` | Projects CRUD handler |
| `handle_cards_crud` | `pub fn handle_cards_crud(req: HttpRequest) -> HttpResponse needs { .Fs, .Clock }` | `apps/server/live_routes_cards.blood` | Cards CRUD handler |
| `handle_chat_threads` | `pub fn handle_chat_threads(req: HttpRequest) -> HttpResponse needs { .Fs, .Clock }` | `apps/server/live_routes_chat_threads.blood` | Chat thread CRUD handler |
| `stream_sse_chat_delta` | `pub fn stream_sse_chat_delta(thread_id: str) -> SseStream needs { .Net, .Clock }` | `apps/server/live_routes_sse_chat.blood` | SSE chat delta stream |
| `handle_teams_invites` | `pub fn handle_teams_invites(req: HttpRequest) -> HttpResponse needs { .Fs }` | `apps/server/live_routes_teams_invites.blood` | Teams/invites handler |
| `handle_admin_overview` | `pub fn handle_admin_overview() -> HttpResponse needs { .Fs }` | `apps/server/live_routes_admin_overview.blood` | Admin overview handler |
| `handle_mcp_approvals` | `pub fn handle_mcp_approvals(req: HttpRequest) -> HttpResponse needs { .Fs }` | `apps/server/live_routes_mcp_approvals.blood` | MCP approvals handler |
| `handle_browser_actions` | `pub fn handle_browser_actions(req: HttpRequest) -> HttpResponse needs { .Net, .Process }` | `apps/server/live_routes_browser_actions.blood` | Browser action proxy handler |
| `handle_workspace_pty` | `pub fn handle_workspace_pty(req: HttpRequest) -> HttpResponse needs { .Process, .Fs }` | `apps/server/live_routes_workspace_pty.blood` | Workspace PTY/SSH handler |
| `handle_connectors_oauth` | `pub fn handle_connectors_oauth(req: HttpRequest) -> HttpResponse needs { .Net, .Fs }` | `apps/server/live_routes_connectors_oauth.blood` | Connector OAuth handler |
| `handle_skills_gate` | `pub fn handle_skills_gate(req: HttpRequest) -> HttpResponse needs { .Fs } fails { cosmos.contracts.SkillsError }` | `apps/server/live_routes_skills.blood` | Skills 5-gate handler |
| `spawn_sidecar` | `pub fn spawn_sidecar(config: SidecarConfig) -> std.sys.IoChild needs { .Process }` | `apps/desktop/sidecar_live.blood` | Spawn desktop sidecar |
| `poll_sidecar_health` | `pub fn poll_sidecar_health(child: mut std.sys.IoChild) -> SidecarHealth needs { .Process }` | `apps/desktop/sidecar_health.blood` | Poll sidecar health |
| `teardown_sidecar` | `pub fn teardown_sidecar(move child: std.sys.IoChild) -> () needs { .Process }` | `apps/desktop/sidecar_teardown.blood` | Clean sidecar exit |
| `detect_cli_runtime` | `pub fn detect_cli_runtime(cli_name: str) -> CliRuntimeProfile needs { .Fs, .Env }` | `packages/cli/runtime_profile.blood` | Detect CLI runtime |
| `scrub_cli_env` | `pub fn scrub_cli_env(env: Vec<(str, str)>) -> Vec<(str, str)> needs { .Env }` | `packages/cli/env_scrub.blood` | Scrub CLI child env |

### Modified Functions

| Name | File | Changes |
|------|------|---------|
| `cosmos.server.main` | `apps/server/main.blood` | Mount all route modules instead of stub routes |
| `cosmos.desktop.main` | `apps/desktop/main.blood` | Wire sidecar_live + window_prefs into entry point |
| `validate_migration_sql` | `packages/repo/migrations.blood` | Fix migration count test (4 → 5) |

### Removed Functions

None.


## Classes

### New Classes (Blood structs with methods)

| Name | File | Key Methods | Inheritance |
|------|------|-------------|-------------|
| `ServerRoute` | `apps/server/route_registry.blood` | `new()`, `matches(req)`, `requires_csrf()` | None |
| `SseStream` | `apps/server/live_routes_sse_chat.blood` | `send(delta)`, `close()`, `is_closed()` | None |
| `SidecarHealth` | `apps/desktop/sidecar_health.blood` | `is_alive()`, `last_ping()`, `status()` | None |
| `CliRuntimeProfile` | `packages/cli/runtime_profile.blood` | `is_detected()`, `version()`, `env_scrubbed()` | None |

### Modified Classes

None.

### Removed Classes

None.

## Dependencies

### New Blood Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `cosmos.server` → `cosmos.api` | local | Route handler delegation |
| `cosmos.server` → `cosmos.modules` | local | Module lifecycle integration |
| `cosmos.desktop` → `cosmos.ui_core` | local | Already exists; reinforce |

### New Frontend Dependencies

None — React 19 + TypeScript + Vite already in `frontend/package.json`.

### New System Dependencies

None — uses existing `libsqlite3.so`, `libpq.so`, `libcrypto.so.3` C shims.


## Testing

### Test Strategy

| Level | Scope | Tool | Files |
|-------|-------|------|-------|
| Unit | Each Blood function | `blood test --engine native` | `*_tests.blood` per module |
| Integration | Route → DB → FS | `blood test --engine native` | `apps/server/*_tests.blood` |
| Component | React components | Vitest | `frontend/src/**/*.test.tsx` |
| E2E | Full stack flow | Playwright (workers=1) | `tests/e2e/*.spec.ts` |
| Lint burn-down | Warning elimination | Node scripts | `scripts/lint_burn_down_*.mjs` |

### Existing Test Modifications

| File | Change |
|------|--------|
| `packages/repo/repo_tests.blood` | Fix migration count assertion (4 → 5) at line 83 |
| `frontend/src/app/settings/settingsSchemas.test.ts` | Add live API client tests |
| `frontend/src/app/auth/authGate.test.ts` | Add CSRF/Origin test coverage |

### Validation Strategies

1. **Per-PR gate**: `blood check <pkg>` + `blood test <pkg>` + all 5 static guards must pass before merge
2. **Wave C gate**: All 28 folders `blood check --offline` passes; all route tests pass; frontend Vitest passes
3. **Wave D gate**: 0 lint errors, 0 `unwired_export`, 0 `silent_catch`; Docker build passes; Playwright E2E passes (0 failures)
4. **Final gate**: Dual-score audit (Contract % ≥ 95%, Live % ≥ 90%); PR to `main`


## Implementation Order

### Phase 1: Wave C — Server Routes (PRs 1–400)

1. Fix `packages/repo/repo_tests.blood:83` migration count (4 → 5) — 1 PR
2. Create `apps/server/route_registry.blood` + `route_registry_tests.blood` — 2 PRs
3. For each of 14 route modules: create `.blood` + `_tests.blood` — 28 PRs
4. Wire all routes into `apps/server/main.blood` — 1 PR
5. Verify `blood check apps/server` + all route tests — 1 PR

### Phase 2: Wave C — Desktop Native Loop (PRs 401–600)

6. Create `apps/desktop/sidecar_live.blood` + tests — 2 PRs
7. Create `apps/desktop/window_prefs.blood` + tests — 2 PRs
8. Create `apps/desktop/sidecar_health.blood` + tests — 2 PRs
9. Create `apps/desktop/sidecar_teardown.blood` + tests — 2 PRs
10. Wire into `apps/desktop/main.blood` — 1 PR
11. Verify `blood check apps/desktop` + desktop tests — 1 PR

### Phase 3: Wave C — Frontend Parity (PRs 601–1100)

12. Create `ChatStream.tsx` + test — 2 PRs
13. Create `WorkspaceModeToggle.tsx` + test — 2 PRs
14. Create `SplitPane.tsx` + test — 2 PRs
15. Create `DnDSidebar.tsx` + test — 2 PRs
16. Create `McpApprovalDrawer.tsx` + test — 2 PRs
17. Create `FileSearchPanel.tsx` + test — 2 PRs
18. Create `SettingsApiClient.ts` + test — 2 PRs
19. Create `CliDetector.tsx` + test — 2 PRs
20. Create `CliRuntimeView.tsx` + test — 2 PRs
21. Create `CliSpawnView.tsx` + test — 2 PRs
22. Wire into frontend router + App.tsx — 2 PRs
23. Run Vitest + TypeScript check — 1 PR

### Phase 4: Wave C — 8-CLI Runtime Certification (PRs 1101–1400)

24. Per CLI (8 total): detection, home, env, spawn, stream, resume, usage, tests — 8 × 8 = 64 PRs
25. Cross-CLI integration tests — 4 PRs
26. Verify all 8-CLI tests pass — 1 PR

### Phase 5: Wave D — Lint Zero Burn-Down (PRs 1401–1900)

27. Per folder (28 folders) × per warning type (6 types): `unwired_export`, `silent_catch`, `needless_clone`, `empty_catch_swallow`, `clone_in_loop`, `unsafe_text_push_byte` — 28 × 6 = 168 PRs (each PR fixes one warning type in one folder)
28. Verify 0 errors, 0 `unwired_export`, 0 `silent_catch` — 1 PR

### Phase 6: Wave D — Deploy Verification (PRs 1901–1950)

29. Create `Dockerfile.cosmos-server` — 1 PR
30. Create `Dockerfile.frontend` — 1 PR
31. Create `docker-compose.sqlite.yml` + `docker-compose.postgres.yml` — 2 PRs
32. Create `systemd/cosmos.service.hardened` — 1 PR
33. Verify `docker build` + `/health` probe — 1 PR
34. Verify `docker-compose up` both profiles — 1 PR

### Phase 7: Wave D — Playwright E2E (PRs 1951–2020)

35. Create `e2e_flows.blood` definitions — 1 PR
36. Per E2E flow (9 flows): auth, settings, csrf/origin, workspace, costs CSV, skills gate, scraper SSRF, dark/light, full suite runner — 9 PRs
37. Run Playwright (workers=1), zero failures — 1 PR

### Phase 8: Wave D — Final Audit + PR to `main` (PRs 2021–2050)

38. Re-run full 28-folder dual-score audit — 1 PR
39. Fix any remaining gaps — 5 PRs
40. Open PR `day/2026-12-31` → `main` with full evidence — 1 PR

### Parallel Execution Strategy

To reach 2,000+ PRs and 20,000+ commits:

- **Each PR** = 1 GitHub Issue → 1 isolated worktree → 1 micro-branch → 1 PR
- **Each PR** averages 10 granular Conventional Commits (types: feat, fix, test, refactor, perf, docs)
- **Parallel agents**: 3 account lanes (`yamilogic`, `yamiclaws`, `Ashutosh-AIBOT`) work on non-overlapping folders
- **Branch namespace**: Uses the 550+ slot matrix from `docs/BRANCHING_AND_ACCOUNTS.md`; sub-divided further per warning type per folder for lint burn-down

### Commit Target Math

| Phase | PRs | Commits per PR | Total Commits |
|-------|-----|----------------|---------------|
| Phase 1 (Server Routes) | 400 | 10 | 4,000 |
| Phase 2 (Desktop) | 200 | 10 | 2,000 |
| Phase 3 (Frontend) | 500 | 10 | 5,000 |
| Phase 4 (8-CLI) | 300 | 10 | 3,000 |
| Phase 5 (Lint burn-down) | 500 | 10 | 5,000 |
| Phase 6 (Deploy) | 50 | 10 | 500 |
| Phase 7 (E2E) | 70 | 10 | 700 |
| Phase 8 (Final) | 30 | 10 | 300 |
| **Total** | **2,050** | | **20,500** |

## Phase 9: Wave E — Reference Repository Conversion to Blood (PRs 2051–3500)

Convert all three read-only reference repositories into pure Blood v0.0.27 end-to-end:

### 9.1 Cosmic-Browser → Blood (PRs 2051–2500)

| Reference Component | Blood Target | Layers | PRs |
|---------------------|-------------|--------|-----|
| L1–L12 hierarchy | `packages/browser/layer_*.blood` | 12 layers × 3 files (types, live, tests) | 36 |
| 4 modes (read, write, system, admin) | `packages/browser/mode_*.blood` | 4 modes × 3 files | 12 |
| 17 Settings sections | `packages/browser/settings_*.blood` | 17 sections × 3 files | 51 |
| MCP Control | `packages/browser/mcp_control.blood` | 1 + tests | 2 |
| Toolbox | `packages/browser/toolbox.blood` | 1 + tests | 2 |
| Skills/Evolution | `packages/browser/skills_*.blood` | skills system + tests | 4 |
| Report Centre | `packages/browser/reports.blood` | reports + tests | 2 |
| Knowledge Desk | `packages/browser/knowledge.blood` | knowledge + tests | 2 |
| Scraper | `packages/browser/scraper.blood` | scraper + tests | 2 |
| **Subtotal** | | | **111 PRs** |

### 9.2 agentworks → Blood (PRs 2501–2900)

| Reference Component | Blood Target | PRs |
|---------------------|-------------|-----|
| `agent_go` | `packages/agent_blood/` | 25 |
| `multi-llm-provider-go` | `packages/llm_provider_blood/` | 20 |
| `mcpagent` | `packages/mcp_agent_blood/` | 20 |
| `mcp-gateway` | `packages/mcp_gateway_blood/` | 20 |
| `workspace` | `packages/workspace_blood/` | 25 |
| `frontend` | `packages/frontend_blood/` | 25 |
| `desktop` | `packages/desktop_blood/` | 20 |
| `extensions` | `packages/extensions_blood/` | 20 |
| `plugins` | `packages/plugins_blood/` | 20 |
| **Subtotal** | | **195 PRs** |

### 9.3 haarness → Blood (PRs 2901–3100)

| Reference Component | Blood Target | PRs |
|---------------------|-------------|-----|
| theme/token system | `packages/theme_blood/` | 15 |
| typography | `packages/typography_blood/` | 10 |
| deep modules | `packages/deep_modules_blood/` | 15 |
| **Subtotal** | | **40 PRs** |

### 9.4 Cross-Reference Integration (PRs 3101–3500)

| Task | PRs |
|------|-----|
| Unified Blood type system across all 3 repos | 50 |
| Shared contracts layer (`cosmos.contracts` extended) | 30 |
| Cross-repo FFI bindings | 40 |
| Unified test suite (all reference tests ported) | 80 |
| Final dual-score audit at 100% | 10 |
| **Subtotal** | | **210 PRs** |

**Wave E Total: ~450 PRs | ~4,500 commits**

## Phase 10: Merge to Main + Cleanup + New Branch (PRs 3501–3550)

| Step | Action | PRs |
|------|--------|-----|
| 1 | Open PR `day/2026-12-31` → `main` with full Wave C+D+E evidence | 1 |
| 2 | Fix any PR review feedback | 5 |
| 3 | Merge to `main` | 0 (merge commit) |
| 4 | Delete all merged worktrees (`git worktree remove` + `git worktree prune`) | 0 |
| 5 | Push all to origin | 0 |
| 6 | Create new branch `day/2027-01-01` off `main` | 0 |
| 7 | Initial commit on new branch with version bump to 0.2.0 | 1 |
| **Total** | | **7 PRs** |



### Risk Mitigation

| Risk | Mitigation |
|------|------------|
| RAM ceiling (7.6 GB) | Serialize Blood commands with `flock /tmp/cosmos-blood-build.lock`; `BLOOD_JOBS=2`; `NODE_OPTIONS="--max-old-space-size=2048"` |
| NVIDIA rate limits | Batch agent dispatch; retry with backoff; use paid keys if available |
| File size cap violations (≤300L source, ≤400L tests) | Split modules proactively; each function in its own file |
| Merge conflicts | Each worktree touches non-overlapping paths; rebase on `day/2026-12-31` before merge |
| Pre-existing test failure | Fix `packages/repo/repo_tests.blood:83` in Phase 1, Step 1 |
| Reference conversion scope creep | Strict 1:1 mapping of reference features to Blood modules; no new features during conversion |

### Success Criteria

- [ ] 3,500+ PRs opened/merged across all phases
- [ ] 25,000+ atomic commits across all branches
- [ ] `blood check --offline`: 0 errors across all 28+ folders
- [ ] `blood lint --format=json`: 0 errors, 0 `unwired_export`, 0 `silent_catch`
- [ ] All 5 static guards: exit 0
- [ ] `blood test --engine native`: 100% passing (all CosmosBlood + ported reference tests)
- [ ] Docker build passes; `/health` probe returns 200
- [ ] Playwright E2E: 0 failures, 0 console errors
- [ ] All 3 reference repos (Cosmic-Browser, agentworks, haarness) fully converted to Blood v0.0.27
- [ ] PR `day/2026-12-31` → `main` merged with full evidence
- [ ] Worktrees cleaned up; new branch `day/2027-01-01` created off `main`
- [ ] Dual score: Contract % ≥ 95%, Live % ≥ 90% across all folders
- [ ] Version bumped to 0.2.0 on new branch

### Grand Total by Phase

| Phase | PRs | Commits | Scope |
|-------|-----|---------|-------|
| Phase 1 (Server Routes) | 400 | 4,000 | Wave C — apps/server routes |
| Phase 2 (Desktop) | 200 | 2,000 | Wave C — apps/desktop native loop |
| Phase 3 (Frontend) | 500 | 5,000 | Wave C — frontend live parity |
| Phase 4 (8-CLI) | 300 | 3,000 | Wave C — CLI runtime certification |
| Phase 5 (Lint burn-down) | 500 | 5,000 | Wave D — zero warnings |
| Phase 6 (Deploy) | 50 | 500 | Wave D — Docker + systemd |
| Phase 7 (E2E) | 70 | 700 | Wave D — Playwright E2E |
| Phase 8 (Final Wave D) | 30 | 300 | Wave D — audit + PR prep |
| Phase 9 (Reference Conversion) | 450 | 4,500 | Wave E — 3 repos → Blood |
| Phase 10 (Merge + Cleanup + New Branch) | 7 | 70 | Merge to main, delete worktrees, new branch |
| **Grand Total** | **3,507** | **25,070** | **Full end-to-end Blood conversion** |

