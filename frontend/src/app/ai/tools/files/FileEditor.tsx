import React, { useCallback, useEffect, useRef, useState } from 'react';
import { readWorkspaceFile, writeWorkspaceFile, workspaceFilesAction } from '../../toolClients.ts';
import './files.css';

export interface FileEditorProps {
  path: string;
  csrfToken?: string | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function FileEditor({ path, csrfToken, onClose, onDeleted }: FileEditorProps): React.JSX.Element {
  const [revision, setRevision] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setNotice(null);
    setSavedNote(null);
    void readWorkspaceFile(path, csrfToken, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res === null) {
          setNotice('Could not read this file.');
          return;
        }
        setRevision(res.revision);
        setDraft(res.content);
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotice('Could not read this file.');
      });
    return () => controller.abort();
  }, [path, csrfToken]);

  useEffect(() => {
    const cancel = load();
    return () => {
      cancel();
      abortRef.current?.abort();
    };
  }, [load]);

  const save = async () => {
    if (draft === null || revision === null || busy) return;
    setBusy(true);
    setNotice(null);
    const result = await writeWorkspaceFile(path, draft, revision, csrfToken);
    if (result.ok) {
      setSavedNote('Saved.');
      load();
    } else if (result.conflict) {
      setNotice('File changed on disk since this was opened — reload to see the latest.');
    } else {
      setNotice('Save failed.');
    }
    setBusy(false);
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${path}"?`)) return;
    const ok = await workspaceFilesAction('delete', path, csrfToken);
    if (ok) onDeleted();
    else setNotice('Delete failed.');
  };

  return (
    <div className="cosmos-tool-files-editor" data-testid="file-editor">
      <div className="cosmos-tool-files-editor-head">
        <span className="cosmos-aw-mono cosmos-tool-files-editor-path">{path}</span>
        <span className="cosmos-aw-muted" data-testid="file-editor-revision">
          rev {revision ? `${revision.slice(0, 10)}…` : '…'}
        </span>
        <button type="button" className="cosmos-tool-files-btn" onClick={load} disabled={busy}>
          Reload
        </button>
        <button
          type="button"
          className="cosmos-tool-files-btn is-primary"
          onClick={() => void save()}
          disabled={busy || draft === null}
          data-testid="file-editor-save"
        >
          Save
        </button>
        <button
          type="button"
          className="cosmos-tool-files-btn is-danger"
          onClick={() => void remove()}
          disabled={busy}
        >
          Delete
        </button>
        <button type="button" className="cosmos-tool-files-btn" onClick={onClose} aria-label="Close file">
          ✕
        </button>
      </div>
      {draft === null ? (
        <p className="cosmos-aw-muted">Loading file…</p>
      ) : (
        <textarea
          className="cosmos-tool-files-textarea"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={`Contents of ${path}`}
          spellCheck={false}
          data-testid="file-editor-textarea"
        />
      )}
      {savedNote && <p className="cosmos-aw-muted" data-testid="file-editor-saved">{savedNote}</p>}
      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}
    </div>
  );
}