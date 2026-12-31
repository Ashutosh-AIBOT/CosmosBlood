import React, { useEffect, useState } from 'react';
import { SETTINGS_CATALOG, type SettingsSectionKey } from '../../modes/settings/settingsCatalog.ts';
import { fetchSettingsSection, saveSettingsSection } from './settingsApi.ts';

interface Props {
  section: SettingsSectionKey;
  onSelectSection: (section: SettingsSectionKey) => void;
  baseUrl: string;
}

type FieldKind = 'text' | 'toggle' | 'select';

interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  options?: string[];
}

function fieldsFor(section: SettingsSectionKey): FieldDef[] {
  switch (section) {
    case 'profile': return [
      { key: 'display_name', label: 'Display name', kind: 'text' },
      { key: 'email', label: 'Email', kind: 'text' },
    ];
    case 'appearance': return [
      { key: 'theme', label: 'Theme', kind: 'select', options: ['dark', 'light'] },
      { key: 'density', label: 'Density', kind: 'select', options: ['compact', 'comfortable', 'roomy'] },
      { key: 'motion', label: 'Reduced motion', kind: 'toggle' },
    ];
    case 'ai-accounts': return [
      { key: 'default_provider', label: 'Default provider', kind: 'text' },
      { key: 'auto_fallback', label: 'Auto fallback', kind: 'toggle' },
    ];
    case 'mcp-servers': return [
      { key: 'mcp_enabled', label: 'MCP enabled', kind: 'toggle' },
      { key: 'approval_mode', label: 'Default approval mode', kind: 'select', options: ['Review', 'Auto', 'Yolo'] },
    ];
    case 'browser': return [
      { key: 'default_engine', label: 'Engine', kind: 'select', options: ['chromium', 'blood'] },
      { key: 'headless', label: 'Headless', kind: 'toggle' },
    ];
    case 'notifications': return [
      { key: 'desktop_notifications', label: 'Desktop notifications', kind: 'toggle' },
      { key: 'sound', label: 'Sound', kind: 'toggle' },
    ];
    default: return [
      { key: 'enabled', label: 'Enabled', kind: 'toggle' },
      { key: 'notes', label: 'Notes', kind: 'text' },
    ];
  }
}

export function SettingsPanel({ section, onSelectSection, baseUrl }: Props): React.JSX.Element {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'saving' | 'saved' | 'offline'>('idle');
  const activeMeta = SETTINGS_CATALOG.find((s) => s.id === section) ?? SETTINGS_CATALOG[0];
  const fields = fieldsFor(section);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    void (async () => {
      const payload = await fetchSettingsSection(baseUrl, section);
      if (!active) return;
      if (payload) {
        setValues(payload.values ?? {});
        setStatus('idle');
      } else {
        setValues({});
        setStatus('offline');
      }
    })();
    return () => { active = false; };
  }, [baseUrl, section]);

  const update = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    setStatus('saving');
    const ok = await saveSettingsSection(baseUrl, section, values);
    setStatus(ok ? 'saved' : 'offline');
  };

  return (
    <section className="cosmos-settings-grid" aria-label="Global Settings Hub">
      <aside className="cosmos-card cosmos-settings-nav">
        {SETTINGS_CATALOG.map((item) => (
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
      </aside>
      <div className="cosmos-card cosmos-stack">
        <div className="cosmos-row">
          <div>
            <h1>{activeMeta.label}</h1>
            <p className="cosmos-muted">Group: {activeMeta.group}</p>
          </div>
          <span className="cosmos-badge">
            {status === 'loading' && 'Loading…'}
            {status === 'saving' && 'Saving…'}
            {status === 'saved' && 'Saved'}
            {status === 'offline' && 'Backend offline (local draft)'}
            {status === 'idle' && 'Ready'}
          </span>
        </div>
        <div className="cosmos-stack">
          {fields.map((field) => (
            <label key={field.key} className="cosmos-stack">
              <span className="cosmos-muted">{field.label}</span>
              {field.kind === 'text' && (
                <input
                  className="cosmos-input"
                  value={String(values[field.key] ?? '')}
                  onChange={(e) => update(field.key, e.target.value)}
                />
              )}
              {field.kind === 'toggle' && (
                <input
                  type="checkbox"
                  checked={Boolean(values[field.key])}
                  onChange={(e) => update(field.key, e.target.checked)}
                />
              )}
              {field.kind === 'select' && (
                <select
                  className="cosmos-select"
                  value={String(values[field.key] ?? field.options?.[0] ?? '')}
                  onChange={(e) => update(field.key, e.target.value)}
                >
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              )}
            </label>
          ))}
        </div>
        <div className="cosmos-row">
          <p className="cosmos-muted">Persists to /api/v1/settings/:section (GET/PUT). Safe when backend is unavailable.</p>
          <button type="button" className="cosmos-btn-primary" onClick={() => void save()}>Save section</button>
        </div>
      </div>
    </section>
  );
}
