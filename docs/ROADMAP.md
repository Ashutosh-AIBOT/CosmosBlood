# Cosmos Roadmap

Milestone plan for `CosmosBlood` from Phase 0 research through Phase 5 sovereign deployment.

## Phase 0 — Research & Architecture (Complete)

- Clean-room requirements, `L1`–`L12` universal identity spec, Blood `v0.0.27` toolchain verification.
- Ticket graph and gap resolution approved for Phase 1 bootstrap.

## Phase 1 — Foundation & Bootstrap (`001`–`003`)

- **Ticket 001 (Infra)**: Blood `0.0.27` prebuilt install, `workspace.blood`, `blood-lint.json`, RAM-bounded build runner, `CosmosBlood` labels & `main` protection, githooks, worktree/day-branch automation, `VERSION.json`, and core docs.
- **Ticket 002 (CI)**: `.github/workflows/ci.yml`, capability manifest guard (`caps: [...]` required), line-cap/secret checks, and required status checks on `main`.
- **Ticket 003 (`cosmos.config`)**: `COSMOS_*` environment variables, CLI overrides, `std.Redacted<str>` secrets, local `auth.key` auto-generation (`0600`), and child-env secret scrubbing (`scrub_boot_secrets()` / `scrubbed_child_env()`).
- **Ticket 004 (`cosmos.contracts`)**: Pure `cosmos.contracts` package (`caps: []`) defining canonical schemas, IPC envelopes, and error taxonomy.

## Phase 2 — Core Runtime & Persistence

- Blood HTTP/IPC server, SQLite/Postgres storage adapters with explicit `.Clock`/`.Random` grants, universal identity (`L1`–`L12`) persistence, and settings hub backend.

## Phase 3 — Frontend, Workspace & Escape-Hatch Gate

- React/Vite 4-mode shell, 17-section Global Settings Hub, 3-mode per-card Agent Workspace, and 8-CLI multi-account pool.
- **Go/No-Go Gate (ADR 0001)**: Evaluate Blood toolchain stability, compile latency, memory footprint, and ecosystem friction before committing Phase 4+.

## Phase 4 — Desktop Shell, MCP & BrowserEngine Seam

- Tauri/Rust desktop wrapper (`CARGO_BUILD_JOBS=2`, `lld` linker), External Agent MCP Control, and `BrowserEngine` seam implementation.

## Phase 5 — Hardening, Server Deploy & Top-1 Reliability

- End-to-end Playwright verification (`PLAYWRIGHT_WORKERS=1`), security audit, backup/recovery drills, and reproducible server + desktop release bundles.
