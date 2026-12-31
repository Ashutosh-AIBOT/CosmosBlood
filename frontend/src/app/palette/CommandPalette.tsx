import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SettingsSectionKey } from '../../modes/settings/settingsCatalog.ts';
import { filterPaletteEntries, type ActionEntry, type PaletteMode } from './paletteModel.ts';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectMode: (mode: PaletteMode) => void;
  onSelectSettingsSection: (section: SettingsSectionKey) => void;
  onToggleTheme: () => void;
}

export function CommandPalette(props: CommandPaletteProps): React.JSX.Element | null {
  const { open, onClose, onSelectMode, onSelectSettingsSection, onToggleTheme } = props;
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => filterPaletteEntries(query), [query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const run = (entry: ActionEntry) => {
    if (entry.action.kind === 'mode') onSelectMode(entry.action.mode);
    if (entry.action.kind === 'settings') onSelectSettingsSection(entry.action.section);
    if (entry.action.kind === 'theme') onToggleTheme();
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const entry = results[activeIndex];
      if (entry) run(entry);
    }
  };

  return (
    <div className="cosmos-modal-backdrop" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="cosmos-modal cosmos-stack">
        <div className="cosmos-row">
          <h2>Command palette</h2>
          <button type="button" className="cosmos-btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
        <input
          ref={inputRef}
          className="cosmos-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Jump to a mode, setting, or action..."
          aria-label="Command palette query"
        />
        <div className="cosmos-list" role="listbox" aria-label="Palette results">
          {results.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className="cosmos-palette-item"
              data-active={index === activeIndex ? 'true' : 'false'}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => run(entry)}
            >
              <span>{entry.title}</span>
              <span className="cosmos-muted">{entry.subtitle ?? entry.category}</span>
            </button>
          ))}
          {results.length === 0 && <p className="cosmos-muted">No matches.</p>}
        </div>
        <p className="cosmos-muted">Shortcut: Ctrl/Cmd+K. Esc closes.</p>
      </div>
    </div>
  );
}
