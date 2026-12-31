import type { SettingsSectionId } from '../../shared/contracts/api.ts';

export type BaseAppMode = 'advanced' | 'profile' | 'ai';
export type AppMode = BaseAppMode | 'settings';

export interface AppModeSnapshot {
  mode: AppMode;
  previousMode: BaseAppMode;
  settingsSection: SettingsSectionId;
  visitedModes: AppMode[];
  sidebarCollapsed: boolean;
  worldEpoch: number;
}

export function isBaseAppMode(raw: string): raw is BaseAppMode {
  return raw === 'advanced' || raw === 'profile' || raw === 'ai';
}

export function createInitialAppModeSnapshot(worldEpoch = 0): AppModeSnapshot {
  return {
    mode: 'advanced',
    previousMode: 'advanced',
    settingsSection: 'Profile',
    visitedModes: ['advanced'],
    sidebarCollapsed: false,
    worldEpoch,
  };
}

export function reduceMode(snap: AppModeSnapshot, next: AppMode): AppModeSnapshot {
  const visited = snap.visitedModes.includes(next) ? snap.visitedModes : [...snap.visitedModes, next];
  const previousMode = isBaseAppMode(next) ? next : snap.previousMode;
  return { ...snap, mode: next, previousMode, visitedModes: visited };
}

export function createAppModeStore(initialEpoch = 0) {
  let snap = createInitialAppModeSnapshot(initialEpoch);
  const listeners = new Set<(s: AppModeSnapshot) => void>();
  const emit = (next: AppModeSnapshot) => {
    snap = next;
    for (const fn of listeners) fn(snap);
  };
  return {
    getState: () => snap,
    subscribe(listener: (s: AppModeSnapshot) => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    setMode(next: AppMode) {
      emit(reduceMode(snap, next));
    },
    openSettings(section?: SettingsSectionId) {
      const next = reduceMode(snap, 'settings');
      emit({ ...next, settingsSection: section ?? snap.settingsSection });
    },
    exitSettings() {
      emit(reduceMode(snap, snap.previousMode));
    },
    toggleSidebar() {
      emit({ ...snap, sidebarCollapsed: !snap.sidebarCollapsed });
    },
    resetForEpoch(nextEpoch: number) {
      emit(createInitialAppModeSnapshot(nextEpoch));
    },
  };
}

export function resolveShortcutAction(
  event: { key: string; metaKey?: boolean; ctrlKey?: boolean },
  currentMode: AppMode,
):
  | { type: 'settings' }
  | { type: 'toggle-sidebar' }
  | { type: 'quick-switcher' }
  | { type: 'escape' }
  | { type: 'slot'; index: number }
  | null {
  const mod = Boolean(event.metaKey || event.ctrlKey);
  if (mod && event.key === ',') return { type: 'settings' };
  if (mod && (event.key === 'b' || event.key === 'B')) return { type: 'toggle-sidebar' };
  if (mod && (event.key === 'k' || event.key === 'K')) return { type: 'quick-switcher' };
  if (mod && /^[1-9]$/.test(event.key) && currentMode === 'advanced') {
    return { type: 'slot', index: Number(event.key) - 1 };
  }
  if (event.key === 'Escape' && currentMode === 'settings') return { type: 'escape' };
  return null;
}
