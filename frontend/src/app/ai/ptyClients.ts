import { buildAgentJsonHeaders } from './agentClient.ts';

export interface PtySessionSpawn {
  ok: boolean;
  id: string;
  pid: number;
}

export interface PtyOutput {
  ok: boolean;
  next_cursor: number;
  alive: boolean;
  chunk: string;
}

export async function ptySpawn(csrfToken?: string | null, signal?: AbortSignal): Promise<PtySessionSpawn | null> {
  const res = await fetch('/api/v1/pty/sessions', {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    signal,
    body: '{}',
  });
  if (!res.ok) return null;
  return (await res.json()) as PtySessionSpawn;
}

export async function ptyOutput(sid: string, cursor: number, signal?: AbortSignal): Promise<PtyOutput | null> {
  const res = await fetch(`/api/v1/pty/sessions/${encodeURIComponent(sid)}/output?cursor=${cursor}`, {
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) return null;
  return (await res.json()) as PtyOutput;
}

export async function ptyInput(sid: string, text: string, csrfToken?: string | null): Promise<boolean> {
  const res = await fetch(`/api/v1/pty/sessions/${encodeURIComponent(sid)}/input`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
    body: JSON.stringify({ text }),
  });
  return res.ok;
}

export async function ptyEnd(sid: string, csrfToken?: string | null): Promise<boolean> {
  const res = await fetch(`/api/v1/pty/sessions/${encodeURIComponent(sid)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: buildAgentJsonHeaders(csrfToken),
  });
  return res.ok;
}