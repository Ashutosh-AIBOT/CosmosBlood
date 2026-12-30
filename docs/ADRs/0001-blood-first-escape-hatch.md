# ADR 0001: Blood-First Architecture with Phase 3/4 Escape Hatch

- **Status**: Accepted
- **Date**: 2026-12-30
- **Deciders**: Cosmos Architecture / Ashutosh

## Context

Cosmos requires a clean-room, server-deployable backend and core contract layer that enforces explicit capability security (`caps: [...]`), low memory overhead during builds on a constrained host (`7.7 GiB` RAM), and clean separation from the React frontend and Tauri/Rust desktop shell.

Blood `v0.0.27` provides prebuilt Linux x86_64 binaries (`blood`, `blood-dev`, `std-store`), ownership checking, explicit capability grants, and built-in `blood check`, `blood lint`, and `blood test` tooling — eliminating the need to compile LLVM from source. However, Blood `0.0.x` is an early-stage toolchain without `blood fmt` and with evolving APIs.

## Decision

1. **Blood-first** for `workspace.blood`, `packages/*`, core contracts (`cosmos.contracts` with `caps: []`), and backend services.
2. **Prebuilt pinned toolchain (`v0.0.27`)** installed from verified SHA-256 GitHub release archives into `~/.blood/toolchains/v0.0.27/`. Never compile LLVM from source on constrained hosts.
3. **Explicit capabilities required** in every member `package.blood` (no omitted `caps` allowed; enforced by Ticket `002`).
4. **No `blood fmt` assumption**: Use `blood lint --fix --dry-run` for format verification.
5. **Phase 3/4 Escape-Hatch Gate**: At the end of Phase 3, evaluate Blood against concrete Go/No-Go criteria:
   - Unresolved compiler ICEs or soundness bugs blocking P0/P1 tickets for `> 48h`.
   - Build/test peak memory exceeding host RAM caps (`BLOOD_JOBS=2`) or causing OOM kills.
   - Critical missing stdlib/FFI capability (TLS, DB, async I/O) with no safe workaround.
   If triggered, isolate and port the affected backend crate(s) to Rust behind the existing HTTP/IPC contracts while keeping `cosmos.contracts` schemas and frontend/MCP interfaces unchanged.

## Consequences

- **Positive**: Fast, explicit capability boundaries; unified contract definitions; zero LLVM source builds.
- **Negative**: Early-stage toolchain friction mitigated by version pinning, `blood-lint.json` guardrails, and the explicit Phase 3/4 escape hatch.
