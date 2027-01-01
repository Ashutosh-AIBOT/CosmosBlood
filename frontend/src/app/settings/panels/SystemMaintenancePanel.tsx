import React from 'react';

interface HealthPayload {
  status?: string;
  engine?: string;
  db_ok?: boolean;
}

interface SystemMaintenancePanelProps {
  health: HealthPayload | null;
  autoUpdate: boolean;
  logLevel: string;
  backupPath: string;
  onAutoUpdateChange: (checked: boolean) => void;
  onLogLevelChange: (value: string) => void;
  onBackupPathChange: (value: string) => void;
  onClearCache: () => void;
  onRunDiagnostics: () => void;
}

export function SystemMaintenancePanel({
  health,
  autoUpdate, logLevel, backupPath,
  onAutoUpdateChange, onLogLevelChange, onBackupPathChange,
  onClearCache, onRunDiagnostics,
}: SystemMaintenancePanelProps): React.JSX.Element {
  const engine = health?.engine ?? 'blood';
  const dbOk = health?.db_ok ?? false;

  return (
    <section className="cosmos-card cosmos-stack" aria-label="System & Maintenance">
      <h2>System & Maintenance</h2>
      <p className="cosmos-muted">
        Backend health panel, log tail preview, cache clear, diagnostics.
      </p>
      <div className="cosmos-grid-2">
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">Engine</h3>
          <span className="cosmos-badge">{engine}</span>
        </article>
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">Database</h3>
          <span className={`cosmos-badge ${dbOk ? 'ok' : 'missing'}`}>
            {dbOk ? 'Connected' : 'Disconnected'}
          </span>
        </article>
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">Status</h3>
          <span className="cosmos-badge">{health?.status ?? 'offline'}</span>
        </article>
        <article className="cosmos-card cosmos-stack">
          <h3 className="cosmos-muted">API</h3>
          <span className="cosmos-badge">ok</span>
        </article>
      </div>
      <label className="cosmos-stack">
        <span className="cosmos-muted">Log level</span>
        <select
          className="cosmos-select"
          value={logLevel}
          onChange={(e) => onLogLevelChange(e.target.value)}
        >
          <option value="info">info</option>
          <option value="warn">warn</option>
          <option value="error">error</option>
          <option value="debug">debug</option>
        </select>
      </label>
      <label className="cosmos-stack">
        <span className="cosmos-muted">Backup path</span>
        <input
          className="cosmos-input"
          value={backupPath}
          onChange={(e) => onBackupPathChange(e.target.value)}
          placeholder="e.g. /backups/cosmos"
        />
      </label>
      <label className="cosmos-row">
        <input
          type="checkbox"
          checked={autoUpdate}
          onChange={(e) => onAutoUpdateChange(e.target.checked)}
        />
        <span className="cosmos-muted">
          {autoUpdate ? 'Auto update enabled' : 'Auto update disabled'}
        </span>
      </label>
      <div className="cosmos-row">
        <button type="button" className="cosmos-btn-secondary" onClick={onClearCache}>
          Clear cache
        </button>
        <button type="button" className="cosmos-btn-secondary" onClick={onRunDiagnostics}>
          Run diagnostics
        </button>
      </div>
    </section>
  );
}