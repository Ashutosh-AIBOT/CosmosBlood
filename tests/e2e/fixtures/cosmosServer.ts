import { test as base, expect, type Page, type TestInfo } from 'playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

export interface CosmosServerFixture {
  serverUrl: string;
  dataDir: string;
  api: (page: Page, path: string, method?: string, body?: unknown, headers?: Record<string, string>) => Promise<{ status: number; json: any }>;
  register: (page: Page, email?: string, password?: string) => Promise<void>;
  csrf: (page: Page) => Promise<string>;
}

interface WorkerState {
  proc: ChildProcess;
  url: string;
  dataDir: string;
  stderr: string;
}

let workerState: WorkerState | null = null;
let workerFile = '';
process.on('exit', () => { if (workerState?.proc.exitCode === null) workerState.proc.kill('SIGTERM'); });

async function ensureServer(file: string): Promise<WorkerState> {
  if (!workerState || workerFile !== file) {
    await stopServer(workerState);
    workerState = await startServer();
    workerFile = file;
  }
  return workerState;
}

function repoRoot(): string {
  return resolve(__dirname, '..', '..', '..');
}

function serverBin(): string {
  const explicit = process.env.COSMOS_SERVER_BIN;
  if (explicit) return explicit;
  const local = join(repoRoot(), '.cosmos-server');
  if (existsSync(local)) return local;
  throw new Error('COSMOS_SERVER_BIN is not set and .cosmos-server was not found');
}

async function startServer(): Promise<WorkerState> {
  const dataDir = mkdtempSync(join(tmpdir(), 'cosmos-e2e-'));
  const proc = spawn(serverBin(), [], {
    env: {
      ...process.env,
      COSMOS_DATA_DIR: dataDir,
      COSMOS_STATE_ROOT: dataDir,
      COSMOS_PORT: '0',
      COSMOS_AUTH_SECRET: 'test-only-cosmos-auth-secret',
      COSMOS_WEB_DIST: 'frontend/dist',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  let url = '';
  proc.stderr?.on('data', (chunk: Buffer) => {
    stderr += chunk.toString();
    const m = /COSMOS_SERVER_URL=(http:\/\/127\.0\.0\.1:\d+)/.exec(stderr);
    if (m) url = m[1];
  });
  const deadline = Date.now() + 15_000;
  while (!url && Date.now() < deadline) {
    if (proc.exitCode !== null) throw new Error(`cosmos-server exited: ${stderr}`);
    await new Promise((r) => setTimeout(r, 60));
  }
  if (!url) throw new Error(`cosmos-server did not announce URL: ${stderr}`);
  return { proc, url, dataDir, stderr };
}

async function stopServer(state: WorkerState | null): Promise<void> {
  if (!state) return;
  if (state.proc.exitCode === null) {
    state.proc.kill('SIGTERM');
    await new Promise<void>((done) => {
      const timer = setTimeout(() => {
        state.proc.kill('SIGKILL');
        done();
      }, 4_000);
      state.proc.once('exit', () => { clearTimeout(timer); done(); });
    });
  }
  rmSync(state.dataDir, { recursive: true, force: true });
}

export const test = base.extend<CosmosServerFixture>({
  serverUrl: async ({}, use, testInfo: TestInfo) => {
    const s = await ensureServer(testInfo.file);
    await use(s.url);
  },
  dataDir: async ({}, use, testInfo: TestInfo) => {
    const s = await ensureServer(testInfo.file);
    await use(s.dataDir);
  },
  api: async ({ request, serverUrl }, use) => {
    await use(async (page: Page, path: string, method = 'GET', body?: unknown, headers?: Record<string, string>) => {
      const csrf = await page.evaluate(() => (window as any).S?.csrf || '');
      const extra: Record<string, string> = { ...(headers || {}) };
      if (method !== 'GET' && csrf && !extra['X-Cosmos-Csrf']) extra['X-Cosmos-Csrf'] = csrf;
      const res = await request.fetch(`${serverUrl}${path}`, {
        method,
        headers: body === undefined ? extra : { ...extra, 'Content-Type': 'application/json' },
        data: body === undefined ? undefined : body,
      });
      let json: any = null;
      try { json = await res.json(); } catch { json = null; }
      return { status: res.status(), json };
    });
  },
  register: async ({ page, serverUrl }, use) => {
    await use(async (email = 'owner@cosmos.local', password = 'cosmospassword123') => {
      const res = await page.request.post(`${serverUrl}/api/v1/auth/register`, {
        data: { email, password, display_name: 'Owner' },
      });
      expect(res.status()).toBe(200);
      await page.reload();
      await expect(page.locator('#app-shell')).toBeVisible();
    });
  },
  csrf: async ({ page }, use) => {
    await use(async () => page.evaluate(() => (window as any).S?.csrf || ''));
  },
});

export function attachErrorGuards(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

export function assertNoErrors(errors: string[]): void {
  expect(errors, errors.join('\n')).toEqual([]);
}

export { expect, dirname, resolve };
