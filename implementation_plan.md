# Implementation Plan

[Overview]
Implement all 7 Cosmos Agent Tools (Files, Review, Follow-ups, Context, Side Chat, Terminal, Browser) as a fully integrated, pure Blood v0.0.27 backend + modular React/TS frontend system in `/home/creator/Desktop/NewUniverse/CosmosBlood`. Also fix pre-existing bugs (JSON escaping in `live_http.blood`, unauthenticated GET routes in `live_dispatch_ext.blood`). "Same in the harness" means wiring all tools through the existing test/build/CI harness so every route and component is exercised by static guards, `blood check`, `blood test`, `vite build`, and Playwright E2E at 1280x720.

[Types]
- `AgentToolId` (existing in `frontend/src/shared/contracts/agentTools.ts`): `browser | files | review | followups | terminal | context | sidechat` — no changes needed.
- `AgentToolDescriptor` (existing): adds `phase` field already present — no changes needed.
- Backend request/response structs:
  - `FileListInput { scope_id: str }` / `FileListOutput { files: Vec<{name, type, size, modified_ms}> }` — new structs in `live_routes_files.blood`.
  - `FileActionInput { action: "create"|"rename"|"delete", path: str, new_path?: str, content?: str }` / `FileActionOutput { ok: bool, path: str, revision: u64 }` — new structs in `live_routes_files.blood`.
  - `GitDiffInput { repo: str }` / `GitDiffOutput { diff: str, stat: str }` — new structs in `live_routes_review.blood`.
  - `GitBranchInput { repo: str }` / `GitBranchOutput { branches: Vec<str> }` — new structs in `live_routes_review.blood`.
  - `FollowupInput { id?: str, thread_id: str, content: str, done?: bool }` / `FollowupOutput { ok: bool, id: str }` — new structs in `live_routes_followups.blood`.
  - `ContextUsageInput { thread_id: str }` / `ContextUsageOutput { tokens: i64, messages: i64, pct: i64, mcp_mode: str, cli_ready: i64 }` — new structs in `live_routes_context.blood`.
  - `ContextCompactInput { thread_id: str }` / `ContextCompactOutput { ok: bool }` — new structs in `live_routes_context.blood`.
  - `SideChatInput { thread_id: str, message: str }` / `SideChatOutput { ok: bool, reply: str }` — new structs in `live_routes_sidechat.blood`.

[Files]
New backend files:
- `apps/server/live_routes_files.blood` — file list/action routes (auth + CSRF guarded).
- `apps/server/live_routes_review.blood` — git diff/branches routes (auth + CSRF guarded).
- `apps/server/live_routes_followups.blood` — follow-up CRUD routes (auth + CSRF guarded).
- `apps/server/live_routes_context.blood` — context usage/compact routes (auth + CSRF guarded).
- `apps/server/live_routes_sidechat.blood` — side chat POST route (auth + CSRF guarded).

Modified backend files:
- `apps/server/live_http.blood` — fix `parse_json_string_field` to handle escaped quotes (`\\"`), backslashes (`\\\\`), and newlines (`\\n`).
- `apps/server/live_dispatch_ext.blood` — auth-gate all unauthenticated GET routes (`/api/v1/browser/action/*`, `/api/v1/browser/cdp/*`, `/api/v1/workspace/pty*`, `/api/v1/teams`, `/api/v1/admin/overview`, `/api/v1/mcp/approvals`, `/api/v1/connectors`); add dispatch entries for new files/review/followups/context/sidechat routes.

