import React, { useState } from 'react';

interface CliEntry {
  id: string;
  binary: string;
  min_version: string;
  installed?: boolean;
}

interface McpStatus {
  mode?: string;
  connected_clients?: number;
  pending_approvals?: number;
}

interface AiModeShellProps {
  clis: CliEntry[];
  mcp: McpStatus | null;
  onSend: (text: string) => void;
}

const STARTERS = [
  'Explain how this codebase works',
  'Generate a test suite for the auth module',
  'Refactor the CSS token system',
  'Summarize the open MCP approvals',
];

export function AiModeShell({ clis, mcp, onSend }: AiModeShellProps): JSX.Element {
  const [draft, setDraft] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [contextOpen, setContextOpen] = useState(true);
  const [model, setModel] = useState<string>('auto');
  const [effort, setEffort] = useState<string>('medium');
  const [xomniMode, setXomniMode] = useState<'Normal' | 'Code' | 'System'>('Normal');
  const [account, setAccount] = useState<string>('default');

  const installed = clis.filter((c) => c.installed).length;
  const mcpMode = mcp?.mode ?? 'review';
  const mcpClients = mcp?.connected_clients ?? 0;

  return (
    <section className="cosmos-ai-shell" aria-label="AI Chat Mode">
      <div className="cosmos-ai-sidebar" data-open={sidebarOpen}>
        <button
          type="button"
          className="cosmos-ai-sidebar-toggle"
          onClick={() => setSidebarOpen((s) => !s)}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? '◀' : '▶'}
        </button>
        <nav className="cosmos-ai-nav">
          <h2>Threads</h2>
          <button type="button" className="cosmos-ai-btn-primary" onClick={() => setDraft('')}>
            + New thread
          </button>
          <div className="cosmos-ai-search">
            <input
              type="text"
              placeholder="Search threads…"
              className="cosmos-ai-input"
              autoComplete="off"
            />
          </div>
          <h3 className="cosmos-ai-subhead">Pinned</h3>
          <ul className="cosmos-ai-list">
            <li>Project: CosmosBlood auth</li>
            <li>Project: Settings hub</li>
          </ul>
          <h3 className="cosmos-ai-subhead">All threads</h3>
          <ul className="cosmos-ai-list">
            <li>Session 001 — Register flow</li>
            <li>Session 002 — OAuth setup</li>
          </ul>
        </nav>
      </div>
      <main className="cosmos-ai-main">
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
            <select value={model} onChange={(e) => setModel(e.target.value)} className="cosmos-ai-select">
              <option>auto</option>
              <option>opus-4</option>
              <option>sonnet-4</option>
              <option>haiku-3</option>
            </select>
            <span>Effort</span>
            <select value={effort} onChange={(e) => setEffort(e.target.value)} className="cosmos-ai-select">
              <option>low</option>
              <option>medium</option>
              <option>high</option>
            </select>
            <span>Mode</span>
            <select value={xomniMode} onChange={(e) => setXomniMode(e.target.value as any)} className="cosmos-ai-select">
              <option>Normal</option>
              <option>Code</option>
              <option>System</option>
            </select>
            <span>Account</span>
            <select value={account} onChange={(e) => setAccount(e.target.value)} className="cosmos-ai-select">
              <option>default</option>
            </select>
          </label>
          <textarea
            className="cosmos-ai-composer-text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Describe a task…"
            rows="4"
          />
          <div className="cosmos-ai-composer-actions">
            <span className="cosmos-ai-muted">
              {installed}/{clis.length} CLIs detected · MCP: {mcpMode} ({mcpClients} clients)
            </span>
            <button
              type="button"
              className="cosmos-ai-btn-primary"
              disabled={!draft.trim()}
              onClick={() => { onSend(draft); setDraft(''); }}
            >
              Send
            </button>
          </div>
        </div>
      </main>
      <aside className="cosmos-ai-context" data-open={contextOpen}>
        <button
          type="button"
          className="cosmos-ai-context-toggle"
          onClick={() => setContextOpen((s) => !s)}
          aria-label={contextOpen ? 'Collapse context panel' : 'Expand context panel'}
        >
          {contextOpen ? '◀' : '▶'}
        </button>
        <div className="cosmos-ai-context-body">
          <h2>Context</h2>
          <div className="cosmos-ai-mcp-card">
            <strong>External Agent MCP</strong>
            <span className={`cosmos-ai-badge ${mcpMode}`}>{mcpMode}</span>
            <p className="cosmos-ai-muted">
              {mcpClients} connected clients · {mcp?.pending_approvals ?? 0} pending approvals
            </p>
          </div>
          <div className="cosmos-ai-mcp-card">
            <strong>Git</strong>
            <span className="cosmos-ai-badge ok">clean</span>
            <p className="cosmos-ai-muted">branch: day/2027-01-01</p>
          </div>
        </div>
      </aside>
    </section>
  );
}