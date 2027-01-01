import React, { useMemo } from 'react';
import type { AgentCliEntry, AgentMcpStatus } from '../../CosmosAgentPanel.tsx';
import './context.css';

export interface ContextToolProps {
  mcpMode: 'view' | 'use';
  onToggleMcpMode: () => void;
  mcp: AgentMcpStatus | null;
  clis: AgentCliEntry[];
  worldEpoch: number;
  contextPercent: number;
  tokenEstimate: number;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

export function ContextTool({
  mcpMode,
  onToggleMcpMode,
  mcp,
  clis,
  worldEpoch,
  contextPercent,
  tokenEstimate,
  onOpenSettingsSection,
}: ContextToolProps): React.JSX.Element {
  const readyCount = useMemo(() => clis.filter((c) => c.installed).length, [clis]);

  return (
    <div className="cosmos-tool-context">
      <div className="cosmos-tool-context-card">
        <span className="cosmos-tool-context-title">External MCP</span>
        <div className="cosmos-aw-kv">
          <span>Mode</span>
          <strong className="cosmos-aw-pill-inline">{mcpMode}</strong>
        </div>
        <div className="cosmos-aw-kv">
          <span>Connected clients</span>
          <strong>{mcp?.connected_clients ?? 0}</strong>
        </div>
        <div className="cosmos-aw-kv">
          <span>Pending approvals</span>
          <strong className={(mcp?.pending_approvals ?? 0) > 0 ? 'cosmos-tool-context-warn' : ''}>
            {mcp?.pending_approvals ?? 0}
          </strong>
        </div>
        <button type="button" className="cosmos-tool-context-btn" onClick={onToggleMcpMode}>
          Switch to {mcpMode === 'view' ? 'use' : 'view'}
        </button>
        {onOpenSettingsSection && (
          <button
            type="button"
            className="cosmos-tool-context-btn"
            onClick={() => onOpenSettingsSection('mcp-servers')}
          >
            Open MCP Settings →
          </button>
        )}
      </div>

      <div className="cosmos-tool-context-card">
        <span className="cosmos-tool-context-title">Context &amp; Epoch</span>
        <div className="cosmos-aw-kv">
          <span>World epoch</span>
          <strong className="cosmos-aw-mono">{worldEpoch}</strong>
        </div>
        <div className="cosmos-aw-kv">
          <span>Approx. tokens</span>
          <strong className="cosmos-aw-mono">{tokenEstimate.toLocaleString()}</strong>
        </div>
        <div className="cosmos-aw-kv">
          <span>Window usage</span>
          <strong className="cosmos-aw-mono">{contextPercent}%</strong>
        </div>
      </div>

      <div className="cosmos-tool-context-card">
        <div className="cosmos-aw-kv">
          <span className="cosmos-tool-context-title">CLIs ({clis.length})</span>
          <strong>{readyCount}/{clis.length} ready</strong>
        </div>
        {clis.map((c) => (
          <div key={c.id} className="cosmos-tool-context-cli-row">
            <span className="cosmos-tool-context-cli-name">
              <span className={`cosmos-aw-dot${c.installed ? ' is-ready' : ''}`} />
              {c.id}
            </span>
            <span className={`cosmos-tool-context-cli-state${c.installed ? ' is-ready' : ''}`}>
              {c.installed ? 'Ready' : 'Missing'}
            </span>
          </div>
        ))}
        {onOpenSettingsSection && (
          <button
            type="button"
            className="cosmos-tool-context-btn"
            onClick={() => onOpenSettingsSection('ai-accounts')}
          >
            Manage AI Accounts →
          </button>
        )}
      </div>
    </div>
  );
}
