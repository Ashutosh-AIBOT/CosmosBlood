import React, { useEffect, useMemo, useState } from 'react';
import {
  filterSettingsSections,
  type SettingsGroup,
  type SettingsSectionKey,
  type SettingsSectionMeta,
} from '../../modes/settings/settingsCatalog.ts';
import { fetchSettingsSection, saveSettingsSection } from './settingsApi.ts';
import { defaultValuesForSection, getSettingsSchema } from './settingsSchemas.ts';
import { AiAccountsPanel } from './panels/AiAccountsPanel.tsx';
import { AppearancePanel } from './panels/AppearancePanel.tsx';
import { McpServersPanel } from './panels/McpServersPanel.tsx';
import { CostsPanel } from './panels/CostsPanel.tsx';
import { SystemMaintenancePanel } from './panels/SystemMaintenancePanel.tsx';
import { SettingsFieldsCard } from './SettingsFieldsCard.tsx';
import './settings.css';

interface Props {
  section: SettingsSectionKey;
  onSelectSection: (section: SettingsSectionKey) => void;
  baseUrl: string;
  csrfToken?: string | null;
  clis?: readonly { id: string; binary: string; min_version: string; installed?: boolean }[];
  mcp?: { mode?: string; connected_clients?: number; pending_approvals?: number } | null;
  health?: { status?: string; engine?: string; db_ok?: boolean } | null;
}

type Status = 'idle' | 'loading' | 'saving' | 'saved' | 'dirty' | 'error' | 'offline';

