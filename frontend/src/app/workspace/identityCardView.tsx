import React from 'react';

interface IdentityCardViewProps {
  displayName: string;
  handle: string;
  role: string;
  workspaces: number;
  companies: number;
  profiles: number;
  projectCards: number;
  onOpenCosmosAgent: () => void;
}

export function IdentityCardView({
  displayName,
  handle,
  role,
  workspaces,
  companies,
  profiles,
  projectCards,
  onOpenCosmosAgent,
}: IdentityCardViewProps): JSX.Element {
  return (
    <section className="cosmos-identity-card" aria-label={`${displayName} (L8)`}>
      <div className="cosmos-identity-header">
        <div className="cosmos-identity-avatar">{displayName.charAt(0)}</div>
        <div>
          <h2 className="cosmos-identity-name">{displayName}</h2>
          <span className="cosmos-identity-handle">@{handle}</span>
        </div>
        <span className="cosmos-identity-badge">L8</span>
      </div>
      <div className="cosmos-identity-headline">{role}</div>
      <div className="cosmos-identity-kpis">
        <span className="cosmos-identity-kpi">
          <span className="cosmos-identity-kpi-value">{workspaces}</span>
          <span className="cosmos-identity-kpi-label">Working Spaces</span>
        </span>
        <span className="cosmos-identity-kpi">
          <span className="cosmos-identity-kpi-value">{companies}</span>
          <span className="cosmos-identity-kpi-label">User Companies</span>
        </span>
        <span className="cosmos-identity-kpi">
          <span className="cosmos-identity-kpi-value">{profiles}</span>
          <span className="cosmos-identity-kpi-label">Profiles</span>
        </span>
        <span className="cosmos-identity-kpi">
          <span className="cosmos-identity-kpi-value">{projectCards}</span>
          <span className="cosmos-identity-kpi-label">Project Cards</span>
        </span>
      </div>
      <div className="cosmos-identity-pillars">
        <h3 className="cosmos-identity-section-title">Identity Pillars</h3>
        <div className="cosmos-identity-pillar-grid">
          <button type="button" className="cosmos-identity-pillar">
            <span className="cosmos-identity-pillar-icon">◉</span>
            <span className="cosmos-identity-pillar-label">Dashboard</span>
          </button>
          <button type="button" className="cosmos-identity-pillar">
            <span className="cosmos-identity-pillar-icon">▤</span>
            <span className="cosmos-identity-pillar-label">About</span>
          </button>
          <button type="button" className="cosmos-identity-pillar">
            <span className="cosmos-identity-pillar-icon">▥</span>
            <span className="cosmos-identity-pillar-label">Knowledge</span>
          </button>
          <button type="button" className="cosmos-identity-pillar">
            <span className="cosmos-identity-pillar-icon">⚿</span>
            <span className="cosmos-identity-pillar-label">Permissions</span>
          </button>
        </div>
      </div>
      <div className="cosmos-identity-companies">
        <h3 className="cosmos-identity-section-title">My Companies & Directory</h3>
        <div className="cosmos-identity-company-grid">
          <button type="button" className="cosmos-identity-company">
            <span className="cosmos-identity-company-icon">▣</span>
            <span className="cosmos-identity-company-label">All Workspaces</span>
          </button>
        </div>
      </div>
      <div className="cosmos-identity-agent">
        <button type="button" className="cosmos-identity-agent-btn" onClick={onOpenCosmosAgent}>
          <span className="cosmos-identity-agent-icon">◎</span>
          <span className="cosmos-identity-agent-label">Open Cosmos Agent</span>
        </button>
      </div>
    </section>
  );
}