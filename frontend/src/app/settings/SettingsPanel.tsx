import React, { useEffect, useMemo, useState } from 'react';
import { filterSettingsSections, type SettingsSectionKey } from '../../modes/settings/settingsCatalog.ts';
import { fetchSettingsSection, saveSettingsSection } from './settingsApi.ts';
import { defaultValuesForSection, getSettingsSchema } from './settingsSchemas.ts';

interface Props {
  section: SettingsSectionKey;
  onSelectSection: (section: SettingsSectionKey) => void;
  baseUrl: string;
  csrfToken?: string | null;
}

type Status = 'idle' | 'loading' | 'saving' | 'saved' | 'error' | 'offline';

export function SettingsPanel({ section, onSelectSection, baseUrl, csrfToken }: Props): React.JSX.Element {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const schema = useMemo(() => getSettingsSchema(section), [section]);
  const visibleSections = useMemo(() => filterSettingsSections(query), [query]);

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
  }, [baseUrl, section, csrfToken]);

  const update = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setStatus('idle');
    setError(null);
  };

  const save = async () => {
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
