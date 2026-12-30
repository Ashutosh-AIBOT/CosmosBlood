# Cosmos Glossary

Shared domain terminology across Blood packages, Rust desktop shell, React frontend, and MCP tooling.

## Core Terms

- **Cosmos**: The clean-room, Blood-first, server-deployable desktop & web application in `CosmosBlood`.
- **Blood (`v0.0.27`)**: Primary backend and core-logic language with explicit capability (`caps: [...]`) security and ownership checks.
- **Workspace (`workspace.blood`)**: Root Blood manifest pinning toolchain `0.0.27`, member globs (`packages/*`, `packages/repo/*`, `apps/*`), and explicit `Grant` rules.
- **Capability Grant (`caps: [...]`)**: Explicit declaration required in every member `package.blood` (including `caps: []` for pure packages like `cosmos.contracts`). Omitting `caps` grants all host capabilities in Blood `0.0.27` and is forbidden.
- **Bounded Build (`scripts/bounded-build.sh`)**: Serialized, RAM-capped build/check/test runner enforcing `BLOOD_JOBS=2`, `BLOOD_JOBSERVER_SLOTS=2`, `CARGO_BUILD_JOBS=2`, `RUSTFLAGS="-C link-arg=-fuse-ld=lld"`, `NODE_OPTIONS="--max-old-space-size=2560"`, and `PLAYWRIGHT_WORKERS=1`.
- **Day Branch (`day/YYYY-MM-DD`)**: Active UTC daily integration branch cut from `origin/main`. Agent feature branches target the day branch via PR; only the daily Release PR targets `main`.
- **Worktree Agent (`scripts/worktree-agent.sh`)**: Isolated `git worktree` at `.worktrees/<id>-<agent>` on branch `<type>/<id>-<agent>` branched off `day/YYYY-MM-DD`.
- **Version Manifest (`VERSION.json`)**: Single-source-of-truth hybrid SemVer+CalVer version (`0.1.0+YYYYMMDD.HHMM` UTC), updated via `scripts/bump-version.mjs`.
- **Universal Identity (`L1`–`L12`)**: Layered user/mission/persona identity model shared across modes, cards, and external MCP clients.
- **Agent Workspace**: Per-card 3-mode execution environment backed by an 8-CLI multi-account pool.
- **External Agent MCP Control**: Model Context Protocol surface allowing external agents to inspect and act on Cosmos cards/context with capability enforcement.
- **BrowserEngine Seam**: Abstraction layer decoupling Cosmos UI/automation from any specific embedded or external browser runtime.
- **Escape Hatch**: Phase 3/4 Go/No-Go decision gate allowing targeted Rust migration if Blood toolchain/runtime blockers threaten delivery (see ADR 0001).

## Branch & Ticket Vocabulary

- **Layer Ownership**: Single team/agent role owning a ticket (`Infra`, `Contracts`, `Backend`, `Frontend`, `Desktop`, `MCP`, `Browser`, `QA`).
- **Bootstrap Release PR**: One-time PR promoting `day/2026-12-30` to `main` after Phase 1 foundation tickets (`001`–`003`) pass verification.
- **Hard Line Caps**: Maximum `300` lines per source file and `400` lines per test file, enforced by `.githooks/pre-commit` and `blood-lint.json`.
