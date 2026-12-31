# CosmosBlood — Protocols Specification (`MCP`, `A2A`, `A2C`)

This document defines the three canonical agent communication protocols implemented in pure Blood across `CosmosBlood`.

## 1. MCP — Model Context Protocol (`packages/mcp/`)
- **Purpose:** Safe, scoped tool & resource access for external clients (`claude`, `agy`, `hermes`, `openclaw`) and internal cards.
- **Key modules:**
  - `packages/mcp/stdio/card_tokens.blood`: digest-only per-card token store (prefix-only summary, rotation invalidates old hash, revoke, strict `(tenant_id, card_id, scope_id)` binding).
  - `packages/mcp/catalog/registry.blood`: progressive **hot/cold** tool catalog (`discover_tools` with keyword ranking, paging capped at `20` on `load: true`, `240`-char previews, flat-schema lint rejecting root `anyOf`/`oneOf`/`allOf`).
  - `packages/mcp/evidence/delivery_budget.blood`: REA **`32 KiB`** inline delivery budget spilling oversized payloads to `ev_<id>`.
  - `packages/mcp/approval/queue.blood` & `packages/mcp/approval_modes.blood`: `Review` / `Auto` / `Yolo` server-owned modes, delegation-chain `Review` lock (`MAX_DEPTH = 64`), optimistic revision check, and read-only `view` vs `use` enforcement.
  - `packages/mcp/controller/controller.blood`: always-visible External Agent MCP Control (`view`/`use` toggle, token rotate/revoke, pending-approval badge).
- **Security rules:**
  - `view` tokens execute strictly read-only calls; mutating tools fail closed.
  - Protected targets (`auth.json`, `master.key`, `mcp-tokens`, `provider-connections`, `cosmos.toml`, `vault`) always require human prompt even in `Yolo` mode and forbid `AllowAlways`.

## 2. A2A — Agent-to-Agent Protocol (`packages/agent_loop/`, `packages/modules/automated/`)
- **Purpose:** Structured delegation, handoffs, and lifecycle coordination between Head and worker agents without runaway loops or RAM exhaustion.
- **Key modules:**
  - `packages/agent_loop/subagents.blood`: tracked `SubagentLedger` enforcing `MAX_SUBAGENT_DEPTH = 4`, `MAX_CONCURRENT_SUBAGENTS = 4`, and **immutable terminal states** (`Done`, `Failed`, `Cancelled`).
  - `packages/modules/automated/service.blood`: `Orchestrator` vs `Single` execution modes (`SingleModeRefusal` blocks cross-agent handoffs in `Single` mode), `worker_limit` clamped `1..4`, and a 3-failure circuit breaker (`Closed` -> `Open` -> human reset).
  - `packages/modules/schedules/scheduler.blood`: iterative DFS DAG cycle detection and fencing-token lease mutual exclusion for chained scheduled agent runs.
- **Invariants:**
  - No child agent can escalate approval mode above any ancestor in `Review` mode.
  - Every delegated task must terminate cleanly on scope switch or server drain.

## 3. A2C — Agent-to-Computer Protocol (`packages/providers/`, `packages/browser/`, `packages/workspace/`)
- **Purpose:** Deterministic, sandboxed execution against local CLIs, browsers, git repositories, terminals, and remote hosts.
- **Key modules:**
  - `packages/providers/bridge_locator.blood`: strict `cosmos-mcp-bridge` resolution order (`COSMOS_MCP_BRIDGE_BIN` -> exe sibling -> `PATH`; **never** CWD) + `LiveReadyRegistry` protecting active `MCP_READY_FILE` markers.
  - `packages/providers/adapters/launch_plans.blood` & `guards.blood`: pure launch plans for all 8 CLIs (`claude`, `codex`, `cursor-agent`, `pi`, `muse`, `agy --disable-telemetry`, `opencode`, `kilo` port isolation) with isolated `0700` homes and stripped parent env.
  - `packages/providers/local_models.blood`: loopback-only SSRF guard for Ollama / llama.cpp endpoints.
  - `packages/browser/`: `BrowserEngine` trait seam (`BloodBrowserAdapter` + `ChromiumCdpAdapter`), session isolation, DOM/AXTree snapshots, and viewport-safe screenshot guards.
  - `packages/workspace/personal_agents.blood`: safe git branch validation rejecting shell metacharacters and `..` traversal.
  - `packages/remote/servers_shares.blood`: strict SSH hostname validation rejecting injection characters plus expiring/revocable scoped shares.
- **Safety rules:**
  - `packages/mcp/auto_reviewer.blood` blocks destructive commands (`rm -rf /`, `git push --force`, `DROP TABLE`, `chmod -R 777`, etc.) unconditionally before trusting any AI reviewer verdict.
