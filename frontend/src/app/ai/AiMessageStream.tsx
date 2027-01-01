import React from 'react';

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface AiMessageStreamProps {
  messages: AiMessage[];
}

export function AiMessageStream({ messages }: AiMessageStreamProps): JSX.Element {
  return (
    <div className="cosmos-ai-messages" aria-label="Conversation">
      {messages.map((m) => (
        <div key={m.id} className={`cosmos-ai-message cosmos-ai-message-${m.role}`}>
          <span className="cosmos-ai-message-role">{m.role === 'user' ? 'You' : 'Cosmos'}</span>
          <p className="cosmos-ai-message-content">{m.content}</p>
        </div>
      ))}
      {messages.length === 0 && (
        <p className="cosmos-ai-muted">No messages yet. Start a conversation below.</p>
      )}
    </div>
  );
}