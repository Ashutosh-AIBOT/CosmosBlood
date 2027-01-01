import React, { useCallback, useEffect, useRef, useState } from 'react';
import { loadReviewGitStatus, type WorkspaceGitStatus } from './reviewClient.ts';
import './review.css';

export function ReviewTool(): React.JSX.Element {
  const [git, setGit] = useState<WorkspaceGitStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    void loadReviewGitStatus(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setGit(res);
      })
      .catch(() => {
        if (!controller.signal.aborted) setGit(null);
      })
      .finally(() => {
        if (abortRef.current === controller) setLoading(false);
      });
  }, []);

  useEffect(() => {
    refresh();
    return () => { abortRef.current?.abort(); };
  }, [refresh]);

  return (
    <div className="cosmos-tool-review">
      <div className="cosmos-tool-review-head">
        <span className="cosmos-aw-muted">Live git status</span>
        <button
          type="button"
          className="cosmos-tool-review-refresh"
          onClick={() => refresh()}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {loading && !git ? (
        <p className="cosmos-aw-muted">Loading workspace git status…</p>
      ) : !git || git.status === 'not_a_git_repo' ? (
        <p className="cosmos-aw-muted">No git repository detected in workspace root.</p>
      ) : (
        <>
          <div className="cosmos-aw-kv">
            <span>Branch</span>
            <strong className="cosmos-aw-mono">{git.branch || 'detached'}</strong>
          </div>
          {git.diff_stat ? (
            <pre className="cosmos-tool-review-pre">{git.diff_stat}</pre>
          ) : (
            <p className="cosmos-aw-muted">Working tree clean.</p>
          )}
          {git.status && git.status !== 'not_a_git_repo' && (
            <pre className="cosmos-tool-review-pre">{git.status}</pre>
          )}
        </>
      )}
    </div>
  );
}
