import React, { useCallback } from 'react';

interface AppearancePanelProps {
  theme: string;
  density: string;
  radius: string;
  fontSize: string;
  onThemeChange: (value: string) => void;
  onDensityChange: (value: string) => void;
  onRadiusChange: (value: string) => void;
  onFontSizeChange: (value: string) => void;
}

const THEMES = ['dark', 'light', 'system'];
const DENSITIES = ['compact', 'comfortable', 'roomy'];
const RADII = ['sharp', 'default', 'rounded'];
const FONT_SIZES = ['12px', '13px', '14px', '15px', '16px'];

export function AppearancePanel({
  theme, density, radius, fontSize,
  onThemeChange, onDensityChange, onRadiusChange, onFontSizeChange,
}: AppearancePanelProps): React.JSX.Element {
  const row = (label: string, value: string, options: readonly string[], onChange: (v: string) => void) => (
    <label className="cosmos-stack" key={label}>
      <span className="cosmos-muted">{label}</span>
      <select
        className="cosmos-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="cosmos-card cosmos-stack" aria-label="Appearance">
      <h2>Appearance</h2>
      <p className="cosmos-muted">
        Changes cascade instantly across all 4 modes and all portals.
      </p>
      {row('Theme', theme, THEMES, onThemeChange)}
      {row('Density', density, DENSITIES, onDensityChange)}
      {row('Radius', radius, RADII, onRadiusChange)}
      {row('UI font size', fontSize, FONT_SIZES, onFontSizeChange)}
      <div className="cosmos-row">
        <button type="button" className="cosmos-btn-secondary" onClick={() => {}}>
          Reset to defaults
        </button>
      </div>
    </section>
  );
}