const GROUP_ORDER: readonly SettingsGroup[] = [
  'Account',
  'AI & Tools',
  'Access & Network',
  'Preferences',
  'System',
];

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
  const [revision, setRevision] = useState<number>(0);
  const [savedExists, setSavedExists] = useState<boolean>(true);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const schema = useMemo(() => getSettingsSchema(section), [section]);
  const visibleSections = useMemo(() => filterSettingsSections(query), [query]);
  const isDedicated = DEDICATED_SECTIONS.includes(section);

  const grouped = useMemo(() => {
    const out: { group: SettingsGroup; items: SettingsSectionMeta[] }[] = [];
    for (const g of GROUP_ORDER) {
      const items = visibleSections.filter((s) => s.group === g);
      if (items.length > 0) out.push({ group: g, items });
    }
    return out;
  }, [visibleSections]);

  const activeMeta = useMemo(
    () => visibleSections.find((s) => s.id === section) ?? null,
    [visibleSections, section],
  );

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError(null);
    void (async () => {
      const payload = await fetchSettingsSection(baseUrl, section, csrfToken);
      if (!active) return;
      const defaults = defaultValuesForSection(section);
      if (payload) {
        setValues({ ...defaults, ...(payload.values ?? {}) });
        setRevision(payload.revision ?? 0);
        setSavedExists(Boolean(payload.saved));
      } else {
        setValues(defaults);
        setRevision(0);
        setSavedExists(false);
      }
      setStatus('idle');
    })();
    return () => {
      active = false;
    };
  }, [baseUrl, section, csrfToken]);

  const update = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (section === 'appearance' && key === 'theme' && (value === 'dark' || value === 'light')) {
      document.documentElement.dataset.theme = value;
    }
    setStatus('dirty');
    setError(null);
  };

  const resetDefaults = () => {
    setValues(defaultValuesForSection(section));
    setStatus('dirty');
    setError(null);
  };

  const save = async () => {
    setStatus('saving');
    setError(null);
    const result = await saveSettingsSection(baseUrl, section, values, csrfToken, revision);
    if (result.ok) {
      if (typeof result.revision === 'number') setRevision(result.revision);
      setSavedExists(true);
      setStatus('saved');
      return;
    }
    setStatus(result.status ? 'error' : 'offline');
    setError(result.error ?? 'Unable to save settings.');
  };

  const statusText =
    status === 'loading' ? 'Loading…'
    : status === 'saving' ? 'Saving…'
    : status === 'saved' ? 'All changes saved'
    : status === 'dirty' ? 'Unsaved changes'
    : status === 'error' ? 'Save failed'
    : status === 'offline' ? 'Offline'
    : 'Ready';

  const statusClass =
    status === 'saved' ? ' is-saved'
    : status === 'dirty' ? ' is-dirty'
    : status === 'error' || status === 'offline' ? ' is-error'
    : '';

  return (
    <section className="cosmos-settings-shell" aria-label="Global Settings Hub">
      <aside className="cosmos-settings-sidebar">
        <div className="cosmos-settings-sidebar-head">
          <h2 className="cosmos-settings-sidebar-title">Settings</h2>
          <input
            className="cosmos-settings-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search settings…"
            aria-label="Filter settings sections"
          />
        </div>
        <nav className="cosmos-settings-groups" aria-label="Settings sections">
          {grouped.map((g) => (
            <div key={g.group} className="cosmos-settings-group">
              <div className="cosmos-settings-group-label">{g.group}</div>
              {g.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="cosmos-settings-nav-item"
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={() => onSelectSection(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
          {grouped.length === 0 && <p className="cosmos-muted" style={{ padding: '0 10px' }}>No matching sections.</p>}
        </nav>
      </aside>

      <div className="cosmos-settings-content">
        <div className="cosmos-settings-inner">
          <header className="cosmos-settings-header">
            <div>
              <h1 className="cosmos-settings-heading">{schema.title}</h1>
              <p className="cosmos-settings-subtitle">
                {activeMeta ? `${activeMeta.group} preferences` : 'Workspace preferences'}
              </p>
            </div>
            <span className={`cosmos-settings-status${statusClass}`} aria-live="polite">
              {statusText}
            </span>
          </header>

          {error && (
            <div className="cosmos-banner-error" role="alert">
              {error}
            </div>
          )}

          {!error && !savedExists && status !== 'loading' && (
            <div className="cosmos-settings-notice">
              Using default values — click <strong>Save changes</strong> to persist this section.
            </div>
          )}

          {isDedicated ? (
            <div className="cosmos-settings-card" style={{ padding: '20px' }}>
              {section === 'ai-accounts' && (
                <AiAccountsPanel
                  clis={clis as { id: string; binary: string; min_version: string; installed?: boolean }[]}
                  onAccountSelect={(id) => update('default_provider', id)}
                  onAccentChange={(accent) => update('accent', accent)}
                />
              )}
              {section === 'appearance' && (
                <AppearancePanel
                  theme={String(values.theme ?? 'dark')}
                  density={String(values.density ?? 'comfortable')}
                  radius={String(values.radius ?? 'default')}
                  fontSize={String(values.font_size ?? '14px')}
                  onThemeChange={(v) => update('theme', v)}
                  onDensityChange={(v) => update('density', v)}
                  onRadiusChange={(v) => update('radius', v)}
                  onFontSizeChange={(v) => update('font_size', v)}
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
                  budgetLimit={String(values.budget_limit ?? '')}
                  alertThreshold={String(values.alert_threshold ?? '80')}
                  hardStop={Boolean(values.hard_stop)}
                  onBudgetChange={(v) => update('budget_limit', v)}
                  onThresholdChange={(v) => update('alert_threshold', v)}
                  onHardStopChange={(c) => update('hard_stop', c)}
                />
              )}
              {section === 'system-maintenance' && (
                <SystemMaintenancePanel
                  health={health}
                  autoUpdate={Boolean(values.auto_update)}
                  logLevel={String(values.log_level ?? 'info')}
                  backupPath={String(values.backup_path ?? '')}
                  onAutoUpdateChange={(c) => update('auto_update', c)}
                  onLogLevelChange={(v) => update('log_level', v)}
                  onBackupPathChange={(v) => update('backup_path', v)}
                  onClearCache={() => setStatus('saved')}
                  onRunDiagnostics={() => setStatus('saved')}
                />
              )}
            </div>
          ) : (
            <SettingsFieldsCard fields={schema.fields} values={values} onChange={update} />
          )}

          <footer className="cosmos-settings-footer">
            <span className="cosmos-settings-footer-hint">Revision {revision}</span>
            <div className="cosmos-settings-footer-actions">
              <button type="button" className="cosmos-btn-secondary" onClick={resetDefaults} disabled={status === 'saving'}>
                Reset defaults
              </button>
              <button type="button" className="cosmos-btn-primary" onClick={() => void save()} disabled={status === 'saving'}>
                {status === 'saving' ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}
