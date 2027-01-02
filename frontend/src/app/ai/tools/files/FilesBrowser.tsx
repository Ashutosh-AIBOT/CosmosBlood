import React, { useCallback, useEffect, useRef, useState } from 'react';
import { fetchFilesList, type WorkspaceFileEntry } from '../../toolClients.ts';
import './files.css';

export interface FilesBrowserProps {
  csrfToken?: string | null;
  reloadKey: number;
  onOpenFile: (path: string) => void;
}

function breadcrumbSegments(path: string): string[] {
  const trimmed = path.trim();
  if (trimmed === '' || trimmed === '/') return [];
  return trimmed.split('/').filter((s) => s.length > 0);
}

export function FilesBrowser({ csrfToken, reloadKey, onOpenFile }: FilesBrowserProps): React.JSX.Element {
  const [dirPath, setDirPath] = useState('');
  const [entries, setEntries] = useState<WorkspaceFileEntry[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setNotice(null);
    void fetchFilesList(dirPath, csrfToken, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res === null) {
          setNotice('Could not list this directory.');
          return;
        }
        const sorted = [...res].sort((a, b) => {
          const aDir = a.kind === 'dir' ? 0 : 1;
          const bDir = b.kind === 'dir' ? 0 : 1;
          if (aDir !== bDir) return aDir - bDir;
          return a.name.localeCompare(b.name);
        });
        setEntries(sorted);
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotice('Could not list this directory.');
      });
    return () => controller.abort();
  }, [dirPath, csrfToken]);

  useEffect(() => {
    const cancel = load();
    return () => {
      cancel();
      abortRef.current?.abort();
    };
  }, [load, reloadKey]);

  const segments = breadcrumbSegments(dirPath);
  const goUp = () => {
    setEntries(null);
    setDirPath(segments.slice(0, -1).join('/'));
  };
  const goto = (prefix: string) => {
    setEntries(null);
    setDirPath(prefix);
  };

  return (
    <div className="cosmos-tool-files-browser" data-testid="files-browser">
      <div className="cosmos-tool-files-crumbs" aria-label="Directory breadcrumb">
        <button type="button" className="cosmos-tool-files-crumb" onClick={() => goto('')}>
          /workspace
        </button>
        {segments.map((seg, i) => {
          const prefix = segments.slice(0, i + 1).join('/');
          return (
            <React.Fragment key={prefix}>
              <span className="cosmos-aw-muted">/</span>
              <button
                type="button"
                className="cosmos-tool-files-crumb"
                onClick={() => goto(prefix)}
                aria-current={i === segments.length - 1 ? 'page' : undefined}
              >
                {seg}
              </button>
            </React.Fragment>
          );
        })}
        {segments.length > 0 && (
          <button
            type="button"
            className="cosmos-tool-files-crumb"
            onClick={goUp}
            aria-label="Go to parent directory"
          >
            ↑
          </button>
        )}
      </div>

      {entries === null ? (
        <p className="cosmos-aw-muted">Loading…</p>
      ) : entries.length === 0 ? (
        <p className="cosmos-aw-muted">Empty directory.</p>
      ) : (
        <div className="cosmos-tool-files-entries" data-testid="files-entries">
          {entries.map((entry) => (
            <button
              key={entry.path}
              type="button"
              className={`cosmos-tool-files-entry${entry.kind === 'dir' ? ' is-dir' : ''}${entry.kind === 'symlink' ? ' is-symlink' : ''}`}
              onClick={() => {
                if (entry.kind === 'dir') goto(entry.path);
                else if (entry.kind === 'file') onOpenFile(entry.path);
              }}
              disabled={entry.kind === 'symlink' || entry.kind === 'other'}
              title={
                entry.kind === 'file'
                  ? `${entry.size} bytes`
                  : entry.kind === 'dir'
                    ? 'Open directory'
                    : `Unsupported entry (${entry.kind})`
              }
              data-testid={entry.kind === 'dir' ? `files-dir-${entry.name}` : `files-file-${entry.name}`}
            >
              <span aria-hidden="true">{entry.kind === 'dir' ? '▸' : '·'}</span>
              <span className="cosmos-tool-files-entry-name">{entry.name}</span>
              {entry.kind === 'file' && (
                <span className="cosmos-aw-muted cosmos-tool-files-entry-size">{entry.size}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}
    </div>
  );
}