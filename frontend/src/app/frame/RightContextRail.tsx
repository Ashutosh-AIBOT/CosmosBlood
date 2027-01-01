import React, { useState } from 'react';

interface RightContextRailProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: 'overview' | 'agent' | 'logs' | 'security' | 'power';
  onSelectTab: (tab: 'overview' | 'agent' | 'logs' | 'security' | 'power') => void;
  scopeLevel: string;
  cardTitle?: string;
  mcpStatus?: { mode?: string; pendingApprovals?: number; connectedClients?: number };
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
  mcpStatus,
}: RightContextRailProps): JSX.Element {
  const [resizing, setResizing] = useState(false);
  const [width, setWidth] = useState(320);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setResizing(true);
  };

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
                  <span className="cosmos-right-context-field-value">Profile Home / none</span>
                </div>
              </>
            )}
            {activeTab === 'agent' && (
              <>
                <span className="cosmos-right-context-panel-header">Current Agent</span>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Scope Level</span>
                  <span className="cosmos-right-context-field-value">{scopeLevel}</span>
                </div>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">MCP Mode</span>
                  <span className="cosmos-right-context-field-value">{mcpStatus?.mode ?? 'review'}</span>
                </div>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Connected Clients</span>
                  <span className="cosmos-right-context-field-value">{String(mcpStatus?.connectedClients ?? 0)}</span>
                </div>
                <div className="cosmos-right-context-field">
                  <span className="cosmos-right-context-field-label">Pending Approvals</span>
                  <span className="cosmos-right-context-field-value">{String(mcpStatus?.pendingApprovals ?? 0)}</span>
                </div>
              </>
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
              onClick={() => onSelectTab(tab.id)}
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