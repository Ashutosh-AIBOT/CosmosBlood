import React from 'react';

interface PlaceCardViewProps {
  label: string;
  identityCount: number;
}

export function PlaceCardView({ label, identityCount }: PlaceCardViewProps): JSX.Element {
  return (
    <section className="cosmos-place-card" aria-label={`${label} (L7)`}>
      <div className="cosmos-place-header">
        <span className="cosmos-place-icon">⌖</span>
        <h2 className="cosmos-place-title">{label}</h2>
        <span className="cosmos-place-badge">L7</span>
      </div>
      <div className="cosmos-place-kpis">
        <span className="cosmos-place-kpi">
          <span className="cosmos-place-kpi-value">{identityCount}</span>
          <span className="cosmos-place-kpi-label">Identities</span>
        </span>
        <span className="cosmos-place-kpi">
          <span className="cosmos-place-kpi-value">0</span>
          <span className="cosmos-place-kpi-label">Workspaces</span>
        </span>
        <span className="cosmos-place-kpi">
          <span className="cosmos-place-kpi-value">All good</span>
          <span className="cosmos-place-kpi-label">Status</span>
        </span>
      </div>
      <div className="cosmos-place-grid">
        {identityCount > 0 ? (
          <div className="cosmos-place-identities">
            <span className="cosmos-place-section-label">Earthly Identities</span>
            <div className="cosmos-place-identity-list">
              <div className="cosmos-place-identity-item">
                <span className="cosmos-place-identity-avatar">●</span>
                <span className="cosmos-place-identity-name">Identity 1</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="cosmos-place-empty">No identities found</div>
        )}
      </div>
    </section>
  );
}