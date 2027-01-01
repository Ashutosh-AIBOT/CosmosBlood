import React, { useEffect, useRef, useState } from 'react';
import './CardAgentHost.css';

type Level = 'Absolute' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12';

interface CardAgentHostProps {
  cardId: string;
  scopeLevel: Level;
  worldEpoch: number;
  displayTitle: string;
  mode: 'chat' | 'agent' | 'system';
  compact?: boolean;
}

interface ThreadEntry {
  id: string;
  title: string;
  level: string;
  parent_id?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function CardAgentHost({
  cardId,
  scopeLevel,
  worldEpoch,
  displayTitle,
  mode,
  compact = false,
}: CardAgentHostProps): JSX.Element {
  const [threads, setThreads] = useState<ThreadEntry[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    fetch(`/api/v1/chat/threads?scope_id=${cardId}`)
      .then((r) => r.json())
      .then((data: ThreadEntry[]) => setThreads(data))
      .catch(() => setThreads([]));
  }, [cardId]);

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const createThread = async () => {
    const res = await fetch('/api/v1/chat/threads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: `thread-${Date.now()}`,
        title: 'New thread',
        level: scopeLevel,
        parent_id: cardId,
        path_prefix: `/${cardId}`,
        card_type: 'chat_thread',
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setThreads((prev) => [...prev, data]);
      setActiveThreadId(data.thread_id);
      setMessages([]);
    }
  };

  const selectThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setMessages([]);
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeThreadId) return;
    const userMsg: Message = { id: `msg-${Date.now()}`, role: 'user', content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const es = new EventSource(`/api/v1/chat/sse/${activeThreadId}`);
    eventSourceRef.current = es;
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.done) {
          es.close();
          setLoading(false);
        } else if (data.delta) {
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === 'assistant') {
              return [...prev.slice(0, -1), { ...last, content: last.content + data.delta }];
            }
            return [...prev, { id: `msg-${Date.now()}`, role: 'assistant', content: data.delta }];
          });
        }
      } catch {
        // ignore parse errors
      }
    };
    es.onerror = () => {
      es.close();
      setLoading(false);
    };
  };

  const cls = `cosmos-card-agent-host${compact ? ' cosmos-card-agent-host-compact' : ''}`;

  return (
    <section className={cls} aria-label={`Card Agent: ${displayTitle}`}>
      <header className="cosmos-card-agent-header">
        <span className="cosmos-card-agent-icon">◎</span>
        <span className="cosmos-card-agent-title">{displayTitle}</span>
        <span className="cosmos-card-agent-scope">{scopeLevel}</span>
        <button
          type="button"
          className="cosmos-card-agent-new-thread"
          onClick={createThread}
          disabled={loading}
        >
          + Thread
        </button>
      </header>

      <div className="cosmos-card-agent-body">
        <nav className="cosmos-card-agent-thread-list">
          {threads.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`cosmos-card-agent-thread-item${t.id === activeThreadId ? ' active' : ''}`}
              onClick={() => selectThread(t.id)}
            >
              {t.title}
            </button>
          ))}
          {threads.length === 0 && <div className="cosmos-card-agent-empty">No threads</div>}
        </nav>

        <main className="cosmos-card-agent-chat">
          {messages.length === 0 && activeThreadId ? (
            <div className="cosmos-card-agent-welcome">Send a message to start.</div>
          ) : (
            <div className="cosmos-card-agent-message-list">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`cosmos-card-agent-message ${m.role}`}
                >
                  <span className="cosmos-card-agent-message-role">{m.role}</span>
                  <span className="cosmos-card-agent-message-content">{m.content}</span>
                </div>
              ))}
              {loading && (
                <div className="cosmos-card-agent-message assistant">
                  <span className="cosmos-card-agent-message-role">assistant</span>
                  <span className="cosmos-card-agent-message-content">…</span>
                </div>
              )}
            </div>
          )}
          <div className="cosmos-card-agent-composer">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message…"
              disabled={loading || !activeThreadId}
            />
            <button type="button" onClick={sendMessage} disabled={loading || !activeThreadId || !input.trim()}>
              Send
            </button>
          </div>
        </main>
      </div>
    </section>
  );
}