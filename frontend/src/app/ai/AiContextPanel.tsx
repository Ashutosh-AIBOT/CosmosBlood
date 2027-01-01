import React from 'react';

interface AiContextPanelProps {
  open: boolean;
  onToggle: () => void;
  mcp: { mode?: string; connected_clients?: number; pending_approvals?: number } | null;
}

export function AiContextPanel({ open, onToggle, mcp }: AiContextPanelProps): JSX.Element {
  const mcpMode = mcp?.mode ?? 'review';
  const mcpClients = mcp?.connected_clients ?? 0;

  return (
    <aside className={`cosmos-ai-context ${open ? '' : 'cosmos-ai-context-collapsed'}`} aria-label="AI context panel">
      <button
        type="button"
        className="cosmos-ai-context-toggle"
        onClick={onToggle}
        aria-label={open ? 'Collapse context panel' : 'Expand context panel'}
      >
        {open ? '◀' : '▶'}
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
  );
}