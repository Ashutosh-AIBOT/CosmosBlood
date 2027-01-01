export type AgentToolId =
  | 'browser'
  | 'files'
  | 'review'
  | 'followups'
  | 'terminal'
  | 'context'
  | 'sidechat';

export interface AgentToolDescriptor {
  id: AgentToolId;
  title: string;
  subtitle: string;
  shortcut: string | null;
  phase: 'live' | 'phase-2' | 'phase-3' | 'phase-4' | 'phase-5' | 'phase-6';
  shortcutKey?: string;
  shortcutShift?: boolean;
}

export const AGENT_TOOLS: readonly AgentToolDescriptor[] = [
  {
    id: 'browser',
    title: 'Browser',
    subtitle: 'Preview pages alongside chat',
    shortcut: 'Ctrl+Shift+B',
    phase: 'phase-6',
    shortcutKey: 'b',
    shortcutShift: true,
  },
  {
    id: 'files',
    title: 'Files',
    subtitle: 'Browse and search workspace files',
    shortcut: 'Ctrl+Shift+E',
    phase: 'phase-2',
    shortcutKey: 'e',
    shortcutShift: true,
  },
  {
    id: 'review',
    title: 'Review',
    subtitle: 'Inspect git branch and diffs',
    shortcut: 'Ctrl+Shift+D',
    phase: 'live',
    shortcutKey: 'd',
    shortcutShift: true,
  },
  {
    id: 'followups',
    title: 'Follow-ups',
    subtitle: 'Track queued prompts and checks',
    shortcut: null,
    phase: 'phase-3',
  },
  {
    id: 'terminal',
    title: 'Terminal',
    subtitle: 'Run commands in workspace root',
    shortcut: 'Ctrl+J',
    phase: 'phase-5',
    shortcutKey: 'j',
    shortcutShift: false,
  },
  {
    id: 'context',
    title: 'Context',
    subtitle: 'MCP mode, epoch, and CLI status',
    shortcut: null,
    phase: 'live',
  },
  {
    id: 'sidechat',
    title: 'Side chat',
    subtitle: 'Scratchpad thread without polluting main chat',
    shortcut: 'Ctrl+Shift+J',
    phase: 'phase-4',
    shortcutKey: 'j',
    shortcutShift: true,
  },
] as const;

export function getAgentToolDescriptor(id: AgentToolId): AgentToolDescriptor {
  const found = AGENT_TOOLS.find((tool) => tool.id === id);
  if (!found) {
    throw new Error(`Unknown agent tool id: ${String(id)}`);
  }
  return found;
}

export interface ShortcutKeyLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey?: boolean;
}

export function matchAgentToolShortcut(event: ShortcutKeyLike): AgentToolId | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  const matched = AGENT_TOOLS.find(
    (tool) =>
      tool.shortcutKey === key &&
      Boolean(tool.shortcutShift) === event.shiftKey,
  );
  return matched ? matched.id : null;
}
