import React, { useState } from 'react';
import { askSidechat, type SideChatResult } from '../../toolClients.ts';
import './sidechat.css';

export interface SideChatToolProps {
  csrfToken?: string | null;
  threadId?: string | null;
}

export function SideChatTool({ csrfToken, threadId }: SideChatToolProps): React.JSX.Element {
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SideChatResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!threadId) {
    return (
      <div className="cosmos-tool-sidechat">
        <strong>Side chat</strong>
        <p className="cosmos-aw-muted">
          Open a chat thread first — side chat captures that thread's context without touching it.
        </p>
      </div>
    );
  }

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await askSidechat(threadId, q, csrfToken);
    if (res === null) {
      setNotice('Side chat request failed.');
    } else {
      setResult(res);
    }
    setBusy(false);
  };

  return (
    <div className="cosmos-tool-sidechat">
      <strong>Side chat</strong>
      <p className="cosmos-aw-muted">
        Isolated Q&amp;A against thread <span className="cosmos-aw-mono">{threadId}</span> — the main
        conversation is never mutated.
      </p>
      <form className="cosmos-tool-sidechat-form" onSubmit={(e) => void ask(e)}>
        <textarea
          className="cosmos-tool-sidechat-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask an off-topic or follow-up question…"
          aria-label="Side chat question"
          rows={3}
          data-testid="sidechat-question"
        />
        <button
          type="submit"
          className="cosmos-tool-sidechat-btn"
          disabled={!question.trim() || busy}
          data-testid="sidechat-ask"
        >
          {busy ? '…' : 'Ask'}
        </button>
      </form>

      {result !== null && (
        <div className="cosmos-tool-sidechat-result" data-testid="sidechat-result">
          <div className="cosmos-aw-kv">
            <span>Isolation</span>
            <strong className="cosmos-aw-pill-inline">{result.isolation}</strong>
          </div>
          <div className="cosmos-aw-kv">
            <span>Context</span>
            <strong className="cosmos-aw-mono">
              {result.context.message_count} messages · ~{result.context.approx_tokens} tokens
            </strong>
          </div>
          {result.context.recent.length > 0 && (
            <details className="cosmos-tool-sidechat-recent">
              <summary>Recent context ({result.context.recent.length})</summary>
              {result.context.recent.map((snip, i) => (
                <div key={i} className="cosmos-tool-sidechat-snippet">
                  <span className="cosmos-aw-mono">{snip.role}</span>
                  <span>{snip.content}</span>
                </div>
              ))}
            </details>
          )}
          <div className="cosmos-tool-sidechat-reply" data-testid="sidechat-reply">
            {result.reply}
          </div>
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}
    </div>
  );
}