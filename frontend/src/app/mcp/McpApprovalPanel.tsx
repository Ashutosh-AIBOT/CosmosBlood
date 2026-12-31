import React from 'react';

export interface McpApprovalItem {
  id: string;
  toolName: string;
  target: string;
  status: 'pending' | 'approved' | 'denied';
}

interface Props {
  items: McpApprovalItem[];
  onDecide: (id: string, action: 'approve' | 'deny') => void;
}

export function McpApprovalPanel(props: Props): React.JSX.Element {
  const { items, onDecide } = props;
  const pending = items.filter((i) => i.status === 'pending');
  return (
    <section className="cosmos-card cosmos-stack" aria-label="MCP approval queue">
      <div className="cosmos-row">
        <h2>MCP approvals</h2>
        <span className="cosmos-badge">{pending.length} pending</span>
      </div>
      {items.length === 0 ? (
        <p className="cosmos-muted">No approval requests.</p>
      ) : (
        <div className="cosmos-list">
          {items.map((item) => (
            <div key={item.id} className="cosmos-row cosmos-card">
              <div>
                <strong>{item.toolName}</strong>
                <div className="cosmos-muted">{item.target}</div>
              </div>
              <div className="cosmos-nav">
                <span className="cosmos-badge">{item.status}</span>
                {item.status === 'pending' && (
                  <>
                    <button type="button" className="cosmos-btn-secondary" onClick={() => onDecide(item.id, 'deny')}>Deny</button>
                    <button type="button" className="cosmos-btn-primary" onClick={() => onDecide(item.id, 'approve')}>Allow once</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
