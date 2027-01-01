import React, { useMemo } from 'react';
import type { AgentCliEntry } from '../CosmosAgentPanel.tsx';

export interface AgentCliDiscoveryStripProps {
  clis: AgentCliEntry[];
  onManage?: () => void;
  onDismiss: () => void;
}

export function AgentCliDiscoveryStrip({
  clis,
  onManage,
  onDismiss,
}: AgentCliDiscoveryStripProps): React.JSX.Element {
  const installed = useMemo(() => clis.filter((c) => c.installed), [clis]);

  return (
    <div className="cosmos-aw-cli-strip" role="region" aria-label="Ready on this computer">
      <div className="cosmos-aw-cli-strip-left">
        <span className="cosmos-aw-cli-strip-label">Ready on this computer</span>
        {installed.length > 0 ? (
          installed.map((cli) => (
            <span key={cli.id} className="cosmos-aw-cli-chip">
              <span className="cosmos-aw-dot is-ready" aria-hidden="true" />
              {cli.id}
            </span>
          ))
        ) : (
          <span className="cosmos-aw-muted">No local CLIs detected yet</span>
        )}
      </div>

      <div className="cosmos-aw-cli-strip-ops">
        {onManage && (
          <button type="button" className="cosmos-aw-link-btn" onClick={onManage}>
            Manage
          </button>
        )}
        <button
          type="button"
          className="cosmos-aw-dismiss-btn"
          onClick={onDismiss}
          title="Dismiss"
          aria-label="Dismiss CLI discovery strip"
        >
          ×
        </button>
      </div>
    </div>
  );
}
