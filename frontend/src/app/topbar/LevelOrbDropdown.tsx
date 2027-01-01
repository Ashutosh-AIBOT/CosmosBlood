import React, { useEffect, useRef, useState } from 'react';
import { Portal } from '../../ui/primitives/Portal.tsx';
import {
  filterHierarchySections,
  type HierarchyCreateAction,
  type LevelDropdownConfig,
} from '../../shared/contracts/hierarchyCatalog.ts';

interface LevelOrbDropdownProps {
  config: LevelDropdownConfig;
  anchorEl: HTMLElement | null;
  isCurrentLevel: boolean;
  onSelectScope: (key: string) => void;
  onCreateItem: (action: HierarchyCreateAction, name: string, sectionIndex: number) => void;
  onClose: () => void;
}

const MENU_WIDTH = 296;

function computeMenuPos(anchor: HTMLElement): { top: number; left: number } {
  const rect = anchor.getBoundingClientRect();
  let left = rect.left;
  if (left + MENU_WIDTH > window.innerWidth - 8) {
    left = window.innerWidth - MENU_WIDTH - 8;
  }
  return { top: rect.bottom + 6, left: Math.max(8, left) };
}

export function LevelOrbDropdown({
  config,
  anchorEl,
  isCurrentLevel,
  onSelectScope,
  onCreateItem,
  onClose,
}: LevelOrbDropdownProps): React.JSX.Element | null {
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState<HierarchyCreateAction | null>(null);
  const [createValue, setCreateValue] = useState('');
  const [pos, setPos] = useState<{ top: number; left: number } | null>(() =>
    anchorEl ? computeMenuPos(anchorEl) : null,
  );

  useEffect(() => {
    if (!anchorEl) return;
    setPos(computeMenuPos(anchorEl));
    if (config.searchable) searchRef.current?.focus();
  }, [anchorEl, config.level, config.searchable]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (anchorEl?.contains(target) || menuRef.current?.contains(target)) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onResize = () => {
      if (anchorEl) setPos(computeMenuPos(anchorEl));
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [anchorEl, onClose]);

  if (!anchorEl) return null;

  const sections = filterHierarchySections(config.sections, query);

  const submitCreate = () => {
    if (!creating) return;
    const trimmed = createValue.trim();
    if (!trimmed) return;
    const sectionIndex = creating.id === 'create-company' ? 1 : 0;
    onCreateItem(creating, trimmed, sectionIndex);
    setCreateValue('');
    setCreating(null);
  };

  return (
    <Portal anchorEl={anchorEl}>
      <div
        ref={menuRef}
        className="cosmos-orb-dropdown"
        style={pos ? { top: pos.top, left: pos.left, width: MENU_WIDTH } : undefined}
        role="menu"
        aria-label={config.title}
        data-testid={`orb-dropdown-${config.level}`}
      >
        <button
          type="button"
          className={`cosmos-orb-dropdown-header${isCurrentLevel ? ' is-active' : ''}`}
          onClick={() => {
            onSelectScope(config.headerKey);
            onClose();
          }}
          data-testid={`orb-dropdown-header-${config.level}`}
        >
          <span className="cosmos-orb-dropdown-badge">{config.badge}</span>
          <span className="cosmos-orb-dropdown-hicon">{config.icon}</span>
          <span className="cosmos-orb-dropdown-htext">
            <span className="cosmos-orb-dropdown-title">{config.title}</span>
            <span className="cosmos-orb-dropdown-subtitle">{config.subtitle}</span>
          </span>
          {isCurrentLevel && <span className="cosmos-orb-dropdown-check">✓</span>}
        </button>

        {config.searchable && (
          <div className="cosmos-orb-dropdown-search">
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={config.searchPlaceholder ?? 'Filter…'}
              autoComplete="off"
              data-testid={`orb-dropdown-search-${config.level}`}
            />
          </div>
        )}

        <div className="cosmos-orb-dropdown-body">
          {sections.map((section) => (
            <div key={section.title} className="cosmos-orb-dropdown-section">
              <div className="cosmos-orb-dropdown-section-title">
                {section.title}
                {section.showCount ? ` · ${section.items.length}` : ''}
              </div>
              {section.items.length === 0 ? (
                <div className="cosmos-orb-dropdown-empty">
                  {section.emptyText ?? 'No matching items.'}
                </div>
              ) : (
                section.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={`cosmos-orb-dropdown-item${item.active ? ' is-active' : ''}${item.disabled ? ' is-disabled' : ''}`}
                    onClick={() => {
                      if (item.disabled) return;
                      onSelectScope(item.key);
                      onClose();
                    }}
                    data-testid={`orb-dropdown-item-${item.id}`}
                  >
                    <span className="cosmos-orb-dropdown-item-icon">{item.icon ?? '•'}</span>
                    <span className="cosmos-orb-dropdown-item-text">
                      <span className="cosmos-orb-dropdown-item-label">
                        {item.label}
                        {item.active && <span className="cosmos-orb-dropdown-dot" />}
                      </span>
                      {item.subtitle && (
                        <span className="cosmos-orb-dropdown-item-sub">{item.subtitle}</span>
                      )}
                    </span>
                    {item.active && !item.disabled && (
                      <span className="cosmos-orb-dropdown-check">✓</span>
                    )}
                  </button>
                ))
              )}
            </div>
          ))}
        </div>

        {config.createActions.length > 0 && (
          <div className="cosmos-orb-dropdown-footer">
            {creating ? (
              <div className="cosmos-orb-dropdown-create-form">
                <input
                  type="text"
                  value={createValue}
                  onChange={(e) => setCreateValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitCreate();
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setCreating(null);
                      setCreateValue('');
                    }
                  }}
                  placeholder={creating.placeholder}
                  autoFocus
                  data-testid="orb-dropdown-create-input"
                />
                <button type="button" className="cosmos-orb-dropdown-create-go" onClick={submitCreate}>
                  Add
                </button>
                <button
                  type="button"
                  className="cosmos-orb-dropdown-create-cancel"
                  onClick={() => {
                    setCreating(null);
                    setCreateValue('');
                  }}
                >
                  ✕
                </button>
              </div>
            ) : (
              config.createActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  className="cosmos-orb-dropdown-create-btn"
                  onClick={() => setCreating(act)}
                  data-testid={`orb-dropdown-${act.id}`}
                >
                  {act.label}
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </Portal>
  );
}
