import React from 'react';

interface CostsPanelProps {
  budgetLimit: string;
  alertThreshold: string;
  hardStop: boolean;
  onBudgetChange: (value: string) => void;
  onThresholdChange: (value: string) => void;
  onHardStopChange: (checked: boolean) => void;
}

export function CostsPanel({
  budgetLimit, alertThreshold, hardStop,
  onBudgetChange, onThresholdChange, onHardStopChange,
}: CostsPanelProps): React.JSX.Element {
  return (
    <section className="cosmos-card cosmos-stack" aria-label="Costs">
      <h2>Costs</h2>
      <p className="cosmos-muted">
        7d / 30d / 90d KPI summary, by-model / by-CLI breakdown, CSV export.
      </p>
      <div className="cosmos-grid-2">
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">7d spend</h3>
          <span className="cosmos-badge">$0.00</span>
        </article>
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">30d spend</h3>
          <span className="cosmos-badge">$0.00</span>
        </article>
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">90d spend</h3>
          <span className="cosmos-badge">$0.00</span>
        </article>
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">Top model</h3>
          <span className="cosmos-badge">—</span>
        </article>
      </div>
      <label className="cosmos-stack">
        <span className="cosmos-muted">Budget limit</span>
        <input
          className="cosmos-input"
          value={budgetLimit}
          onChange={(e) => onBudgetChange(e.target.value)}
          placeholder="e.g. 100.00"
        />
      </label>
      <label className="cosmos-stack">
        <span className="cosmos-muted">Alert threshold (%)</span>
        <input
          className="cosmos-input"
          value={alertThreshold}
          onChange={(e) => onThresholdChange(e.target.value)}
          placeholder="80"
        />
      </label>
      <label className="cosmos-row">
        <input
          type="checkbox"
          checked={hardStop}
          onChange={(e) => onHardStopChange(e.target.checked)}
        />
        <span className="cosmos-muted">
          {hardStop ? 'Hard stop on limit enabled' : 'Hard stop on limit disabled'}
        </span>
      </label>
      <div className="cosmos-row">
        <button type="button" className="cosmos-btn-secondary">Export CSV</button>
      </div>
    </section>
  );
}