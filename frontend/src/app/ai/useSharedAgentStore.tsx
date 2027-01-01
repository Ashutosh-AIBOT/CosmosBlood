import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at_ms?: number;
  model?: string | null;
  effort?: string | null;
}

interface AgentThread {
  id: string;
  title: string;
  cardId: string;
  scopeLevel: string;
  pinned?: boolean;
}

type AccentColor = 'neutral' | 'clay' | 'blue' | 'moss' | 'amber' | 'coral';

interface SharedAgentStore {
  accountKey: string | null;
  csrfToken: string | null;
  threads: AgentThread[];
  messagesByThread: Record<string, AgentMessage[]>;
  activeThreadId: string | null;
  selectedCli: string;
  effort: 'low' | 'medium' | 'high';
  routingMode: 'Auto' | 'Pinned';
  accountAccent: AccentColor;
  mcpMode: 'view' | 'use';
  setAccountKey: (key: string) => void;
  setThreads: (threads: AgentThread[]) => void;
  addThread: (thread: AgentThread) => void;
  setActiveThread: (id: string | null) => void;
  setMessages: (threadId: string, messages: AgentMessage[]) => void;
  appendMessage: (threadId: string, message: AgentMessage) => void;
  updateMessage: (threadId: string, messageId: string, content: string) => void;
  setSelectedCli: (id: string) => void;
  setEffort: (e: 'low' | 'medium' | 'high') => void;
  setRoutingMode: (m: 'Auto' | 'Pinned') => void;
  setAccountAccent: (c: AccentColor) => void;
  setMcpMode: React.Dispatch<React.SetStateAction<'view' | 'use'>>;
}

const ACCENT_COLORS: AccentColor[] = ['neutral', 'clay', 'blue', 'moss', 'amber', 'coral'];

const SharedAgentContext = createContext<SharedAgentStore | null>(null);

export function useSharedAgentStore() {
  const ctx = useContext(SharedAgentContext);
  if (!ctx) throw new Error('useSharedAgentStore must be used within SharedAgentProvider');
  return ctx;
}

export function SharedAgentProvider({
  children,
  accountKey: initialAccountKey = null,
  csrfToken = null,
}: {
  children: React.ReactNode;
  accountKey?: string | null;
  csrfToken?: string | null;
}) {
  const [accountKey, setAccountKey] = useState<string | null>(initialAccountKey);
  React.useEffect(() => {
    if (initialAccountKey !== null && initialAccountKey !== accountKey) {
      setAccountKey(initialAccountKey);
    }
  }, [initialAccountKey, accountKey]);
  const [threads, setThreads] = useState<AgentThread[]>([]);
  const [messagesByThread, setMessagesByThread] = useState<Record<string, AgentMessage[]>>({});
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [selectedCli, setSelectedCli] = useState<string>('auto');
  const [effort, setEffort] = useState<'low' | 'medium' | 'high'>('medium');
  const [routingMode, setRoutingMode] = useState<'Auto' | 'Pinned'>('Auto');
  const [accountAccent, setAccountAccent] = useState<AccentColor>('clay');
  const [mcpMode, setMcpMode] = useState<'view' | 'use'>('view');

  const addThread = useCallback((thread: AgentThread) => {
    setThreads((prev) => [thread, ...prev]);
  }, []);

  const setMessages = useCallback((threadId: string, messages: AgentMessage[]) => {
    setMessagesByThread((prev) => ({ ...prev, [threadId]: messages }));
  }, []);

  const appendMessage = useCallback((threadId: string, message: AgentMessage) => {
    setMessagesByThread((prev) => ({
      ...prev,
      [threadId]: [...(prev[threadId] ?? []), message],
    }));
  }, []);

  const updateMessage = useCallback((threadId: string, messageId: string, content: string) => {
    setMessagesByThread((prev) => {
      const msgs = prev[threadId] ?? [];
      return {
        ...prev,
        [threadId]: msgs.map((m) => (m.id === messageId ? { ...m, content } : m)),
      };
    });
  }, []);

  const value = useMemo(
    () => ({
      accountKey,
      csrfToken,
      threads,
      messagesByThread,
      activeThreadId,
      selectedCli,
      effort,
      routingMode,
      accountAccent,
      mcpMode,
      setAccountKey,
      setThreads,
      addThread,
      setActiveThread: setActiveThreadId,
      setMessages,
      appendMessage,
      updateMessage,
      setSelectedCli,
      setEffort,
      setRoutingMode,
      setAccountAccent,
      setMcpMode,
    }),
    [
      accountKey,
      csrfToken,
      threads,
      messagesByThread,
      activeThreadId,
      selectedCli,
      effort,
      routingMode,
      accountAccent,
      mcpMode,
      setThreads,
      addThread,
      setMessages,
      appendMessage,
      updateMessage,
      setSelectedCli,
      setEffort,
      setRoutingMode,
      setAccountAccent,
      setMcpMode,
    ],
  );

  return (
    <SharedAgentContext.Provider value={value}>
      {children}
    </SharedAgentContext.Provider>
  );
}
