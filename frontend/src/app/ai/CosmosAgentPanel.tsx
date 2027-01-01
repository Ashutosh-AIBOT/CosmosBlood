import React, { useEffect, useMemo, useRef, useCallback, useState } from 'react';
import {
  createScopedThread,
  fetchScopedThreads,
  streamAgentTurn,
  type AgentMessage,
  type AgentThread,
} from './agentClient.ts';
import { useSharedAgentStore } from './useSharedAgentStore.tsx';
import './cosmosAgentPanel.css';

export interface AgentCliEntry {
  id: string;
  binary: string;
  min_version: string;
  installed?: boolean;
}

export interface AgentMcpStatus {
  mode?: string;
  connected_clients?: number;
  pending_approvals?: number;
}

export interface CosmosAgentPanelProps {
  cardId: string;
  scopeLevel: string;
  worldEpoch: number;
  displayTitle: string;
  clis: AgentCliEntry[];
  mcp: AgentMcpStatus | null;
  compact?: boolean;
  accountKey?: string;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

type ContextTab = 'mcp' | 'git' | 'artifacts' | 'tools';

const STARTERS = [
  'Explain how this codebase works',
  'Create a scoped task plan for this card',
  'Audit permissions and MCP approvals',
  'Summarize active workspace status',
];

/** Unified Agent Workspace used identically in AI Mode and inside every L1-L10 card. */
export function CosmosAgentPanel({
  cardId,
  scopeLevel,
  worldEpoch,
  displayTitle,
  clis,
  mcp,
  compact = false,
  accountKey,
  onOpenSettingsSection,
}: CosmosAgentPanelProps): React.JSX.Element {
  const store = useSharedAgentStore();
  const {
    threads,
    activeThreadId,
    messagesByThread,
    selectedCli,
    effort,
    routingMode,
    mcpMode,
    setThreads,
    setSelectedCli,
    setEffort,
    setRoutingMode,
    setAccountAccent,
    setMcpMode,
    addThread,
    setActiveThread,
    setMessages,
    appendMessage,
    updateMessage,
    setAccountKey,
  } = store;

  const [sidebarOpen, setSidebarOpen] = useState(!compact);
  const [contextOpen, setContextOpen] = useState(!compact);
  const [contextTab, setContextTab] = useState<ContextTab>('mcp');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const ACCENT_COLORS = ['neutral', 'clay', 'blue', 'moss', 'amber', 'coral'] as const;

  useEffect(() => {
    if (accountKey && accountKey !== store.accountKey) {
      setAccountKey(accountKey);
    }
  }, [accountKey, store.accountKey, setAccountKey]);

  const installedCount = useMemo(() => clis.filter((c) => c.installed).length, [clis]);
  const filteredThreads = useMemo(
    () => threads.filter((t) => t.title.toLowerCase().includes(search.toLowerCase())),
    [threads, search],
  );

  const messages = activeThreadId ? (messagesByThread[activeThreadId] ?? []) : [];

  useEffect(() => {
    abortRef.current?.abort();
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    void fetchScopedThreads(cardId, scopeLevel, controller.signal)
      .then((fetchedThreads) => {
        if (fetchedThreads.length > 0) {
          setThreads(fetchedThreads);
          setActiveThread(fetchedThreads[0].id);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [cardId, scopeLevel, worldEpoch, setThreads, setActiveThread]);

  const handleNewThread = useCallback(() => {
    abortRef.current?.abort();
    setActiveThread(null);
    setDraft('');
    setError(null);
  }, [setActiveThread, setDraft, setError]);

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    setError(null);
    setBusy(true);

    const userMsg: AgentMessage = { id: `u-${Date.now()}`, role: 'user', content: text };
    appendMessage(activeThreadId ?? 'pending', userMsg);

    try {
      let threadId = activeThreadId;
      if (!threadId) {
        const created = await createScopedThread(cardId, scopeLevel, text);
        if (created) {
          threadId = created.id;
          setActiveThread(created.id);
          addThread(created);
        }
      }
      if (!threadId) {
        appendMessage(activeThreadId ?? 'pending', {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: `Scoped turn queued (${scopeLevel} · ${selectedCli} · ${effort} · ${routingMode}).`,
        });
        setBusy(false);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      const result = await streamAgentTurn(
        threadId,
        { message: text, model: selectedCli, effort, routing_mode: routingMode, world_epoch: worldEpoch },
        controller.signal,
      );
      if (result.error) {
        setError(result.error);
        setBusy(false);
        return;
      }
      appendMessage(threadId, {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.text || `Turn checkpointed (${scopeLevel}).`,
      });
    } catch {
      setError('Unable to reach agent stream. Retry when server is ready.');
    } finally {
      setBusy(false);
    }
  }, [draft, busy, activeThreadId, cardId, scopeLevel, worldEpoch, selectedCli, effort, routingMode, store, appendMessage, setActiveThread, addThread, setError, setBusy]);

  return (
    <section className={`cosmos-aw-shell${compact ? ' is-compact' : ''}`} aria-label={`Cosmos Agent — ${displayTitle}`} data-testid="cosmos-agent-workspace">
      {sidebarOpen ? (
        <aside className="cosmos-aw-sidebar">
          <div className="cosmos-aw-pane-head">
            <span>{displayTitle}</span>
            <button type="button" className="cosmos-aw-icon-btn" onClick={() => setSidebarOpen(false)} title="Collapse threads">◀</button>
          </div>
          <button type="button" className="cosmos-aw-new-btn" onClick={handleNewThread}>+ New thread</button>
          <input className="cosmos-aw-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search threads…" aria-label="Search threads" />
          <div className="cosmos-aw-list-label">Scoped Threads ({filteredThreads.length})</div>
          <div className="cosmos-aw-thread-list">
            {filteredThreads.map((t) => (
              <button key={t.id} type="button" className={`cosmos-aw-thread${t.id === activeThreadId ? ' is-active' : ''}`} onClick={() => setActiveThread(t.id)}>{t.title}</button>
            ))}
            {filteredThreads.length === 0 && <p className="cosmos-aw-muted">No threads for {scopeLevel} yet.</p>}
          </div>
        </aside>
      ) : (
        <button type="button" className="cosmos-aw-edge-toggle" onClick={() => setSidebarOpen(true)} title="Expand threads">▶</button>
      )}

      <div className="cosmos-aw-center">
        <header className="cosmos-aw-head">
          <span className="cosmos-aw-scope-pill">{scopeLevel} · {cardId}</span>
          <span className="cosmos-aw-muted">{installedCount}/{clis.length} CLIs ready · epoch {worldEpoch}</span>
        </header>
        <div className="cosmos-aw-stream">
          {messages.length === 0 ? (
            <div className="cosmos-aw-welcome">
              <h1>What should we work on?</h1>
              <p className="cosmos-aw-muted">Scoped Cosmos Agent inside <strong>{displayTitle}</strong> ({scopeLevel}).</p>
              <div className="cosmos-aw-starters">
                {STARTERS.map((s) => <button key={s} type="button" className="cosmos-aw-starter" onClick={() => setDraft(s)}>{s}</button>)}
              </div>
            </div>
          ) : messages.map((m) => (
            <article key={m.id} className={`cosmos-aw-msg is-${m.role}`}>
              <span className="cosmos-aw-msg-role">{m.role === 'user' ? 'You' : 'Cosmos Agent'}</span>
              <p>{m.content}</p>
            </article>
          ))}
          {error && <div className="cosmos-aw-error" role="alert">{error}</div>}
        </div>
        <div className="cosmos-aw-composer">
          <div className="cosmos-aw-chips">
            <select className="cosmos-aw-select" value={selectedCli} onChange={(e) => setSelectedCli(e.target.value)} aria-label="Model CLI">
              <option value="auto">Model: Auto</option>
              {clis.map((c) => <option key={c.id} value={c.id}>{c.id}{c.installed ? '' : ' (missing)'}</option>)}
            </select>
            <select className="cosmos-aw-select" value={effort} onChange={(e) => setEffort(e.target.value as 'low' | 'medium' | 'high')} aria-label="Effort">
              <option value="low">Effort: Low</option>
              <option value="medium">Effort: Medium</option>
              <option value="high">Effort: High</option>
            </select>
            <select className="cosmos-aw-select" value={routingMode} onChange={(e) => setRoutingMode(e.target.value as 'Auto' | 'Pinned')} aria-label="Routing mode">
              <option value="Auto">Mode: Auto</option>
              <option value="Pinned">Mode: Pinned</option>
            </select>
            <select className="cosmos-aw-select" value={store.accountAccent} onChange={(e) => setAccountAccent(e.target.value as typeof ACCENT_COLORS[number])} aria-label="Account accent">
              {ACCENT_COLORS.map((c) => <option key={c} value={c}>Account: {c}</option>)}
            </select>
          </div>
          <textarea
            className="cosmos-aw-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void handleSend(); } }}
            placeholder="Describe a task for Cosmos Agent…"
            rows={2}
          />
          <div className="cosmos-aw-actions">
            <span className="cosmos-aw-muted">MCP: {mcpMode} ({mcp?.pending_approvals ?? 0} pending)</span>
            <button type="button" className="cosmos-aw-send" disabled={!draft.trim() || busy} onClick={() => void handleSend()}>{busy ? 'Sending…' : 'Send'}</button>
          </div>
        </div>
      </div>

      {contextOpen ? (
        <aside className="cosmos-aw-context">
          <div className="cosmos-aw-pane-head">
            <span>Context</span>
            <button type="button" className="cosmos-aw-icon-btn" onClick={() => setContextOpen(false)} title="Collapse context">▶</button>
          </div>
          <div className="cosmos-aw-tabs">
            {(['mcp', 'git', 'artifacts', 'tools'] as ContextTab[]).map((t) => (
              <button key={t} type="button" className={`cosmos-aw-tab${contextTab === t ? ' is-active' : ''}`} onClick={() => setContextTab(t)}>{t.toUpperCase()}</button>
            ))}
          </div>
          <div className="cosmos-aw-context-body">
            {contextTab === 'mcp' && (
              <>
                <div className="cosmos-aw-kv"><span>External MCP</span><strong>{mcpMode}</strong></div>
                <div className="cosmos-aw-kv"><span>Clients</span><strong>{mcp?.connected_clients ?? 0}</strong></div>
                <div className="cosmos-aw-kv"><span>Pending</span><strong>{mcp?.pending_approvals ?? 0}</strong></div>
                <button type="button" className="cosmos-aw-btn" onClick={() => setMcpMode((m) => (m === 'view' ? 'use' : 'view'))}>Switch to {mcpMode === 'view' ? 'use' : 'view'}</button>
                {onOpenSettingsSection && <button type="button" className="cosmos-aw-btn" onClick={() => onOpenSettingsSection('mcp-servers')}>Open MCP Settings →</button>}
              </>
            )}
            {contextTab === 'git' && <p className="cosmos-aw-muted">Scoped repository status ready.</p>}
            {contextTab === 'artifacts' && <p className="cosmos-aw-muted">Code blocks & diffs appear here.</p>}
            {contextTab === 'tools' && (
              <div className="cosmos-aw-cli-list">
                {clis.map((c) => <div key={c.id} className="cosmos-aw-kv"><span>{c.id}</span><strong>{c.installed ? 'Ready' : 'Missing'}</strong></div>)}
                {onOpenSettingsSection && <button type="button" className="cosmos-aw-btn" onClick={() => onOpenSettingsSection('ai-accounts')}>Manage AI Accounts →</button>}
              </div>
            )}
          </div>
        </aside>
      ) : (
        <button type="button" className="cosmos-aw-edge-toggle" onClick={() => setContextOpen(true)} title="Expand context">◀</button>
      )}
    </section>
  );
}
