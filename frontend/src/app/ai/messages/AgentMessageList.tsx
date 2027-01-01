import React, { useState } from 'react';
import type { AgentMessage } from '../agentClient.ts';
import './messages.css';

export interface AgentMessageListProps {
  messages: AgentMessage[];
  error: string | null;
  onForkFromMessage?: (messageId: string) => void;
  onEditMessage?: (message: AgentMessage) => void;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return <code key={i} className="cosmos-aw-inline-code">{tok.slice(1, -1)}</code>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    void navigator.clipboard?.writeText(code).catch((err) => console.warn('[cosmos-ai] clipboard copy failed', err));
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="cosmos-aw-codeblock">
      <div className="cosmos-aw-codehead">
        <span>{lang || 'text'}</span>
        <button type="button" className="cosmos-aw-copy-btn" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="cosmos-aw-pre"><code>{code}</code></pre>
    </div>
  );
}

function renderMarkdownBlocks(content: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const fenceSplit = content.split(/(```[a-zA-Z0-9_-]*\r?\n[\s\S]*?```)/g);
  let key = 0;

  for (const part of fenceSplit) {
    if (part.startsWith('```') && part.endsWith('```')) {
      const nl = part.indexOf('\n');
      const lang = nl === -1 ? '' : part.slice(3, nl).trim();
      const body = nl === -1 ? part.slice(3, -3) : part.slice(nl + 1, -3);
      nodes.push(<CodeBlock key={key++} lang={lang} code={body.replace(/\r?\n$/, '')} />);
      continue;
    }

    const lines = part.split('\n');
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        i += 1;
        continue;
      }
      if (/^#{1,3}\s+/.test(line)) {
        const lvl = line.match(/^(#{1,3})\s+/)?.[1].length ?? 3;
        const text = line.replace(/^#{1,3}\s+/, '');
        if (lvl === 1) nodes.push(<h2 key={key++} className="cosmos-aw-md-h">{renderInline(text)}</h2>);
        else if (lvl === 2) nodes.push(<h3 key={key++} className="cosmos-aw-md-h">{renderInline(text)}</h3>);
        else nodes.push(<h4 key={key++} className="cosmos-aw-md-h">{renderInline(text)}</h4>);
        i += 1;
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^[-*]\s+/, ''));
          i += 1;
        }
        nodes.push(
          <ul key={key++} className="cosmos-aw-md-list">
            {items.map((it, idx) => <li key={idx}>{renderInline(it)}</li>)}
          </ul>,
        );
        continue;
      }
      if (line.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])) {
        const parseRow = (r: string) =>
          r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const headers = parseRow(line);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
          rows.push(parseRow(lines[i]));
          i += 1;
        }
        nodes.push(
          <div key={key++} className="cosmos-aw-table-wrap">
            <table className="cosmos-aw-table">
              <thead>
                <tr>{headers.map((h, idx) => <th key={idx}>{renderInline(h)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((r, rIdx) => (
                  <tr key={rIdx}>{r.map((c, cIdx) => <td key={cIdx}>{renderInline(c)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
      nodes.push(<p key={key++} className="cosmos-aw-md-p">{renderInline(line)}</p>);
      i += 1;
    }
  }
  return nodes;
}

function formatTime(ms?: number): string {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function AgentMessageList({
  messages,
  error,
  onForkFromMessage,
  onEditMessage,
}: AgentMessageListProps): React.JSX.Element {
  const [expandedToolIds, setExpandedToolIds] = useState<Set<string>>(() => new Set());
  const toggleToolCard = (id: string) => {
    setExpandedToolIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const diffStats = messages.reduce(
    (acc, m) => {
      const diffRe = /```diff\r?\n([\s\S]*?)```/g;
      let match: RegExpExecArray | null;
      while ((match = diffRe.exec(m.content)) !== null) {
        acc.files += 1;
        for (const l of match[1].split(/\r?\n/)) {
          if (l.startsWith('+') && !l.startsWith('+++')) acc.adds += 1;
          else if (l.startsWith('-') && !l.startsWith('---')) acc.dels += 1;
        }
      }
      return acc;
    },
    { files: 0, adds: 0, dels: 0 },
  );

  return (
    <div className="cosmos-aw-stream">
      <div className="cosmos-aw-stream-inner">
        {diffStats.files > 0 && (
          <div className="cosmos-aw-diff-bar">
            <span>{diffStats.files} file{diffStats.files > 1 ? 's' : ''}</span>
            <span className="cosmos-aw-diff-add">+{diffStats.adds}</span>
            <span className="cosmos-aw-diff-del">-{diffStats.dels}</span>
            <span className="cosmos-aw-muted">| This chat</span>
          </div>
        )}

        {messages.map((m) => (
          <article key={m.id} className={`cosmos-aw-msg is-${m.role}`}>
            <div className="cosmos-aw-msg-head">
              <span className="cosmos-aw-msg-role">
                {m.role === 'user' ? 'You' : m.role === 'system' ? 'System' : 'Cosmos Agent'}
                {m.model && m.role === 'assistant' ? ` · ${m.model}` : ''}
              </span>
              <div className="cosmos-aw-msg-meta">
                {m.created_at_ms ? (
                  <span className="cosmos-aw-msg-time">{formatTime(m.created_at_ms)}</span>
                ) : null}
                <div className="cosmos-aw-msg-hover-ops">
                  <button
                    type="button"
                    className="cosmos-aw-msg-op"
                    onClick={() => void navigator.clipboard?.writeText(m.content).catch((err) => console.warn('[cosmos-ai] clipboard copy failed', err))}
                    title="Copy message"
                  >
                    Copy
                  </button>
                  {onForkFromMessage && (
                    <button
                      type="button"
                      className="cosmos-aw-msg-op"
                      onClick={() => onForkFromMessage(m.id)}
                      title="Fork from here"
                    >
                      Fork
                    </button>
                  )}
                  {m.role === 'user' && onEditMessage && (
                    <button
                      type="button"
                      className="cosmos-aw-msg-op"
                      onClick={() => onEditMessage(m)}
                      title="Edit prompt"
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>
            </div>

            {m.role === 'system' ? (
              <div className="cosmos-aw-tool-card">
                <button
                  type="button"
                  className="cosmos-aw-tool-toggle"
                  onClick={() => toggleToolCard(m.id)}
                >
                  <span>{expandedToolIds.has(m.id) ? '▾' : '▸'} {m.content.split('\n')[0]}</span>
                </button>
                {expandedToolIds.has(m.id) && <pre className="cosmos-aw-pre">{m.content}</pre>}
              </div>
            ) : (
              <div className="cosmos-aw-msg-body">{renderMarkdownBlocks(m.content)}</div>
            )}
          </article>
        ))}
      </div>

      {error && (
        <div className="cosmos-aw-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
