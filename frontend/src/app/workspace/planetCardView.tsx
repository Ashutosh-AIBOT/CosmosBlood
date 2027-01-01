import React from 'react';

interface PlanetCardViewProps {
  label: string;
  personCount: number;
  placeCount: number;
}

export function PlanetCardView({ label, personCount, placeCount }: PlanetCardViewProps): JSX.Element {
  return (
    <section className="cosmos-planet-card" aria-label={`${label} (L6)`}>
      <div className="cosmos-planet-header">
        <span className="cosmos-planet-icon">◉</span>
        <h2 className="cosmos-planet-title">{label}</h2>
        <span className="cosmos-planet-badge">L6</span>
      </div>
      <div className="cosmos-planet-kpis">
        <span className="cosmos-planet-kpi">
          <span className="cosmos-planet-kpi-value">{placeCount}</span>
          <span className="cosmos-planet-kpi-label">Places</span>
        </span>
        <span className="cosmos-planet-kpi">
          <span className="cosmos-planet-kpi-value">{personCount}</span>
          <span className="cosmos-planet-kpi-label">Identities</span>
        </span>
        <span className="cosmos-planet-kpi">
          <span className="cosmos-planet-kpi-value">All good</span>
          <span className="cosmos-planet-kpi-label">Status</span>
        </span>
      </div>
      <div className="cosmos-planet-grid">
        <button type="button" className="cosmos-planet-action">
          <span className="cosmos-planet-action-icon">+</span>
          <span className="cosmos-planet-action-label">Create place</span>
        </button>
        <button type="button" className="cosmos-planet-action">
          <span className="cosmos-planet-action-icon">▤</span>
          <span className="cosmos-planet-action-label">Explore places</span>
        </button>
        <button type="button" className="cosmos-planet-action">
          <span className="cosmos-planet-action-icon">●</span>
          <span className="cosmos-planet-action-label">View identities</span>
        </button>
        <button type="button" className="cosmos-planet-action">
          <span className="cosmos-planet-action-icon">↗</span>
          <span className="cosmos-planet-action-label">Growth metrics</span>
        </button>
      </div>
    </section>
  );
}