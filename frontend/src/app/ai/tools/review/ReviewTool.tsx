import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadReviewGitStatus,
  type WorkspaceGitStatus,
} from './reviewClient.ts';
import { fetchGitBranches, fetchGitDiff, type GitBranchEntry, type GitDiffResult } from '../../toolClients.ts';
import './review.css';

export interface ReviewToolProps {
  csrfToken?: string | null;
}

export function ReviewTool({ csrfToken }: ReviewToolProps): React.JSX.Element {
  const [git, setGit] = useState<WorkspaceGitStatus | null>(null);
  const [branches, setBranches] = useState<{ current: string; branches: GitBranchEntry[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [diff, setDiff] = useState<GitDiffResult | null>(null);
  const [diffPath, setDiffPath] = useState('');
  const [staged, setStaged] = useState(false);
  const [diffBusy, setDiffBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setNotice(null);
    void loadReviewGitStatus(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setGit(res);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setGit(null);
          setNotice('Could not load git status.');
        }
      })
      .finally(() => {
        if (abortRef.current === controller) setLoading(false);
      });
    void fetchGitBranches(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setBranches(res);
      })
      .catch(() => {
        if (!controller.signal.aborted) setBranches(null);
      });
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      abortRef.current?.abort();
    };
  }, [refresh]);

  const loadDiff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (diffBusy) return;
    setDiffBusy(true);
    setNotice(null);
    const res = await fetchGitDiff({ path: diffPath.trim() || undefined, staged }, csrfToken);
    if (res === null) {
      setNotice('Could not load the diff.');
    } else if (res.not_a_git_repo) {
      setNotice('No git repository detected.');
    } else {
      setDiff(res);
    }
    setDiffBusy(false);
  };

  return (
    <div className="cosmos-tool-review">
      <div className="cosmos-tool-review-head">
        <span className="cosmos-aw-muted">Live git status</span>
        <button
          type="button"
          className="cosmos-tool-review-refresh"
          onClick={() => refresh()}
          disabled={loading}
          data-testid="review-refresh"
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
            <pre className="cosmos-tool-review-pre" data-testid="review-diff-stat">{git.diff_stat}</pre>
          ) : (
            <p className="cosmos-aw-muted">Working tree clean.</p>
          )}
          {git.status && git.status !== 'not_a_git_repo' && (
            <pre className="cosmos-tool-review-pre">{git.status}</pre>
          )}
        </>
      )}

      {branches !== null && branches.branches.length > 0 && (
        <div className="cosmos-tool-review-branches" data-testid="review-branches">
          <span className="cosmos-aw-muted">Local branches</span>
          <div className="cosmos-tool-review-branch-list">
            {branches.branches.map((b) => (
              <span
                key={b.name}
                className={`cosmos-tool-review-branch${b.current ? ' is-current' : ''}`}
                aria-current={b.current ? 'true' : undefined}
              >
                {b.current ? '● ' : '○ '}
                {b.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <form className="cosmos-tool-review-diffform" onSubmit={(e) => void loadDiff(e)}>
        <input
          type="text"
          className="cosmos-tool-review-diffinput"
          value={diffPath}
          onChange={(e) => setDiffPath(e.target.value)}
          placeholder="File path (empty = --stat summary)"
          aria-label="Diff file path"
          data-testid="review-diff-path"
        />
        <label className="cosmos-tool-review-staged">
          <input
            type="checkbox"
            checked={staged}
            onChange={(e) => setStaged(e.target.checked)}
            data-testid="review-diff-staged"
          />
          staged
        </label>
        <button
          type="submit"
          className="cosmos-tool-review-refresh"
          disabled={diffBusy}
          data-testid="review-diff-load"
        >
          {diffBusy ? '…' : 'Load diff'}
        </button>
      </form>

      {diff !== null && (
        <div className="cosmos-tool-review-diffresult" data-testid="review-diff-result">
          {diff.diff ? (
            <pre className="cosmos-tool-review-pre">{diff.diff}</pre>
          ) : (
            <p className="cosmos-aw-muted">No diff output for this selection.</p>
          )}
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}
    </div>
  );
}