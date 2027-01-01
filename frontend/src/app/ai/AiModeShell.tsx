import React, { useState } from 'react';
import { AiThreadSidebar } from './AiThreadSidebar.tsx';
import { AiComposer } from './AiComposer.tsx';
import { AiContextPanel } from './AiContextPanel.tsx';
import { AiMessageStream } from './AiMessageStream.tsx';

interface CliEntry {
  id: string;
  binary: string;
  min_version: string;
  installed?: boolean;
}

interface McpStatus {
  mode?: string;
  connected_clients?: number;
  pending_approvals?: number;
}

interface AiModeShellProps {
  clis: CliEntry[];
  mcp: McpStatus | null;
  onSend: (text: string) => void;
}

const INITIAL_MESSAGES = [
  { id: 'msg-1', role: 'assistant' as const, content: 'Hi! I\'m Cosmos. What should we work on today?' },
];

export function AiModeShell({ clis, mcp, onSend }: AiModeShellProps): JSX.Element {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [contextOpen, setContextOpen] = useState(true);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);

  const handleSend = (text: string) => {
    const userMsg = { id: `msg-${Date.now()}`, role: 'user' as const, content: text };
    setMessages((prev) => [...prev, userMsg]);
    onSend(text);
  };

  return (
    <section className="cosmos-ai-shell" aria-label="AI Chat Mode">
      <AiThreadSidebar open={sidebarOpen} onToggle={() => setSidebarOpen((s) => !s)} onNewThread={() => setMessages([])} />
      <div className="cosmos-ai-center">
        <AiMessageStream messages={messages} />
        <AiComposer
          clis={clis}
          mcp={mcp}
          onSend={handleSend}
          onModelChange={() => {}}
          onEffortChange={() => {}}
          onModeChange={() => {}}
          onAccountChange={() => {}}
        />
      </div>
      <AiContextPanel open={contextOpen} onToggle={() => setContextOpen((s) => !s)} mcp={mcp} />
    </section>
  );
}