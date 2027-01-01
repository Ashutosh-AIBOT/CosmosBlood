import React from 'react';
import type { SettingsFieldSchema } from './settingsSchemas.ts';

interface SettingsFieldsCardProps {
  fields: readonly SettingsFieldSchema[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}

export function SettingsFieldsCard({
  fields,
  values,
  onChange,
}: SettingsFieldsCardProps): React.JSX.Element {
  return (
    <div className="cosmos-settings-card">
      {fields.map((field) => {
        const value = values[field.key] ?? field.defaultValue;
        if (field.kind === 'toggle') {
          const on = Boolean(value);
          return (
            <div key={field.key} className="cosmos-settings-field cosmos-settings-field-toggle">
              <span className="cosmos-settings-field-label">{field.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={field.label}
                className={`cosmos-settings-toggle${on ? ' is-on' : ''}`}
                onClick={() => onChange(field.key, !on)}
              >
                <span className="cosmos-settings-toggle-knob" />
              </button>
            </div>
          );
        }
        return (
          <label key={field.key} className="cosmos-settings-field">
            <span className="cosmos-settings-field-label">{field.label}</span>
            {field.kind === 'text' && (
              <input
                className="cosmos-input"
                value={String(value ?? '')}
                onChange={(e) => onChange(field.key, e.target.value)}
                autoComplete="off"
              />
            )}
            {field.kind === 'secret' && (
              <input
                className="cosmos-input"
                type="password"
                value={String(value ?? '')}
                onChange={(e) => onChange(field.key, e.target.value)}
                autoComplete="new-password"
              />
            )}
            {field.kind === 'select' && (
              <select
                className="cosmos-select"
                value={String(value ?? field.options?.[0] ?? '')}
                onChange={(e) => onChange(field.key, e.target.value)}
              >
                {(field.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}
          </label>
        );
      })}
    </div>
  );
}
