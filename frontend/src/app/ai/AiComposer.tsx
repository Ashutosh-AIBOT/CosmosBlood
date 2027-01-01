import React, { useState } from 'react';

interface AiComposerProps {
  clis: { id: string; binary: string; min_version: string; installed?: boolean }[];
  mcp: { mode?: string; connected_clients?: number; pending_approvals?: number } | null;
  onSend: (text: string) => void;
  onModelChange: (value: string) => void;
  onEffortChange: (value: string) => void;
  onModeChange: (value: string) => void;
  onAccountChange: (value: string) => void;
}

const STARTERS = [
  'Explain how this codebase works',
  'Generate a test suite for the auth module',
  'Refactor the CSS token system',
  'Summarize the open MCP approvals',
];

export function AiComposer({
  clis,
  mcp,
  onSend,
  onModelChange,
  onEffortChange,
  onModeChange,
  onAccountChange,
}: AiComposerProps): JSX.Element {
  const [draft, setDraft] = useState('');
  const [model, setModel] = useState<string>('auto');
  const [effort, setEffort] = useState<string>('medium');
  const [cardMode, setCardMode] = useState<'Normal' | 'Code' | 'System'>('Normal');
  const [account, setAccount] = useState<string>('default');

  const installed = clis.filter((c) => c.installed).length;
  const mcpMode = mcp?.mode ?? 'review';
  const mcpClients = mcp?.connected_clients ?? 0;

  return (
    <main className="cosmos-ai-main" aria-label="AI chat">
      <div className="cosmos-ai-welcome">
        <h1>What should we work on?</h1>
        <p className="cosmos-ai-muted">Pick a starter or type your own prompt below.</p>
        <div className="cosmos-ai-starters">
          {STARTERS.map((s) => (
            <button key={s} type="button" className="cosmos-ai-starter" onClick={() => setDraft(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="cosmos-ai-composer">
        <label className="cosmos-ai-picker-row">
          <span>Model</span>
          <select value={model} onChange={(e) => { setModel(e.target.value); onModelChange(e.target.value); }} className="cosmos-ai-select">
            <option>auto</option>
            <option>opus-4</option>
            <option>sonnet-4</option>
            <option>haiku-3</option>
          </select>
          <span>Effort</span>
          <select value={effort} onChange={(e) => { setEffort(e.target.value); onEffortChange(e.target.value); }} className="cosmos-ai-select">
            <option>low</option>
            <option>medium</option>
            <option>high</option>
          </select>
          <span>Mode</span>
          <select value={cardMode} onChange={(e) => { setCardMode(e.target.value as any); onModeChange(e.target.value); }} className="cosmos-ai-select">
            <option>Normal</option>
            <option>Code</option>
            <option>System</option>
          </select>
          <span>Account</span>
          <select value={account} onChange={(e) => { setAccount(e.target.value); onAccountChange(e.target.value); }} className="cosmos-ai-select">
            <option>default</option>
          </select>
        </label>
        <textarea className="cosmos-ai-composer-text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Describe a task…" rows="4" />
        <div className="cosmos-ai-composer-actions">
          <span className="cosmos-ai-muted">
            {installed}/{clis.length} CLIs detected · MCP: {mcpMode} ({mcpClients} clients)
          </span>
          <button type="button" className="cosmos-ai-btn-send" disabled={!draft.trim()} onClick={() => { onSend(draft); setDraft(''); }}>
            Send
          </button>
        </div>
      </div>
    </main>
  );
}