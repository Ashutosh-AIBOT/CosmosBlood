import React from 'react';

export interface ScopeKpi {
  label: string;
  value: string | number;
}

export interface ScopeAction {
  id: string;
  label: string;
  icon?: string;
  primary?: boolean;
  onClick: () => void;
}

export interface ScopeChildItem {
  id: string;
  label: string;
  subtitle?: string;
  icon?: string;
  badge?: string;
  disabled?: boolean;
  active?: boolean;
  onSelect: (id: string) => void;
}

export interface ScopeCardData {
  levelCode: string;
  icon: string;
  title: string;
  subtitle?: string;
  statusText?: string;
  statusTone?: 'ok' | 'soon';
  kpis: ScopeKpi[];
  actions?: ScopeAction[];
  sectionTitle?: string;
  items?: ScopeChildItem[];
  emptyText?: string;
  avatarText?: string;
}

export interface ScopeCardViewProps {
  data: ScopeCardData;
}

/**
 * Single reusable data-driven card component for Absolute and L1-L9.
 * Every level supplies its own values, KPIs, actions, and children.
 */
export function ScopeCardView({ data }: ScopeCardViewProps): React.JSX.Element {
  return (
    <section className="cosmos-scard" aria-label={`${data.title} (${data.levelCode})`} data-testid={`scope-card-${data.levelCode}`}>
      <header className="cosmos-scard-head">
        {data.avatarText ? (
          <div className="cosmos-scard-avatar" aria-hidden="true">{data.avatarText}</div>
        ) : (
          <span className="cosmos-scard-icon" aria-hidden="true">{data.icon}</span>
        )}
        <div className="cosmos-scard-heading">
          <h2 className="cosmos-scard-title">{data.title}</h2>
          {data.subtitle && <p className="cosmos-scard-subtitle">{data.subtitle}</p>}
        </div>
        <span className="cosmos-scard-badge">{data.levelCode}</span>
      </header>

      {(data.statusText || (data.actions && data.actions.length > 0)) && (
        <div className="cosmos-scard-toolbar">
          {data.statusText && (
            <span className={`cosmos-scard-status${data.statusTone === 'soon' ? ' is-soon' : ''}`}>
              {data.statusText}
            </span>
          )}
          {data.actions && data.actions.length > 0 && (
            <div className="cosmos-scard-actions">
              {data.actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className={`cosmos-scard-btn${action.primary ? ' is-primary' : ''}`}
                  onClick={action.onClick}
                  data-testid={`scope-action-${action.id}`}
                >
                  {action.icon && <span aria-hidden="true">{action.icon}</span>}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {data.kpis.length > 0 && (
        <div className="cosmos-scard-kpis">
          {data.kpis.map((kpi) => (
            <div key={kpi.label} className="cosmos-scard-kpi">
              <span className="cosmos-scard-kpi-value">{kpi.value}</span>
              <span className="cosmos-scard-kpi-label">{kpi.label}</span>
            </div>
          ))}
        </div>
      )}

      {data.sectionTitle && (
        <div className="cosmos-scard-section">
          <h3 className="cosmos-scard-section-title">{data.sectionTitle}</h3>
          {data.items && data.items.length > 0 ? (
            <div className="cosmos-scard-grid">
              {data.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cosmos-scard-item${item.active ? ' is-active' : ''}${item.disabled ? ' is-soon' : ''}`}
                  disabled={item.disabled}
                  onClick={() => item.onSelect(item.id)}
                  data-testid={`scope-item-${item.id}`}
                >
                  <div className="cosmos-scard-item-top">
                    {item.icon && <span aria-hidden="true">{item.icon}</span>}
                    <span className="cosmos-scard-item-label">{item.label}</span>
                    {item.badge && <span className="cosmos-scard-badge">{item.badge}</span>}
                  </div>
                  {item.subtitle && <span className="cosmos-scard-item-sub">{item.subtitle}</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="cosmos-scard-empty">{data.emptyText ?? 'No items yet.'}</p>
          )}
        </div>
      )}
    </section>
  );
}
