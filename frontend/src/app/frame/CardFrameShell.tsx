import React, { useState, useCallback } from 'react';
import { LevelSidebar } from './LevelSidebar.tsx';
import { RightContextRail } from './RightContextRail.tsx';
import './cardFrame.css';
import './rightContextRail.css';

interface CardFrameShellProps {
  level: string;
  label: string;
  personName?: string;
  creatorUnlocked: boolean;
  scopeChildren?: { id: string; label: string }[];
  cardTitle?: string;
  mcpStatus?: { mode?: string; pendingApprovals?: number; connectedClients?: number };
  onSelectScope?: (key: string) => void;
  accountKey?: string;
  children: React.ReactNode;
}

export function CardFrameShell({
  level,
  label,
  personName,
  creatorUnlocked,
  scopeChildren,
  cardTitle,
  mcpStatus,
  onSelectScope,
  accountKey,
  children,
}: CardFrameShellProps): React.JSX.Element {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(true);
  const [activeItem, setActiveItem] = useState<{ group: string; item: string } | null>(null);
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
          setActiveItem({ group, item });
          if (group === 'ourScope' && onSelectScope) {
            onSelectScope(item);
          }
        }}
        activeItem={activeItem ?? undefined}
        scopeChildren={scopeChildren}
      />

      <div className="cosmos-card-frame-center">
        <div className="cosmos-card-frame-canvas">{children}</div>
      </div>

      <RightContextRail
        collapsed={rightCollapsed}
        onToggleCollapse={() => setRightCollapsed((c) => !c)}
        activeTab={activeRightTab}
        onSelectTab={setActiveRightTab}
        scopeLevel={level}
        cardTitle={cardTitle}
        mcpStatus={mcpStatus}
        accountKey={accountKey}
      />
    </section>
  );
}