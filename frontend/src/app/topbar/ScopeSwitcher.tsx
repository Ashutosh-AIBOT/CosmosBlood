import React, { useEffect, useRef, useState, type FocusEvent } from 'react';
import { Portal } from '../../ui/primitives/Portal.tsx';
import {
  LEVEL_GROUPS,
  LEVEL_NAMES,
  LEVEL_RANK,
  scopeAccountKey,
  type Level,
  type ScopeOption,
  type ScopeTarget,
} from '../../shared/contracts/accessScope.ts';

interface ScopeSwitcherProps {
  active: ScopeTarget;
  onScopeSelect: (key: string) => void;
  creatorUnlocked?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}

const GROUP_ORDER: readonly string[] = [
  'System',
  'Void',
  'Cosmos',
  'Personal',
  'Organizations',
  'Profiles',
  'Projects',
];

const LEVEL_ICONS: Record<Level, string> = {
  Absolute: '◐',
  L1: '∅',
  L2: '◐',
  L3: '🌌',
  L4: '🌀',
  L5: '★',
  L6: '🌍',
  L7: '📍',
  L8: '👤',
  L9: '🏢',
  L10: '📄',
  L11: '🏠',
  L12: '📋',
};

function groupLabel(group: string): string {
  return group.charAt(0).toUpperCase() + group.slice(1).toLowerCase();
}

const MENU_WIDTH = 280;

export function ScopeSwitcher({
  active,
  onScopeSelect,
  creatorUnlocked = false,
  onOpen,
  onClose,
}: ScopeSwitcherProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeKey = scopeAccountKey(active);

  const options: ScopeOption[] = [];
  for (const group of GROUP_ORDER) {
    if (group === 'Void') {
      const voidLevels: readonly { level: Level; key: string; label: string; entityId?: string }[] = [
        { level: 'L1', key: 'scope:L1', label: 'The Void (L1)' },
        { level: 'L2', key: 'scope:L2:v1', label: 'Void 01 (L2)', entityId: 'v1' },
        { level: 'L2', key: 'scope:L2:v2', label: 'Void 02 (L2)', entityId: 'v2' },
        { level: 'L2', key: 'scope:L2:v3', label: 'Void 03 (L2)', entityId: 'v3' },
      ];
      for (const entry of voidLevels) {
        options.push({
          key: entry.key,
          level: entry.level,
          label: entry.label,
          group,
          entityId: entry.entityId,
        });
      }
      continue;
    }
    const levels = LEVEL_GROUPS[group];
    for (const level of levels) {
      if (level === 'Absolute' && !creatorUnlocked) continue;
      options.push({
        key: level === 'Absolute' ? 'absolute' : `scope:${level}`,
        level,
        label: LEVEL_NAMES[level],
        group,
      });
    }
  }

  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(filter.toLowerCase()),
  );

  const handleSelect = (key: string) => {
    setOpen(false);
    onScopeSelect(key);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      onClose?.();
    }
  };

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (menuRef.current && !menuRef.current.contains(e.relatedTarget as Node)) {
      setOpen(false);
      onClose?.();
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        open &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        onClose?.();
      }
    };
    const handleResize = () => {
      if (open && anchorRef.current) {
        const rect = anchorRef.current.getBoundingClientRect();
        let left = rect.left;
        if (left + MENU_WIDTH > window.innerWidth) {
          left = window.innerWidth - MENU_WIDTH - 8;
        }
        setMenuPos({ top: rect.bottom + 4, left: Math.max(0, left) });
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, [open, onClose]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && anchorRef.current) {
      const rect = anchorRef.current.getBoundingClientRect();
      let left = rect.left;
      if (left + MENU_WIDTH > window.innerWidth) {
        left = window.innerWidth - MENU_WIDTH - 8;
      }
      setMenuPos({ top: rect.bottom + 4, left: Math.max(0, left) });
    }
    if (next) onOpen?.();
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className="cosmos-scope-switcher"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={toggle}
        onKeyDown={handleKeyDown}
        data-testid="scope-switcher-trigger"
      >
        <span className="cosmos-scope-badge">{LEVEL_ICONS[active.level]}</span>
        <span className="cosmos-scope-label">
          {LEVEL_RANK[active.level]} · {active.label}
        </span>
        <span className="cosmos-scope-caret">▾</span>
      </button>

      {open && (
        <Portal anchorEl={anchorRef.current}>
          <div
            ref={menuRef}
            className="cosmos-scope-menu"
            style={
              menuPos
                ? { top: menuPos.top, left: menuPos.left }
                : undefined
            }
            role="listbox"
            aria-label="Scope switcher"
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            data-testid="scope-switcher-menu"
          >
            <div className="cosmos-scope-search">
              <input
                type="text"
                placeholder="Filter scopes…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                autoComplete="off"
                data-testid="scope-switcher-search"
              />
            </div>

            {GROUP_ORDER.map((group) => {
              const groupOpts = filtered.filter((o) => o.group === group);
              if (groupOpts.length === 0) return null;
              return (
                <div key={group} className="cosmos-scope-group">
                  <span className="cosmos-scope-group-label">{groupLabel(group)}</span>
                  <ul role="none">
                    {groupOpts.map((o) => {
                      const selected = o.key === activeKey;
                      return (
                        <li key={o.key} role="none">
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`cosmos-scope-option${
                              selected ? ' cosmos-scope-option-active' : ''
                            }`}
                            onClick={() => handleSelect(o.key)}
                            data-testid={`scope-option-${o.key}`}
                          >
                            <span className="cosmos-scope-option-icon">
                              {LEVEL_ICONS[o.level]}
                            </span>
                            <span className="cosmos-scope-option-label">{o.label}</span>
                            {selected && (
                              <span className="cosmos-scope-option-check">✓</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            <div className="cosmos-scope-world-bar">
              <span className="cosmos-scope-world-label">world_epoch advance</span>
              <div className="cosmos-scope-world-progress">
                <div
                  className="cosmos-scope-world-fill"
                  style={{ width: '33%' }}
                  role="progressbar"
                  aria-valuenow={33}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  data-testid="world-switching-progress"
                />
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}