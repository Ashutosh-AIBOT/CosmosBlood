import React from 'react';

interface McpStatus {
  mode?: string;
  connected_clients?: number;
  pending_approvals?: number;
}

interface McpServersPanelProps {
  mcp: McpStatus | null;
  onModeChange: (value: string) => void;
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
  onRevoke: () => void;
  pendingApprovals: readonly { id: string; tool: string; target: string }[];
}

export function McpServersPanel({
  mcp,
  onModeChange,
  onApprove,
  onDeny,
  onRevoke,
  pendingApprovals,
}: McpServersPanelProps): React.JSX.Element {
  const mode = mcp?.mode ?? 'review';
  const clients = mcp?.connected_clients ?? 0;

  return (
    <section className="cosmos-card cosmos-stack" aria-label="MCP servers">
      <div className="cosmos-row">
        <h2>MCP servers</h2>
        <span className="cosmos-badge">{clients} connected clients</span>
      </div>
      <p className="cosmos-muted">
        External Agent MCP Control — view/use mode, scoped tokens, and approval queue.
      </p>
      <label className="cosmos-stack">
        <span className="cosmos-muted">Default approval mode</span>
        <select
          className="cosmos-select"
          value={mode}
          onChange={(e) => onModeChange(e.target.value)}
        >
          <option value="review">Review</option>
          <option value="auto">Auto</option>
          <option value="yolo">Yolo</option>
        </select>
      </label>
      <div className="cosmos-row">
        <button type="button" className="cosmos-btn-secondary" onClick={onRevoke}>
          Revoke scoped token
        </button>
      </div>
      <h3 className="cosmos-muted">Pending approvals</h3>
      {pendingApprovals.length === 0 ? (
        <p className="cosmos-muted">No pending approvals.</p>
      ) : (
        <div className="cosmos-list">
          {pendingApprovals.map((a) => (
            <div key={a.id} className="cosmos-row cosmos-card cosmos-palette-item">
              <div>
                <strong>{a.tool}</strong>
                <p className="cosmos-muted">{a.target}</p>
              </div>
              <div className="cosmos-stack">
                <button
                  type="button"
                  className="cosmos-btn-secondary"
                  onClick={() => onApprove(a.id)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="cosmos-btn-secondary"
                  onClick={() => onDeny(a.id)}
                >
                  Deny
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}