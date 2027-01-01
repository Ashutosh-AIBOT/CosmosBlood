export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface AgentThread {
  id: string;
  title: string;
  cardId: string;
  scopeLevel: string;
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
): Promise<AgentThread | null> {
  const res = await fetch('/api/v1/chat/threads', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: `thr-${cardId}-${Date.now()}`,
      level: scopeLevel === 'Absolute' ? 'L8' : scopeLevel,
      parent_id: cardId,
      title: text.slice(0, 48),
      path_prefix: `/${scopeLevel.toLowerCase()}/${cardId}`,
      card_type: 'chat_thread',
    }),
  });
  if (!res.ok) return null;
  const created = (await res.json()) as { id?: string; thread_id?: string };
  const id = created.id ?? created.thread_id;
  return id ? { id, title: text.slice(0, 48), cardId, scopeLevel } : null;
}

export async function streamAgentTurn(
  threadId: string,
  payload: { message: string; model: string; effort: string; routing_mode: string; world_epoch: number },
  signal: AbortSignal,
): Promise<{ text: string; error?: string }> {
  const sseRes = await fetch(`/api/v1/chat/sse/${encodeURIComponent(threadId)}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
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
