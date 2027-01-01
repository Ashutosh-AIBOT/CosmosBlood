import React from 'react';

interface CliEntry {
  id: string;
  binary: string;
  min_version: string;
  installed?: boolean;
}

interface AiAccountsPanelProps {
  clis: CliEntry[];
  onAccountSelect: (id: string) => void;
  onAccentChange: (id: string, accent: string) => void;
}

const ACCENTS: readonly { key: string; label: string }[] = [
  { key: 'neutral', label: 'Neutral' },
  { key: 'clay', label: 'Clay' },
  { key: 'blue', label: 'Blue' },
  { key: 'moss', label: 'Moss' },
  { key: 'amber', label: 'Amber' },
  { key: 'coral', label: 'Coral' },
];

export function AiAccountsPanel({
  clis,
  onAccountSelect,
  onAccentChange,
}: AiAccountsPanelProps): React.JSX.Element {
  const installed = clis.filter((c) => c.installed).length;

  return (
    <section className="cosmos-card cosmos-stack" aria-label="AI accounts">
      <div className="cosmos-row">
        <h2>AI accounts</h2>
        <span className="cosmos-badge">{installed}/{clis.length} CLIs detected</span>
      </div>
      <p className="cosmos-muted">
        Each detected CLI can be registered as an AI account with its own accent color.
        Accent parity is shared with AI mode composer account picker.
      </p>
      <div className="cosmos-grid-2">
        {clis.map((cli) => (
          <article key={cli.id} className="cosmos-card cosmos-stack cli-card">
            <div className="cosmos-row">
              <div>
                <strong>{cli.id}</strong>
                <p className="cosmos-muted">{cli.binary} &gt;= {cli.min_version}</p>
              </div>
              <span className="cosmos-badge">
                {cli.installed ? 'Installed' : 'Missing'}
              </span>
            </div>
            <div className="cosmos-row cosmos-stack">
              <button
                type="button"
                className="cosmos-btn-secondary"
                onClick={() => onAccountSelect(cli.id)}
                disabled={!cli.installed}
              >
                Configure
              </button>
              <div className="cosmos-accent-picker">
                {ACCENTS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    className={`cosmos-accent-chip ${a.key === 'clay' ? 'cosmos-accent-chip-active' : ''} cosmos-accent-chip-${a.key}`}
                    title={a.label}
                    onClick={() => onAccentChange(cli.id, a.key)}
                    aria-label={`Set ${a.label} accent`}
                  />
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}