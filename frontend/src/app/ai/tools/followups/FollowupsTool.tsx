import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  listFollowups,
  createFollowup,
  patchFollowup,
  deleteFollowup,
  type FollowupItem,
} from '../../toolClients.ts';
import './followups.css';

export interface FollowupsToolProps {
  csrfToken?: string | null;
  threadId?: string | null;
}

function sortFollowups(list: FollowupItem[]): FollowupItem[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.created_at_ms - b.created_at_ms;
  });
}

export function FollowupsTool({ csrfToken, threadId }: FollowupsToolProps): React.JSX.Element {
  const [items, setItems] = useState<FollowupItem[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setNotice(null);
    void listFollowups(threadId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res === null) {
          setNotice('Could not load follow-ups.');
          return;
        }
        setItems(sortFollowups(res));
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotice('Could not load follow-ups.');
      });
    return () => controller.abort();
  }, [threadId]);

  useEffect(() => {
    const cancel = refresh();
    return () => {
      cancel();
      abortRef.current?.abort();
    };
  }, [refresh]);

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setNotice(null);
    const item = await createFollowup({ text: t, thread_id: threadId ?? null }, csrfToken);
    if (item) {
      setItems((prev) => sortFollowups([...(prev ?? []), item]));
      setText('');
    } else {
      setNotice('Could not add the follow-up.');
    }
    setBusy(false);
  };

  const patchItem = async (item: FollowupItem, patch: { done?: boolean; pinned?: boolean }) => {
    const updated = await patchFollowup(item.id, patch, csrfToken);
    if (updated) {
      setItems((prev) => sortFollowups((prev ?? []).map((it) => (it.id === item.id ? updated : it))));
    } else {
      setNotice('Update failed.');
    }
  };

  const removeItem = async (item: FollowupItem) => {
    if (!window.confirm(`Delete follow-up "${item.text.slice(0, 60)}"?`)) return;
    const ok = await deleteFollowup(item.id, csrfToken);
    if (ok) {
      setItems((prev) => (prev ?? []).filter((it) => it.id !== item.id));
    } else {
      setNotice('Delete failed.');
    }
  };

  return (
    <div className="cosmos-tool-followups">
      <form className="cosmos-tool-followups-form" onSubmit={(e) => void addItem(e)}>
        <input
          type="text"
          className="cosmos-tool-followups-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Queue a next prompt or checklist item…"
          aria-label="New follow-up"
          data-testid="followup-add-input"
        />
        <button
          type="submit"
          className="cosmos-tool-followups-btn"
          disabled={!text.trim() || busy}
          data-testid="followup-add-btn"
        >
          {busy ? '…' : 'Add'}
        </button>
      </form>

      {items === null ? (
        <p className="cosmos-aw-muted">Loading follow-ups…</p>
      ) : items.length === 0 ? (
        <p className="cosmos-aw-muted">No follow-ups yet — queue the next prompt above.</p>
      ) : (
        <div className="cosmos-tool-followups-list" data-testid="followup-list">
          {items.map((it) => (
            <div
              key={it.id}
              className={`cosmos-tool-followups-item${it.done ? ' is-done' : ''}`}
              data-testid="followup-row"
            >
              <input
                type="checkbox"
                checked={it.done}
                onChange={() => void patchItem(it, { done: !it.done })}
                aria-label={`Mark "${it.text.slice(0, 40)}" ${it.done ? 'not done' : 'done'}`}
                data-testid={`followup-done-${it.id}`}
              />
              <span className="cosmos-tool-followups-text">{it.text}</span>
              <button
                type="button"
                className={`cosmos-tool-followups-pin${it.pinned ? ' is-pinned' : ''}`}
                onClick={() => void patchItem(it, { pinned: !it.pinned })}
                aria-label={it.pinned ? 'Unpin follow-up' : 'Pin follow-up'}
                title={it.pinned ? 'Unpin' : 'Pin'}
              >
                {it.pinned ? '★' : '☆'}
              </button>
              <button
                type="button"
                className="cosmos-tool-followups-delete"
                onClick={() => void removeItem(it)}
                aria-label={`Delete follow-up "${it.text.slice(0, 40)}"`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}

      <div className="cosmos-tool-followups-note">
        <p className="cosmos-aw-muted">
          Pinned items first, then oldest. Stored tenant-isolated under the server state root.
          Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+F</span>
        </p>
      </div>
    </div>
  );
}