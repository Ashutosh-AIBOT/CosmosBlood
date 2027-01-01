import React, { useState, useCallback } from 'react';
import { LevelSidebar } from './LevelSidebar.tsx';
import { RightContextRail } from './RightContextRail.tsx';
import { StartPages } from './pages/StartPages.tsx';
import { SmartAiPages } from './pages/SmartAiPages.tsx';
import { LogsPages } from './pages/LogsPages.tsx';
import './cardFrame.css';
import './rightContextRail.css';
import './pages/sidebarPages.css';

interface CardFrameShellProps {
  level: string;
  label: string;
  personName?: string;
  creatorUnlocked: boolean;
  scopeChildren?: { id: string; label: string }[];
  cardTitle?: string;
  onSelectScope?: (key: string) => void;
  accountKey?: string;
  clis?: { id: string; binary: string; min_version: string; installed?: boolean }[];
  mcp?: { mode?: string; connected_clients?: number; pending_approvals?: number } | null;
  worldEpoch?: number;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
  children: React.ReactNode;
}

type NavGroup = 'start' | 'smartAi' | 'ourScope' | 'logs';

export function CardFrameShell({
  level,
  label,
  personName,
  creatorUnlocked,
  scopeChildren,
  cardTitle,
  onSelectScope,
  accountKey,
  clis = [],
  mcp = null,
  worldEpoch = 1,
  onOpenSettingsSection,
  children,
}: CardFrameShellProps): React.JSX.Element {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(true);
  const [activeNav, setActiveNav] = useState<{ group: NavGroup; item: string } | null>({ group: 'start', item: 'dashboard' });
  const [activeRightTab, setActiveRightTab] = useState<'overview' | 'agent' | 'logs' | 'security' | 'power'>('overview');

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      setSidebarCollapsed((c) => !c);
    }
  }, []);

  React.useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const scopeIdFromProps = (children?: { id: string; label: string }[]) =>
    children?.[0]?.id ?? null;

  // Reset to dashboard when scope changes
  React.useEffect(() => {
    setActiveNav({ group: 'start', item: 'dashboard' });
  }, [level, scopeIdFromProps(scopeChildren)]);

  const renderPage = (): React.ReactNode => {
    if (!activeNav || activeNav.group === 'start' && activeNav.item === 'dashboard') {
      return children;
    }

    const pageProps = {
      level,
      label,
      personName,
      creatorUnlocked,
      scopeId: scopeChildren?.[0]?.id ?? null,
      entityId: scopeChildren?.[0]?.id ?? null,
      worldEpoch,
      onSelectScope: onSelectScope ?? (() => {}),
      onCreateCard: () => {},
      activeCardTitle: cardTitle,
    };

    if (activeNav.group === 'smartAi') {
      return (
        <SmartAiPages
          item={activeNav.item}
          level={level}
          cardId={cardTitle ?? 'active-card'}
          worldEpoch={worldEpoch}
          clis={clis}
          mcp={mcp}
          accountKey={accountKey ?? undefined}
          onOpenSettingsSection={onOpenSettingsSection}
        />
      );
    }

    if (activeNav.group === 'logs') {
      return <LogsPages item={activeNav.item} level={level} />;
    }

    return <StartPages {...pageProps} activeItem={activeNav.item} />;
  };

  return (
    <section className="cosmos-card-frame" aria-label="Card frame">
      <LevelSidebar
        level={level}
        label={label}
        personName={personName}
        creatorUnlocked={creatorUnlocked}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSelectItem={(group, item) => {
          setActiveNav({ group: group as NavGroup, item });
          if (group === 'ourScope' && onSelectScope) {
            onSelectScope(item);
          }
        }}
        activeItem={activeNav ?? undefined}
        scopeChildren={scopeChildren}
      />

      <div className="cosmos-card-frame-center">
        <div
          className={`cosmos-card-frame-canvas${
            activeNav?.group === 'smartAi' && activeNav.item === 'cosmos-agent' ? ' is-flush' : ''
          }`}
        >
          {renderPage()}
        </div>
      </div>

      <RightContextRail
        collapsed={rightCollapsed}
        onToggleCollapse={() => setRightCollapsed((c) => !c)}
        activeTab={activeRightTab}
        onSelectTab={setActiveRightTab}
        scopeLevel={level}
        cardTitle={cardTitle}
        clis={clis}
        mcp={mcp}
        worldEpoch={worldEpoch}
        onOpenSettingsSection={onOpenSettingsSection}
        accountKey={accountKey}
      />
    </section>
  );
}
