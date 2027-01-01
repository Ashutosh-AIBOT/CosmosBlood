import React from 'react';

interface CosmosLevelCardViewProps {
  level: 'L2' | 'L3' | 'L4' | 'L5';
  label: string;
  children: { id: string; label: string }[];
}

const LEVEL_CONFIG: Record<string, { icon: string; childPlural: string }> = {
  L2: { icon: '∅', childPlural: 'Galaxies' },
  L3: { icon: '◈', childPlural: 'Spiral Arms' },
  L4: { icon: '★', childPlural: 'Star Systems' },
  L5: { icon: '◉', childPlural: 'Celestial Bodies' },
};

export function CosmosLevelCardView({ level, label, children }: CosmosLevelCardViewProps): JSX.Element {
  const config = LEVEL_CONFIG[level] ?? { icon: '◐', childPlural: 'Children' };
  const hasChildren = children.length > 0;

  return (
    <section className="cosmos-level-card" aria-label={`${label} (${level})`}>
      <div className="cosmos-level-header">
        <span className="cosmos-level-icon">{config.icon}</span>
        <h2 className="cosmos-level-title">{label}</h2>
        <span className="cosmos-level-badge">{level}</span>
      </div>
      <div className="cosmos-level-kpis">
        <span className="cosmos-level-kpi">
          <span className="cosmos-level-kpi-value">{children.length}</span>
          <span className="cosmos-level-kpi-label">{config.childPlural}</span>
        </span>
        <span className="cosmos-level-kpi">
          <span className="cosmos-level-kpi-value">0</span>
          <span className="cosmos-level-kpi-label">Active Feeds</span>
        </span>
        <span className="cosmos-level-kpi">
          <span className="cosmos-level-kpi-value">All good</span>
          <span className="cosmos-level-kpi-label">Status</span>
        </span>
      </div>
      <div className="cosmos-level-children">
        {hasChildren ? (
          children.map((child) => (
            <button
              key={child.id}
              type="button"
              className="cosmos-level-child"
              title={child.label}
            >
              <span className="cosmos-level-child-icon">{config.icon}</span>
              <span className="cosmos-level-child-label">{child.label}</span>
            </button>
          ))
        ) : (
          <div className="cosmos-level-empty">No {config.childPlural.toLowerCase()} found</div>
        )}
      </div>
    </section>
  );
}