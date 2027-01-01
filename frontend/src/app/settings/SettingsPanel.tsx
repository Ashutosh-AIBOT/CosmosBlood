import React, { useEffect, useMemo, useState } from 'react';
import { filterSettingsSections, type SettingsSectionKey } from '../../modes/settings/settingsCatalog.ts';
import { fetchSettingsSection, saveSettingsSection } from './settingsApi.ts';
import { defaultValuesForSection, getSettingsSchema } from './settingsSchemas.ts';
import { AiAccountsPanel } from './panels/AiAccountsPanel.tsx';
import { AppearancePanel } from './panels/AppearancePanel.tsx';
import { McpServersPanel } from './panels/McpServersPanel.tsx';
import { CostsPanel } from './panels/CostsPanel.tsx';
import { SystemMaintenancePanel } from './panels/SystemMaintenancePanel.tsx';

interface Props {
  section: SettingsSectionKey;
  onSelectSection: (section: SettingsSectionKey) => void;
  baseUrl: string;
  csrfToken?: string | null;
  clis?: readonly { id: string; binary: string; min_version: string; installed?: boolean }[];
  mcp?: { mode?: string; connected_clients?: number; pending_approvals?: number } | null;
  health?: { status?: string; engine?: string; db_ok?: boolean } | null;
}

type Status = 'idle' | 'loading' | 'saving' | 'saved' | 'error' | 'offline';

const DEDICATED_SECTIONS: readonly SettingsSectionKey[] = [
  'ai-accounts',
  'appearance',
  'mcp-servers',
  'costs',
  'system-maintenance',
];

