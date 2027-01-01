import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  appendThreadMessage, createScopedThread, deleteScopedThread, fetchScopedThreads,
  fetchThreadMessages, streamAgentTurn, type AgentMessage,
} from './agentClient.ts';
import { useSharedAgentStore } from './useSharedAgentStore.tsx';

export const DRAFT_KEY = '__draft__';

function pinStorageKey(accountKey: string | undefined, cardId: string): string {
  return `cosmos:agent:pins:${accountKey ?? 'owner'}:${cardId}`;
}

function readPins(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
  } catch { return new Set(); }
}

export interface UseAgentSessionArgs {
  cardId: string;
  scopeLevel: string;
  worldEpoch: number;
  accountKey?: string;
}

export function useAgentSession({ cardId, scopeLevel, worldEpoch, accountKey }: UseAgentSessionArgs) {
  const store = useSharedAgentStore();
  const {
    threads, activeThreadId, messagesByThread, selectedCli, effort, routingMode, mcpMode, csrfToken,
    setThreads, setSelectedCli, setEffort, setRoutingMode, setMcpMode,
    addThread, setActiveThread, setMessages, appendMessage, setAccountKey,
  } = store;

  const pinsKey = pinStorageKey(accountKey, cardId);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => readPins(pinsKey));
  const abortRef = useRef<AbortController | null>(null);
  const msgAbortRef = useRef<AbortController | null>(null);

  useEffect(() => { setPinnedIds(readPins(pinsKey)); }, [pinsKey]);
  useEffect(() => {
    if (accountKey && accountKey !== store.accountKey) setAccountKey(accountKey);
  }, [accountKey, store.accountKey, setAccountKey]);

  const activeThread = useMemo(() => threads.find((t) => t.id === activeThreadId) ?? null, [threads, activeThreadId]);
  const messages = activeThreadId ? (messagesByThread[activeThreadId] ?? []) : (messagesByThread[DRAFT_KEY] ?? []);
  const { tokenEstimate, contextPercent } = useMemo(() => {
    const chars = messages.reduce((sum, m) => sum + m.content.length, 0);
    return { tokenEstimate: Math.round(chars / 4), contextPercent: Math.min(100, Math.round((chars / 24000) * 100)) };
  }, [messages]);

  const loadMessages = useCallback((threadId: string, signal?: AbortSignal) => {
    msgAbortRef.current?.abort();
    const ctrl = signal ? null : new AbortController();
    if (ctrl) msgAbortRef.current = ctrl;
    const activeSignal = signal ?? ctrl?.signal;
    void fetchThreadMessages(threadId, activeSignal)
      .then((persisted) => { if (!activeSignal?.aborted) setMessages(threadId, persisted); })
      .catch((err: unknown) => {
        if (!activeSignal?.aborted) setError(err instanceof Error ? err.message : 'Failed to load messages.');
      });
  }, [setMessages]);

  useEffect(() => {
    abortRef.current?.abort();
    msgAbortRef.current?.abort();
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    void fetchScopedThreads(cardId, scopeLevel, controller.signal)
      .then((fetched) => {
        if (controller.signal.aborted) return;
        setThreads(fetched);
        if (fetched.length > 0) { setActiveThread(fetched[0].id); loadMessages(fetched[0].id, controller.signal); }
        else setActiveThread(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted && err instanceof Error) setError(err.message);
      });
    return () => { controller.abort(); msgAbortRef.current?.abort(); };
  }, [cardId, scopeLevel, worldEpoch, setThreads, setActiveThread, loadMessages]);

  const handleSelectThread = useCallback((id: string) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setActiveThread(id);
    setError(null);
    loadMessages(id);
  }, [setActiveThread, loadMessages]);

  const handleNewThread = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    msgAbortRef.current?.abort();
    setBusy(false);
    setActiveThread(null);
    setMessages(DRAFT_KEY, []);
    setDraft('');
    setError(null);
  }, [setActiveThread, setMessages]);

  const handleTogglePin = useCallback((id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { window.localStorage.setItem(pinsKey, JSON.stringify(Array.from(next))); } catch { /* ignore */ }
      return next;
    });
  }, [pinsKey]);

  const handleDeleteThread = useCallback(async (id: string) => {
    const ok = await deleteScopedThread(id, csrfToken).catch(() => false);
    if (!ok) { setError('Failed to delete thread on server.'); return; }
    setThreads(threads.filter((t) => t.id !== id));
    if (activeThreadId === id) {
      abortRef.current?.abort();
      abortRef.current = null;
      msgAbortRef.current?.abort();
      setBusy(false);
      setActiveThread(null);
      setMessages(DRAFT_KEY, []);
    }
  }, [threads, activeThreadId, csrfToken, setThreads, setActiveThread, setMessages]);

  const handleRenameThread = useCallback(() => {
    if (!activeThread) return;
    const next = window.prompt('Rename thread', activeThread.title)?.trim();
    if (next) setThreads(threads.map((t) => (t.id === activeThread.id ? { ...t, title: next } : t)));
  }, [activeThread, threads, setThreads]);

  const handleForkThread = useCallback(async (upToMessageId?: string) => {
    if (!activeThread) return;
    const cutIdx = upToMessageId ? messages.findIndex((m) => m.id === upToMessageId) : -1;
    const slice = cutIdx >= 0 ? messages.slice(0, cutIdx + 1) : [...messages];
    const forked = await createScopedThread(cardId, scopeLevel, `Fork: ${activeThread.title}`, csrfToken);
    if (!forked) { setError('Failed to fork thread.'); return; }
    for (const m of slice) {
      const saved = await appendThreadMessage(forked.id, { id: m.id, role: m.role, content: m.content, model: m.model, effort: m.effort }, csrfToken).catch(() => null);
      if (!saved) { setError('Fork created, but failed to persist all messages.'); break; }
    }
    addThread(forked); setMessages(forked.id, slice); setActiveThread(forked.id);
  }, [activeThread, cardId, scopeLevel, csrfToken, addThread, setMessages, messages, setActiveThread]);

  const handleSaveTranscript = useCallback(() => {
    if (!activeThread || messages.length === 0) return;
    const md = messages.map((m) => `### ${m.role}\n\n${m.content}`).join('\n\n---\n\n');
    void navigator.clipboard?.writeText(md).catch((err) => console.warn('[cosmos-ai] clipboard copy failed', err));
  }, [activeThread, messages]);

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setDraft(''); setError(null); setBusy(true);
    const userMsg: AgentMessage = { id: `u-${Date.now()}`, role: 'user', content: text, created_at_ms: Date.now(), model: selectedCli, effort };
    appendMessage(activeThreadId ?? DRAFT_KEY, userMsg);
    try {
      let threadId = activeThreadId;
      if (!threadId) {
        const created = await createScopedThread(cardId, scopeLevel, text, csrfToken);
        if (controller.signal.aborted) return;
        if (created) {
          threadId = created.id;
          setMessages(threadId, [...(messagesByThread[DRAFT_KEY] ?? []), userMsg]);
          setMessages(DRAFT_KEY, []); setActiveThread(created.id); addThread(created);
        }
      }
      if (!threadId) {
        appendMessage(DRAFT_KEY, { id: `a-${Date.now()}`, role: 'assistant', content: `Scoped turn queued (${scopeLevel} · ${selectedCli} · ${effort} · ${routingMode}).`, created_at_ms: Date.now(), model: selectedCli, effort });
        return;
      }
      const savedUser = await appendThreadMessage(threadId, { id: userMsg.id, role: 'user', content: text, model: selectedCli, effort }, csrfToken, controller.signal);
      if (controller.signal.aborted) return;
      if (!savedUser) setError('Warning: user message was not persisted to server.');
      const result = await streamAgentTurn(threadId, { message: text, model: selectedCli, effort, routing_mode: routingMode, world_epoch: worldEpoch }, controller.signal, csrfToken);
      if (controller.signal.aborted) return;
      if (result.error) { setError(result.error); return; }
      const assistantMsg: AgentMessage = { id: `a-${Date.now()}`, role: 'assistant', content: result.text || `Turn checkpointed (${scopeLevel}).`, created_at_ms: Date.now(), model: selectedCli, effort };
      appendMessage(threadId, assistantMsg);
      const savedReply = await appendThreadMessage(threadId, { id: assistantMsg.id, role: 'assistant', content: assistantMsg.content, model: selectedCli, effort }, csrfToken, controller.signal);
      if (!savedReply && !controller.signal.aborted) setError('Warning: assistant reply was not persisted to server.');
    } catch {
      if (!controller.signal.aborted) setError('Unable to reach agent stream. Retry when server is ready.');
    } finally {
      if (abortRef.current === controller) setBusy(false);
    }
  }, [draft, busy, activeThreadId, cardId, scopeLevel, worldEpoch, selectedCli, effort, routingMode, csrfToken, messagesByThread, setMessages, appendMessage, setActiveThread, addThread]);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    setBusy(false);
  }, []);

  return {
    threads, activeThreadId, activeThread, messages, selectedCli, effort, routingMode, mcpMode, csrfToken,
    draft, busy, error, pinnedIds, tokenEstimate, contextPercent,
    setDraft, setSelectedCli, setEffort, setRoutingMode, setMcpMode,
    handleSelectThread, handleNewThread, handleTogglePin, handleDeleteThread,
    handleRenameThread, handleForkThread, handleSaveTranscript, handleSend, handleStop,
  };
}
