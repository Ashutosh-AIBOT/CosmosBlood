import { fetchWorkspaceGit, type WorkspaceGitStatus } from '../../agentClient.ts';

export type { WorkspaceGitStatus };

export async function loadReviewGitStatus(signal?: AbortSignal): Promise<WorkspaceGitStatus | null> {
  return fetchWorkspaceGit(signal);
}