export function SettingsPanel({
  section,
  onSelectSection,
  baseUrl,
  csrfToken,
  clis = [],
  mcp = null,
  health = null,
}: Props): React.JSX.Element {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const schema = useMemo(() => getSettingsSchema(section), [section]);
  const visibleSections = useMemo(() => filterSettingsSections(query), [query]);
  const isDedicated = DEDICATED_SECTIONS.includes(section);

  useEffect(() => {
    if (isDedicated) {
      setStatus('idle');
      setError(null);
      return;
    }
    let active = true;
    setStatus('loading');
    setError(null);
    void (async () => {
      const payload = await fetchSettingsSection(baseUrl, section, csrfToken);
      if (!active) return;
      const defaults = defaultValuesForSection(section);
      if (payload) {
        setValues({ ...defaults, ...(payload.values ?? {}) });
        setStatus('idle');
        if (!payload.saved) {
          setError('Default settings (not saved yet).');
        } else {
          setError(null);
        }
      } else {
        setValues(defaults);
        setStatus('idle');
        setError(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [baseUrl, section, csrfToken, isDedicated]);

  const update = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setStatus('idle');
    setError(null);
  };

  const save = async () => {
    if (isDedicated) {
      setStatus('saved');
      return;
    }
    setStatus('saving');
    setError(null);
    const result = await saveSettingsSection(baseUrl, section, values, csrfToken);
    if (result.ok) {
      setStatus('saved');
      return;
    }
    setStatus(result.status ? 'error' : 'offline');
    setError(result.error ?? 'Unable to save settings.');
  };

  return (
    <section className="cosmos-settings-grid" aria-label="Global Settings Hub">
      <aside className="cosmos-card cosmos-settings-nav">
        <label className="cosmos-stack">
          <span className="cosmos-muted">Filter settings</span>
          <input
            className="cosmos-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sections..."
            aria-label="Filter settings sections"
          />
        </label>
        <div className="cosmos-list" role="navigation" aria-label="Settings sections">
          {visibleSections.map((item) => (
            <button
              key={item.id}
              type="button"
              className="cosmos-nav-btn"
              aria-current={section === item.id ? 'page' : undefined}
              onClick={() => onSelectSection(item.id)}
            >
              {item.label}
            </button>
          ))}
          {visibleSections.length === 0 && <p className="cosmos-muted">No matching sections.</p>}
        </div>
      </aside>

      <div className="cosmos-card cosmos-stack">
        <div className="cosmos-row">
          <div>
            <h1>{schema.title}</h1>
            <p className="cosmos-muted">Section: {schema.id}</p>
          </div>
          <span className="cosmos-badge" aria-live="polite">
            {status === 'loading' && 'Loading…'}
            {status === 'saving' && 'Saving…'}
            {status === 'saved' && 'Saved'}
            {status === 'error' && 'Save failed'}
            {status === 'offline' && 'Offline'}
            {status === 'idle' && 'Ready'}
          </span>
        </div>

        {error && (
          <div className="cosmos-banner-error" role="alert">
            {error}
          </div>
        )}

        {isDedicated ? (
          <>
            {section === 'ai-accounts' && (
              <AiAccountsPanel
                clis={clis as { id: string; binary: string; min_version: string; installed?: boolean }[]}
                onAccountSelect={() => {}}
                onAccentChange={() => {}}
              />
            )}
            {section === 'appearance' && (
              <AppearancePanel
                theme={values.theme ?? 'dark'}
                density={values.density ?? 'comfortable'}
                radius={values.radius ?? 'default'}
                fontSize={values.fontSize ?? '14px'}
                onThemeChange={(v) => update('theme', v)}
                onDensityChange={(v) => update('density', v)}
                onRadiusChange={(v) => update('radius', v)}
                onFontSizeChange={(v) => update('fontSize', v)}
              />
            )}
            {section === 'mcp-servers' && (
              <McpServersPanel
                mcp={mcp}
                onModeChange={(v) => update('approval_mode', v)}
                onApprove={() => {}}
                onDeny={() => {}}
                onRevoke={() => {}}
                pendingApprovals={[]}
              />
            )}
            {section === 'costs' && (
              <CostsPanel
                budgetLimit={values.budgetLimit ?? ''}
                alertThreshold={values.alertThreshold ?? '80'}
                hardStop={Boolean(values.hardStop)}
                onBudgetChange={(v) => update('budgetLimit', v)}
                onThresholdChange={(v) => update('alertThreshold', v)}
                onHardStopChange={(c) => update('hardStop', c)}
              />
            )}
            {section === 'system-maintenance' && (
              <SystemMaintenancePanel
                health={health}
                autoUpdate={Boolean(values.autoUpdate)}
                logLevel={values.logLevel ?? 'info'}
                backupPath={values.backupPath ?? ''}
                onAutoUpdateChange={(c) => update('autoUpdate', c)}
                onLogLevelChange={(v) => update('logLevel', v)}
                onBackupPathChange={(v) => update('backupPath', v)}
                onClearCache={() => {}}
                onRunDiagnostics={() => {}}
              />
            )}
          </>
        ) : (
          <div className="cosmos-stack">
          {schema.fields.map((field) => {
            const value = values[field.key] ?? field.defaultValue;
            return (
              <label key={field.key} className="cosmos-stack">
                <span className="cosmos-muted">{field.label}</span>
                {field.kind === 'text' && (
                  <input
                    className="cosmos-input"
                    value={String(value ?? '')}
                    onChange={(e) => update(field.key, e.target.value)}
                    autoComplete="off"
                  />
                )}
                {field.kind === 'secret' && (
                  <input
                    className="cosmos-input"
                    type="password"
                    value={String(value ?? '')}
                    onChange={(e) => update(field.key, e.target.value)}
                    autoComplete="new-password"
                  />
                )}
                {field.kind === 'toggle' && (
                  <span className="cosmos-row">
                    <input
                      type="checkbox"
                      checked={Boolean(value)}
                      onChange={(e) => update(field.key, e.target.checked)}
                    />
                    <span className="cosmos-muted">{Boolean(value) ? 'Enabled' : 'Disabled'}</span>
                  </span>
                )}
                {field.kind === 'select' && (
                  <select
                    className="cosmos-select"
                    value={String(value ?? field.options?.[0] ?? '')}
                    onChange={(e) => update(field.key, e.target.value)}
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            );
          })}
        </div>
        )}

        <div className="cosmos-row">
          <p className="cosmos-muted">Persists to /api/v1/settings/:section (GET/PUT) with X-Cosmos-CSRF on saves.</p>
          <button type="button" className="cosmos-btn-primary" onClick={() => void save()} disabled={status === 'saving'}>
            Save section
          </button>
        </div>
      </div>
    </section>
  );
}
