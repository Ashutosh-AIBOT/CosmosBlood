import React, { useState } from 'react';
import { CosmosAgentPanel, type AgentCliEntry, type AgentMcpStatus } from '../ai/CosmosAgentPanel.tsx';

interface RightContextRailProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: 'overview' | 'agent' | 'logs' | 'security' | 'power';
  onSelectTab: (tab: 'overview' | 'agent' | 'logs' | 'security' | 'power') => void;
  scopeLevel: string;
  cardTitle?: string;
  clis?: AgentCliEntry[];
  mcp?: AgentMcpStatus | null;
  worldEpoch?: number;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
  accountKey?: string;
}

const TABS: { id: 'overview' | 'agent' | 'logs' | 'security' | 'power'; label: string; icon: string }[] = [
  { id: 'overview', label: 'Tab', icon: '▤' },
  { id: 'agent', label: 'Agent', icon: '◎' },
  { id: 'logs', label: 'Logs', icon: '≡' },
  { id: 'security', label: 'Security', icon: '⛨' },
  { id: 'power', label: 'Add Power', icon: '⚡' },
];

export function RightContextRail({
  collapsed,
  onToggleCollapse,
  activeTab,
  onSelectTab,
  scopeLevel,
  cardTitle,
  clis = [],
  mcp = null,
  worldEpoch = 1,
  onOpenSettingsSection,
  accountKey,
}: RightContextRailProps): React.JSX.Element {
  const [width] = useState(320);

  return (
    <aside
      className={`cosmos-right-context-rail ${collapsed ? 'collapsed' : ''}`}
      data-testid="right-context-rail"
      style={{ width: collapsed ? 40 : width }}
    >
      <header className="cosmos-right-context-header">
        <button
          type="button"
          className="cosmos-right-context-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand context panel' : 'Collapse context panel'}
          title={collapsed ? 'Expand context panel' : 'Collapse context panel'}
        >
          {collapsed ? '▶' : '◀'}
        </button>
        {!collapsed && (
          <span className="cosmos-right-context-toggle" style={{ color: 'var(--muted)', fontSize: '10px' }}>
            Context
          </span>
        )}
      </header>
      {!collapsed && (
        <div className="cosmos-right-context-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`cosmos-right-context-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
              title={tab.label}
            >
              {tab.icon}
            </button>
          ))}
        </div>
      )}

      <div className="cosmos-right-context-content">
        {collapsed ? null : (
          <div className="cosmos-right-context-panel">
            {activeTab === 'overview' && (
              <>
                <span className="cosmos-right-context-panel-header">Project Overview & Feeds</span>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Active Tab</span>
                  <span className="cosmos-right-context-field-value">{cardTitle ?? '—'}</span>
                </div>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Card / App Type</span>
                  <span className="cosmos-right-context-field-value">DASHBOARD</span>
                </div>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Domain</span>
                  <span className="cosmos-right-context-field-value">No domain chosen</span>
                </div>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Related Project Card</span>
                  <span className="cosmos-right-context-field-value">{scopeLevel === 'L10' ? (cardTitle ?? 'Project Card') : 'Select from L9 Workspace'}</span>
                </div>
              </>
            )}
            {activeTab === 'agent' && (
              <CosmosAgentPanel
                cardId={cardTitle ?? 'active-card'}
                scopeLevel={scopeLevel}
                worldEpoch={worldEpoch}
                displayTitle="Cosmos Agent"
                clis={clis}
                mcp={mcp}
                compact
                accountKey={accountKey ?? undefined}
                onOpenSettingsSection={onOpenSettingsSection}
              />
            )}
            {activeTab === 'logs' && (
              <>
                <span className="cosmos-right-context-panel-header">Logs</span>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Last Event</span>
                  <span className="cosmos-right-context-field-value">No recent activity</span>
                </div>
              </>
            )}
            {activeTab === 'security' && (
              <>
                <span className="cosmos-right-context-panel-header">Security & Permissions</span>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Status</span>
                  <span className="cosmos-right-context-field-value">All clear</span>
                </div>
              </>
            )}
            {activeTab === 'power' && (
              <>
                <span className="cosmos-right-context-panel-header">Add Power</span>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">MCP Servers</span>
                  <span className="cosmos-right-context-field-value">0 configured</span>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {collapsed && (
        <div className="cosmos-right-context-rail-edge">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`cosmos-right-context-tab ${activeTab === tab.id ? 'active' : ''} collapsed-tab`}
              onClick={() => {
                onSelectTab(tab.id);
                onToggleCollapse();
              }}
              title={tab.label}
            >
              {tab.icon}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}