New frontend files:
- `frontend/src/app/ai/tools/files/filesClient.ts` — API client for file routes.
- `frontend/src/app/ai/tools/files/FileTree.tsx` — collapsible file tree view.
- `frontend/src/app/ai/tools/files/FileEditor.tsx` — inline editor with save and 409 conflict handling.
- `frontend/src/app/ai/tools/files/FilesTool.tsx` — rewrite to combine tree + editor + search.
- `frontend/src/app/ai/tools/files/files.test.ts` — unit tests.
- `frontend/src/app/ai/tools/review/DiffViewer.tsx` — unified diff viewer.
- `frontend/src/app/ai/tools/review/review.test.ts` — unit tests.
- `frontend/src/app/ai/tools/followups/followupsClient.ts` — API client.
- `frontend/src/app/ai/tools/followups/FollowupsTool.tsx` — create/toggle/pin/delete UI.
- `frontend/src/app/ai/tools/followups/followups.test.ts` — unit tests.
- `frontend/src/app/ai/tools/context/contextClient.ts` — API client (extends existing stub).
- `frontend/src/app/ai/tools/context/ContextTool.tsx` — wire to real usage/compact endpoints (extends existing stub).
- `frontend/src/app/ai/tools/context/context.test.ts` — unit tests.
- `frontend/src/app/ai/tools/sidechat/sideChatClient.ts` — API client.
- `frontend/src/app/ai/tools/sidechat/SideChatTool.tsx` — isolated thread UI with localStorage persistence.
- `frontend/src/app/ai/tools/sidechat/sidechat.test.ts` — unit tests.
- `frontend/src/app/ai/tools/terminal/terminalClient.ts` — IPC client for PTY.
- `frontend/src/app/ai/tools/terminal/TerminalTool.tsx` — xterm.js integration.
- `frontend/src/app/ai/tools/terminal/terminal.test.ts` — unit tests.
- `frontend/src/app/ai/tools/browser/browserClient.ts` — IPC client for WebContentsView/CDP.
- `frontend/src/app/ai/tools/browser/BrowserTool.tsx` — embed browser view.
- `frontend/src/app/ai/tools/browser/browser.test.ts` — unit tests.

Modified frontend files:
- `frontend/src/app/ai/tools/ToolRegistry.ts` — add client props wiring for files, review, followups, context, sidechat, terminal, browser.
- `frontend/src/App.tsx` — pass `csrfToken` and other runtime context to tools where needed.
- `apps/desktop/electron/preload.js` — expose `ptyCreate/Write/Resize/Kill`, `browserCreate/Navigate/Reload/Close` via IPC.
- `apps/desktop/electron/main.js` — add `ptyHost.js`, `browserHost.js` IPC handlers; kill PTY on window close.
- `apps/desktop/electron/hosts/ptyHost.js` (new) — node-pty PTY host.
- `apps/desktop/electron/hosts/browserHost.js` (new) — WebContentsView + CDP host.
- `apps/desktop/electron/ipc/ptyIpc.js` (new) — PTY IPC bridge.
- `apps/desktop/electron/ipc/browserIpc.js` (new) — Browser IPC bridge.

Modified config files:
- `frontend/package.json` — add `@xterm/xterm`, `@xterm/addon-fit`.
- `apps/desktop/package.json` — add `node-pty`.

Files to delete: none.

[Functions]
Backend (Blood):
- `parse_json_string_field` in `live_http.blood` — fix escape handling for `\\"`, `\\\\`, `\\n`.
- `handle_workspace_file_read` in `live_routes_workspace.blood` — already uses `parse_json_string_field`; fix comes from `live_http.blood`.
- `handle_workspace_file_write` in `live_routes_workspace.blood` — same fix.
- `handle_workspace_search` in `live_routes_workspace.blood` — same fix.
- `handle_files_list` (new) in `live_routes_files.blood` — directory listing.
- `handle_files_action` (new) in `live_routes_files.blood` — create/rename/delete with revision conflict → 409.
- `handle_git_diff` (new) in `live_routes_review.blood` — `git diff --stat`.
- `handle_git_branches` (new) in `live_routes_review.blood` — `git branch --list`.
- `handle_followups_list/create/patch/delete` (new) in `live_routes_followups.blood`.
- `handle_context_usage` (new) in `live_routes_context.blood` — thread token/message count.
- `handle_context_compact` (new) in `live_routes_context.blood` — thread compaction.
- `handle_sidechat_post` (new) in `live_routes_sidechat.blood` — stateless read-only thread append.

