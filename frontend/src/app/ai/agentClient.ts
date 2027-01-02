export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at_ms?: number;
  model?: string | null;
  effort?: string | null;
}

export interface AgentThread {
  id: string;
  title: string;
  cardId: string;
  scopeLevel: string;
  pinned?: boolean;
}

export interface WorkspaceGitStatus {
  branch: string;
  diff_stat: string;
  status: string;
}

export function buildAgentJsonHeaders(csrfToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = typeof csrfToken === 'string' ? csrfToken.trim() : '';
  if (token) {
    headers['X-Cosmos-CSRF'] = token;
  }
  return headers;
}

export async function fetchScopedThreads(
  cardId: string,
  scopeLevel: string,
  signal: AbortSignal,
): Promise<AgentThread[]> {
  const res = await fetch(`/api/v1/chat/threads?scope_id=${encodeURIComponent(cardId)}`, {
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) return [];
  const data = (await res.json()) as Array<{ id?: string; title?: string; level?: string }>;
  if (!Array.isArray(data)) return [];
  return data
    .filter((t) => t.id)
    .map((t) => ({ id: String(t.id), title: t.title ?? 'Thread', cardId, scopeLevel: t.level ?? scopeLevel }));
}

export async function createScopedThread(
  cardId: string,
  scopeLevel: string,
  text: string,
  csrfToken?: string | null,
): Promise<AgentThread | null> {
  const title = text.trim().slice(0, 48) || 'New thread';
  const res = await fetch('/api/v1/chat/threads', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    body: JSON.stringify({
      id: `thr-${cardId}-${Date.now()}`,
      level: scopeLevel === 'Absolute' ? 'L8' : scopeLevel,
      parent_id: cardId,
      title,
      path_prefix: `/${scopeLevel.toLowerCase()}/${cardId}`,
      card_type: 'chat_thread',
    }),
  });
  if (!res.ok) return null;
  const created = (await res.json()) as { id?: string; thread_id?: string };
  const id = created.id ?? created.thread_id;
  return id ? { id, title, cardId, scopeLevel } : null;
}

export async function deleteScopedThread(
  threadId: string,
  csrfToken?: string | null,
): Promise<boolean> {
  const res = await fetch(`/api/v1/chat/threads/${encodeURIComponent(threadId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
  });
  return res.ok;
}

export async function fetchThreadMessages(
  threadId: string,
  signal?: AbortSignal,
): Promise<AgentMessage[]> {
  const res = await fetch(`/api/v1/chat/threads/${encodeURIComponent(threadId)}/messages`, {
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load messages (HTTP ${res.status})`);
  }
  const data = (await res.json()) as Array<{
    id?: string;
    role?: string;
    content?: string;
    created_at_ms?: number;
    model?: string | null;
    effort?: string | null;
  }>;
  if (!Array.isArray(data)) return [];
  return data
    .filter((m) => m.id && typeof m.content === 'string')
    .map((m) => ({
      id: String(m.id),
      role: m.role === 'assistant' || m.role === 'system' ? m.role : 'user',
      content: String(m.content),
      created_at_ms: m.created_at_ms,
      model: m.model ?? null,
      effort: m.effort ?? null,
    }));
}

export async function appendThreadMessage(
  threadId: string,
  message: {
    id?: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    model?: string | null;
    effort?: string | null;
  },
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<AgentMessage | null> {
  const res = await fetch(`/api/v1/chat/threads/${encodeURIComponent(threadId)}/messages`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify(message),
  });
  if (!res.ok) return null;
  const saved = (await res.json()) as AgentMessage;
  return saved && saved.id ? saved : null;
}

export async function fetchWorkspaceGit(signal?: AbortSignal): Promise<WorkspaceGitStatus | null> {
  const res = await fetch('/api/v1/workspace/git', {
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Partial<WorkspaceGitStatus>;
  return {
    branch: typeof data.branch === 'string' ? data.branch : '',
    diff_stat: typeof data.diff_stat === 'string' ? data.diff_stat : '',
    status: typeof data.status === 'string' ? data.status : '',
  };
}

export async function streamAgentTurn(
  threadId: string,
  payload: { message: string; model: string; effort: string; routing_mode: string; world_epoch: number },
  signal: AbortSignal,
  csrfToken?: string | null,
): Promise<{ text: string; error?: string }> {
  const sseRes = await fetch(`/api/v1/chat/sse/${encodeURIComponent(threadId)}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: JSON.stringify(payload),
  });
  if (!sseRes.ok || !sseRes.body) {
    return { text: '', error: `Agent request returned HTTP ${sseRes.status}` };
  }
  const reader = sseRes.body.getReader();
  const decoder = new TextDecoder();
  let replyText = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    const chunkText = decoder.decode(value, { stream: true });
    for (const part of chunkText.split('\n\n')) {
      if (!part.startsWith('data:')) continue;
      try {
        const event = JSON.parse(part.slice(5).trim()) as { delta?: string };
        if (event.delta) replyText += event.delta;
      } catch {
        // Ignore partial chunk
      }
    }
  }
  return { text: replyText };
}


