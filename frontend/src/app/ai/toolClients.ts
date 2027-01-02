import { buildAgentJsonHeaders } from './agentClient.ts';

export interface WorkspaceFileEntry {
  name: string;
  path: string;
  kind: string;
  size: number;
}

export interface WorkspaceFileRead {
  rel_path: string;
  content: string;
  revision: string;
}

export interface FollowupItem {
  id: string;
  thread_id?: string | null;
  text: string;
  done: boolean;
  pinned: boolean;
  created_at_ms: number;
  updated_at_ms: number;
}

export interface GitBranchEntry {
  name: string;
  current: boolean;
}

export interface GitDiffResult {
  ok: boolean;
  not_a_git_repo: boolean;
  branch: string;
  staged: boolean;
  path: string;
  diff: string;
}

export interface SideChatContextSnapshot {
  message_count: number;
  context_chars: number;
  approx_tokens: number;
  recent: Array<{ role: string; content: string }>;
}

export interface SideChatResult {
  ok: boolean;
  thread_id: string;
  isolation: string;
  question: string;
  context: SideChatContextSnapshot;
  reply: string;
}

export async function fetchFilesList(
  dirPath: string,
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<WorkspaceFileEntry[] | null> {
  const res = await fetch('/api/v1/workspace/files/list', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ path: dirPath }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { entries?: WorkspaceFileEntry[] };
  return Array.isArray(data.entries) ? data.entries : [];
}

export async function readWorkspaceFile(
  relPath: string,
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<WorkspaceFileRead | null> {
  const res = await fetch('/api/v1/workspace/file/read', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ rel_path: relPath }),
  });
  if (!res.ok) return null;
  return (await res.json()) as WorkspaceFileRead;
}

export async function writeWorkspaceFile(
  relPath: string,
  contents: string,
  expectedRevision: string,
  csrfToken?: string | null,
): Promise<{ ok: boolean; conflict: boolean }> {
  const res = await fetch('/api/v1/workspace/file/write', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    body: JSON.stringify({ rel_path: relPath, contents, expected_revision: expectedRevision }),
  });
  return { ok: res.ok, conflict: res.status === 409 };
}

export async function workspaceFilesAction(
  action: 'create' | 'rename' | 'delete',
  path: string,
  csrfToken?: string | null,
  opts?: { contents?: string; new_path?: string },
): Promise<boolean> {
  const res = await fetch('/api/v1/workspace/files/action', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    body: JSON.stringify({
      action,
      path,
      contents: opts?.contents ?? null,
      new_path: opts?.new_path ?? null,
    }),
  });
  return res.ok;
}

export async function fetchGitDiff(
  opts: { path?: string; staged?: boolean },
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<GitDiffResult | null> {
  const res = await fetch('/api/v1/workspace/git/diff', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ path: opts.path ?? null, staged: opts.staged ?? false }),
  });
  if (!res.ok) return null;
  return (await res.json()) as GitDiffResult;
}

export async function fetchGitBranches(
  signal?: AbortSignal,
): Promise<{ current: string; branches: GitBranchEntry[] } | null> {
  const res = await fetch('/api/v1/workspace/git/branches', { credentials: 'same-origin', signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { current?: string; branches?: GitBranchEntry[] };
  return { current: data.current ?? '', branches: Array.isArray(data.branches) ? data.branches : [] };
}

export async function listFollowups(
  threadId?: string | null,
  signal?: AbortSignal,
): Promise<FollowupItem[] | null> {
  const query = threadId ? `?thread_id=${encodeURIComponent(threadId)}` : '';
  const res = await fetch(`/api/v1/followups${query}`, { credentials: 'same-origin', signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { followups?: FollowupItem[] };
  return Array.isArray(data.followups) ? data.followups : [];
}

export async function createFollowup(
  input: { text: string; thread_id?: string | null; done?: boolean; pinned?: boolean },
  csrfToken?: string | null,
): Promise<FollowupItem | null> {
  const res = await fetch('/api/v1/followups', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    body: JSON.stringify({
      text: input.text,
      thread_id: input.thread_id ?? null,
      done: input.done ?? false,
      pinned: input.pinned ?? false,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { item?: FollowupItem };
  return data.item ?? null;
}

export async function patchFollowup(
  id: string,
  patch: { text?: string; done?: boolean; pinned?: boolean },
  csrfToken?: string | null,
): Promise<FollowupItem | null> {
  const res = await fetch(`/api/v1/followups/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    body: JSON.stringify(patch),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { item?: FollowupItem };
  return data.item ?? null;
}

export async function deleteFollowup(id: string, csrfToken?: string | null): Promise<boolean> {
  const res = await fetch(`/api/v1/followups/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
  });
  return res.ok;
}

export interface BrowserPreviewResult {
  ok: boolean;
  url: string;
  width: number;
  height: number;
  byte_len: number;
  png_base64: string;
}

export interface WorkspaceExecResult {
  ok: boolean;
  exit_code: number;
  timed_out: boolean;
  stdout: string;
  stderr: string;
  truncated: boolean;
  duration_ms: number;
}

export async function browserPreview(
  url: string,
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<BrowserPreviewResult | null> {
  const res = await fetch('/api/v1/browser/preview', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ url }),
  });
  if (!res.ok) return null;
  return (await res.json()) as BrowserPreviewResult;
}

export interface BrowserCaptureResult {
  ok: boolean;
  url: string;
  title: string;
  content: string;
  png_base64: string;
  byte_len: number;
}

export async function browserCapture(
  url: string,
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<BrowserCaptureResult | null> {
  const res = await fetch('/api/v1/browser/capture', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ url, want: 'all' }),
  });
  if (!res.ok) return null;
  return (await res.json()) as BrowserCaptureResult;
}

export async function workspaceExec(
  command: string,
  args: string[],
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<WorkspaceExecResult | null> {
  const res = await fetch('/api/v1/workspace/exec', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ command, args }),
  });
  if (!res.ok) return null;
  return (await res.json()) as WorkspaceExecResult;
}

export async function askSidechat(
  threadId: string,
  question: string,
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<SideChatResult | null> {
  const res = await fetch(`/api/v1/chat/threads/${encodeURIComponent(threadId)}/btw`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify({ question }),
  });
  if (!res.ok) return null;
  return (await res.json()) as SideChatResult;
}

export { type PtyOutput, type PtySessionSpawn, ptyEnd, ptyInput, ptyOutput, ptySpawn } from './ptyClients.ts';