Frontend (TS/React):
- `filesClient.search`, `filesClient.list`, `filesClient.action` — new API functions.
- `reviewClient.loadDiff`, `reviewClient.loadBranches` — new API functions (extend existing stub).
- `followupsClient.list/create/patch/delete` — new API functions.
- `contextClient.loadUsage`, `contextClient.compact` — new API functions.
- `sideChatClient.post` — new API function.
- `terminalClient.create/write/resize/kill` — new IPC functions.
- `browserClient.navigate/reload/close` — new IPC functions.

[Classes]
- `FilesTool` — rewrite from placeholder to full file tree + editor component.
- `ReviewTool` — extend from placeholder to full diff viewer component.
- `FollowupsTool` — rewrite from placeholder to full CRUD component.
- `ContextTool` — extend from placeholder to live usage/compact component.
- `SideChatTool` — rewrite from placeholder to isolated thread component.
- `TerminalTool` — rewrite from placeholder to xterm.js PTY component.
- `BrowserTool` — rewrite from placeholder to WebContentsView embed component.

[Dependencies]
- `frontend/package.json`: add `@xterm/xterm`, `@xterm/addon-fit`.
- `apps/desktop/package.json`: add `node-pty`.
- No new Blood packages needed; reuse `cosmos.workspace`, `cosmos.identity`, `cosmos.security`, `cosmos.repo.sqlite`.

[Testing]
- Backend: add tests to `apps/server/live_routes_files_tests.blood`, `live_routes_review_tests.blood`, `live_routes_followups_tests.blood`, `live_routes_context_tests.blood`, `live_routes_sidechat_tests.blood` — each with auth (401), CSRF (403), validation (400), conflict (409), happy path (200/201).
- Frontend: `*.test.ts` for each tool using vitest-compatible Node test runner (`node --experimental-strip-types --test`).
- E2E: Playwright at 1280x720 capturing all tools in AI Mode and Card Cosmos Agent, asserting 0 console errors, 0 page errors, 0 unexpected 4xx/5xx.

[Implementation Order]
1. Fix `parse_json_string_field` in `live_http.blood` (escape handling).
2. Auth-gate all GET routes in `live_dispatch_ext.blood`; add new route dispatch entries.
3. Implement `live_routes_files.blood` + `live_routes_files_tests.blood`.
4. Implement `live_routes_review.blood` + `live_routes_review_tests.blood`.
5. Implement `live_routes_followups.blood` + `live_routes_followups_tests.blood`.
6. Implement `live_routes_context.blood` + `live_routes_context_tests.blood`.
7. Implement `live_routes_sidechat.blood` + `live_routes_sidechat_tests.blood`.
8. Run `blood check` + `blood test apps/server` + `blood build apps/server`.
9. Implement frontend Files tool (client + FileTree + FileEditor + FilesTool + test).
10. Implement frontend Review tool (DiffViewer + reviewClient + test).
11. Implement frontend Follow-ups tool (client + tool + test).
12. Implement frontend Context tool (client + tool wiring + test).
13. Implement frontend Side Chat tool (client + tool + localStorage + test).
14. Implement frontend Terminal tool (IPC client + xterm.js + test).
15. Implement frontend Browser tool (IPC client + WebContentsView embed + test).
16. Update `ToolRegistry.ts` to wire all client props.
17. Update `App.tsx` to pass `csrfToken` and runtime context.
18. Implement Electron IPC hosts + preload for PTY and Browser.
19. Update `apps/desktop/package.json` + `frontend/package.json`.
20. Run full verification gate: blood check, blood test, blood build, vite build, tsc, static guards, Playwright E2E.
